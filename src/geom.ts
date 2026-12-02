// World and view for Knife Skills. 1 design px = 1 mm at 390 wide.
// World: x along the board (right), y up, z away from the viewer. The camera looks from the front right and above,
// orthographic: X = x + KX z, Y = YB - CY y - SZ z. A cut face (a circle in the y-z plane) is a 10 x 36 ellipse.

// Design space in mm. A phone (390 x 844) shows 294 x 634 mm, so 1 mm = 1.33 px: the board nearly fills the width
// and the vegetable is the hero (lead's gate, 2026-12-02).
export const DESIGN_W = 294
export const DESIGN_H = 634
/** Bottom of the tile strip on the wall. */
export const WALL = 78

export const KX = 0.28
export const ELEV = (55 * Math.PI) / 180
export const CY = Math.cos(ELEV)
export const SZ = Math.sin(ELEV)

/** Screen y of the vegetable axis (cucumber, radius 18). */
export const AXIS_Y = 306
/** Screen y of the board surface under the vegetable axis (z = 0). */
export const YB = AXIS_Y + 18 * CY

export const BOARD = { x0: 2, x1: 292, y0: 172, y1: 458, thick: 12 }

export type V3 = [number, number, number]

export const sx = (x: number, z: number) => x + KX * z
export const sy = (y: number, z: number) => YB - CY * y - SZ * z
/** World point to design-space screen point. */
export const P = (x: number, y: number, z: number): [number, number] => [x + KX * z, YB - CY * y - SZ * z]
/** World direction to screen direction (no translation). */
export const D = (x: number, y: number, z: number): [number, number] => [x + KX * z, -CY * y - SZ * z]

export const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** Toward the viewer. */
export const VIEW = norm([KX * CY, SZ, -CY])
/** Toward the under-cabinet light: above, a little left and in front. */
export const LIGHT = norm([-0.38, 0.9, -0.2])
export const HALF = norm([VIEW[0] + LIGHT[0], VIEW[1] + LIGHT[1], VIEW[2] + LIGHT[2]])

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Small seeded RNG so baked textures are the same on every load. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let x = a
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

/** 1D value noise, smooth, period-free. */
export function noise1(seed: number) {
  const r = rng(seed)
  const T = Array.from({ length: 256 }, () => r())
  return (x: number) => {
    const i = Math.floor(x)
    const f = x - i
    const a = T[i & 255]
    const b = T[(i + 1) & 255]
    const u = f * f * (3 - 2 * f)
    return a + (b - a) * u
  }
}

export const makeCanvas = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.ceil(w))
  c.height = Math.max(1, Math.ceil(h))
  return c
}

/** A baked image placed in design space: draw at (x, y) with size (w, h). */
export interface Sprite {
  img: HTMLCanvasElement
  x: number
  y: number
  w: number
  h: number
}

export type RGB = [number, number, number]
export const rgb = (c: RGB, a = 1) => (a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`)
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
export const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]

/** Warm night light colour applied to lit surfaces. */
export const WARM: RGB = [1.04, 0.96, 0.84]

/** Lambert + ambient, warm tinted. */
export function lit(base: RGB, n: V3, amb = 0.42, k = 0.68): RGB {
  const d = Math.max(0, dot(n, LIGHT))
  const f = amb + k * d
  return [base[0] * f * WARM[0], base[1] * f * WARM[1], base[2] * f * WARM[2]]
}
export const spec = (n: V3, p: number) => Math.pow(Math.max(0, dot(n, HALF)), p)
