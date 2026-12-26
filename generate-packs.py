#!/usr/bin/env python3
"""
Generate & accumulate static Blood Sudoku puzzle packs into dist/packs/.
- Each bucket (a level or a technique) is split into small files of SHARD boards: easy-0.json, tech-4-0.json, ...
  so a page only downloads one of them, and only files that changed are written.
- A bucket grows up to its cap and then stops. Boards already there are never replaced or lost.
- Supports time-boxed runs (--hours 12) or fixed batches (--stream 50000).
- Saves every 5 min and on SIGINT/SIGTERM. Only one run at a time.
- Keeps the unfinished file of each bucket in memory, and 8 bytes for every board to spot repeats.
"""
from __future__ import annotations

import argparse
import fcntl
import hashlib
import json
import os
import random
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
SHARD = 200  # Boards in one file. Changing this means starting the packs again
LEVELS = ("easy", "medium", "hard")


def _handle_stop(signum, _frame) -> None:
    global STOP_REQUESTED
    STOP_REQUESTED = True


def write_atomic(path: Path, text: str) -> None:
    tmp = path.with_name(f".{path.name}.tmp")
    tmp.write_text(text)
    tmp.replace(path)


def compact(value: object) -> str:
    return json.dumps(value, separators=(",", ":"))


def fingerprint(board: str) -> int:
    return int.from_bytes(hashlib.blake2b(board.encode(), digest_size=8).digest(), "big")


class Bucket:
    """One level or technique. Finished files stay on disk; only the last, unfinished one is held here."""

    def __init__(self, out_dir: Path, name: str, key: str, cap: int) -> None:
        self.out_dir, self.name, self.key, self.cap = out_dir, name, key, cap
        self.count = 0
        self.tail: list[str] = []
        self.seen: set[int] = set()
        self.dirty = False

    def path(self, k: int) -> Path:
        return self.out_dir / f"{self.name}-{k}.json"

    @property
    def full(self) -> bool:
        return self.count >= self.cap

    def _key_of(self, x: object) -> str:
        return x if isinstance(x, str) else x[self.key]  # type: ignore[index]

    def load(self) -> None:
        k = 0
        while self.path(k).exists():
            # A damaged file should stop the run, not quietly lose boards
            items = json.loads(self.path(k).read_text())
            if len(items) > SHARD or (len(items) < SHARD and self.path(k + 1).exists()):
                raise SystemExit(f"{self.path(k)} has {len(items)} boards, expected {SHARD}")
            items = items[: max(0, self.cap - self.count)]
            self.seen.update(fingerprint(self._key_of(x)) for x in items)
            self.count += len(items)
            self.tail = [compact(x) for x in items] if len(items) < SHARD else []
            self.dirty = bool(self.tail) and self.full
            if self.full:
                break
            k += 1

    def add(self, item: object) -> bool:
        mark = fingerprint(self._key_of(item))
        if self.full or mark in self.seen:
            return False
        self.seen.add(mark)
        self.tail.append(compact(item))
        self.count += 1
        self.dirty = True
        if len(self.tail) == SHARD:
            self.save()
            self.tail = []
        return True

    def save(self) -> None:
        if self.dirty and self.tail:
            write_atomic(self.path((self.count - 1) // SHARD), "[" + ",".join(self.tail) + "]")
        self.dirty = False

    def drop_extra(self) -> None:
        """Files past the end, left over when a cap is lowered"""
        k = -(-self.count // SHARD)
        while self.path(k).exists():
            self.path(k).unlink()
            k += 1


def load_buckets(out_dir: Path, level_cap: int, tech_cap: int) -> tuple[dict[str, Bucket], dict[int, Bucket], list[Path]]:
    levels = {k: Bucket(out_dir, k, "puzzle", level_cap) for k in LEVELS}
    tech = {tid: Bucket(out_dir, f"tech-{tid}", "puzzle", tech_cap) for tid in range(49)}
    for bucket in (*levels.values(), *tech.values()):
        bucket.load()

    # From when a bucket was one big file: copy those boards in. The files go once the new manifest is saved
    old = [p for p in (out_dir / "levels.json", *(out_dir / f"tech-{tid}.json" for tid in range(49))) if p.exists()]
    for path in old:
        data = json.loads(path.read_text())
        parts = [(levels[k], data.get(k, [])) for k in LEVELS] if path.name == "levels.json" else [(tech[int(path.stem.split("-")[1])], data)]
        for bucket, items in parts:
            for item in items:
                bucket.add(item)
    return levels, tech, old


def save_manifest(out_dir: Path, levels: dict[str, Bucket], tech: dict[int, Bucket], total: int, elapsed: float) -> dict:
    for bucket in (*levels.values(), *tech.values()):
        bucket.save()
    manifest = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "lastRunStreamed": total,
        "lastRunSeconds": round(elapsed, 1),
        "shard": SHARD,
        "availableIds": [tid for tid, b in tech.items() if b.count],
        "levelCounts": {k: b.count for k, b in levels.items()},
        "techCounts": {str(tid): b.count for tid, b in tech.items() if b.count},
    }
    # Last, so it never mentions a file that isn't there yet
    write_atomic(out_dir / "manifest.json", compact(manifest))
    return manifest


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


def start_batch(batch_size: int) -> subprocess.Popen:
    return subprocess.Popen(
        [str(SUDOKU_BIN), "--stream", str(batch_size)],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
    )


def run_batch(
    proc: subprocess.Popen,
    batch_size: int,
    levels: dict[str, Bucket],
    tech: dict[int, Bucket],
    deadline: float | None,
) -> tuple[int, subprocess.Popen | None]:
    """Save one batch while the next one is already being generated."""
    following = None
    assert proc.stdout is not None
    records = 0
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
            # Lines start {"id":4,"max_tech":9,"level":"medium", so peek and skip full buckets without parsing it all
            head = line[:60].split(b",", 3)
            try:
                by_tech, by_level = tech.get(int(head[0][6:])), levels.get(head[2][9:-1].decode())
                if (by_tech is None or by_tech.full) and (by_level is None or by_level.full):
                    continue
                rec = json.loads(line)
            except (ValueError, IndexError):
                continue
            puzzle, solution = rec.get("puzzle"), rec.get("solution")
            if not puzzle or not solution:
                continue
            if by_level is not None:
                by_level.add({"puzzle": puzzle, "solution": solution})
            if by_tech is not None and rec.get("position") and isinstance(rec.get("before"), list) and isinstance(rec.get("after"), list):
                by_tech.add(puzzle)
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
    ap.add_argument("--level-cap", type=int, default=10000, help="Max puzzles per difficulty level (default: 10000)")
    ap.add_argument("--tech-cap", type=int, default=10000, help="Max practice positions per technique ID (default: 10000)")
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

    args.out.mkdir(parents=True, exist_ok=True)
    daily = load_daily(args.out)
    write_atomic(args.out / "dailies.json", compact(daily))
    if args.daily_only:
        print(f"Daily puzzles ready up to {max(daily)}")
        return
    levels, tech, old = load_buckets(args.out, args.level_cap, args.tech_cap)
    save_manifest(args.out, levels, tech, 0, 0)
    for bucket in (*levels.values(), *tech.values()):
        bucket.drop_extra()
    for path in old:
        path.unlink()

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
            levels, tech,
            deadline,
        )
        total_records += got
        now = time.monotonic()

        if STOP_REQUESTED and proc is not None:
            proc.kill()
            proc.wait()
            break
        if now - last_flush >= args.flush_every:
            m = save_manifest(args.out, levels, tech, total_records, now - t0)
            last_flush = now
            print(
                f"[{now - t0:.0f}s] checkpoint: {total_records} records, "
                f"{sum(b.full for b in tech.values())}/49 techniques full, {sum(m['techCounts'].values())} boards, levels={m['levelCounts']}",
                flush=True,
            )

    elapsed = time.monotonic() - t0
    manifest = save_manifest(args.out, levels, tech, total_records, elapsed)
    total_kb = sum(f.stat().st_size for f in args.out.iterdir() if f.is_file()) / 1024
    print(
        f"Done in {elapsed:.1f}s ({batches} batch(es), {total_records} Blood records) -> "
        f"levels={manifest['levelCounts']}, {len(manifest['availableIds'])}/49 tech IDs, total={total_kb:.0f} KB"
    )


if __name__ == "__main__":
    main()
