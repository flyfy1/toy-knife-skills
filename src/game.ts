// Knife Skills / 刀工: a vegetable on a bamboo board and a cleaver. The knife follows the finger at half speed;
// every chop cuts a slice whose thickness is the distance moved (1 px = 1 mm), and the slice falls over onto the last.
import { type View, bakeBackground, bakeBoard, drawGarlic, drawMark } from './backdrop'
import { BOARD, CY, DESIGN_H, DESIGN_W, type Sprite, type V3, YB, clamp, makeCanvas } from './geom'
import { type KnifeDraw, bakeBlade, drawBlade, drawHandle, drawKnifeShadow, leftmostX } from './knife'
import { drawFace, drawSlab, sectionEnds, shadowScale, type SlabGeo } from './slab'
import { type VegDef, type VegId, bakeBody, carrot, cucumber } from './veg'
import { setupCanvas, runLoop } from './engine/juice'

const Q = new URLSearchParams(location.search)
const SHOT = Q.get('shot')

// ?seed=<n> makes every random choice repeatable (dev, and the gate stills)
if (Q.has('seed') && (import.meta.env.DEV || SHOT)) {
  let a = Number(Q.get('seed')) >>> 0 || 1
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)
const DEG = Math.PI / 180

const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** Canvas 2D filters (not in every Safari): feature-detected by setting one and reading it back. */
const CAN_FILTER = (() => {
  try {
    const x = document.createElement('canvas').getContext('2d')!
    x.filter = 'blur(1px)'
    return x.filter === 'blur(1px)'
  } catch {
    return false
  }
})()

/** Knife timing (ms). */
const T_DOWN = 45
const T_HOLD = 30
const T_UP = 90
const MIN_GAP = 1000 / 14
const HOVER = 40 // px above the vegetable
const STUB = 18 // mm the knife will not cut
const BAKE_AFTER = 12 // chops

type PState = 'fall' | 'slide' | 'rest' | 'stuck'

interface Piece {
  veg: VegDef
  t: number
  r: number
  /** height of the slab's cross-section in the board plane (2r, or r for a half) */
  h0: number
  pivot: number
  pivotT: number
  a: number
  av: number
  target: number
  shove: number
  state: PState
  bounced: boolean
  thin: boolean
  chunk: boolean
  slideTo: number
  lift: number
  dx: number
  hop: number
  restChop: number
  wet: number
}

export interface GameHooks {
  onCount(veg: number, slices: number): void
  onReady(): void
}

export interface GameApi {
  dispose(): void
}

type Loader = () => Promise<{ scallion: () => VegDef; onion: () => VegDef }>

export function startGame(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement, hooks: GameHooks, loadMore: Loader): GameApi {
  const view: View = { s: 1, ox: 0, oy: 0, w: 0, h: 0, dpr: 1 }
  let bg: HTMLCanvasElement | null = null
  let board: Sprite | null = null
  let blade: HTMLCanvasElement | null = null
  let body: Sprite | null = null
  let bakeLayer: HTMLCanvasElement | null = null
  const LAYER = { x: -40, y: BOARD.y0 - 40, w: 420, h: BOARD.y1 - BOARD.y0 + 80 }
  let R = 2

  // ---------- state ----------
  let veg: VegDef = cucumber()
  let vegNo = 1
  let face = veg.x1
  let count = 0
  let chops = 0
  const pieces: Piece[] = []
  const baked: Piece[] = []
  let bakedShift = 0
  let bakedShiftT = 0
  const bakedShiftTAt = new Map<Piece, number>()
  const marks: { x: number; a: number; yaw: number }[] = []
  let jolt = 0
  let lastT = 5
  let lastChopX = NaN
  let lastChopAt = -1e9
  let more: Awaited<ReturnType<Loader>> | null = null
  let blur = 0 // onion, 0..1 (3 px)
  let restWalk = 34
  let tears: { x: number; y: number; v: number; r: number; trail: number }[] = []

  const { stage, dispose: disposeCanvas } = setupCanvas(canvas, (s) => {
    view.w = s.w
    view.h = s.h
    view.dpr = s.dpr
    if (s.w > s.h * 1.1) {
      // desktop: frame the board, centred, bigger
      view.s = Math.min(s.w / (DESIGN_W + 60), s.h / 470)
      view.ox = (s.w - DESIGN_W * view.s) / 2
      view.oy = s.h / 2 - 245 * view.s
    } else {
      view.s = Math.min(s.w / DESIGN_W, s.h / DESIGN_H)
      view.ox = (s.w - DESIGN_W * view.s) / 2
      view.oy = (s.h - DESIGN_H * view.s) / 2
    }
    R = view.s * view.dpr
    shadowScale.k = R
    bg = bakeBackground(view)
    board = bakeBoard(R)
    if (veg) body = bakeBody(veg, R)
    overlay.width = canvas.width
    overlay.height = canvas.height
    overlay.style.width = s.w + 'px'
    overlay.style.height = s.h + 'px'
    rebakeLayer()
  })
  body = bakeBody(veg, R)
  blade = bakeBlade(document.documentElement.lang.startsWith('zh') || navigator.language.startsWith('zh') ? 'zh' : 'en')

  const stubX = () => veg.x0 + STUB
  /** Near the left end the whole knife turns (just as much as needed, judged at the hover height) so the blade
   *  and the handle stay on screen. */
  let yawMemo = { x: NaN, yaw: 0 }
  const knifeYaw = () => {
    if (knife.x === yawMemo.x) return yawMemo.yaw
    const left = -view.ox / view.s + 3
    let yaw = 0
    const k: KnifeDraw = { x: knife.x, e: 110, flat: 0, yaw: 0, juice: veg.juice, near: 0 }
    while (yaw > -0.6 && leftmostX(k) < left) {
      yaw -= 0.01
      k.yaw = yaw
    }
    yawMemo = { x: knife.x, yaw }
    return yaw
  }
  const hoverE = () => {
    let top = 0
    for (let x = veg.x0; x <= veg.x1; x += 2) top = Math.max(top, CY * veg.axisH(x) + veg.r(x))
    return (top + HOVER) / CY
  }

  const knife = {
    x: veg.x1 - 14,
    e: hoverE(),
    phase: 'idle' as 'idle' | 'down' | 'hold' | 'up',
    t0: 0,
    from: 0,
    flat: 0,
  }

  function rebakeLayer() {
    bakeLayer = makeCanvas(LAYER.w * R, LAYER.h * R)
    const c = bakeLayer.getContext('2d')!
    for (const p of baked) bakeInto(c, p)
  }
  function bakeInto(c: CanvasRenderingContext2D, p: Piece) {
    c.setTransform(R, 0, 0, R, -LAYER.x * R, -LAYER.y * R)
    const save = p.pivot
    p.pivot = p.pivotT - (bakedShiftTAt.get(p) ?? bakedShiftT)
    const keepHop = p.hop
    p.hop = 0
    drawPiece(c, p, 1)
    p.pivot = save
    p.hop = keepHop
  }

  // ---------- geometry of a posed piece ----------
  function corners(p: Piece, pivot: number, a: number): [number, number][] {
    const ca = Math.cos(a)
    const sa = Math.sin(a)
    const L: [number, number][] = [
      [-p.t, 0],
      [0, 0],
      [0, p.h0],
      [-p.t, p.h0],
    ]
    return L.map(([x, y]) => [pivot + x * ca + y * sa, -x * sa + y * ca])
  }
  function geo(p: Piece): SlabGeo {
    const ca = Math.cos(p.a)
    const sa = Math.sin(p.a)
    const fy = p.veg.half ? 0 : p.r
    const bx = -p.t * ca + fy * sa
    const by = p.t * sa + fy * ca
    const c0: V3 = [p.pivot + p.dx + bx, by + p.lift + p.hop, 0]
    return { c0, a: [ca, -sa, 0], u: [sa, ca, 0], t: p.t, r: p.r, half: p.veg.half }
  }

  /** The most recent piece already on the board (not on the blade). */
  const prevOf = (p: Piece) => {
    const at = pieces.indexOf(p)
    for (let i = (at < 0 ? pieces.length : at) - 1; i >= 0; i--) if (pieces[i].state !== 'stuck') return pieces[i]
    return baked.length ? baked[baked.length - 1] : null
  }

  /** Where p will come to rest: lean on the previous piece at its rest angle (shoving the row), or fall further. */
  function settle(p: Piece) {
    const q = prevOf(p)
    p.shove = 0
    p.slideTo = p.pivot
    if (!q) {
      p.target = 90 * DEG
    } else {
      const qc = corners(q, q.pivotT, q.target)
      const gm = (a: number) => {
        const ta = Math.tan(a)
        let m = Infinity
        for (const [x, y] of qc) m = Math.min(m, x - Math.max(0, y) * ta)
        return m
      }
      // rest angles wander smoothly (34 +- 6): a slice leaning much more than the last would sit on its top
      // corner and push the row far; leaning a little less opens a gap that shows the faces
      restWalk = clamp(restWalk + (34 - restWalk) * 0.2 + rand(-1.7, 1.1), 28, 40)
      const rest = restWalk * DEG
      if (gm(89 * DEG) >= p.pivot) p.target = 90 * DEG
      else if (p.chunk) {
        // a chunk does not lean: with no room to lie down it stays standing (the row makes room when it lands)
        p.target = 0
      } else if (gm(rest) >= p.pivot) {
        // there is room: it falls further, until it meets the piece before
        let lo = rest
        let hi = 89 * DEG
        for (let i = 0; i < 22; i++) {
          const m = (lo + hi) / 2
          if (gm(m) >= p.pivot) lo = m
          else hi = m
        }
        p.target = lo
      } else {
        p.target = rest
        p.shove = p.pivot - gm(rest)
      }
    }
    if (p.chunk && p.target >= 89 * DEG) {
      // a chunk lies down and rolls on a little, stopping short of the board's edge or at the next piece
      let room = BOARD.x1 - 8 - p.h0 - p.pivot
      if (q) for (const [x, y] of corners(q, q.pivotT, q.target)) if (y < p.t + 1) room = Math.min(room, x - p.pivot - p.h0 - 1)
      p.slideTo = p.pivot + clamp(rand(10, 24), 0, Math.max(0, room))
    }
  }

  /** Horizontal extent of a convex quad at height y, or null. */
  function spanX(q: [number, number][], y: number): [number, number] | null {
    let lo = Infinity
    let hi = -Infinity
    for (let i = 0; i < q.length; i++) {
      const [x0, y0] = q[i]
      const [x1, y1] = q[(i + 1) % q.length]
      if ((y < Math.min(y0, y1)) || (y > Math.max(y0, y1))) continue
      const x = Math.abs(y1 - y0) < 1e-6 ? (y === y0 ? Math.min(x0, x1) : x0) : x0 + ((y - y0) / (y1 - y0)) * (x1 - x0)
      const xb = Math.abs(y1 - y0) < 1e-6 ? Math.max(x0, x1) : x
      lo = Math.min(lo, x, xb)
      hi = Math.max(hi, x, xb)
    }
    return lo <= hi ? [lo, hi] : null
  }
  /** How far `older` must move right to stop overlapping `newer` (0 if they are apart). */
  function overlap(newer: [number, number][], older: [number, number][]) {
    let ov = 0
    const ys: number[] = []
    for (const [, y] of newer) ys.push(y + 0.01, y - 0.01)
    for (const [, y] of older) ys.push(y + 0.01, y - 0.01)
    for (const y of ys) {
      const a = spanX(newer, y)
      const b = spanX(older, y)
      if (a && b && a[1] > b[0] && b[1] > a[0]) ov = Math.max(ov, a[1] - b[0])
    }
    return ov
  }

  /** A piece has landed: shove the row to the right, as far as the pieces actually touch. */
  function land(p: Piece) {
    p.shove = 0
    let newer = corners(p, p.pivotT, p.target)
    const i = pieces.indexOf(p)
    let move = 0
    let j = i - 1
    for (; j >= 0; j--) {
      const q = pieces[j]
      if (q.state === 'stuck') continue
      move = overlap(newer, corners(q, q.pivotT, q.state === 'fall' ? q.target : q.a))
      if (move <= 0.01) break
      q.pivotT += move
      q.slideTo += move
      newer = corners(q, q.pivotT, q.state === 'fall' ? q.target : q.a)
    }
    if (j < 0 && baked.length) {
      const b = baked[baked.length - 1]
      const bp = b.pivotT - bakedShiftTAt.get(b)! + bakedShiftT
      const m = overlap(newer, corners(b, bp, b.a))
      if (m > 0.01) bakedShiftT += m
    }
  }

  // ---------- the chop ----------
  function newPiece(t: number, x: number): Piece {
    const r = veg.r(x + t / 2) || veg.r(x)
    return {
      veg,
      t,
      r,
      h0: veg.half ? r : 2 * r,
      pivot: face,
      pivotT: face,
      a: 0,
      av: 0.5,
      target: 90 * DEG,
      shove: 0,
      state: 'fall',
      bounced: false,
      thin: t <= 2,
      chunk: t >= 25,
      slideTo: face,
      lift: 0,
      dx: 0,
      hop: 0,
      restChop: 0,
      wet: 1,
    }
  }

  /** The blade reaches the board at the knife's x: cut. `stick` forces (true) or forbids (false) a thin slice sticking. */
  function cut(stick?: boolean) {
    const x = Math.round(clamp(knife.x, stubX(), face - 1) * 4) / 4
    if (face - 1 < stubX()) return
    // a slice stuck to the blade is pushed off by this chop
    for (const p of pieces)
      if (p.state === 'stuck') {
        p.state = 'fall'
        p.dx = p.pivot + p.dx - face - p.t
        p.pivot = p.pivotT = face + p.t
        settle(p)
      }
    const t = face - x
    const p = newPiece(t, x)
    face = x
    p.pivot = p.pivotT = x + t
    settle(p)
    if (p.thin && (stick ?? Math.random() < 1 / 3)) {
      p.state = 'stuck'
      p.av = 0
    }
    pieces.push(p)
    count++
    chops++
    lastT = t
    lastChopX = x
    marks.push({ x, a: 1, yaw: knifeYaw() })
    if (marks.length > 60) marks.shift()
    jolt = 1
    for (const q of pieces) if (q.state === 'rest') q.hop = 1
    hooks.onCount(vegNo, count)
  }

  // ---------- update ----------
  function stepPieces(dt: number) {
    for (const p of pieces) {
      if (p.state === 'stuck') {
        p.pivot = knife.x + p.t
        p.pivotT = p.pivot
        p.lift = knife.e
        continue
      }
      p.lift *= Math.exp(-dt / 0.05)
      p.dx *= Math.exp(-dt / 0.04)
      p.hop = Math.max(0, p.hop - dt / 0.09)
      p.wet = Math.max(0, p.wet - dt)
      p.pivot += (p.pivotT - p.pivot) * Math.min(1, dt / 0.02)
      if (p.state === 'fall') {
        const k = p.thin ? 0.7 : 1
        const n = 4
        const h = (dt * k) / n
        for (let i = 0; i < n; i++) {
          p.av += (38 * Math.sin(p.a + 0.08) - 3.2 * p.av) * h
          p.a += p.av * h
          if (p.a >= p.target) {
            p.a = p.target
            if (!p.bounced) {
              p.bounced = true
              p.av = -0.25 * p.av
              land(p)
            } else {
              p.av = 0
              p.state = p.chunk && p.slideTo > p.pivotT + 0.5 ? 'slide' : 'rest'
              p.restChop = chops
              break
            }
          }
        }
      } else if (p.state === 'slide') {
        const d = p.slideTo - p.pivotT
        const step = Math.min(d, dt * (40 + d * 6))
        p.pivotT += step
        p.pivot = p.pivotT
        if (d - step < 0.2) {
          p.state = 'rest'
          p.restChop = chops
        }
      }
    }
    // bake slices frozen for more than 12 chops, oldest first
    while (pieces.length && pieces[0].state === 'rest' && chops - pieces[0].restChop > BAKE_AFTER && Math.abs(pieces[0].pivotT - pieces[0].pivot) < 0.05) {
      const p = pieces.shift()!
      baked.push(p)
      bakedShiftTAt.set(p, bakedShiftT)
      if (bakeLayer) bakeInto(bakeLayer.getContext('2d')!, p)
    }
    bakedShift += (bakedShiftT - bakedShift) * Math.min(1, dt / 0.02)
  }

  function stepKnife(now: number) {
    const top = hoverE()
    const el = now - knife.t0
    if (knife.phase === 'down') {
      const u = Math.min(1, el / T_DOWN)
      knife.e = knife.from * (1 - u * u)
      if (u >= 1) {
        knife.phase = 'hold'
        knife.t0 = now
        knife.e = 0
        cut()
      }
    } else if (knife.phase === 'hold') {
      knife.e = 0
      if (el >= T_HOLD) {
        knife.phase = 'up'
        knife.t0 = now
      }
    } else if (knife.phase === 'up') {
      const u = Math.min(1, el / T_UP)
      knife.e = top * (1 - (1 - u) * (1 - u))
      if (u >= 1) knife.phase = 'idle'
    } else knife.e = top
  }

  function chop(now: number) {
    if (now - lastChopAt < MIN_GAP) return
    if (face - 1 < stubX()) return
    lastChopAt = now
    // tapping in place steps the knife left by itself: a decent row of 5 mm slices, never thin ones
    if (Math.abs(knife.x - lastChopX) < 1) {
      knife.x = Math.max(stubX(), knife.x - Math.max(5, lastT) * rand(0.85, 1.15))
      anchorX = knife.x
      anchorPx = lastPx
    }
    knife.phase = 'down'
    knife.from = knife.e
    knife.t0 = now
  }

  // ---------- input ----------
  let anchorX = knife.x
  let anchorPx = 0
  let lastPx = 0
  let downId: number | null = null
  let ys: { t: number; y: number }[] = []
  let armed = false
  const toDesign = (cx: number) => (cx - view.ox) / view.s
  const setKnife = (x: number) => {
    knife.x = clamp(x, stubX(), face - 1)
  }
  const onDown = (e: PointerEvent) => {
    if (SHOT) return
    if (e.pointerType === 'mouse') {
      setKnife(toDesign(e.clientX))
    } else {
      downId = e.pointerId
      anchorX = knife.x
      anchorPx = e.clientX
      lastPx = e.clientX
      ys = [{ t: e.timeStamp, y: e.clientY }]
      armed = false
    }
    chop(performance.now())
  }
  const onMove = (e: PointerEvent) => {
    if (SHOT) return
    if (e.pointerType === 'mouse') {
      setKnife(toDesign(e.clientX))
      return
    }
    if (e.pointerId !== downId) return
    lastPx = e.clientX
    setKnife(anchorX + ((e.clientX - anchorPx) * 0.5) / view.s)
    // if clamped, re-anchor so moving back responds at once
    if (knife.x !== anchorX + ((e.clientX - anchorPx) * 0.5) / view.s) {
      anchorX = knife.x
      anchorPx = e.clientX
    }
    // thumb zigzag: up 8 px, then down 14 px within 150 ms
    const y = e.clientY
    ys.push({ t: e.timeStamp, y })
    while (ys.length && e.timeStamp - ys[0].t > 300) ys.shift()
    let maxY = -Infinity
    for (const s of ys) maxY = Math.max(maxY, s.y)
    if (!armed && maxY - y >= 8) armed = true
    if (armed) {
      let minY = Infinity
      for (const s of ys) if (e.timeStamp - s.t <= 150) minY = Math.min(minY, s.y)
      if (y - minY >= 14) {
        armed = false
        ys = [{ t: e.timeStamp, y }]
        chop(performance.now())
      }
    }
  }
  const onUp = (e: PointerEvent) => {
    if (e.pointerId === downId) downId = null
  }
  canvas.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)

  // ---------- drawing ----------
  function drawPiece(c: CanvasRenderingContext2D, p: Piece, shadow: number) {
    const g = geo(p)
    drawSlab(c, g, {
      band: p.veg.band,
      face: p.veg.face(),
      alpha: p.thin ? 0.55 : 1,
      shadow: p.state === 'stuck' ? 0.4 : shadow,
      wet: p.wet,
    })
  }

  function bodyPart(c: CanvasRenderingContext2D, xa: number, xb: number) {
    if (!body || xb <= xa) return
    const ra = veg.r(xa)
    const rb = veg.r(xb)
    const [ta, ba] = sectionEnds(xa, veg.axisH(xa), ra, !!veg.half)
    const [tb, bb] = sectionEnds(xb, veg.axisH(xb), rb, !!veg.half)
    c.save()
    c.beginPath()
    if (xa <= veg.x0) {
      c.moveTo(-100, -100)
      c.lineTo(-100, 2000)
    } else {
      c.moveTo(ta[0], -100)
      c.lineTo(ta[0], ta[1])
      c.lineTo(ba[0], ba[1])
      c.lineTo(ba[0], 2000)
    }
    if (xb >= veg.x1) {
      c.lineTo(1000, 2000)
      c.lineTo(1000, -100)
    } else {
      c.lineTo(bb[0], 2000)
      c.lineTo(bb[0], bb[1])
      c.lineTo(tb[0], tb[1])
      c.lineTo(tb[0], -100)
    }
    c.closePath()
    c.clip()
    c.drawImage(body.img, body.x, body.y, body.w, body.h)
    c.restore()
  }

  function bodyShadow(c: CanvasRenderingContext2D) {
    // a soft contact shadow along the vegetable, under it and to the right (light from the upper left)
    const OFF = 4000
    c.save()
    c.shadowColor = 'rgba(40,20,4,0.5)'
    c.shadowBlur = 6 * R
    c.shadowOffsetX = (4 - OFF) * R
    c.shadowOffsetY = 3 * R
    c.translate(OFF, 0)
    c.fillStyle = '#000'
    c.beginPath()
    const yb = YB
    for (let x = veg.x0; x <= face; x += 4) c.lineTo(x, yb - veg.r(x) * 0.35)
    for (let x = face; x >= veg.x0; x -= 4) c.lineTo(x, yb + veg.r(x) * 0.55)
    c.closePath()
    c.fill()
    c.restore()
  }

  function render(now: number) {
    const c = stage.ctx
    c.setTransform(1, 0, 0, 1, 0, 0)
    if (bg) c.drawImage(bg, 0, 0)
    const k = view.s * view.dpr
    c.setTransform(k, 0, 0, k, view.ox * view.dpr, view.oy * view.dpr)
    // the board and everything on it jump 1.5 px on a chop
    const jy = -1.5 * Math.sin(Math.min(1, jolt) * Math.PI) * (jolt > 0 ? 1 : 0)
    c.translate(0, jy)
    if (board) c.drawImage(board.img, board.x, board.y, board.w, board.h)
    for (let i = 0; i < marks.length; i++) drawMark(c, marks[i].x, 0.35 + 0.65 * ((i + 1) / marks.length), marks[i].yaw)
    drawGarlic(c, BOARD.x1 - 30, BOARD.y0 + 28, 0)
    const kd: KnifeDraw = { x: knife.x, e: knife.e, flat: knife.flat, yaw: knifeYaw(), juice: veg.juice, near: clamp(1 - knife.e / 60, 0, 1) }
    drawKnifeShadow(c, kd, R)
    bodyShadow(c)
    const kx = Math.min(knife.x, face)
    bodyPart(c, veg.x0 - 5, kx)
    if (blade) drawBlade(c, kd, blade)
    for (const p of pieces) if (p.state === 'stuck') drawPiece(c, p, 0.5)
    bodyPart(c, kx, face)
    if (face < veg.x1) {
      const r = veg.r(face)
      drawFace(c, [face, veg.half ? 0 : veg.axisH(face), 0], [1, 0, 0], [0, 1, 0], r, veg.face(), !!veg.half, 0.6)
    }
    if (bakeLayer && baked.length) c.drawImage(bakeLayer, LAYER.x + bakedShift, LAYER.y, LAYER.w, LAYER.h)
    for (const p of pieces) if (p.state !== 'stuck') drawPiece(c, p, p.state === 'rest' ? 1 : 0.7)
    drawHandle(c, kd)
    void now
    drawTears()
  }

  // ---------- onion: blur and tears ----------
  function drawTears() {
    const o = overlay.getContext('2d')!
    o.setTransform(1, 0, 0, 1, 0, 0)
    o.clearRect(0, 0, overlay.width, overlay.height)
    const px = REDUCED ? 0 : 3 * blur
    canvas.style.filter = px > 0.05 ? `blur(${px.toFixed(2)}px)` : ''
    if (!tears.length || REDUCED) return
    const k = view.dpr
    for (const d of tears) {
      const x = d.x * k
      const y = d.y * k
      const r = d.r * k
      const ry = r * 1.22
      const tl = d.trail * k
      const tw = r * 0.42
      // the wet trail above the drop: a thin, wavering streak that bends the picture a little and fades upward
      o.save()
      o.beginPath()
      const wob = (f: number) => Math.sin(f * 7 + d.r) * tw * 0.5
      o.moveTo(x - tw * 0.25 + wob(1), y - ry - tl)
      for (let f = 1; f >= 0; f -= 0.1) o.lineTo(x - tw * (0.3 + 0.7 * (1 - f)) + wob(f), y - ry * 0.6 - tl * f)
      for (let f = 0; f <= 1; f += 0.1) o.lineTo(x + tw * (0.3 + 0.7 * (1 - f)) + wob(f), y - ry * 0.6 - tl * f)
      o.closePath()
      o.clip()
      if (CAN_FILTER) {
        // the bent picture is taken from the sharp canvas, so it needs blurring to sit in the blurred scene;
        // without canvas filters the trail is just the sheen and the lit edge
        o.globalAlpha = 0.85
        o.filter = `blur(${(2.2 * k).toFixed(1)}px)`
        o.drawImage(canvas, x - tw * 2, y - ry - tl, tw * 4, tl + ry, x - tw * 2 + 1.2 * k, y - ry - tl, tw * 3.6, tl + ry)
        o.filter = 'none'
        o.globalAlpha = 1
      }
      const tg = o.createLinearGradient(0, y - ry - tl, 0, y)
      tg.addColorStop(0, 'rgba(255,255,255,0)')
      tg.addColorStop(1, 'rgba(255,255,255,0.14)')
      o.fillStyle = tg
      o.fillRect(x - tw * 2, y - ry - tl, tw * 4, tl + ry)
      o.restore()
      // the trail's lit edge
      o.save()
      const eg = o.createLinearGradient(0, y - ry - tl, 0, y)
      eg.addColorStop(0, 'rgba(255,255,255,0)')
      eg.addColorStop(1, 'rgba(255,255,255,0.45)')
      o.strokeStyle = eg
      o.lineWidth = 0.8 * k
      o.beginPath()
      for (let f = 1; f >= 0; f -= 0.1) o.lineTo(x - tw * (0.3 + 0.7 * (1 - f)) + wob(f), y - ry * 0.6 - tl * f)
      o.stroke()
      o.restore()
      // the drop: a lens. The scene behind, upside down and squeezed, sharp where everything else is blurred
      const drop = () => {
        o.beginPath()
        o.moveTo(x, y - ry * 1.55)
        o.bezierCurveTo(x + r * 0.55, y - ry * 1.05, x + r, y - ry * 0.45, x + r, y)
        o.bezierCurveTo(x + r, y + ry * 0.6, x + r * 0.55, y + ry, x, y + ry)
        o.bezierCurveTo(x - r * 0.55, y + ry, x - r, y + ry * 0.6, x - r, y)
        o.bezierCurveTo(x - r, y - ry * 0.45, x - r * 0.55, y - ry * 1.05, x, y - ry * 1.55)
        o.closePath()
      }
      o.save()
      o.shadowColor = 'rgba(20,12,6,0.35)'
      o.shadowBlur = 4 * k
      o.shadowOffsetY = 2 * k
      drop()
      o.fillStyle = 'rgba(30,24,18,0.25)'
      o.fill()
      o.restore()
      o.save()
      drop()
      o.clip()
      o.translate(x, y)
      o.scale(-1, -1)
      o.drawImage(canvas, x - r * 3.2, y - ry * 3.2, r * 6.4, ry * 6.4, -r * 1.05, -ry * 1.55, r * 2.1, ry * 2.6)
      o.restore()
      o.save()
      drop()
      o.clip()
      // dark rim inside the edge (total internal reflection), brighter toward the bottom where light gathers
      const rg = o.createRadialGradient(x, y - ry * 0.1, r * 0.55, x, y, r * 1.15)
      rg.addColorStop(0, 'rgba(0,0,0,0)')
      rg.addColorStop(0.75, 'rgba(16,10,6,0.25)')
      rg.addColorStop(1, 'rgba(16,10,6,0.6)')
      o.fillStyle = rg
      o.fillRect(x - r * 1.5, y - ry * 2, r * 3, ry * 3.5)
      o.fillStyle = 'rgba(255,250,236,0.55)'
      o.beginPath()
      o.ellipse(x + r * 0.1, y + ry * 0.72, r * 0.5, ry * 0.12, 0, 0, Math.PI * 2)
      o.fill()
      o.restore()
      // speculars
      o.fillStyle = 'rgba(255,255,255,0.95)'
      o.beginPath()
      o.ellipse(x - r * 0.4, y - ry * 0.35, r * 0.17, ry * 0.11, -0.7, 0, Math.PI * 2)
      o.fill()
      o.fillStyle = 'rgba(255,255,255,0.5)'
      o.beginPath()
      o.ellipse(x - r * 0.12, y - ry * 0.95, r * 0.06, ry * 0.12, -0.3, 0, Math.PI * 2)
      o.fill()
    }
  }

  // ---------- loop ----------
  let frozen = false
  const stop = runLoop((dt, now) => {
    if (!frozen) {
      stepKnife(now)
      stepPieces(dt)
      jolt = Math.max(0, jolt - dt / 0.08)
    }
    render(now)
  })

  // ---------- scripted stills (?shot=) ----------
  const sim = (ms: number) => {
    const dt = 1 / 120
    for (let t = 0; t < ms; t += dt * 1000) stepPieces(dt)
  }
  /** Cut with the real code path: knife at face - t, contact, then let the world run `gap` ms. */
  const cutT = (t: number, gap = 110, stick?: boolean) => {
    knife.x = face - t
    knife.e = 0
    cut(stick)
    sim(gap)
  }
  const setVeg = (v: VegDef) => {
    veg = v
    face = v.x1
    body = bakeBody(v, R)
    knife.e = hoverE()
  }
  async function runShot(name: string) {
    if (name === 'fresh') {
      knife.x = veg.x1 - 16
      knife.e = hoverE()
    } else if (name === 'row') {
      for (let i = 0; i < 40; i++) cutT(3 + rand(-0.35, 0.35), 110, false)
      sim(2500)
      knife.x = face - 7
      knife.e = hoverE()
    } else if (name === 'full' || name === 'full2') {
      // dev: a whole vegetable, to check where the row ends
      const tt = name === 'full' ? 3 : 2
      while (face - tt >= stubX()) cutT(tt + rand(-0.3, 0.3), 110, false)
      sim(2500)
      knife.x = face - 1
      knife.e = hoverE()
    } else if (name === 'hit') {
      for (let i = 0; i < 16; i++) cutT(4 + rand(-0.5, 0.5), 120, false)
      sim(2500)
      knife.x = face - 7
      knife.e = 0
      cut(false)
      const p = pieces[pieces.length - 1]
      p.a = 30 * DEG
      p.av = 2
      p.wet = 1
    } else if (name === 'mixed') {
      cutT(26, 700)
      cutT(27, 700)
      for (let i = 0; i < 10; i++) cutT(rand(5, 6.5), 120, false)
      for (let i = 0; i < 9; i++) cutT(rand(1.4, 2), 120, false)
      cutT(1.8, 120, true)
      sim(2500)
      knife.x = face - 3
      knife.e = hoverE() * 0.85
    } else if (name === 'onion') {
      more = await loadMore()
      setVeg(more.onion())
      vegNo = 4
      for (let i = 0; i < 17; i++) cutT(4 + rand(-0.6, 0.6), 110, false)
      sim(2500)
      knife.x = face - 5
      knife.e = hoverE()
      blur = 1
      const W = view.w
      const H = view.h
      tears = [
        { x: W * 0.24, y: H * 0.44, v: 0, r: 22, trail: H * 0.2 },
        { x: W * 0.77, y: H * 0.64, v: 0, r: 17, trail: H * 0.3 },
      ]
    }
    knife.phase = name === 'hit' ? 'hold' : 'idle'
    knife.t0 = 1e12
    stepPieces(0)
    frozen = true
    for (const p of pieces) p.hop = 0
    jolt = 0
    render(performance.now())
    hooks.onCount(vegNo, count)
    requestAnimationFrame(() => requestAnimationFrame(() => hooks.onReady()))
  }

  if (import.meta.env.DEV) (window as unknown as { __chop: unknown }).__chop = { pieces, baked, get: () => ({ face, bakedShift, bakedShiftT }) }
  if (SHOT) void runShot(SHOT)
  else {
    hooks.onCount(vegNo, count)
    hooks.onReady()
  }
  // keep the knife idle position updated when not chopping
  void carrot
  void lastT
  void (null as unknown as VegId)

  return {
    dispose() {
      stop()
      disposeCanvas()
      canvas.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    },
  }
}

export const BOARD_RECT = BOARD
