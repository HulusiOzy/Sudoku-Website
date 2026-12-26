// Powerdoku's tournament server. Everything lives in memory: a restart ends what's running.
package main

import (
	"crypto/rand"
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"sort"
	"strings"
	"sync"
	"time"
)

var levels = []string{"easy", "medium", "hard"}

const maxCustom, maxCustomPerIP, maxWatchers = 500, 10, 200

// How long a custom tournament can last, in minutes
const minMins, usualMins, maxMins = 5, 60, 24 * 60

type Server struct {
	sync.Mutex
	rooms map[string]*Room
	packs string
	hour  time.Duration // How often a tournament opens
	open  time.Duration // How long people can join
}

func logf(f string, a ...any) { log.Printf(f, a...) }

func newID(n int) string {
	const abc = "abcdefghjkmnpqrstuvwxyz23456789" // No look-alikes
	b := make([]byte, n)
	rand.Read(b)
	for i := range b {
		b[i] = abc[int(b[i])%len(abc)]
	}
	return string(b)
}

func (s *Server) hourlyID(level string, slot time.Time) string {
	return fmt.Sprintf("%s-%s", level, slot.UTC().Format("20060102-1504"))
}

// tick opens the hourly tournaments and moves every room along.
func (s *Server) tick(now time.Time) {
	s.Lock()
	defer s.Unlock()
	slot := now.Truncate(s.hour)
	if now.Sub(slot) < s.open {
		for _, l := range levels {
			id := s.hourlyID(l, slot)
			if s.rooms[id] == nil {
				s.rooms[id] = &Room{id: id, level: l, state: "open", starts: slot.Add(s.open), ends: slot.Add(s.hour), touched: now, subs: map[chan struct{}]bool{}}
				if err := s.rooms[id].deal(s.packs); err != nil { // It tries again when it starts
					logf("%s: %v", id, err)
				}
				roomOpened(s, s.rooms[id])
			}
		}
	}
	for id, r := range s.rooms {
		if !r.tick(now, s.packs) {
			r.changed()
			delete(s.rooms, id)
		}
	}
}

func reply(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(code)
	json.NewEncoder(w).Encode(v)
}

func fail(w http.ResponseWriter, code int, why string) {
	reply(w, code, map[string]string{"error": why})
}

type body struct {
	Level string `json:"level"`
	Token string `json:"token"`
	Grid  string `json:"grid"`
	Join  bool   `json:"join"`
	Mins  int    `json:"mins"`
	Name  string `json:"name"`
}

func clientIP(r *http.Request) string {
	if ip := r.Header.Get("CF-Connecting-IP"); ip != "" {
		return ip
	}
	ip, _, _ := net.SplitHostPort(r.RemoteAddr)
	return ip
}

func (s *Server) list(w http.ResponseWriter, _ *http.Request) {
	type item struct {
		ID     string `json:"id,omitempty"`
		Level  string `json:"level"`
		Custom bool   `json:"custom,omitempty"`
		State  string `json:"state"`
		People int    `json:"people"`
		Mins   int    `json:"mins,omitempty"`
		Starts int64  `json:"starts,omitempty"`
		Ends   int64  `json:"ends,omitempty"`
		// Shape (x and .) while open so the numbers stay secret; the initial board once racing.
		Board   string       `json:"board,omitempty"`
		Cells   int          `json:"cells,omitempty"`
		Players []PlayerView `json:"players,omitempty"`
	}
	now := time.Now()
	slot := now.Truncate(s.hour)
	s.Lock()
	defer s.Unlock()
	makeItem := func(r *Room) item {
		board := r.shape()
		if r.state == "racing" && r.game.Puzzle != "" {
			board = r.game.Puzzle
		}
		return item{
			ID:      r.id,
			Level:   r.level,
			Custom:  r.custom,
			State:   r.state,
			People:  len(r.players),
			Mins:    int(r.limit.Minutes()),
			Starts:  ms(r.starts),
			Ends:    ms(r.ends),
			Board:   board,
			Cells:   strings.Count(r.game.Puzzle, "."),
			Players: r.view(nil, now).Players,
		}
	}
	out := []item{}
	for _, l := range levels {
		it := item{Level: l, State: "closed"}
		if r := s.rooms[s.hourlyID(l, slot)]; r != nil {
			it = makeItem(r)
		}
		out = append(out, it)
	}
	custom := []item{}
	for _, r := range s.rooms {
		if r.custom && (r.state == "open" || r.state == "racing") && len(r.players) > 0 {
			custom = append(custom, makeItem(r))
		}
	}
	sort.Slice(custom, func(i, j int) bool {
		a, b := custom[i], custom[j]
		if (a.State == "racing") != (b.State == "racing") {
			return a.State == "racing"
		}
		if a.People != b.People {
			return a.People > b.People
		}
		if a.Ends != b.Ends {
			return a.Ends < b.Ends
		}
		return a.ID < b.ID
	})
	if len(custom) > 20 {
		custom = custom[:20]
	}
	reply(w, 200, map[string]any{"now": ms(now), "next": ms(slot.Add(s.hour)), "seats": seats, "hourly": out, "custom": custom})
}

func (s *Server) show(w http.ResponseWriter, r *http.Request) {
	s.Lock()
	defer s.Unlock()
	room := s.rooms[r.PathValue("id")]
	if room == nil {
		fail(w, 404, "This tournament has finished, or the link is wrong.")
		return
	}
	reply(w, 200, room.view(nil, time.Now()))
}

func (s *Server) create(w http.ResponseWriter, r *http.Request, b body) {
	ok := false
	for _, l := range levels {
		ok = ok || l == b.Level
	}
	if !ok {
		fail(w, 400, "Pick a level.")
		return
	}
	if b.Mins == 0 {
		b.Mins = usualMins
	}
	if b.Mins < minMins || b.Mins > maxMins {
		fail(w, 400, "Pick a time from 5 minutes to 24 hours.")
		return
	}
	s.Lock()
	defer s.Unlock()
	ip, all, mine := clientIP(r), 0, 0
	for _, o := range s.rooms {
		if o.custom && o.state != "over" {
			all++
			if o.ip == ip {
				mine++
			}
		}
	}
	if all >= maxCustom || mine >= maxCustomPerIP {
		fail(w, 429, "There are too many open lobbies. Try again later.")
		return
	}
	room := &Room{id: newID(8), level: b.Level, custom: true, state: "open", limit: time.Duration(b.Mins) * time.Minute, touched: time.Now(), ip: ip, subs: map[chan struct{}]bool{}}
	if err := room.deal(s.packs); err != nil { // It tries again when it starts
		logf("%s: %v", room.id, err)
	}
	s.rooms[room.id] = room
	if !b.Join { // Pages from before this was added join separately
		reply(w, 200, map[string]string{"id": room.id})
		return
	}
	now := time.Now()
	p := room.add(now, b.Name)
	reply(w, 200, map[string]any{"id": room.id, "token": p.token, "room": room.view(p, now)})
}

func (s *Server) join(w http.ResponseWriter, r *http.Request, b body) {
	s.Lock()
	defer s.Unlock()
	room := s.rooms[r.PathValue("id")]
	now := time.Now()
	switch {
	case room == nil:
		fail(w, 404, "This tournament has finished, or the link is wrong.")
	case room.find(b.Token) != nil:
		p := room.find(b.Token)
		p.seen, p.left = now, false
		if name := cleanName(b.Name); name != "" {
			p.name = name
		}
		room.changed()
		reply(w, 200, map[string]any{"token": p.token, "room": room.view(p, now)})
	case room.state == "over" || (room.state == "racing" && !room.ends.IsZero() && now.After(room.ends)):
		fail(w, 409, "This tournament has finished.")
	case len(room.players) >= seats:
		fail(w, 409, "This tournament is full.")
	default:
		p := room.add(now, b.Name)
		reply(w, 200, map[string]any{"token": p.token, "room": room.view(p, now)})
	}
}

func (s *Server) act(do func(*Room, *Player, body) bool) func(http.ResponseWriter, *http.Request, body) {
	return func(w http.ResponseWriter, r *http.Request, b body) {
		s.Lock()
		defer s.Unlock()
		room := s.rooms[r.PathValue("id")]
		if room == nil || room.find(b.Token) == nil {
			fail(w, 404, "You're not in this tournament.")
			return
		}
		if !do(room, room.find(b.Token), b) {
			fail(w, 409, "That didn't work.")
			return
		}
		reply(w, 200, map[string]bool{"ok": true})
	}
}

// events streams the room to one page, a few times a second at most.
// Without a token, it streams a read-only view for spectators.
func (s *Server) events(w http.ResponseWriter, r *http.Request) {
	s.Lock()
	room := s.rooms[r.PathValue("id")]
	token := r.URL.Query().Get("token")
	var me *Player
	if room != nil && token != "" {
		me = room.find(token)
	}
	if room == nil || (token != "" && me == nil) {
		s.Unlock()
		fail(w, 404, "You're not in this tournament.")
		return
	}
	if me == nil && len(room.subs) >= maxWatchers {
		s.Unlock()
		fail(w, 503, "Too many people are watching this tournament.")
		return
	}
	news := make(chan struct{}, 1)
	news <- struct{}{}
	room.subs[news] = true
	if me != nil {
		me.conns++
	}
	s.Unlock()
	defer func() {
		s.Lock()
		delete(room.subs, news)
		if me != nil {
			me.conns--
			me.seen = time.Now()
		}
		s.Unlock()
	}()

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Accel-Buffering", "no") // Tells nginx to pass it straight on
	out := http.NewResponseController(w)
	beat := time.NewTicker(15 * time.Second)
	defer beat.Stop()
	for {
		select {
		case <-r.Context().Done():
			return
		case <-beat.C: // Keeps the connection open, and shows who's gone quiet
		case <-news:
		}
		s.Lock()
		gone := s.rooms[room.id] != room || (me != nil && room.find(me.token) == nil)
		data, _ := json.Marshal(room.view(me, time.Now()))
		s.Unlock()
		out.SetWriteDeadline(time.Now().Add(10 * time.Second))
		if _, err := fmt.Fprintf(w, "data: %s\n\n", data); err != nil || out.Flush() != nil || gone {
			return
		}
		time.Sleep(200 * time.Millisecond)
	}
}

func post(h func(http.ResponseWriter, *http.Request, body)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var b body
		// Only our own pages can send JSON here, which stops other sites posting for you
		if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") ||
			json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&b) != nil {
			fail(w, 400, "Bad request.")
			return
		}
		h(w, r, b)
	}
}

func (s *Server) routes() http.Handler {
	m := http.NewServeMux()
	m.HandleFunc("GET /api/tournaments", s.list)
	m.HandleFunc("POST /api/tournaments", post(s.create))
	m.HandleFunc("GET /api/tournaments/{id}", s.show)
	m.HandleFunc("GET /api/tournaments/{id}/events", s.events)
	m.HandleFunc("POST /api/tournaments/{id}/join", post(s.join))
	m.HandleFunc("POST /api/tournaments/{id}/leave", post(s.act(func(r *Room, p *Player, _ body) bool {
		if r.state == "open" {
			r.remove(p)
		} else {
			p.left = true
			r.changed()
		}
		return true
	})))
	m.HandleFunc("POST /api/tournaments/{id}/start", post(s.act(func(r *Room, p *Player, _ body) bool {
		if !r.custom || r.state != "open" || r.players[0] != p {
			return false
		}
		r.startIn(time.Now(), countdown)
		r.changed()
		return true
	})))
	m.HandleFunc("POST /api/tournaments/{id}/board", post(s.act(func(r *Room, p *Player, b body) bool {
		return r.play(p, b.Grid, time.Now())
	})))
	return m
}

func main() {
	s := &Server{rooms: map[string]*Room{}}
	addr := flag.String("addr", "127.0.0.1:3001", "where to listen")
	flag.StringVar(&s.packs, "packs", "dist/packs", "folder with levels.json")
	flag.DurationVar(&s.hour, "every", time.Hour, "how often a tournament opens")
	flag.DurationVar(&s.open, "open", 15*time.Minute, "how long people can join")
	devFlags()
	flag.Parse()
	go func() {
		for now := range time.Tick(250 * time.Millisecond) {
			s.tick(now)
		}
	}()
	logf("listening on %s", *addr)
	srv := &http.Server{Addr: *addr, Handler: s.routes(), ReadHeaderTimeout: 10 * time.Second}
	log.Fatal(srv.ListenAndServe())
}
