// The cleaver (菜刀): a brushed steel blade with a dark forged band along the spine, a bright bevel, a white sticker,
// and a round wooden handle toward the viewer. The blade plane is x = knifeX (it cuts straight across); it is turned
// a few degrees toward the viewer for drawing only, so its face reads.
import { BOARD, CY, D, KX, P, SZ, YB, type RGB, type V3, makeCanvas, rgb, rng } from './geom'

export const BL = 178 // blade length along z (mm)
export const BH = 92 // blade height (mm)
export const Z_HEEL = -104 // heel end (toward the viewer)
const YAW = (18 * Math.PI) / 180
const SY = Math.sin(YAW)
const CYW = Math.cos(YAW)
const TK = 3 // texture px per mm

/** Screen direction of one mm along the blade (heel -> tip). */
export const BU: [number, number] = [SY + KX * CYW, -SZ * CYW]

export type Sticker = 'zh' | 'en'

export function bakeBlade(sticker: Sticker): HTMLCanvasElement {
  const W = BL * TK
  const H = BH * TK
  const img = makeCanvas(W, H)
  const c = img.getContext('2d')!
  c.scale(TK, TK)
  const r = rng(3)
  const shape = () => {
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(BL - 7, 0)
    c.quadraticCurveTo(BL, 0, BL, 7)
    c.lineTo(BL, BH - 14)
    c.quadraticCurveTo(BL, BH - 1, BL - 14, BH)
    // the edge, a slight belly
    c.quadraticCurveTo(BL * 0.5, BH + 1.6, 2, BH - 2.5)
    c.lineTo(0, BH - 3)
    c.closePath()
  }
  shape()
  c.save()
  c.clip()
  // steel, reflecting a dim warm kitchen: a soft band of light across the middle
  const g = c.createLinearGradient(0, 0, BL * 0.35, BH)
  g.addColorStop(0, '#9EA5AC')
  g.addColorStop(0.35, '#C9CED3')
  g.addColorStop(0.55, '#DCE0E3')
  g.addColorStop(0.8, '#B3B9BF')
  g.addColorStop(1, '#A2A9B0')
  c.fillStyle = g
  c.fillRect(0, 0, BL, BH)
  // brushing: fine lines along the length
  for (let i = 0; i < 520; i++) {
    const y = r() * BH
    const x = r() * BL * 0.8
    const l = 10 + r() * 70
    c.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.05 + r() * 0.09})` : `rgba(40,46,52,${0.04 + r() * 0.07})`
    c.fillRect(x, y, l, 0.18 + r() * 0.22)
  }
  // forged band along the spine: dark, hammered, with a wavy lower boundary
  const fb = 21
  c.save()
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(BL, 0)
  c.lineTo(BL, fb + 1)
  for (let x = BL; x >= 0; x -= 4) c.lineTo(x, fb + Math.sin(x * 0.21) * 0.8 + (r() - 0.5) * 0.9)
  c.closePath()
  c.clip()
  const fg = c.createLinearGradient(0, 0, 0, fb + 2)
  fg.addColorStop(0, '#4A4F55')
  fg.addColorStop(0.7, '#5F656C')
  fg.addColorStop(1, '#757C83')
  c.fillStyle = fg
  c.fillRect(0, 0, BL, fb + 3)
  for (let i = 0; i < 160; i++) {
    const x = r() * BL
    const y = r() * fb
    const s = 1 + r() * 2.6
    c.fillStyle = r() < 0.5 ? `rgba(20,22,26,${0.12 + r() * 0.15})` : `rgba(190,196,204,${0.08 + r() * 0.12})`
    c.beginPath()
    c.ellipse(x, y, s, s * 0.7, r() * 3, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
  // the line where forged meets ground steel
  c.strokeStyle = 'rgba(230,234,238,0.5)'
  c.lineWidth = 0.35
  c.beginPath()
  for (let x = 0; x <= BL; x += 4) c.lineTo(x, fb + 1.2 + Math.sin(x * 0.21) * 0.8)
  c.stroke()
  // bevel: a bright strip along the edge, ground at a different angle
  const bev = BH - 10
  const bg = c.createLinearGradient(0, bev, 0, BH)
  bg.addColorStop(0, '#E6EAED')
  bg.addColorStop(0.6, '#F4F6F7')
  bg.addColorStop(1, '#D3D8DC')
  c.fillStyle = bg
  c.beginPath()
  c.moveTo(0, bev - 1.5)
  c.quadraticCurveTo(BL * 0.5, bev + 0.6, BL, bev - 2)
  c.lineTo(BL, BH + 2)
  c.lineTo(0, BH + 2)
  c.closePath()
  c.fill()
  for (let i = 0; i < 140; i++) {
    const x = r() * BL
    c.strokeStyle = `rgba(120,128,136,${0.05 + r() * 0.08})`
    c.lineWidth = 0.2
    c.beginPath()
    c.moveTo(x, bev)
    c.lineTo(x + 3, BH)
    c.stroke()
  }
  c.strokeStyle = 'rgba(60,66,72,0.45)'
  c.lineWidth = 0.5
  c.beginPath()
  c.moveTo(0, bev - 1.5)
  c.quadraticCurveTo(BL * 0.5, bev + 0.6, BL, bev - 2)
  c.stroke()
  c.restore()
  // the very edge: one bright line
  c.strokeStyle = 'rgba(255,255,255,0.9)'
  c.lineWidth = 0.6
  c.beginPath()
  c.moveTo(BL - 14, BH - 0.3)
  c.quadraticCurveTo(BL * 0.5, BH + 1.3, 2, BH - 2.8)
  c.stroke()
  // outline
  shape()
  c.strokeStyle = 'rgba(40,44,50,0.55)'
  c.lineWidth = 0.6
  c.stroke()
  // the sticker: 本刀不可拍蒜 (do not crush garlic with this knife)
  {
    const sx = 26
    const sy = 32
    const sw = 70
    const sh = 26
    c.save()
    c.shadowColor = 'rgba(0,0,0,0.25)'
    c.shadowBlur = 1.5 * TK
    c.fillStyle = '#FBFAF5'
    c.beginPath()
    c.roundRect(sx, sy, sw, sh, 2)
    c.fill()
    c.restore()
    c.strokeStyle = '#C8282C'
    c.lineWidth = 1.2
    c.beginPath()
    c.roundRect(sx + 2.2, sy + 2.2, sw - 4.4, sh - 4.4, 1.2)
    c.stroke()
    c.fillStyle = '#C8282C'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (sticker === 'zh') {
      c.font = '900 10.5px "PingFang SC","Hiragino Sans GB","Noto Sans CJK SC",sans-serif'
      c.fillText('本刀不可拍蒜', sx + sw / 2, sy + sh / 2 - 2.6)
      c.font = '600 4.2px system-ui,sans-serif'
      c.fillStyle = '#2B2622'
      c.fillText('DO NOT CRUSH GARLIC', sx + sw / 2, sy + sh / 2 + 6.6)
    } else {
      c.font = '900 8.2px system-ui,"Helvetica Neue",sans-serif'
      c.fillText('DO NOT CRUSH', sx + sw / 2, sy + sh / 2 - 4)
      c.fillText('GARLIC', sx + sw / 2, sy + sh / 2 + 4.8)
    }
    // the sticker's own slight sheen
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
  /** world height of the edge above the board at z = 0 (mm) */
  e: number
  /** 0 = upright, 1 = flat (for the sweep and the garlic smack) */
  flat: number
  juice: RGB
  /** how close the edge is to the vegetable, 0..1, for the reflection */
  near: number
}

/** World point on the blade: s = distance along the blade from the cutting line (heel negative), h = height above the edge. */
export function bladePt(k: KnifeDraw, s: number, h: number): V3 {
  if (k.flat > 0) {
    // flat: the blade tips over toward +x around its edge, rising off the board by its spine
    const a = (k.flat * Math.PI) / 2
    return [k.x + SY * s + Math.sin(a) * h, k.e + Math.cos(a) * h, CYW * s]
  }
  return [k.x + SY * s, k.e + h, CYW * s]
}

/** The blade's shadow on the board: tight when the edge is down, wide and soft when it is up. */
export function drawKnifeShadow(c: CanvasRenderingContext2D, k: KnifeDraw, dk: number) {
  const lift = k.e
  const k0 = 0.28 // light slope: shadow moves right this much per mm of height
  const z0 = Z_HEEL
  const z1 = Z_HEEL + BL
  const a = Math.max(0.1, 0.42 - lift * 0.0028)
  const blur = (1.2 + lift * 0.13) * dk
  const pts: [number, number][] = [
    P(k.x + SY * z0 + lift * k0, 0, CYW * z0),
    P(k.x + SY * z1 + lift * k0, 0, CYW * z1),
    P(k.x + SY * z1 + (lift + BH * (1 - k.flat)) * k0 + 2 + k.flat * BH, 0, CYW * z1),
    P(k.x + SY * z0 + (lift + BH * (1 - k.flat)) * k0 + 2 + k.flat * BH, 0, CYW * z0),
  ]
  // the handle's shadow too
  const hz0 = Z_HEEL - 8
  const hz1 = Z_HEEL - 118
  const hy = lift + BH * 0.64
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
  c.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < 4; i++) c.lineTo(pts[i][0], pts[i][1])
  c.closePath()
  c.fill()
  c.lineCap = 'round'
  c.lineWidth = 20
  c.strokeStyle = '#000'
  const h0 = P(k.x + SY * hz0 + hy * k0, 0, CYW * hz0)
  const h1 = P(k.x + SY * hz1 + hy * k0, 0, CYW * hz1)
  c.beginPath()
  c.moveTo(h0[0], h0[1])
  c.lineTo(h1[0], h1[1])
  c.stroke()
  c.restore()
}

/** The blade itself (texture under an affine map), its spine and heel, and the juice reflection low on it. */
export function drawBlade(c: CanvasRenderingContext2D, k: KnifeDraw, tex: HTMLCanvasElement) {
  // texture (0,0) = heel, spine; x along the blade; y down to the edge
  const o = bladePt(k, Z_HEEL, BH)
  const ex = bladePt(k, Z_HEEL + 1, BH)
  const ey = bladePt(k, Z_HEEL, BH - 1)
  const [ox, oy] = P(o[0], o[1], o[2])
  const [ax, ay] = P(ex[0], ex[1], ex[2])
  const [bx, by] = P(ey[0], ey[1], ey[2])
  // the spine's top face (4 mm thick), seen from above
  {
    const s0 = P(o[0] - 4, o[1], o[2])
    const t = bladePt(k, Z_HEEL + BL - 6, BH)
    const s1 = P(t[0] - 4, t[1], t[2])
    const s2 = P(t[0], t[1], t[2])
    c.fillStyle = '#5B6168'
    c.beginPath()
    c.moveTo(ox, oy)
    c.lineTo(s0[0], s0[1])
    c.lineTo(s1[0], s1[1])
    c.lineTo(s2[0], s2[1])
    c.closePath()
    c.fill()
    c.strokeStyle = 'rgba(220,226,232,0.7)'
    c.lineWidth = 0.6
    c.beginPath()
    c.moveTo(s0[0], s0[1])
    c.lineTo(s1[0], s1[1])
    c.stroke()
  }
  c.save()
  c.transform(ax - ox, ay - oy, bx - ox, by - oy, ox, oy)
  c.drawImage(tex, 0, 0, BL, BH)
  // the vegetable's colour, smeared low on the blade where it passes the cut
  if (k.near > 0.01) {
    const cz = -Z_HEEL
    const g = c.createRadialGradient(cz, BH - 6, 2, cz, BH - 12, 46)
    g.addColorStop(0, rgb(k.juice, 0.34 * k.near))
    g.addColorStop(0.5, rgb(k.juice, 0.12 * k.near))
    g.addColorStop(1, rgb(k.juice, 0))
    c.fillStyle = g
    c.beginPath()
    c.rect(cz - 50, BH - 40, 100, 42)
    c.fill()
  }
  c.restore()
  // the heel end, its 4 mm thickness facing the viewer
  {
    const a0 = P(o[0], o[1], o[2])
    const e0p = bladePt(k, Z_HEEL, 3)
    const a1 = P(e0p[0], e0p[1], e0p[2])
    c.fillStyle = '#6B7178'
    c.beginPath()
    c.moveTo(a0[0], a0[1])
    c.lineTo(a1[0], a1[1])
    c.lineTo(a1[0] - 4, a1[1])
    c.lineTo(a0[0] - 4, a0[1])
    c.closePath()
    c.fill()
  }
}

/** The round wooden handle with a steel ferrule, running from the heel toward the viewer. */
export function drawHandle(c: CanvasRenderingContext2D, k: KnifeDraw) {
  const hy = BH * 0.64
  const seg = (s0: number, s1: number, r0: number, r1: number, cols: [string, string, string], grain: boolean, endCap: boolean) => {
    const p0 = bladePt(k, s0, hy)
    const p1 = bladePt(k, s1, hy)
    p0[0] -= 2
    p1[0] -= 2
    const [x0, y0] = P(p0[0], p0[1], p0[2])
    const [x1, y1] = P(p1[0], p1[1], p1[2])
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
    const g = c.createLinearGradient(x0 + nx * r0, y0 + ny * r0, x0 - nx * r0, y0 - ny * r0)
    g.addColorStop(0, cols[0])
    g.addColorStop(0.32, cols[1])
    g.addColorStop(1, cols[2])
    c.fillStyle = g
    c.fill()
    if (grain) {
      c.clip()
      const r = rng(9)
      for (let i = 0; i < 18; i++) {
        const f = (r() - 0.5) * 1.8
        c.strokeStyle = `rgba(60,30,10,${0.12 + r() * 0.14})`
        c.lineWidth = 0.5 + r() * 0.6
        c.beginPath()
        const w0 = r() * 0.3
        c.moveTo(x0 + nx * r0 * f + dx * w0, y0 + ny * r0 * f + dy * w0)
        c.bezierCurveTo(x0 + nx * r0 * (f + 0.1) + dx * 0.4, y0 + ny * r0 * (f + 0.1) + dy * 0.4, x0 + nx * r0 * (f - 0.1) + dx * 0.7, y0 + ny * r0 * (f - 0.1) + dy * 0.7, x1 + nx * r1 * f, y1 + ny * r1 * f)
        c.stroke()
      }
      // the lit edge along the top
      c.strokeStyle = 'rgba(255,220,170,0.35)'
      c.lineWidth = 1.2
      c.beginPath()
      c.moveTo(x0 + nx * r0 * 0.62, y0 + ny * r0 * 0.62)
      c.lineTo(x1 + nx * r1 * 0.62, y1 + ny * r1 * 0.62)
      c.stroke()
    }
    c.restore()
    if (endCap) {
      // the end grain, an ellipse facing the viewer
      const [wx, wy] = D(CYW, 0, -SY)
      const [ux, uy] = D(0, 1, 0)
      c.save()
      c.transform(wx * r1, wy * r1, -ux * r1 * 1.0, -uy * r1, x1, y1)
      c.drawImage(handleEnd(), -1, -1, 2, 2)
      c.restore()
    }
  }
  // tang shoulder (bolster), ferrule, wood
  seg(Z_HEEL + 2, Z_HEEL - 9, 7.5, 8.5, ['#E4E8EB', '#B9C0C6', '#6E757C'], false, false)
  seg(Z_HEEL - 9, Z_HEEL - 22, 11.2, 11.6, ['#F0F2F4', '#C4CACF', '#6A7178'], false, false)
  seg(Z_HEEL - 22, Z_HEEL - 122, 11.4, 12.6, ['#B07A44', '#8C5A2C', '#4E2E12'], true, true)
}

export const KNIFE_Y = (e: number) => YB - CY * e
