//go:build dev

// Pretend players for trying things out. Only built with: go run -tags dev .
package main

import (
	"flag"
	"math/rand/v2"
	"time"
)

var bots = 0

func devFlags() { flag.IntVar(&bots, "bots", 0, "pretend players in each hourly tournament") }

// Called with the server locked.
func roomOpened(s *Server, r *Room) {
	for range min(bots, seats-1) {
		go func() {
			time.Sleep(time.Duration(rand.IntN(20)) * time.Second)
			s.Lock()
			if r.state != "open" || len(r.players) >= seats-1 {
				s.Unlock()
				return
			}
			p := r.add(time.Now())
			p.conns = 1
			s.Unlock()
			pace := time.Duration(1500+rand.IntN(4000)) * time.Millisecond
			for {
				time.Sleep(pace)
				s.Lock()
				if r.state == "over" {
					s.Unlock()
					return
				}
				if r.state == "racing" {
					grid := []byte(r.game.Puzzle)
					n := p.filled + 1
					for i := range grid {
						if grid[i] == '.' && n > 0 {
							grid[i] = r.game.Solution[i]
							n--
						}
					}
					r.play(p, string(grid), time.Now())
				}
				s.Unlock()
			}
		}()
	}
}
