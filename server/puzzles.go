package main

import (
	"encoding/json"
	"errors"
	"math/rand/v2"
	"os"
	"path/filepath"
)

type Puzzle struct {
	Puzzle   string `json:"puzzle"`
	Solution string `json:"solution"`
}

// pickPuzzle takes one from levels.json and moves it around, so it can't be looked up
// in the public pack file. The file is read each time because the packs keep changing.
func pickPuzzle(dir, level string) (Puzzle, error) {
	raw, err := os.ReadFile(filepath.Join(dir, "levels.json"))
	if err != nil {
		return Puzzle{}, err
	}
	var packs map[string][]Puzzle
	if err := json.Unmarshal(raw, &packs); err != nil {
		return Puzzle{}, err
	}
	pool := packs[level]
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
