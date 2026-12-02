// Vegetables: a profile along x, a skin painted per pixel into a sprite, and a cut-face texture (a unit disc).
// Cucumber and carrot live here; scallion and onion are in the lazy chunk veg2.ts.
import { CY, KX, LIGHT, SZ, YB, type RGB, type Sprite, type V3, WARM, clamp, dot, hex, makeCanvas, mix, noise1, norm, rgb, rng, smooth, spec } from './geom'

export type VegId = 'cucumber' | 'carrot' | 'scallion' | 'onion'

export interface VegDef {
  id: VegId
  x0: number
  x1: number
  /** radius (mm) at x; 0 outside */
  r: (x: number) => number
  /** world height of the axis at x */
  axisH: (x: number) => number
  /** half a vegetable lying flat side down (onion): the cross-section is a half disc */
  half?: boolean
  /** hollow (scallion): inner radius as a fraction */
  hollow?: number
  /** skin colour, lit and unlit, for slice sides */
  band: [RGB, RGB]
  /** colour reflected low on the blade */
  juice: RGB
  /** paints the skin: base colour at (x, angle round the axis, normal) */
  skin: (x: number, phi: number, n: V3, s: number) => RGB
  /** cut face texture (unit disc, or half disc with the flat side at the bottom) */
  face: () => HTMLCanvasElement
  /** tint of a fresh, wet face */
  wet: RGB
}

/** Rounded end: 0 at the tip, 1 once `cap` mm in. */
const cap = (d: number, c: number) => (d <= 0 ? 0 : d >= c ? 1 : Math.sqrt(1 - (1 - d / c) * (1 - d / c)))

/** Bake the whole uncut vegetable as a sprite in design space at R px per mm. */
export function bakeBody(v: VegDef, R: number): Sprite {
  let rmax = 0
  for (let x = v.x0; x <= v.x1; x += 1) rmax = Math.max(rmax, v.r(x), v.axisH(x))
  const x = v.x0 - KX * rmax - 3
  const w = v.x1 - v.x0 + 2 * KX * rmax + 6
  const top = YB - CY * rmax - rmax - 3
  const bot = YB + rmax * SZ + 6
  const img = makeCanvas(w * R, (bot - top) * R)
  const c = img.getContext('2d')!
  const W = img.width
  const H = img.height
  const id = c.createImageData(W, H)
  const d = id.data
  const px = 1 / R
  for (let j = 0; j < H; j++) {
    const Y = top + (j + 0.5) * px
    for (let i = 0; i < W; i++) {
      const X = x + (i + 0.5) * px
      let wx = X
      let r = 0
      let s = 0
      let py = 0
      let pz = 0
      let ok = false
      let cb = 0
      let sb = 0
      for (let it = 0; it < 3; it++) {
        r = v.r(wx)
        if (r <= 0.05) break
        const ay = YB - CY * v.axisH(wx)
        s = ay - Y
        if (Math.abs(s) > r + px) break
        sb = clamp(s / r, -1, 1)
        cb = Math.sqrt(1 - sb * sb)
        py = r * (cb * SZ + sb * CY)
        pz = r * (-cb * CY + sb * SZ)
        wx = X - KX * pz
        ok = true
      }
      if (!ok) continue
      r = v.r(wx)
      if (r <= 0.05) continue
      const edge = clamp((r - Math.abs(s)) * R, 0, 1)
      if (edge <= 0) continue
      let alpha = edge
      if (v.half) {
        // only the dome above the board
        const hy = py + v.axisH(wx)
        if (hy < 0) continue
        alpha *= clamp(hy * R, 0, 1)
      }
      const dr = (v.r(wx + 0.5) - v.r(wx - 0.5)) / 1
      const n = norm([-dr, py / r, pz / r])
      const phi = Math.atan2(py, pz)
      const col = v.skin(wx, phi, n, s / r)
      const o = (j * W + i) * 4
      d[o] = clamp(col[0], 0, 255)
      d[o + 1] = clamp(col[1], 0, 255)
      d[o + 2] = clamp(col[2], 0, 255)
      d[o + 3] = alpha * 255
    }
  }
  c.putImageData(id, 0, 0)
  return { img, x, y: top, w, h: bot - top }
}

/** Shared lighting for skins: diffuse, a broad waxy sheen and a tight highlight. */
export function shadeSkin(base: RGB, n: V3, broad: number, tight: number, amb = 0.36): RGB {
  const dif = Math.max(0, dot(n, LIGHT))
  const f = amb + 0.74 * dif
  const sp = broad * spec(n, 14) + tight * spec(n, 90)
  return [base[0] * f * WARM[0] + 255 * sp, base[1] * f * WARM[1] + 246 * sp, base[2] * f * WARM[2] + 222 * sp]
}

// ---------------------------------------------------------------- cucumber

const CU_SKIN = hex('#2F6B2B')
const CU_PALE: RGB = [104, 146, 72]
const CU_DARK: RGB = [24, 66, 26]

export function cucumber(): VegDef {
  const x0 = 40
  const x1 = 290
  const nz = noise1(11)
  const nz2 = noise1(12)
  const hr = rng(5)
  // warts on a grid in (x, angle), one per cell at a random spot
  const cellX = 6.5
  const cellP = 0.36
  const wart = (x: number, phi: number) => {
    const ix = Math.floor(x / cellX)
    const ip = Math.floor((phi + 4) / cellP)
    const h = Math.sin(ix * 127.1 + ip * 311.7) * 43758.5453
    const fx = h - Math.floor(h)
    const h2 = Math.sin(ix * 269.5 + ip * 183.3) * 43758.5453
    const fp = h2 - Math.floor(h2)
    if (fx < 0.35) return 99
    const cx = (ix + 0.2 + 0.6 * fx) * cellX
    const cp = (ip + 0.2 + 0.6 * fp) * cellP - 4
    return Math.hypot(x - cx, (phi - cp) * 17)
  }
  void hr
  const r = (x: number) => {
    if (x < x0 || x > x1) return 0
    const u = (x - x0) / (x1 - x0)
    const body = 17.2 + 1.1 * Math.sin(Math.PI * Math.pow(u, 0.9)) - 0.6 * u
    return body * cap(x - x0, 15) * cap(x1 - x, 11)
  }
  return {
    id: 'cucumber',
    x0,
    x1,
    r,
    axisH: () => 18,
    band: [[66, 124, 52], [26, 62, 24]],
    juice: [150, 200, 110],
    wet: [228, 244, 206],
    skin(x, phi, n) {
      // pale stripes running the length, broken up, stronger toward the blossom end (left)
      const st = 0.5 + 0.5 * Math.cos(10 * phi + 1.3 * nz(x / 26) + 0.4)
      const brk = smooth(0.35, 0.75, nz2(x / 9 + phi * 3))
      const toward = 0.55 + 0.45 * (1 - (x - x0) / (x1 - x0))
      let base = mix(CU_SKIN, CU_PALE, smooth(0.72, 0.97, st) * brk * toward * 0.85)
      // mottling
      base = mix(base, CU_DARK, 0.25 * smooth(0.4, 0.9, nz(x / 5 + phi * 7 + 50)))
      // blossom end: a dry pale scar
      const tipL = x - x0
      if (tipL < 4) base = mix(base, [150, 140, 80], smooth(4, 0.5, tipL) * 0.8)
      // stem end
      const tipR = x1 - x
      if (tipR < 3) base = mix(base, [96, 110, 50], smooth(3, 0.5, tipR) * 0.7)
      let col = shadeSkin(base, n, 0.22, 0.55)
      // small bumps: a dark ring with a pale point that catches the light
      const wd = wart(x, phi)
      if (wd < 1.25) {
        if (wd < 0.45) col = mix(col, [236, 240, 200], 0.55 * Math.max(0, n[1]) + 0.2)
        else col = mix(col, [18, 40, 16], 0.45 * (1 - wd / 1.25))
      }
      return col
    },
    face: cucumberFace,
  }
}

let cuFace: HTMLCanvasElement | null = null
/** Cucumber cut face: dark skin rim, a bright green ring under the skin, pale flesh, a three-lobed star of seeds. */
export function cucumberFace(): HTMLCanvasElement {
  if (cuFace) return cuFace
  const N = 192
  const img = makeCanvas(N, N)
  const c = img.getContext('2d')!
  const id = c.createImageData(N, N)
  const d = id.data
  const nz = noise1(21)
  const TH0 = -Math.PI / 2 + 0.25
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N) * 2 - 1
      const v = ((j + 0.5) / N) * 2 - 1
      const p = Math.hypot(u, v)
      if (p > 1) continue
      const th = Math.atan2(v, u)
      let col: RGB
      let a = 1
      // edge wobble: skin bumps make the outline a little irregular
      const rim = 1 - 0.05 - 0.012 * nz(th * 9 + 3)
      if (p > rim) {
        col = mix([36, 82, 30], [20, 52, 18], (p - rim) / (1 - rim))
      } else if (p > 0.85) {
        col = mix([186, 222, 140], [118, 172, 74], smooth(0.85, rim, p))
        a = 0.95
      } else {
        // flesh, with faint radial streaks
        const streak = 0.5 + 0.5 * Math.sin(th * 46 + nz(p * 8) * 4)
        col = mix([222, 240, 196], [208, 232, 176], streak * 0.35 + 0.15 * nz(p * 14 + th * 2))
        a = 0.9
        // seed cavity: three lobes
        const lob = Math.cos(3 * (th - TH0))
        const cav = 0.47 + 0.1 * lob
        if (p < cav) {
          const k = smooth(cav, cav - 0.06, p)
          // jelly: greener, more translucent
          col = mix(col, [196, 226, 160], 0.75 * k)
          a = 0.9 - 0.14 * k
          // the walls between the lobes: paler spokes
          const wall = Math.abs(Math.sin((3 * (th - TH0)) / 2))
          if (wall < 0.16 && p > 0.06) col = mix(col, [232, 246, 214], 0.75 * (1 - wall / 0.16))
        }
        // a pale ring where the cavity meets the flesh
        if (Math.abs(p - cav) < 0.025) col = mix(col, [236, 248, 220], 0.5 * (1 - Math.abs(p - cav) / 0.025))
      }
      const o = (j * N + i) * 4
      d[o] = col[0]
      d[o + 1] = col[1]
      d[o + 2] = col[2]
      d[o + 3] = a * 255 * clamp((1 - p) * N * 0.5, 0, 1)
    }
  }
  c.putImageData(id, 0, 0)
  // seeds: flat pale ovals, two rows round each lobe
  c.save()
  c.translate(N / 2, N / 2)
  c.scale(N / 2, N / 2)
  const r = rng(8)
  for (let k = 0; k < 3; k++) {
    const base = TH0 + (k * 2 * Math.PI) / 3
    for (let s = 0; s < 7; s++) {
      const f = (s / 6 - 0.5) * 1.3
      const th = base + f + (r() - 0.5) * 0.06
      const rad = 0.36 + 0.05 * Math.cos(f * 2) + (s % 2) * 0.05
      c.save()
      c.translate(Math.cos(th) * rad, Math.sin(th) * rad)
      c.rotate(th + Math.PI / 2 + (r() - 0.5) * 0.3)
      c.fillStyle = 'rgba(246,246,222,0.95)'
      c.strokeStyle = 'rgba(150,180,110,0.55)'
      c.lineWidth = 0.012
      c.beginPath()
      c.ellipse(0, 0, 0.052, 0.024, 0, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      c.restore()
    }
  }
  // the wet glint: a soft crescent of light, upper left
  const g = c.createRadialGradient(-0.38, -0.42, 0.02, -0.3, -0.34, 0.5)
  g.addColorStop(0, 'rgba(255,255,250,0.55)')
  g.addColorStop(0.4, 'rgba(255,255,250,0.14)')
  g.addColorStop(1, 'rgba(255,255,250,0)')
  c.fillStyle = g
  c.beginPath()
  c.arc(0, 0, 0.93, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = 'rgba(255,255,255,0.7)'
  c.beginPath()
  c.ellipse(-0.42, -0.5, 0.13, 0.04, -0.75, 0, Math.PI * 2)
  c.fill()
  c.restore()
  cuFace = img
  return img
}

// ---------------------------------------------------------------- carrot

const CA_SKIN = hex('#E8772A')

export function carrot(): VegDef {
  const x0 = 80
  const x1 = 290
  const nz = noise1(31)
  const r = (x: number) => {
    if (x < x0 || x > x1) return 0
    const u = (x - x0) / (x1 - x0)
    return (17 - 10 * Math.pow(u, 1.25)) * cap(x - x0, 4) * cap(x1 - x, 9)
  }
  const ringAt = noise1(32)
  return {
    id: 'carrot',
    x0,
    x1,
    r,
    axisH: (x) => Math.max(7, r(x)),
    band: [[236, 128, 52], [150, 64, 16]],
    juice: [240, 140, 60],
    wet: [250, 170, 90],
    skin(x, phi, n) {
      let base = mix(CA_SKIN, [214, 98, 26], 0.4 * nz(phi * 3 + x / 12))
      // fine rings across the root
      const ring = ringAt(x * 0.9)
      if (ring > 0.82) base = mix(base, [168, 74, 20], (ring - 0.82) * 3)
      // the cut top of the stalk, greenish
      if (x - x0 < 3) base = mix(base, [120, 110, 40], 0.7)
      return shadeSkin(base, n, 0.12, 0.25, 0.4)
    },
    face: carrotFace,
  }
}

let caFace: HTMLCanvasElement | null = null
function carrotFace(): HTMLCanvasElement {
  if (caFace) return caFace
  const N = 160
  const img = makeCanvas(N, N)
  const c = img.getContext('2d')!
  const id = c.createImageData(N, N)
  const d = id.data
  const nz = noise1(41)
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N) * 2 - 1
      const v = ((j + 0.5) / N) * 2 - 1
      const p = Math.hypot(u, v)
      if (p > 1) continue
      const th = Math.atan2(v, u)
      let col: RGB
      if (p > 0.95) col = [206, 92, 22]
      else if (p > 0.5) {
        col = mix([246, 132, 48], [236, 116, 36], 0.5 + 0.5 * Math.sin(p * 60 + nz(th * 3) * 3))
      } else {
        // the lighter core, with fine rays
        col = mix([250, 170, 84], [244, 150, 66], 0.5 + 0.5 * Math.sin(th * 24 + nz(p * 10) * 2))
        if (p > 0.46) col = mix(col, [252, 196, 120], 0.6)
      }
      const o = (j * N + i) * 4
      d[o] = col[0]
      d[o + 1] = col[1]
      d[o + 2] = col[2]
      d[o + 3] = 255 * clamp((1 - p) * N * 0.5, 0, 1)
    }
  }
  c.putImageData(id, 0, 0)
  c.save()
  c.translate(N / 2, N / 2)
  c.scale(N / 2, N / 2)
  c.fillStyle = 'rgba(255,250,236,0.6)'
  c.beginPath()
  c.ellipse(-0.42, -0.48, 0.12, 0.035, -0.75, 0, Math.PI * 2)
  c.fill()
  c.restore()
  caFace = img
  return img
}

export const colourOf = (c: RGB, a = 1) => rgb(c, a)
