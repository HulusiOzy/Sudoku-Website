const COLOURS = ['#0a4ea3', '#3d8bff', '#e5341a', '#ffb400', '#3ba34a', '#9b4fd0', '#ff6fa8']
const GRAVITY = 620

/** Square bits of confetti that fly in from both sides towards the board. `big` is for a solved puzzle. */
export function burst(board: Element, big = false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const r = board.getBoundingClientRect(), canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')
  if (!ctx) return
  canvas.width = innerWidth; canvas.height = innerHeight
  canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:10'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.append(canvas)
  const rand = (a: number, b: number) => a + Math.random() * (b - a)
  const away = big ? 260 : 170, pops = big ? 4 : 2, each = big ? 34 : 13
  const bits = [1, -1].flatMap((dir) => Array.from({ length: pops }, (_, pop) => {
    // Each pop starts off to the side, a moment after the last, and shoots inwards
    const x = dir > 0 ? Math.max(-8, r.left - away) : Math.min(innerWidth + 8, r.right + away)
    const y = r.top + r.height * rand(0.35, big ? 0.9 : 0.75)
    const reach = Math.abs((dir > 0 ? r.left : r.right) - x) + r.width * (big ? 0.35 : 0.12)
    return Array.from({ length: each }, () => ({
      x, y, vx: dir * reach * rand(0.5, 1.7), vy: -rand(180, big ? 620 : 430), size: Math.random() < 0.35 ? 8 : 5,
      sway: rand(4, 14), beat: rand(8, 18), wait: pop * (big ? 0.22 : 0.11), life: rand(0.7, big ? 1.7 : 1.15),
      colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
    }))
  }).flat())
  const life = Math.max(...bits.map((b) => b.wait + b.life))
  let began = 0
  const draw = (now: number) => {
    began ||= now
    const t = (now - began) / 1000
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const b of bits) {
      const at = t - b.wait
      if (at < 0 || at > b.life) continue
      // Slows down sideways as it goes, like paper in air
      const x = b.x + b.vx * (1 - Math.exp(-2.4 * at)) / 1.6 + Math.sin(at * b.beat) * b.sway * at
      const y = b.y + b.vy * at + (GRAVITY / 2) * at * at
      // Turning over: it flips between a square and a thin strip. Kept to a coarse grid so it moves like pixels
      const flat = Math.sin(at * b.beat * 1.3) > 0.55
      ctx.fillStyle = b.colour
      if (b.life - at > 0.25 || Math.floor(at * 24) % 2) ctx.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, b.size, flat ? 2 : b.size)
    }
    if (t < life) requestAnimationFrame(draw)
    else canvas.remove()
  }
  requestAnimationFrame(draw)
}
