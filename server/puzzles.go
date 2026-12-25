package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"math/rand/v2"
	"os"
	"path/filepath"
)

type Puzzle struct {
	Puzzle   string `json:"puzzle"`
	Solution string `json:"solution"`
}

func readJSON(dir, file string, into any) error {
	raw, err := os.ReadFile(filepath.Join(dir, file))
	if err != nil {
		return err
	}
	return json.Unmarshal(raw, into)
}

// levelPool reads some puzzles for a level. Each level is split into small files, and the
// manifest says how many. Packs made before that have them all in levels.json.
func levelPool(dir, level string) (pool []Puzzle, err error) {
	var manifest struct {
		Shard       int            `json:"shard"`
		LevelCounts map[string]int `json:"levelCounts"`
	}
	if readJSON(dir, "manifest.json", &manifest) == nil && manifest.Shard > 0 {
		files := (manifest.LevelCounts[level] + manifest.Shard - 1) / manifest.Shard
		if files < 1 {
			return nil, nil
		}
		err = readJSON(dir, fmt.Sprintf("%s-%d.json", level, rand.IntN(files)), &pool)
		return pool, err
	}
	var packs map[string][]Puzzle
	err = readJSON(dir, "levels.json", &packs)
	return packs[level], err
}

// pickPuzzle takes one and moves it around, so it can't be looked up in the public
// pack files. They're read each time because the packs keep changing.
func pickPuzzle(dir, level string) (Puzzle, error) {
	pool, err := levelPool(dir, level)
	if err != nil {
		return Puzzle{}, err
	}
	if len(pool) == 0 {
		return Puzzle{}, errors.New("no puzzles for " + level)
	}
	p := pool[rand.IntN(len(pool))]
	if len(p.Puzzle) != 81 || len(p.Solution) != 81 {
		return Puzzle{}, errors.New("bad puzzle in pack")
	}
	for i := range 81 {
		pc, sc := p.Puzzle[i], p.Solution[i]
		if (pc != '.' && (pc < '1' || pc > '9')) || sc < '1' || sc > '9' {
			return Puzzle{}, errors.New("invalid digit in pack")
		}
	}
	p = shuffle(p)
	if level == "easy" { // A dozen extra numbers, like the other easy puzzles
		cells := []byte(p.Puzzle)
		added := 0
		for _, i := range rand.Perm(81) {
			if cells[i] == '.' && added < 12 {
				cells[i] = p.Solution[i]
				added++
			}
		}
		p.Puzzle = string(cells)
	}
	return p, nil
}

// shuffle swaps rows, columns and numbers. The puzzle stays exactly as hard.
func shuffle(p Puzzle) Puzzle {
	order := func() (out []int) {
		for _, band := range rand.Perm(3) {
			for _, line := range rand.Perm(3) {
				out = append(out, band*3+line)
			}
		}
		return
	}
	rows, cols, digits, flip := order(), order(), rand.Perm(9), rand.IntN(2) == 0
	move := func(s string) string {
		out := make([]byte, 81)
		for i := range out {
			r, c := rows[i/9], cols[i%9]
			if flip {
				r, c = cols[i%9], rows[i/9]
			}
			out[i] = s[r*9+c]
			if out[i] != '.' {
				out[i] = byte('1' + digits[out[i]-'1'])
			}
		}
		return string(out)
	}
	return Puzzle{move(p.Puzzle), move(p.Solution)}
}
