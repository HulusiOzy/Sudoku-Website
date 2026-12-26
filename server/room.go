package main

import (
	"sort"
	"strings"
	"time"
	"unicode"
)

const (
	seats       = 8
	maxNameLen  = 16
	countdown   = 5 * time.Second  // From "start" to the board appearing
	awayLobby   = 15 * time.Second // Closed the page while waiting: the seat is freed
	awayRace    = 60 * time.Second // Closed the page mid-race: the others don't wait for them
	keepAfter   = 15 * time.Minute // How long results stay up
	idleLobby   = 30 * time.Minute // An empty custom lobby is removed after this
)

func cleanName(raw string) string {
	var b strings.Builder
	for _, r := range raw {
		if !unicode.IsControl(r) {
			b.WriteRune(r)
		}
	}
	s := strings.Join(strings.Fields(b.String()), " ")
	runes := []rune(s)
	if len(runes) > maxNameLen {
		return strings.TrimSpace(string(runes[:maxNameLen]))
	}
	return s
}

type Player struct {
	token   string
	name    string
	filled  int
	correct int
	done    time.Time
	conns   int
	left    bool      // Pressed Leave
	seen    time.Time // Last time a page was connected
}

func (p *Player) away(now time.Time, after time.Duration) bool {
	return p.left || p.conns == 0 && now.Sub(p.seen) > after
}

// A Room is one tournament: a lobby, then a race, then results.
type Room struct {
	id, level string
	custom    bool
	state     string // open, racing, over
	starts    time.Time
	ends      time.Time
	limit     time.Duration
	game      Puzzle
	players   []*Player
	touched   time.Time
	ip        string
	subs      map[chan struct{}]bool
}

// grace is how long someone can be gone from a race before the others stop waiting.
// In a long one people come and go, so only pressing Leave counts.
func (r *Room) grace() time.Duration {
	if r.limit > time.Hour {
		return 2 * r.limit
	}
	return awayRace
}

func (r *Room) changed() {
	for c := range r.subs {
		select {
		case c <- struct{}{}:
		default:
		}
	}
}

func (r *Room) find(token string) *Player {
	for _, p := range r.players {
		if token != "" && p.token == token {
			return p
		}
	}
	return nil
}

func (r *Room) add(now time.Time, rawName ...string) *Player {
	p := &Player{token: newID(24), seen: now}
	if len(rawName) > 0 {
		p.name = cleanName(rawName[0])
	}
	if p.name == "" {
		p.name = newName(func(animal string) bool {
			for _, o := range r.players {
				if strings.HasSuffix(o.name, " "+animal) {
					return true
				}
			}
			return false
		})
	}
	r.players = append(r.players, p)
	r.touched = now
	if r.state == "open" && !r.custom && len(r.players) == seats { // Full, so nobody else to wait for
		r.startIn(now, countdown)
	}
	r.changed()
	return p
}

func (r *Room) remove(p *Player) {
	for i, o := range r.players {
		if o == p {
			r.players = append(r.players[:i], r.players[i+1:]...)
			r.changed()
			return
		}
	}
}

func (r *Room) startIn(now time.Time, d time.Duration) {
	if at := now.Add(d); r.starts.IsZero() || at.Before(r.starts) {
		r.starts = at
	}
}

// deal picks the puzzle, unless there is one already.
func (r *Room) deal(packs string) (err error) {
	if r.game.Puzzle == "" {
		r.game, err = pickPuzzle(packs, r.level)
	}
	return err
}

// shape shows which cells start filled in, without saying with what.
func (r *Room) shape() string {
	return strings.Map(func(c rune) rune {
		if c == '.' {
			return c
		}
		return 'x'
	}, r.game.Puzzle)
}

// tick moves the tournament along. It returns false once it can be forgotten.
func (r *Room) tick(now time.Time, packs string) bool {
	switch r.state {
	case "open":
		for _, p := range append([]*Player(nil), r.players...) {
			if p.away(now, awayLobby) {
				r.remove(p)
			}
		}
		if r.starts.IsZero() {
			return len(r.players) > 0 || now.Sub(r.touched) < idleLobby
		}
		if now.Before(r.starts) {
			return true
		}
		if len(r.players) == 0 { // Nobody came
			r.state, r.ends = "over", now
			r.changed()
			return true
		}
		if err := r.deal(packs); err != nil { // Try again shortly instead of losing the lobby
			logf("%s: %v", r.id, err)
			r.starts = now.Add(countdown)
			r.changed()
			return true
		}
		r.state = "racing"
		if r.ends.IsZero() {
			r.ends = now.Add(r.limit)
		}
		r.changed()
	case "racing":
		playing := false
		for _, p := range r.players {
			playing = playing || (p.done.IsZero() && !p.away(now, r.grace()))
		}
		if !playing || now.After(r.ends) {
			r.state, r.ends = "over", now
			r.changed()
		}
	case "over":
		return now.Sub(r.ends) < keepAfter
	}
	return true
}

// play takes a player's whole board. The server decides whether it's right.
func (r *Room) play(p *Player, grid string, now time.Time) bool {
	if r.state != "racing" || p.left || !p.done.IsZero() || now.After(r.ends) || len(grid) != 81 {
		return false
	}
	filled, correct := 0, 0
	for i := range grid {
		c := grid[i]
		if c != '.' && (c < '1' || c > '9') || (r.game.Puzzle[i] != '.' && c != r.game.Puzzle[i]) {
			return false
		}
		if c != '.' && r.game.Puzzle[i] == '.' {
			filled++
			if c == r.game.Solution[i] {
				correct++
			}
		}
	}
	p.filled = filled
	p.correct = correct
	if grid == r.game.Solution {
		p.done = now
	}
	r.changed()
	return true
}

type PlayerView struct {
	Name   string  `json:"name"`
	You    bool    `json:"you,omitempty"`
	Host   bool    `json:"host,omitempty"`
	Filled int     `json:"filled"`
	Secs   float64 `json:"secs,omitempty"` // Set once solved
	Away   bool    `json:"away,omitempty"`
}

type RoomView struct {
	ID      string       `json:"id"`
	Level   string       `json:"level"`
	Custom  bool         `json:"custom"`
	State   string       `json:"state"`
	Now     int64        `json:"now"`
	Mins    int          `json:"mins,omitempty"` // How long it lasts, if it's a custom one
	Starts  int64        `json:"starts,omitempty"`
	Ends    int64        `json:"ends,omitempty"`
	Cells   int          `json:"cells,omitempty"`
	Puzzle  string       `json:"puzzle,omitempty"`
	Players []PlayerView `json:"players"`
}

func ms(t time.Time) int64 {
	if t.IsZero() {
		return 0
	}
	return t.UnixMilli()
}

func (r *Room) view(me *Player, now time.Time) RoomView {
	v := RoomView{ID: r.id, Level: r.level, Custom: r.custom, State: r.state, Now: ms(now), Mins: int(r.limit.Minutes()), Starts: ms(r.starts), Ends: ms(r.ends), Players: []PlayerView{}}
	if r.state != "open" && r.game.Puzzle != "" {
		v.Puzzle = r.game.Puzzle
		v.Cells = strings.Count(r.game.Puzzle, ".")
	}
	type ranked struct {
		pv      PlayerView
		correct int
	}
	list := make([]ranked, 0, len(r.players))
	for i, p := range r.players {
		away := p.left
		if r.state == "open" {
			away = p.away(now, awayLobby)
		} else if r.state == "racing" {
			away = p.away(now, r.grace())
		}
		pv := PlayerView{Name: p.name, You: p == me, Host: r.custom && i == 0, Filled: p.filled, Away: away}
		if !p.done.IsZero() {
			pv.Secs = max(0.1, p.done.Sub(r.starts).Seconds())
		}
		list = append(list, ranked{pv, p.correct})
	}
	if r.state != "open" {
		sort.SliceStable(list, func(a, b int) bool {
			x, y := list[a], list[b]
			if (x.pv.Secs > 0) != (y.pv.Secs > 0) {
				return x.pv.Secs > 0
			}
			if x.pv.Secs > 0 {
				return x.pv.Secs < y.pv.Secs
			}
			if r.state == "over" && x.correct != y.correct {
				return x.correct > y.correct
			}
			return x.pv.Filled > y.pv.Filled
		})
	}
	for _, it := range list {
		v.Players = append(v.Players, it.pv)
	}
	return v
}
