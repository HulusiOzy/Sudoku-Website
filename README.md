# Powerdoku

The website behind [powerdoku.com](https://powerdoku.com): play a sudoku, do the puzzle of the day, or practise one solving pattern at a time. There's nothing to sign up for.

It's a static site written in Svelte and TypeScript. The puzzles come from [Sudoku-Generator](https://github.com/HulusiOzy/Sudoku-Generator).

## Run it

You need Node 22.12 or newer.

```bash
npm install
npm run dev
```

This uses the small set of boards built into the site, so you don't need the generator to try it.

## Build it

```bash
npm run build
```

The finished site goes in `dist/`. `nginx.conf` is an example config for serving it.

## Make puzzle packs

Packs are JSON files with many more puzzles, which the site loads from `/packs/`. To make them, build Sudoku-Generator in a folder next to this one, then run:

```bash
python3 generate-packs.py                  # one quick batch
python3 generate-packs.py --duration 3600  # keep going for an hour
```

They're saved in `dist/packs/`, and each run adds to what's already there. `npm run build` empties `dist/`, so copy your packs somewhere safe before you rebuild.

If the generator is somewhere else, set `SUDOKU_BIN` to the path of its `sudoku` binary.

## Credit

The solving strategies come from [Sudoku Wiki](https://www.sudokuwiki.org/).

## License

Copyright (C) 2026 Hulusi Erin Ozyahyalar

Licensed under the GNU Affero General Public License, version 3. See [LICENSE](LICENSE).
