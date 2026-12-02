// A slab: a disc (or half disc, or ring) of thickness t, posed in the world and drawn as a projected solid:
// the side band in the skin colour, the visible cut face with its texture, soft shadow under it.
import { D, LIGHT, P, VIEW, type RGB, type V3, dot, rgb, spec } from './geom'

const N = 30

export interface SlabGeo {
  /** back face centre, world */
  c0: V3
  /** axis, unit, back -> front */
  a: V3
  /** face 'up' direction, unit */
  u: V3
  t: number
  r: number
  half?: boolean
}

type Pt = [number, number]

function outline(g: SlabGeo, c: V3): Pt[] {
  const pts: Pt[] = []
  // the face plane is spanned by u and w = a x u
  const w: V3 = [g.a[1] * g.u[2] - g.a[2] * g.u[1], g.a[2] * g.u[0] - g.a[0] * g.u[2], g.a[0] * g.u[1] - g.a[1] * g.u[0]]
  if (g.half) {
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI
      const cu = Math.sin(th) * g.r
      const cw = Math.cos(th) * g.r
      pts.push(P(c[0] + g.u[0] * cu + w[0] * cw, c[1] + g.u[1] * cu + w[1] * cw, c[2] + g.u[2] * cu + w[2] * cw))
    }
  } else {
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2
      const cu = Math.sin(th) * g.r
      const cw = Math.cos(th) * g.r
      pts.push(P(c[0] + g.u[0] * cu + w[0] * cw, c[1] + g.u[1] * cu + w[1] * cw, c[2] + g.u[2] * cu + w[2] * cw))
    }
  }
  return pts
}

function hull(pts: Pt[]): Pt[] {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cr = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lo: Pt[] = []
  for (const q of p) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop()
    lo.push(q)
  }
  const up: Pt[] = []
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop()
    up.push(q)
  }
  up.pop()
  lo.pop()
  return lo.concat(up)
}

const poly = (c: CanvasRenderingContext2D, pts: Pt[]) => {
  c.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1])
  c.closePath()
}

export interface SlabLook {
  band: [RGB, RGB]
  face: HTMLCanvasElement
  alpha: number
  /** soft shadow strength 0..1 */
  shadow: number
  /** brightness of the face, 0..1 extra wetness glint */
  wet: number
}

/** Device px per design px, for shadow offsets (they ignore the transform). */
export const shadowScale = { k: 1 }

const OFF = 4000

export function drawSlab(c: CanvasRenderingContext2D, g: SlabGeo, look: SlabLook) {
  const c1: V3 = [g.c0[0] + g.a[0] * g.t, g.c0[1] + g.a[1] * g.t, g.c0[2] + g.a[2] * g.t]
  const back = outline(g, g.c0)
  const front = outline(g, c1)
  const all = hull(back.concat(front))
  const frontVisible = dot(g.a, VIEW) > 0
  const vis = frontVisible ? front : back
  const fc = frontVisible ? c1 : g.c0
  const n: V3 = frontVisible ? g.a : [-g.a[0], -g.a[1], -g.a[2]]
  c.save()
  c.globalAlpha = look.alpha
  // soft shadow, falling right and down (the light is above left)
  if (look.shadow > 0) {
    c.save()
    c.shadowColor = `rgba(40,22,6,${(0.42 * look.shadow).toFixed(3)})`
    c.shadowBlur = 3.5 * shadowScale.k
    c.shadowOffsetX = (1.6 - OFF) * shadowScale.k
    c.shadowOffsetY = 1.4 * shadowScale.k
    c.translate(OFF, 0)
    c.beginPath()
    poly(c, all)
    c.fillStyle = '#000'
    c.fill()
    c.restore()
  }
  // the side band (skin), everything of the hull outside the visible face
  c.save()
  c.beginPath()
  poly(c, all)
  poly(c, vis)
  c.clip('evenodd')
  let y0 = Infinity
  let y1 = -Infinity
  for (const q of all) {
    y0 = Math.min(y0, q[1])
    y1 = Math.max(y1, q[1])
  }
  const bg = c.createLinearGradient(0, y0, 0, y1)
  bg.addColorStop(0, rgb(look.band[0]))
  bg.addColorStop(1, rgb(look.band[1]))
  c.fillStyle = bg
  c.beginPath()
  poly(c, all)
  c.fill()
  c.restore()
  // the face, its texture mapped onto the projected disc
  drawFace(c, fc, n, g.u, g.r, look.face, !!g.half, look.wet)
  c.restore()
}

/** A cut face centred at fc (world) with normal n and up u. */
export function drawFace(c: CanvasRenderingContext2D, fc: V3, n: V3, u: V3, r: number, tex: HTMLCanvasElement, half: boolean, wet: number) {
  const w: V3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]
  const [ox, oy] = P(fc[0], fc[1], fc[2])
  const [wx, wy] = D(w[0], w[1], w[2])
  const [ux, uy] = D(u[0], u[1], u[2])
  c.save()
  c.transform(wx * r, wy * r, -ux * r, -uy * r, ox, oy)
  if (half) c.drawImage(tex, -1, -1, 2, 1)
  else c.drawImage(tex, -1, -1, 2, 2)
  // lighting on the face: faces turned away from the light go darker, faces up to it brighter and glossy
  const d = dot(n, LIGHT)
  const shade = 0.5 + 0.5 * d
  c.beginPath()
  if (half) {
    c.moveTo(1, 0)
    c.arc(0, 0, 1, 0, Math.PI, true)
    c.closePath()
  } else c.arc(0, 0, 1, 0, Math.PI * 2)
  if (shade < 0.8) {
    c.fillStyle = `rgba(36,30,10,${((0.8 - shade) * 0.55).toFixed(3)})`
    c.fill()
  }
  const sp = spec(n, 12) * 0.35 + wet * 0.25
  if (sp > 0.01) {
    const g = c.createRadialGradient(-0.3, -0.35, 0.05, -0.2, -0.25, 0.9)
    g.addColorStop(0, `rgba(255,252,240,${Math.min(0.6, sp).toFixed(3)})`)
    g.addColorStop(1, 'rgba(255,252,240,0)')
    c.fillStyle = g
    c.fill()
  }
  c.restore()
}

/** Screen-space outline of the cross-section at x (for clipping a body at a cut): top and bottom silhouette points. */
export function sectionEnds(x: number, ay: number, r: number, half: boolean): [Pt, Pt] {
  let top: Pt = [0, Infinity]
  let bot: Pt = [0, -Infinity]
  const M = 48
  for (let i = 0; i < M; i++) {
    const th = (i / M) * Math.PI * 2
    let y = Math.sin(th) * r
    const z = Math.cos(th) * r
    if (half && y < 0) y = 0
    const q = P(x, ay + y, z)
    if (q[1] < top[1]) top = q
    if (q[1] > bot[1]) bot = q
  }
  return [top, bot]
}
