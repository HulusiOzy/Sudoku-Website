package main

import (
	"encoding/json"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"
)

const sol = "123456789456789123789123456214365897365897214897214365531642978642978531978531642"

func setup(t *testing.T) (*Server, time.Time) {
	dir := t.TempDir()
	puz := "." + sol[1:40] + ".." + sol[42:]
	one := `[{"puzzle":"` + puz + `","solution":"` + sol + `"}]`
	os.WriteFile(dir+"/levels.json", []byte(`{"easy":`+one+`,"medium":`+one+`,"hard":`+one+`}`), 0o644)
	return &Server{rooms: map[string]*Room{}, packs: dir, hour: time.Hour, open: 15 * time.Minute}, time.Date(2026, 12, 24, 18, 0, 0, 0, time.UTC)
}

func TestHourly(t *testing.T) {
	s, at := setup(t)
	s.tick(at)
	if len(s.rooms) != 3 {
		t.Fatal("want one per level, got", len(s.rooms))
	}
	r := s.rooms[s.hourlyID("medium", at)]
	a, b := r.add(at), r.add(at)
	a.conns, b.conns = 1, 1
	s.tick(at.Add(14*time.Minute + 59*time.Second))
	if r.state != "open" || r.view(a, at).Puzzle != "" {
		t.Fatal("should still be open, with no puzzle shown")
	}
	s.tick(at.Add(15 * time.Minute))
	if r.state != "racing" || len(r.view(a, at).Puzzle) != 81 {
		t.Fatal("should have started")
	}
	if s.rooms[s.hourlyID("easy", at)].state != "over" {
		t.Fatal("an empty one should not run")
	}
	now := at.Add(16 * time.Minute)
	if r.play(a, strings.Repeat("1", 81), now) {
		t.Fatal("changed the given numbers")
	}
	wrong := []byte(r.game.Solution)
	i := strings.IndexByte(r.game.Puzzle, '.')
	wrong[i] = '1' + (wrong[i]-'0')%9
	if !r.play(a, string(wrong), now) || !a.done.IsZero() {
		t.Fatal("a full but wrong board must not win")
	}
	r.play(b, r.game.Solution, now)
	if v := r.view(a, now); v.Players[0].Name != b.name || v.Players[0].Secs != 60 {
		t.Fatal("b should lead with 60s", v.Players)
	}
	s.tick(now)
	if r.state != "racing" {
		t.Fatal("a is still playing")
	}
	s.tick(at.Add(time.Hour + time.Second))
	if r.state != "over" || s.rooms[s.hourlyID("medium", at.Add(time.Hour))] == nil {
		t.Fatal("should be over, with the next one open")
	}
}

func TestFullStartsEarlyAndNames(t *testing.T) {
	s, at := setup(t)
	s.tick(at)
	r := s.rooms[s.hourlyID("hard", at)]
	seen := map[string]bool{}
	for range seats {
		p := r.add(at)
		p.conns = 1
		seen[strings.Fields(p.name)[1]] = true
	}
	if len(seen) != seats || r.starts != at.Add(countdown) {
		t.Fatal("want 8 different animals and an early start", len(seen), r.starts)
	}
}

func TestCustomLobby(t *testing.T) {
	s, at := setup(t)
	r := &Room{id: "x", level: "easy", custom: true, state: "open", limit: time.Hour, touched: at, subs: map[chan struct{}]bool{}}
	s.rooms["x"] = r
	host, other := r.add(at), r.add(at)
	other.conns = 1
	s.tick(at.Add(10 * time.Minute))
	if len(r.players) != 1 || !r.view(other, at).Players[0].Host || r.state != "open" {
		t.Fatal("the host left, so the other person should host", host.name)
	}
	r.startIn(at.Add(11*time.Minute), countdown)
	s.tick(at.Add(12 * time.Minute))
	if r.state != "racing" {
		t.Fatal("should have started")
	}
	other.left = true
	s.tick(at.Add(13 * time.Minute))
	if r.state != "over" {
		t.Fatal("everyone left")
	}
	s.tick(at.Add(29 * time.Minute))
	if s.rooms["x"] != nil {
		t.Fatal("should be forgotten")
	}
}

func TestOverPreservesScoresAndRanksCorrect(t *testing.T) {
	s, at := setup(t)
	s.tick(at)
	r := s.rooms[s.hourlyID("medium", at)]
	a, b := r.add(at), r.add(at)
	a.conns, b.conns = 1, 1
	s.tick(at.Add(15 * time.Minute))
	now := at.Add(16 * time.Minute)

	// a fills all 3 empty cells with wrong digits; b fills 2 empty cells correctly.
	wrongAll := []byte(r.game.Puzzle)
	twoRight := []byte(r.game.Puzzle)
	doneRight := 0
	for i := range wrongAll {
		if wrongAll[i] == '.' {
			wrongAll[i] = '1' + (r.game.Solution[i]-'0')%9
			if doneRight < 2 {
				twoRight[i] = r.game.Solution[i]
				doneRight++
			}
		}
	}
	if !r.play(a, string(wrongAll), now) || !r.play(b, string(twoRight), now) {
		t.Fatal("expected valid submissions")
	}
	// Race ends at the hour; both close tabs shortly after.
	s.tick(at.Add(time.Hour + time.Second))
	a.conns, b.conns = 0, 0
	a.seen, b.seen = at.Add(time.Hour+time.Second), at.Add(time.Hour+time.Second)
	later := at.Add(time.Hour + 5*time.Minute)
	v := r.view(b, later)
	if v.Players[0].Name != b.name {
		t.Fatalf("player with 2 correct should beat player with 3 wrong, got %+v", v.Players)
	}
	if v.Players[0].Away || v.Players[1].Away {
		t.Fatalf("closing tab after race ends must not mark players away: %+v", v.Players)
	}
}

func TestCreateSeatsYou(t *testing.T) {
	s, _ := setup(t)
	for _, c := range []struct {
		body  string
		seats int
	}{{`{"level":"easy","join":true}`, 1}, {`{"level":"easy"}`, 0}} {
		r := httptest.NewRequest("POST", "/api/tournaments", strings.NewReader(c.body))
		r.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		s.routes().ServeHTTP(w, r)
		var got struct{ ID, Token string }
		if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil || s.rooms[got.ID] == nil {
			t.Fatalf("%s: no room: %s", c.body, w.Body)
		}
		room := s.rooms[got.ID]
		if len(room.players) != c.seats || (room.find(got.Token) != nil) != (c.seats == 1) {
			t.Fatalf("%s: %d seated, token %q", c.body, len(room.players), got.Token)
		}
	}
}

func TestListShowsShapeNotNumbers(t *testing.T) {
	s, now := setup(t)
	s.tick(now)
	r := s.rooms[s.hourlyID("easy", now)]
	if r.game.Puzzle == "" || len(r.shape()) != 81 || strings.Trim(r.shape(), "x.") != "" {
		t.Fatalf("bad shape %q", r.shape())
	}
	p := r.add(now)
	p.conns = 1
	if v := r.view(p, now); v.Puzzle != "" {
		t.Fatal("puzzle sent before the start")
	}
	before := r.game
	s.tick(now.Add(s.open))
	if r.state != "racing" || r.game != before {
		t.Fatal("the board changed at the start")
	}
}

func TestCustomTimes(t *testing.T) {
	s, _ := setup(t)
	for _, c := range []struct {
		mins string
		code int
		want time.Duration
	}{{"", 200, time.Hour}, {`,"mins":5`, 200, 5 * time.Minute}, {`,"mins":1440`, 200, 24 * time.Hour},
		{`,"mins":4`, 400, 0}, {`,"mins":1441`, 400, 0}, {`,"mins":-60`, 400, 0}, {`,"mins":"x"`, 400, 0}} {
		r := httptest.NewRequest("POST", "/api/tournaments", strings.NewReader(`{"level":"easy","join":true`+c.mins+`}`))
		r.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		s.routes().ServeHTTP(w, r)
		var got struct{ ID string }
		json.Unmarshal(w.Body.Bytes(), &got)
		if w.Code != c.code || (c.code == 200 && s.rooms[got.ID].limit != c.want) {
			t.Fatalf("%q: %d %s", c.mins, w.Code, w.Body)
		}
	}
}

// Closing the page ends a short race for you, but not a long one.
func TestLongRaceWaits(t *testing.T) {
	_, now := setup(t)
	for _, c := range []struct {
		limit time.Duration
		want  string
	}{{time.Hour, "over"}, {24 * time.Hour, "racing"}} {
		r := &Room{custom: true, level: "easy", state: "racing", limit: c.limit, starts: now, ends: now.Add(c.limit), game: Puzzle{sol, sol}, subs: map[chan struct{}]bool{}}
		p := r.add(now)
		r.tick(now.Add(50*time.Minute), "")
		if r.state != c.want {
			t.Fatalf("%v: %s, want %s", c.limit, r.state, c.want)
		}
		if c.want == "racing" {
			if r.tick(now.Add(c.limit+time.Second), ""); r.state != "over" {
				t.Fatal("didn't end on time")
			}
			r.state, p.left = "racing", true
			if r.tick(now.Add(time.Minute), ""); r.state != "over" {
				t.Fatal("didn't end when everyone left")
			}
		}
	}
}

func TestLateJoinAndCustomListing(t *testing.T) {
	s, now := setup(t)
	// Create a custom room with one seated player.
	req := httptest.NewRequest("POST", "/api/tournaments", strings.NewReader(`{"level":"medium","mins":30,"join":true}`))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	s.routes().ServeHTTP(w, req)
	if w.Code != 200 {
		t.Fatalf("create failed: %d %s", w.Code, w.Body)
	}
	var created struct{ ID, Token string }
	json.Unmarshal(w.Body.Bytes(), &created)
	room := s.rooms[created.ID]
	room.players[0].conns = 1

	// While open, custom listing includes it with shape (no digits).
	lw := httptest.NewRecorder()
	s.routes().ServeHTTP(lw, httptest.NewRequest("GET", "/api/tournaments", nil))
	var listed struct {
		Custom []struct {
			ID, Level, State, Board string
			Custom                  bool
			People, Mins, Cells     int
			Ends                    int64
			Players                 []PlayerView
		}
	}
	json.Unmarshal(lw.Body.Bytes(), &listed)
	if len(listed.Custom) != 1 || listed.Custom[0].ID != created.ID || !listed.Custom[0].Custom || listed.Custom[0].Mins != 30 {
		t.Fatalf("expected open custom room in list, got %+v", listed.Custom)
	}
	if strings.Trim(listed.Custom[0].Board, "x.") != "" {
		t.Fatalf("open custom room leaked numbers: %q", listed.Custom[0].Board)
	}

	// Start the room so it is racing.
	room.starts = now
	room.ends = time.Now().Add(30 * time.Minute)
	room.state = "racing"

	// While racing, custom listing exposes the actual initial board and ends timestamp.
	lw = httptest.NewRecorder()
	s.routes().ServeHTTP(lw, httptest.NewRequest("GET", "/api/tournaments", nil))
	listed.Custom = nil
	json.Unmarshal(lw.Body.Bytes(), &listed)
	if len(listed.Custom) != 1 || listed.Custom[0].Board != room.game.Puzzle || listed.Custom[0].Ends == 0 {
		t.Fatalf("expected racing custom room with initial board and ends, got %+v", listed.Custom)
	}

	// A second player joins late while racing.
	jreq := httptest.NewRequest("POST", "/api/tournaments/"+created.ID+"/join", strings.NewReader(`{}`))
	jreq.Header.Set("Content-Type", "application/json")
	jw := httptest.NewRecorder()
	s.routes().ServeHTTP(jw, jreq)
	if jw.Code != 200 {
		t.Fatalf("late join failed: %d %s", jw.Code, jw.Body)
	}
	var joined struct {
		Token string
		Room  RoomView
	}
	json.Unmarshal(jw.Body.Bytes(), &joined)
	if joined.Token == "" || joined.Room.Puzzle != room.game.Puzzle || len(joined.Room.Players) != 2 {
		t.Fatalf("bad late join reply: %+v", joined)
	}

	// Spectator GET /api/tournaments/{id} returns initial board and players.
	sw := httptest.NewRecorder()
	s.routes().ServeHTTP(sw, httptest.NewRequest("GET", "/api/tournaments/"+created.ID, nil))
	if sw.Code != 200 {
		t.Fatalf("show failed: %d %s", sw.Code, sw.Body)
	}
	var shown RoomView
	json.Unmarshal(sw.Body.Bytes(), &shown)
	if shown.Puzzle != room.game.Puzzle || len(shown.Players) != 2 {
		t.Fatalf("bad show reply: %+v", shown)
	}

	// Once over, new joins are rejected.
	room.state = "over"
	jreq2 := httptest.NewRequest("POST", "/api/tournaments/"+created.ID+"/join", strings.NewReader(`{}`))
	jreq2.Header.Set("Content-Type", "application/json")
	jw2 := httptest.NewRecorder()
	s.routes().ServeHTTP(jw2, jreq2)
	if jw2.Code != 409 {
		t.Fatalf("expected 409 for finished room, got %d", jw2.Code)
	}
}
