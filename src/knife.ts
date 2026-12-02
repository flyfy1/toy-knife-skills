// The cleaver (菜刀): a wide steel rectangle about 19 x 9.5 cm, brushed, with a dark forged band along the spine,
// a bright bevel along a straight edge, a rounded front-top corner and a white sticker. The round wooden handle comes
// straight out of the back end, along the spine, through a short steel bolster, toward the viewer.
// The edge always lies on the cut line, square to the vegetable. For the drawing, the blade is rolled about its edge
// toward the uncut side (less as it comes down), so its flat face reads as a rectangle from this camera; near the left
// end the whole knife turns a little so the handle stays on screen.
import { BOARD, D, LIGHT, P, VIEW, type RGB, type V3, dot, makeCanvas, rgb, rng } from './geom'

export const BL = 190 // blade length (mm)
export const BH = 95 // blade height (mm)
export const S_BACK = -70 // back end of the blade, along it from the cut line (negative: toward the viewer)
const ROLL_UP = (40 * Math.PI) / 180
const ROLL_DOWN = (20 * Math.PI) / 180
const HANDLE_H = BH * 0.8
const BOLSTER = 14
const HANDLE = 118
const TK = 3 // texture px per mm

export type Sticker = 'zh' | 'en'

export function bakeBlade(sticker: Sticker): HTMLCanvasElement {
  const W = BL * TK
  const H = BH * TK
  const img = makeCanvas(W, H)
  const c = img.getContext('2d')!
  c.scale(TK, TK)
  const r = rng(3)
  // x: back end (0) to front (BL); y: spine (0) to edge (BH)
  const shape = () => {
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(BL - 18, 0)
    c.quadraticCurveTo(BL, 0, BL, 18)
    c.lineTo(BL, BH - 3)
    c.quadraticCurveTo(BL, BH, BL - 3, BH)
    c.lineTo(0, BH)
    c.closePath()
  }
  shape()
  c.save()
  c.clip()
  // steel reflecting a dim warm kitchen: soft bands of light across the face
  const g = c.createLinearGradient(0, 0, BL * 0.45, BH)
  g.addColorStop(0, '#A3AAB1')
  g.addColorStop(0.3, '#C9CED3')
  g.addColorStop(0.5, '#E1E4E7')
  g.addColorStop(0.72, '#BAC0C6')
  g.addColorStop(1, '#A7AEB5')
  c.fillStyle = g
  c.fillRect(0, 0, BL, BH)
  // a broad soft reflection of the under-cabinet light
  const lg = c.createLinearGradient(BL * 0.15, 0, BL * 0.55, BH)
  lg.addColorStop(0, 'rgba(255,246,226,0)')
  lg.addColorStop(0.5, 'rgba(255,246,226,0.35)')
  lg.addColorStop(1, 'rgba(255,246,226,0)')
  c.fillStyle = lg
  c.fillRect(0, 0, BL, BH)
  // brushing: fine lines along the length
  for (let i = 0; i < 700; i++) {
    const y = r() * BH
    const x = r() * BL * 0.85
    const l = 12 + r() * 80
    c.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.05 + r() * 0.09})` : `rgba(40,46,52,${0.04 + r() * 0.07})`
    c.fillRect(x, y, l, 0.18 + r() * 0.22)
  }
  // forged band along the spine: dark, hammered, with a wavy lower boundary
  const fb = 19
  c.save()
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(BL, 0)
  c.lineTo(BL, fb + 1)
  for (let x = BL; x >= 0; x -= 4) c.lineTo(x, fb + Math.sin(x * 0.21) * 0.8 + (r() - 0.5) * 0.9)
  c.closePath()
  c.clip()
  const fg = c.createLinearGradient(0, 0, 0, fb + 2)
  fg.addColorStop(0, '#41464C')
  fg.addColorStop(0.7, '#575D64')
  fg.addColorStop(1, '#6E757C')
  c.fillStyle = fg
  c.fillRect(0, 0, BL, fb + 3)
  for (let i = 0; i < 190; i++) {
    const x = r() * BL
    const y = r() * fb
    const s = 1 + r() * 2.6
    c.fillStyle = r() < 0.5 ? `rgba(20,22,26,${0.12 + r() * 0.15})` : `rgba(190,196,204,${0.08 + r() * 0.12})`
    c.beginPath()
    c.ellipse(x, y, s, s * 0.7, r() * 3, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
  c.strokeStyle = 'rgba(230,234,238,0.5)'
  c.lineWidth = 0.35
  c.beginPath()
  for (let x = 0; x <= BL; x += 4) c.lineTo(x, fb + 1.2 + Math.sin(x * 0.21) * 0.8)
  c.stroke()
  // bevel: a bright strip along the straight edge
  const bev = BH - 9
  const bg = c.createLinearGradient(0, bev, 0, BH)
  bg.addColorStop(0, '#E8ECEF')
  bg.addColorStop(0.6, '#F6F8F9')
  bg.addColorStop(1, '#D3D8DC')
  c.fillStyle = bg
  c.fillRect(0, bev, BL, BH - bev + 1)
  for (let i = 0; i < 160; i++) {
    const x = r() * BL
    c.strokeStyle = `rgba(120,128,136,${0.05 + r() * 0.08})`
    c.lineWidth = 0.2
    c.beginPath()
    c.moveTo(x, bev)
    c.lineTo(x + 3, BH)
    c.stroke()
  }
  c.fillStyle = 'rgba(60,66,72,0.45)'
  c.fillRect(0, bev - 0.3, BL, 0.5)
  c.restore()
  // the very edge: one bright line
  c.fillStyle = 'rgba(255,255,255,0.9)'
  c.fillRect(0, BH - 0.6, BL - 3, 0.6)
  // outline
  shape()
  c.strokeStyle = 'rgba(40,44,50,0.55)'
  c.lineWidth = 0.6
  c.stroke()
  // the sticker: 本刀不可拍蒜 (do not crush garlic with this knife)
  {
    const sw = 76
    const sh = 30
    const sx = 64
    const sy = 32
    c.save()
    c.shadowColor = 'rgba(0,0,0,0.25)'
    c.shadowBlur = 1.5 * TK
    c.fillStyle = '#FBFAF5'
    c.beginPath()
    c.roundRect(sx, sy, sw, sh, 2)
    c.fill()
    c.restore()
    c.strokeStyle = '#C8282C'
    c.lineWidth = 1.3
    c.beginPath()
    c.roundRect(sx + 2.4, sy + 2.4, sw - 4.8, sh - 4.8, 1.2)
    c.stroke()
    c.fillStyle = '#C8282C'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (sticker === 'zh') {
      c.font = '900 11.5px "PingFang SC","Hiragino Sans GB","Noto Sans CJK SC",sans-serif'
      c.fillText('本刀不可拍蒜', sx + sw / 2, sy + sh / 2 - 3)
      c.font = '600 4.4px system-ui,sans-serif'
      c.fillStyle = '#2B2622'
      c.fillText('DO NOT CRUSH GARLIC', sx + sw / 2, sy + sh / 2 + 7.6)
    } else {
      c.font = '900 9px system-ui,"Helvetica Neue",sans-serif'
      c.fillText('DO NOT CRUSH', sx + sw / 2, sy + sh / 2 - 4.6)
      c.fillText('GARLIC', sx + sw / 2, sy + sh / 2 + 5.4)
    }
    c.fillStyle = 'rgba(255,255,255,0.35)'
    c.fillRect(sx + 1, sy + 1, sw - 2, 3)
  }
  return img
}

let woodTex: HTMLCanvasElement | null = null
function handleEnd(): HTMLCanvasElement {
  if (woodTex) return woodTex
  const N = 64
  const img = makeCanvas(N, N)
  const c = img.getContext('2d')!
  c.translate(N / 2, N / 2)
  const g = c.createRadialGradient(-6, -6, 2, 0, 0, N / 2)
  g.addColorStop(0, '#B27A44')
  g.addColorStop(1, '#7A4A22')
  c.fillStyle = g
  c.beginPath()
  c.arc(0, 0, N / 2, 0, Math.PI * 2)
  c.fill()
  for (let i = 3; i < N / 2; i += 3.2) {
    c.strokeStyle = `rgba(70,38,14,${0.18 + (i % 2) * 0.08})`
    c.lineWidth = 0.8
    c.beginPath()
    c.arc(1.5, 1, i, 0, Math.PI * 2)
    c.stroke()
  }
  c.strokeStyle = 'rgba(40,20,6,0.6)'
  c.lineWidth = 2
  c.beginPath()
  c.arc(0, 0, N / 2 - 1, 0, Math.PI * 2)
  c.stroke()
  woodTex = img
  return img
}

export interface KnifeDraw {
  x: number
  /** world height of the edge above the board at the cut line (mm) */
  e: number
  /** 0 = working, 1 = lying flat (the sweep and the garlic smack) */
  flat: number
  /** turn about the vertical, radians (negative swings the handle right) */
  yaw: number
  juice: RGB
  /** how close the edge is to the vegetable, 0..1, for the reflection */
  near: number
  /** depth of the cut line (mm, away from the viewer); 0 at the vegetable, more for the garlic smack */
  z?: number
}

interface Frame {
  o: V3
  d: V3
  h: V3
  n: V3
}

/** The blade's frame: o on the edge at the cut line, d along the blade (heel to front), h up the face, n toward the viewer. */
export function frame(k: KnifeDraw): Frame {
  const sy = Math.sin(k.yaw)
  const cy = Math.cos(k.yaw)
  const roll0 = ROLL_DOWN + (ROLL_UP - ROLL_DOWN) * Math.min(1, Math.max(0, k.e / 110))
  const roll = roll0 + (Math.PI / 2 - roll0) * k.flat
  const d: V3 = [sy, 0, cy]
  // horizontal, square to the blade, toward the uncut side (-x)
  const side: V3 = [-cy, 0, sy]
  const h: V3 = [side[0] * Math.sin(roll), Math.cos(roll), side[2] * Math.sin(roll)]
  let n: V3 = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]]
  if (dot(n, VIEW) < 0) n = [-n[0], -n[1], -n[2]]
  return { o: [k.x, k.e, k.z ?? 0], d, h, n }
}

const at = (f: Frame, s: number, hh: number, nn = 0): V3 => [
  f.o[0] + f.d[0] * s + f.h[0] * hh + f.n[0] * nn,
  f.o[1] + f.d[1] * s + f.h[1] * hh + f.n[1] * nn,
  f.o[2] + f.d[2] * s + f.h[2] * hh + f.n[2] * nn,
]

/** World point on the blade face: s along the blade from the cut line, hh up from the edge. */
export function bladePt(k: KnifeDraw, s: number, hh: number): V3 {
  return at(frame(k), s, hh)
}

const onBoard = (p: V3): [number, number] => {
  // along the light, down to the board
  const t = p[1] / LIGHT[1]
  return P(p[0] - LIGHT[0] * t, 0, p[2] - LIGHT[2] * t)
}

/** The knife's shadow on the board: tight when the edge is down, wide and soft when it is up. */
export function drawKnifeShadow(c: CanvasRenderingContext2D, k: KnifeDraw, dk: number) {
  const f = frame(k)
  const corners = [at(f, S_BACK, 0), at(f, S_BACK + BL, 0), at(f, S_BACK + BL, BH), at(f, S_BACK, BH)].map(onBoard)
  const h0 = onBoard(at(f, S_BACK, HANDLE_H, -2))
  const h1 = onBoard(at(f, S_BACK - BOLSTER - HANDLE, HANDLE_H, -2))
  const a = Math.max(0.12, 0.44 - k.e * 0.0025)
  const blur = (1.2 + k.e * 0.1) * dk
  const OFF = 4000
  c.save()
  c.beginPath()
  c.rect(BOARD.x0, BOARD.y0, BOARD.x1 - BOARD.x0, BOARD.y1 - BOARD.y0)
  c.clip()
  c.shadowColor = `rgba(40,22,6,${a.toFixed(3)})`
  c.shadowBlur = blur
  c.shadowOffsetX = -OFF * dk
  c.translate(OFF, 0)
  c.fillStyle = '#000'
  c.beginPath()
  c.moveTo(corners[0][0], corners[0][1])
  for (let i = 1; i < 4; i++) c.lineTo(corners[i][0], corners[i][1])
  c.closePath()
  c.fill()
  c.lineCap = 'round'
  c.lineWidth = 22
  c.strokeStyle = '#000'
  c.beginPath()
  c.moveTo(h0[0], h0[1])
  c.lineTo(h1[0], h1[1])
  c.stroke()
  c.restore()
}

const quad = (c: CanvasRenderingContext2D, pts: V3[], fill: string) => {
  c.beginPath()
  pts.forEach((p, i) => {
    const [x, y] = P(p[0], p[1], p[2])
    if (i) c.lineTo(x, y)
    else c.moveTo(x, y)
  })
  c.closePath()
  c.fillStyle = fill
  c.fill()
}

/** The blade (texture under an affine map), its spine and back end, and the juice reflection low on it. */
export function drawBlade(c: CanvasRenderingContext2D, k: KnifeDraw, tex: HTMLCanvasElement) {
  const f = frame(k)
  // the 4 mm thickness: spine on top, back end toward the viewer
  quad(c, [at(f, S_BACK, BH), at(f, S_BACK + BL - 18, BH), at(f, S_BACK + BL - 18, BH, -4), at(f, S_BACK, BH, -4)], '#596067')
  quad(c, [at(f, S_BACK, 0), at(f, S_BACK, BH), at(f, S_BACK, BH, -4), at(f, S_BACK, 0, -4)], '#6B7178')
  const o = at(f, S_BACK, BH)
  const [ox, oy] = P(o[0], o[1], o[2])
  const [ax, ay] = D(f.d[0], f.d[1], f.d[2])
  const [bx, by] = D(-f.h[0], -f.h[1], -f.h[2])
  c.save()
  c.transform(ax, ay, bx, by, ox, oy)
  c.drawImage(tex, 0, 0, BL, BH)
  // the face turned toward the light is brighter, away from it darker
  const lit = dot(f.n, LIGHT)
  if (lit < 0.55) {
    c.fillStyle = `rgba(20,24,30,${((0.55 - lit) * 0.4).toFixed(3)})`
    c.fillRect(0, 0, BL, BH)
  }
  // the vegetable's colour, smeared low on the blade where it passes the cut
  if (k.near > 0.01) {
    const cz = -S_BACK
    const g = c.createRadialGradient(cz, BH - 6, 2, cz, BH - 12, 46)
    g.addColorStop(0, rgb(k.juice, 0.34 * k.near))
    g.addColorStop(0.5, rgb(k.juice, 0.12 * k.near))
    g.addColorStop(1, rgb(k.juice, 0))
    c.fillStyle = g
    c.beginPath()
    c.rect(cz - 50, BH - 40, 100, 40)
    c.fill()
  }
  c.restore()
  // the spine's lit edge
  const s0 = P(...at(f, S_BACK, BH))
  const s1 = P(...at(f, S_BACK + BL - 18, BH))
  c.strokeStyle = 'rgba(230,236,240,0.75)'
  c.lineWidth = 0.6
  c.beginPath()
  c.moveTo(s0[0], s0[1])
  c.lineTo(s1[0], s1[1])
  c.stroke()
}

/** The round wooden handle: straight out of the back end along the spine, through a short steel bolster. */
export function drawHandle(c: CanvasRenderingContext2D, k: KnifeDraw) {
  const f = frame(k)
  const seg = (s0: number, s1: number, r0: number, r1: number, cols: [string, string, string], grain: boolean, endCap: boolean) => {
    const [x0, y0] = P(...at(f, s0, HANDLE_H, -2))
    const [x1, y1] = P(...at(f, s1, HANDLE_H, -2))
    const dx = x1 - x0
    const dy = y1 - y0
    const L = Math.hypot(dx, dy) || 1
    const nx = -dy / L
    const ny = dx / L
    c.save()
    c.beginPath()
    c.moveTo(x0 + nx * r0, y0 + ny * r0)
    c.lineTo(x1 + nx * r1, y1 + ny * r1)
    c.lineTo(x1 - nx * r1, y1 - ny * r1)
    c.lineTo(x0 - nx * r0, y0 - ny * r0)
    c.closePath()
    // lit from the upper left: whichever side of the handle faces up-left is the light side
    const sgn = nx * -0.6 + ny * -0.8 > 0 ? 1 : -1
    const g = c.createLinearGradient(x0 + nx * r0 * sgn, y0 + ny * r0 * sgn, x0 - nx * r0 * sgn, y0 - ny * r0 * sgn)
    g.addColorStop(0, cols[0])
    g.addColorStop(0.32, cols[1])
    g.addColorStop(1, cols[2])
    c.fillStyle = g
    c.fill()
    if (grain) {
      c.clip()
      const r = rng(9)
      for (let i = 0; i < 18; i++) {
        const q = (r() - 0.5) * 1.8
        c.strokeStyle = `rgba(60,30,10,${0.12 + r() * 0.14})`
        c.lineWidth = 0.5 + r() * 0.6
        c.beginPath()
        const w0 = r() * 0.3
        c.moveTo(x0 + nx * r0 * q + dx * w0, y0 + ny * r0 * q + dy * w0)
        c.bezierCurveTo(x0 + nx * r0 * (q + 0.1) + dx * 0.4, y0 + ny * r0 * (q + 0.1) + dy * 0.4, x0 + nx * r0 * (q - 0.1) + dx * 0.7, y0 + ny * r0 * (q - 0.1) + dy * 0.7, x1 + nx * r1 * q, y1 + ny * r1 * q)
        c.stroke()
      }
      c.strokeStyle = 'rgba(255,220,170,0.35)'
      c.lineWidth = 1.2
      c.beginPath()
      c.moveTo(x0 + nx * r0 * 0.62 * sgn, y0 + ny * r0 * 0.62 * sgn)
      c.lineTo(x1 + nx * r1 * 0.62 * sgn, y1 + ny * r1 * 0.62 * sgn)
      c.stroke()
    }
    c.restore()
    if (endCap) {
      // the end grain, facing the viewer
      const [wx, wy] = D(f.h[0], f.h[1], f.h[2])
      const [ux, uy] = D(f.n[0], f.n[1], f.n[2])
      c.save()
      c.transform(ux * r1, uy * r1, wx * r1, wy * r1, x1, y1)
      c.drawImage(handleEnd(), -1, -1, 2, 2)
      c.restore()
    }
  }
  seg(S_BACK + 4, S_BACK - BOLSTER, 9.5, 11, ['#F0F2F4', '#C4CACF', '#6A7178'], false, false)
  seg(S_BACK - BOLSTER, S_BACK - BOLSTER - HANDLE, 11.5, 13, ['#B07A44', '#8C5A2C', '#4E2E12'], true, true)
}

/** The leftmost screen x (design px) of the handle (the blade's spine may run off a little at the far left). */
export function leftmostX(k: KnifeDraw) {
  const f = frame(k)
  let m = Infinity
  for (const p of [at(f, S_BACK, 0), at(f, S_BACK - BOLSTER - HANDLE, HANDLE_H)]) m = Math.min(m, P(p[0], p[1], p[2])[0])
  return m - 14
}
