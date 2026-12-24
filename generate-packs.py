#!/usr/bin/env python3
"""
Generate & accumulate static Blood Sudoku puzzle packs into dist/packs/.
- Merges with existing packs so rare technique finds are NEVER lost.
- Supports time-boxed runs (--hours 12) or fixed batches (--stream 50000).
- Periodic atomic flushes (every 5 min + on SIGINT/SIGTERM) and flock overlap protection.
- Bounded memory (~15 MB RSS) even over multi-hour runs.
"""
from __future__ import annotations

import argparse
import fcntl
import json
import os
import random
import shutil
import signal
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SUDOKU_BIN = Path(os.environ.get("SUDOKU_BIN", str(ROOT.parent / "Sudoku-Generator" / "sudoku")))
DIST_PACKS = ROOT / "dist" / "packs"
LOCK_FILE = ROOT / ".packs.lock"

STOP_REQUESTED = False
DAILY_AHEAD = 30
REFRESH = 20  # New puzzles a full bin takes per batch. The rest are skipped unread to save CPU


def _handle_stop(signum, _frame) -> None:
    global STOP_REQUESTED
    STOP_REQUESTED = True


def load_existing(out_dir: Path) -> tuple[dict[str, list[dict]], dict[int, list[dict]]]:
    levels: dict[str, list[dict]] = {"easy": [], "medium": [], "hard": []}
    tech: dict[int, list[dict]] = {}
    if not out_dir.exists():
        return levels, tech

    lvl_file = out_dir / "levels.json"
    if lvl_file.exists():
        try:
            data = json.loads(lvl_file.read_text())
            for k in ("easy", "medium", "hard"):
                if isinstance(data.get(k), list):
                    levels[k] = data[k]
        except Exception:
            pass

    for tf in out_dir.glob("tech-*.json"):
        try:
            tid = int(tf.stem.split("-")[1])
            items = json.loads(tf.read_text())
            if isinstance(items, list) and items:
                tech[tid] = items
        except Exception:
            pass

    return levels, tech


def daily_puzzle(key: str, level: str) -> dict:
    out = subprocess.run([str(SUDOKU_BIN), "--daily", key, level], capture_output=True, text=True, check=True)
    rec = json.loads(out.stdout)
    if not rec.get("puzzle"):
        raise SystemExit(f"No {level} daily puzzle for {key}")
    cells = list(rec["puzzle"])
    if level == "easy":  # A few extra givens, as for the other easy puzzles
        empty = [i for i, c in enumerate(cells) if c == "."]
        for i in random.Random(int(key)).sample(empty, min(12, len(empty))):
            cells[i] = rec["solution"][i]
    return {"puzzle": "".join(cells), "solution": rec["solution"]}


def load_daily(out_dir: Path) -> dict[str, dict]:
    """Three puzzles for each UTC date. One that's already there is never changed."""
    path, old = out_dir / "dailies.json", out_dir / "daily.json"
    # A damaged file should stop the run, not quietly replace puzzles people are playing
    if path.exists():
        daily = json.loads(path.read_text())
    elif old.exists():  # From when there was one a day: keep each under its own level
        daily = {k: {v["level"]: {"puzzle": v["puzzle"], "solution": v["solution"]}} for k, v in json.loads(old.read_text()).items()}
    else:
        daily = {}
    today = datetime.now(timezone.utc).date()
    oldest = (today - timedelta(days=7)).strftime("%Y%m%d")
    daily = {k: v for k, v in daily.items() if k >= oldest}
    for ahead in range(DAILY_AHEAD + 1):
        key = (today + timedelta(days=ahead)).strftime("%Y%m%d")
        day = daily.setdefault(key, {})
        for level in ("easy", "medium", "hard"):
            if level not in day:
                day[level] = daily_puzzle(key, level)
    return daily


def flush_atomic(
    out_dir: Path,
    daily: dict[str, dict],
    levels: dict[str, list[dict]],
    tech: dict[int, list[dict]],
    total_streamed: int,
    elapsed: float,
) -> dict:
    tmp_dir = out_dir.parent / f".packs_tmp_{os.getpid()}"
    if tmp_dir.exists():
        shutil.rmtree(tmp_dir)
    tmp_dir.mkdir(parents=True, exist_ok=True)

    (tmp_dir / "dailies.json").write_text(json.dumps(daily, separators=(",", ":")))
    (tmp_dir / "levels.json").write_text(json.dumps(levels, separators=(",", ":")))
    for tid, items in sorted(tech.items()):
        (tmp_dir / f"tech-{tid}.json").write_text(json.dumps(items, separators=(",", ":")))

    manifest = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "lastRunStreamed": total_streamed,
        "lastRunSeconds": round(elapsed, 1),
        "availableIds": sorted(tech.keys()),
        "levelCounts": {k: len(v) for k, v in levels.items()},
        "techCounts": {str(k): len(v) for k, v in sorted(tech.items())},
    }
    (tmp_dir / "manifest.json").write_text(json.dumps(manifest, separators=(",", ":")))

    old_dir = out_dir.parent / f".packs_old_{os.getpid()}"
    if old_dir.exists():
        shutil.rmtree(old_dir)
    if out_dir.exists():
        out_dir.rename(old_dir)
    tmp_dir.rename(out_dir)
    if old_dir.exists():
        shutil.rmtree(old_dir)

    return manifest


def start_batch(batch_size: int) -> subprocess.Popen:
    return subprocess.Popen(
        [str(SUDOKU_BIN), "--stream", str(batch_size)],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
    )


def run_batch(
    proc: subprocess.Popen,
    batch_size: int,
    levels: dict[str, list[dict]],
    seen_level: dict[str, set[str]],
    level_cursor: dict[str, int],
    tech: dict[int, list[dict]],
    seen_tech: dict[int, set[str]],
    tech_cursor: dict[int, int],
    level_cap: int,
    tech_cap: int,
    deadline: float | None,
) -> tuple[int, subprocess.Popen | None]:
    """Save one batch while the next one is already being generated."""
    following = None
    assert proc.stdout is not None
    records = 0
    taken: dict[object, int] = {}
    try:
        for line in proc.stdout:
            if STOP_REQUESTED:
                proc.terminate()
                break
            line = line.strip()
            if not line:
                continue
            records += 1
            if records == 1 and deadline is not None and time.monotonic() < deadline:
                following = start_batch(batch_size)
            # Lines start {"id":4,"max_tech":9,"level":"medium", so peek before parsing it all
            head = line[:60].split(b",", 3)
            try:
                peek_id, peek_lvl = int(head[0][6:]), head[2][9:-1].decode()
                want = [
                    k
                    for k, size, cap in (
                        (peek_id, len(tech.get(peek_id, ())), tech_cap),
                        (peek_lvl, len(levels.get(peek_lvl, ())), level_cap),
                    )
                    if size < cap or taken.get(k, 0) < REFRESH
                ]
                if not want:
                    continue
                rec = json.loads(line)
            except (ValueError, IndexError):
                continue
            for k in want:
                taken[k] = taken.get(k, 0) + 1

            puzzle = rec.get("puzzle", "")
            solution = rec.get("solution", "")
            lvl = rec.get("level", "")
            tid = int(rec.get("id", -1))

            # Rolling level buckets (keep unique, overwrite oldest once full)
            if lvl in levels and puzzle and solution and puzzle not in seen_level[lvl]:
                bucket = levels[lvl]
                item = {"puzzle": puzzle, "solution": solution}
                if len(bucket) < level_cap:
                    bucket.append(item)
                    seen_level[lvl].add(puzzle)
                else:
                    idx = level_cursor[lvl] % level_cap
                    old_p = bucket[idx].get("puzzle", "")
                    seen_level[lvl].discard(old_p)
                    bucket[idx] = item
                    seen_level[lvl].add(puzzle)
                    level_cursor[lvl] = (idx + 1) % level_cap

            # Accumulating/rolling technique buckets (rare techniques grow up to tech_cap and never shrink!)
            if (
                0 <= tid <= 48
                and rec.get("position")
                and isinstance(rec.get("before"), list)
                and isinstance(rec.get("after"), list)
            ):
                pos = rec["position"]
                bucket = tech.setdefault(tid, [])
                s_set = seen_tech.setdefault(tid, set())
                if pos not in s_set:
                    item = {
                        "id": tid,
                        "puzzle": puzzle,
                        "position": pos,
                        "solution": solution,
                        "before": rec["before"],
                        "after": rec["after"],
                    }
                    if len(bucket) < tech_cap:
                        bucket.append(item)
                        s_set.add(pos)
                    else:
                        idx = tech_cursor.get(tid, 0) % tech_cap
                        old_pos = bucket[idx].get("position", "")
                        s_set.discard(old_pos)
                        bucket[idx] = item
                        s_set.add(pos)
                        tech_cursor[tid] = (idx + 1) % tech_cap
    finally:
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()

    return records, following


def main() -> None:
    ap = argparse.ArgumentParser(description="Generate & accumulate static Blood Sudoku packs")
    ap.add_argument("--hours", type=float, default=0, help="Keep going for N hours (e.g. 12). Default: one batch")
    ap.add_argument("--daily-only", action="store_true", help="Only fill in missing daily puzzles")
    ap.add_argument("--stream", type=int, default=3000, help="Puzzles per Blood batch (or total without --hours)")
    ap.add_argument("--level-cap", type=int, default=1000, help="Max puzzles per difficulty level (default: 1000)")
    ap.add_argument("--tech-cap", type=int, default=200, help="Max practice positions per technique ID (default: 200)")
    ap.add_argument("--flush-every", type=int, default=300, help="Flush packs to disk every N seconds during long runs")
    ap.add_argument("--out", type=Path, default=DIST_PACKS)
    args = ap.parse_args()

    if not SUDOKU_BIN.exists():
        raise SystemExit(f"Blood binary not found: {SUDOKU_BIN}")

    lock_fh = open(LOCK_FILE, "w")
    try:
        fcntl.flock(lock_fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print("Another generate-packs.py run is already active; exiting.")
        sys.exit(0)

    signal.signal(signal.SIGINT, _handle_stop)
    signal.signal(signal.SIGTERM, _handle_stop)

    levels, tech = load_existing(args.out)
    daily = load_daily(args.out)
    if args.daily_only:
        args.out.mkdir(parents=True, exist_ok=True)
        tmp = args.out / ".daily.tmp"
        tmp.write_text(json.dumps(daily, separators=(",", ":")))
        tmp.replace(args.out / "dailies.json")
        print(f"Daily puzzles ready up to {max(daily)}")
        return
    # Trim if caps were lowered
    for k in ("easy", "medium", "hard"):
        levels[k] = levels[k][-args.level_cap :]
    for tid in list(tech.keys()):
        tech[tid] = tech[tid][-args.tech_cap :]

    seen_level = {k: {x["puzzle"] for x in levels[k]} for k in ("easy", "medium", "hard")}
    level_cursor = {k: 0 for k in ("easy", "medium", "hard")}
    seen_tech = {tid: {x["position"] for x in items} for tid, items in tech.items()}
    tech_cursor = {tid: 0 for tid in tech}

    t0 = time.monotonic()
    deadline = (t0 + args.hours * 3600) if args.hours > 0 else None
    last_flush = t0
    total_records = 0
    batches = 0

    proc = start_batch(args.stream)
    while proc is not None:
        batches += 1
        got, proc = run_batch(
            proc, args.stream,
            levels, seen_level, level_cursor,
            tech, seen_tech, tech_cursor,
            args.level_cap, args.tech_cap,
            deadline,
        )
        total_records += got
        now = time.monotonic()

        if STOP_REQUESTED and proc is not None:
            proc.kill()
            proc.wait()
            break
        if now - last_flush >= args.flush_every:
            m = flush_atomic(args.out, daily, levels, tech, total_records, now - t0)
            last_flush = now
            print(
                f"[{now - t0:.0f}s] checkpoint: {total_records} records, "
                f"{len(m['availableIds'])} tech IDs, levels={m['levelCounts']}",
                flush=True,
            )

    elapsed = time.monotonic() - t0
    manifest = flush_atomic(args.out, daily, levels, tech, total_records, elapsed)
    total_kb = sum(f.stat().st_size for f in args.out.iterdir() if f.is_file()) / 1024
    print(
        f"Done in {elapsed:.1f}s ({batches} batch(es), {total_records} Blood records) -> "
        f"levels={manifest['levelCounts']}, {len(manifest['availableIds'])}/49 tech IDs, total={total_kb:.0f} KB"
    )


if __name__ == "__main__":
    main()
