// The kitchen at night: white tile, a speckled stone counter a little out of focus, one warm under-cabinet light
// from above left, and an end-grain bamboo board with years of knife marks.
import { BOARD, CY, KX, SZ, WALL, YB, type Sprite, makeCanvas, rng } from './geom'

export interface View {
  /** design px -> css px */
  s: number
  ox: number
  oy: number
  w: number
  h: number
  dpr: number
}

/** The whole screen behind the board (screen-space image). */
export function bakeBackground(v: View): HTMLCanvasElement {
  const W = Math.round(v.w * v.dpr)
  const H = Math.round(v.h * v.dpr)
  const img = makeCanvas(W, H)
  const c = img.getContext('2d')!
  const k = v.s * v.dpr
  c.setTransform(k, 0, 0, k, v.ox * v.dpr, v.oy * v.dpr)
  const x0 = -v.ox / v.s - 2
  const x1 = (v.w - v.ox) / v.s + 2
  const y0 = -v.oy / v.s - 2
  const y1 = (v.h - v.oy) / v.s + 2
  const r = rng(31)

  // --- counter: speckled grey stone, drawn small then scaled up and softened so it sits a little out of focus ---
  {
    const q = 1.2 // px per design px in the soft layer
    const cw = Math.ceil((x1 - x0) * q)
    const ch = Math.ceil((y1 - WALL) * q)
    const soft = makeCanvas(cw, ch)
    const sc = soft.getContext('2d')!
    sc.fillStyle = '#77726B'
    sc.fillRect(0, 0, cw, ch)
    // broad cloudy variation in the stone
    for (let i = 0; i < 40; i++) {
      const gx = r() * cw
      const gy = r() * ch
      const gr = (30 + r() * 90) * q
      const g = sc.createRadialGradient(gx, gy, 0, gx, gy, gr)
      const lt = r() < 0.5
      g.addColorStop(0, lt ? 'rgba(160,152,140,0.16)' : 'rgba(40,36,32,0.16)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      sc.fillStyle = g
      sc.fillRect(gx - gr, gy - gr, gr * 2, gr * 2)
    }
    // grains: dark, pale, and a few warm flecks
    const n = Math.floor(((x1 - x0) * (y1 - WALL)) / 7)
    for (let i = 0; i < n; i++) {
      const k = r()
      const gx = r() * cw
      const gy = r() * ch
      const gr = (0.35 + r() * r() * 1.6) * q
      sc.fillStyle = k < 0.5 ? `rgba(28,24,22,${0.25 + r() * 0.45})` : k < 0.88 ? `rgba(196,190,180,${0.2 + r() * 0.4})` : `rgba(150,104,70,${0.3 + r() * 0.4})`
      sc.beginPath()
      sc.arc(gx, gy, gr, 0, Math.PI * 2)
      sc.fill()
    }
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    c.filter = `blur(${(0.9 * k).toFixed(2)}px)`
    c.drawImage(soft, x0, WALL, x1 - x0, y1 - WALL)
    c.filter = 'none'
    // the counter recedes: a slight sheen toward the wall
    const sh = c.createLinearGradient(0, WALL, 0, WALL + 70)
    sh.addColorStop(0, 'rgba(255,236,200,0.22)')
    sh.addColorStop(1, 'rgba(255,236,200,0)')
    c.fillStyle = sh
    c.fillRect(x0, WALL, x1 - x0, 70)
    // the front edge of the counter is far below the board, in the dark
    const fall = c.createLinearGradient(0, BOARD.y1 - 10, 0, Math.max(y1, 660))
    fall.addColorStop(0, 'rgba(20,12,6,0)')
    fall.addColorStop(1, 'rgba(20,12,6,0.55)')
    c.fillStyle = fall
    c.fillRect(x0, BOARD.y1 - 10, x1 - x0, Math.max(y1, 660) - BOARD.y1 + 10)
  }

  // --- the wall: white subway tile ---
  {
    c.fillStyle = '#D9D3C8' // grout
    c.fillRect(x0, y0, x1 - x0, WALL - y0)
    const tw = 150
    const th = 75 * CY + 0.5 // tiles are on the wall, seen from a little above
    let row = 0
    for (let y = WALL - th; y > y0 - th; y -= th, row++) {
      const off = row % 2 ? tw / 2 : 0
      for (let x = Math.floor((x0 - off) / tw) * tw + off - tw; x < x1 + tw; x += tw) {
        const gx = x + 1.2
        const gy = y + 1.2
        const w = tw - 2.4
        const h = th - 2.4
        const g = c.createLinearGradient(0, gy, 0, gy + h)
        g.addColorStop(0, '#F7F4EE')
        g.addColorStop(0.55, '#EEEAE2')
        g.addColorStop(1, '#E2DDD3')
        c.fillStyle = g
        roundRect(c, gx, gy, w, h, 3)
        c.fill()
        // the glaze catches the light along the top bevel
        c.fillStyle = 'rgba(255,255,255,0.55)'
        c.fillRect(gx + 3, gy + 0.6, w - 6, 1.1)
        c.fillStyle = 'rgba(120,100,80,0.10)'
        c.fillRect(gx + 2, gy + h - 1.4, w - 4, 1.2)
        // a slight waviness in the glaze
        c.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.06})`
        c.beginPath()
        c.ellipse(gx + w * (0.3 + r() * 0.4), gy + h * 0.45, w * 0.35, h * 0.22, 0, 0, Math.PI * 2)
        c.fill()
      }
    }
    // the light's reflection, stretched down the glossy tile
    const refl = c.createRadialGradient(50, 10, 2, 50, 30, 90)
    refl.addColorStop(0, 'rgba(255,246,222,0.75)')
    refl.addColorStop(0.3, 'rgba(255,238,205,0.25)')
    refl.addColorStop(1, 'rgba(255,238,205,0)')
    c.fillStyle = refl
    c.fillRect(x0, y0, x1 - x0, WALL - y0)
    // falloff across the wall away from the light
    const wf = c.createLinearGradient(x0, 0, x1, 0)
    wf.addColorStop(0, 'rgba(40,24,10,0)')
    wf.addColorStop(1, 'rgba(40,24,10,0.30)')
    c.fillStyle = wf
    c.fillRect(x0, y0, x1 - x0, WALL - y0)
    // where wall meets counter: a crisp shadow line and a bead of silicone
    c.fillStyle = 'rgba(30,20,12,0.45)'
    c.fillRect(x0, WALL - 1.5, x1 - x0, 2.5)
    const ao = c.createLinearGradient(0, WALL, 0, WALL + 18)
    ao.addColorStop(0, 'rgba(30,20,12,0.35)')
    ao.addColorStop(1, 'rgba(30,20,12,0)')
    c.fillStyle = ao
    c.fillRect(x0, WALL, x1 - x0, 18)
  }

  // --- the light: one warm pool from above left, the rest of the kitchen dark ---
  {
    c.globalCompositeOperation = 'multiply'
    const dark = c.createRadialGradient(50, 40, 30, 110, 190, 560)
    dark.addColorStop(0, 'rgb(255,250,238)')
    dark.addColorStop(0.45, 'rgb(214,192,160)')
    dark.addColorStop(1, 'rgb(70,52,38)')
    c.fillStyle = dark
    c.fillRect(x0, y0, x1 - x0, y1 - y0)
    c.globalCompositeOperation = 'source-over'
    // the under-cabinet light strip itself, just above the top of the screen on phones
    const strip = c.createLinearGradient(0, y0, 0, Math.min(y0 + 60, 40))
    strip.addColorStop(0, 'rgba(255,236,196,0.35)')
    strip.addColorStop(1, 'rgba(255,236,196,0)')
    c.fillStyle = strip
    c.fillRect(x0, y0, x1 - x0, Math.min(y0 + 60, 40) - y0)
  }

  // --- the board's shadow on the counter ---
  {
    c.save()
    c.shadowColor = 'rgba(18,10,4,0.55)'
    c.shadowBlur = 22 * k
    c.shadowOffsetX = 6 * k
    c.shadowOffsetY = 14 * k
    c.fillStyle = 'rgba(18,10,4,0.5)'
    roundRect(c, BOARD.x0 + 4, BOARD.y0 + 10, BOARD.x1 - BOARD.x0 - 8, BOARD.y1 - BOARD.y0 + BOARD.thick - 6, 12)
    c.fill()
    c.restore()
  }
  return img
}

export function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.lineTo(x + w - r, y)
  c.quadraticCurveTo(x + w, y, x + w, y + r)
  c.lineTo(x + w, y + h - r)
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  c.lineTo(x + r, y + h)
  c.quadraticCurveTo(x, y + h, x, y + h - r)
  c.lineTo(x, y + r)
  c.quadraticCurveTo(x, y, x + r, y)
  c.closePath()
}

/** Screen direction of a knife mark: along the blade edge, (sin yaw, 0, cos yaw) on the board. */
export function markDir(yaw: number): [number, number] {
  const dx = Math.sin(yaw) + KX * Math.cos(yaw)
  const dy = -SZ * Math.cos(yaw)
  const l = Math.hypot(dx, dy)
  return [dx / l, dy / l]
}

/** End-grain bamboo board with its old knife marks, juice groove and wet patch (design space sprite). */
export function bakeBoard(R: number): Sprite {
  const pad = 4
  const x = BOARD.x0 - pad
  const y = BOARD.y0 - pad
  const w = BOARD.x1 - BOARD.x0 + pad * 2
  const h = BOARD.y1 - BOARD.y0 + BOARD.thick + pad * 2
  const img = makeCanvas(w * R, h * R)
  const c = img.getContext('2d')!
  c.scale(R, R)
  c.translate(-x, -y)
  const r = rng(77)
  const bx = BOARD.x0
  const by = BOARD.y0
  const bw = BOARD.x1 - BOARD.x0
  const bh = BOARD.y1 - BOARD.y0
  const RAD = 9

  // front edge (thickness): side grain, darker, laminated strips
  c.save()
  roundRect(c, bx, by + 20, bw, bh - 20 + BOARD.thick, RAD)
  c.clip()
  const fe = c.createLinearGradient(0, BOARD.y1, 0, BOARD.y1 + BOARD.thick)
  fe.addColorStop(0, '#A9783F')
  fe.addColorStop(0.5, '#93652F')
  fe.addColorStop(1, '#6E4A22')
  c.fillStyle = fe
  c.fillRect(bx, BOARD.y1 - 2, bw, BOARD.thick + 4)
  for (let i = 0; i < 70; i++) {
    const lx = bx + r() * bw
    c.fillStyle = `rgba(60,36,14,${0.1 + r() * 0.15})`
    c.fillRect(lx, BOARD.y1, 0.6 + r() * 1.2, BOARD.thick)
  }
  // bamboo node lines on the side
  for (let lx = bx + 6; lx < bx + bw; lx += 19 + r() * 6) {
    c.fillStyle = 'rgba(50,30,10,0.22)'
    c.fillRect(lx, BOARD.y1 + 2, 1, BOARD.thick - 3)
  }
  c.restore()

  // top: end-grain tiles
  c.save()
  roundRect(c, bx, by, bw, bh, RAD)
  c.clip()
  const base = c.createLinearGradient(bx, by, bx + bw * 0.6, by + bh)
  base.addColorStop(0, '#DDB780')
  base.addColorStop(1, '#BC8D51')
  c.fillStyle = base
  c.fillRect(bx, by, bw, bh)
  // tiles: bamboo strips cut across, in staggered rows, each with its own tone and a dense side of fibre dots
  const TH = 15 * SZ + 3
  let row = 0
  for (let ty = by; ty < by + bh; ty += TH, row++) {
    const tw0 = 6.5
    let tx = bx - (row % 2 ? tw0 / 2 : 0)
    while (tx < bx + bw) {
      const tw = tw0 * (0.85 + r() * 0.35)
      const tone = r()
      const a = (tone - 0.5) * 0.16
      c.fillStyle = a > 0 ? `rgba(255,236,196,${a})` : `rgba(110,64,20,${-a})`
      c.fillRect(tx, ty, tw, TH)
      // fibre dots: denser toward the outer skin of the culm (one side of the tile)
      const n = 7 + ((r() * 6) | 0)
      for (let i = 0; i < n; i++) {
        const u = Math.pow(r(), 1.8)
        const dx = tx + (row % 2 ? u : 1 - u) * tw
        const dy = ty + r() * TH
        c.fillStyle = `rgba(96,56,18,${0.12 + r() * 0.16})`
        c.fillRect(dx, dy, 0.55, 0.9 + r() * 0.8)
      }
      // seam
      c.fillStyle = 'rgba(92,56,20,0.16)'
      c.fillRect(tx, ty, 0.45, TH)
      tx += tw
    }
    c.fillStyle = 'rgba(92,56,20,0.2)'
    c.fillRect(bx, ty, bw, 0.5)
  }

  // old knife marks, all running one way (along the edge of a blade that cuts across)
  for (let i = 0; i < 520; i++) {
    // the knife is square to the vegetable, turned a little when it works near the left end
    const [mx, my] = markDir(r() < 0.7 ? 0 : -r() * 0.42)
    // concentrated where the cutting happens
    const cx = bx + 18 + Math.pow(r(), 0.8) * (bw - 30) + (r() - 0.5) * 30
    const cy = by + 16 + r() * (bh - 32)
    const len = 14 + r() * r() * 120
    const a = 0.05 + r() * 0.11
    const ox = (r() - 0.5) * 0.08
    c.strokeStyle = `rgba(255,240,214,${a})`
    c.lineWidth = 0.5 + r() * 0.5
    c.beginPath()
    c.moveTo(cx - mx * len * 0.5, cy - my * len * 0.5)
    c.lineTo(cx + (mx + ox) * len * 0.5, cy + my * len * 0.5)
    c.stroke()
    c.strokeStyle = `rgba(70,40,12,${a * 0.9})`
    c.lineWidth = 0.35
    c.beginPath()
    c.moveTo(cx - mx * len * 0.5 + 0.5, cy - my * len * 0.5)
    c.lineTo(cx + (mx + ox) * len * 0.5 + 0.5, cy + my * len * 0.5)
    c.stroke()
  }
  // a few scratches running across the other way, from wiping
  for (let i = 0; i < 26; i++) {
    const cx = bx + 20 + r() * (bw - 40)
    const cy = by + 20 + r() * (bh - 40)
    const len = 20 + r() * 50
    c.strokeStyle = `rgba(255,240,214,${0.04 + r() * 0.05})`
    c.lineWidth = 0.5
    c.beginPath()
    c.moveTo(cx - len / 2, cy + (r() - 0.5) * 3)
    c.lineTo(cx + len / 2, cy + (r() - 0.5) * 3)
    c.stroke()
  }

  // the wet patch where the vegetables always sit: darker, slightly glossy
  {
    c.save()
    c.globalCompositeOperation = 'multiply'
    c.translate(130, YB + 4)
    c.scale(1, 0.32)
    const g = c.createRadialGradient(0, 0, 8, 0, 0, 140)
    g.addColorStop(0, 'rgba(150,104,62,0.55)')
    g.addColorStop(0.6, 'rgba(170,124,80,0.30)')
    g.addColorStop(1, 'rgba(200,160,110,0)')
    c.fillStyle = g
    c.beginPath()
    c.arc(0, 0, 140, 0, Math.PI * 2)
    c.fill()
    c.restore()
    // tiny water drops, some dried, some wet
    c.save()
    for (let i = 0; i < 40; i++) {
      const dx = 24 + r() * 240
      const dy = YB - 30 + r() * 60
      const s = 0.6 + r() * 1.6
      c.fillStyle = 'rgba(90,58,26,0.18)'
      c.beginPath()
      c.ellipse(dx, dy, s, s * 0.7, 0, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = 'rgba(255,250,236,0.45)'
      c.beginPath()
      c.ellipse(dx - s * 0.3, dy - s * 0.25, s * 0.35, s * 0.25, 0, 0, Math.PI * 2)
      c.fill()
    }
    c.restore()
  }

  // juice groove: a channel 12 mm in from the edge, all the way round
  {
    const gi = 11
    c.save()
    c.lineJoin = 'round'
    c.strokeStyle = 'rgba(96,58,22,0.5)'
    c.lineWidth = 4.5
    roundRect(c, bx + gi, by + gi, bw - gi * 2, bh - gi * 2, RAD)
    c.stroke()
    c.strokeStyle = 'rgba(70,40,14,0.45)'
    c.lineWidth = 1.2
    roundRect(c, bx + gi - 1.2, by + gi - 1.4, bw - gi * 2 + 2.4, bh - gi * 2 + 2.8, RAD + 1)
    c.stroke()
    c.strokeStyle = 'rgba(255,236,200,0.38)'
    c.lineWidth = 0.9
    roundRect(c, bx + gi + 1.6, by + gi + 1.8, bw - gi * 2 - 3.2, bh - gi * 2 - 3.6, RAD - 1)
    c.stroke()
    c.restore()
  }

  // light falls off across the board: lit from the top left, darker toward the front right
  {
    c.globalCompositeOperation = 'multiply'
    const g = c.createLinearGradient(bx, by, bx + bw * 0.7, by + bh * 1.2)
    g.addColorStop(0, 'rgb(255,250,240)')
    g.addColorStop(1, 'rgb(176,150,124)')
    c.fillStyle = g
    c.fillRect(bx, by, bw, bh)
    c.globalCompositeOperation = 'source-over'
    const sheen = c.createRadialGradient(bx + 60, by + 30, 4, bx + 60, by + 30, 180)
    sheen.addColorStop(0, 'rgba(255,240,210,0.22)')
    sheen.addColorStop(1, 'rgba(255,240,210,0)')
    c.fillStyle = sheen
    c.fillRect(bx, by, bw, bh)
  }
  c.restore()

  // the rounded top edge catches the light
  c.save()
  c.strokeStyle = 'rgba(255,236,200,0.55)'
  c.lineWidth = 1
  c.beginPath()
  c.moveTo(bx + RAD, by + 0.6)
  c.lineTo(bx + bw - RAD, by + 0.6)
  c.stroke()
  c.strokeStyle = 'rgba(255,230,190,0.35)'
  c.beginPath()
  c.moveTo(bx + RAD, BOARD.y1 - 0.4)
  c.lineTo(bx + bw - RAD, BOARD.y1 - 0.4)
  c.stroke()
  c.restore()
  return { img, x, y, w, h }
}

/** A fresh knife mark at x (world), drawn live: pale cut fibres and a hairline. */
export function drawMark(c: CanvasRenderingContext2D, x: number, a: number, yaw: number) {
  // the blade's edge on the board: along (sin yaw, 0, cos yaw), only where the blade is (z -70 .. 110)
  const sy = Math.sin(yaw)
  const cy = Math.cos(yaw)
  const z0 = Math.max(-70, (YB - (BOARD.y1 - 8)) / (SZ * cy))
  const z1 = Math.min(110, (YB - (BOARD.y0 + 8)) / (SZ * cy))
  const p0x = x + (sy + KX * cy) * z0
  const p0y = YB - SZ * cy * z0
  const p1x = x + (sy + KX * cy) * z1
  const p1y = YB - SZ * cy * z1
  c.strokeStyle = `rgba(255,242,220,${0.16 * a})`
  c.lineWidth = 0.9
  c.beginPath()
  c.moveTo(p0x, p0y)
  c.lineTo(p1x, p1y)
  c.stroke()
  c.strokeStyle = `rgba(80,46,14,${0.14 * a})`
  c.lineWidth = 0.4
  c.beginPath()
  c.moveTo(p0x + 0.6, p0y)
  c.lineTo(p1x + 0.6, p1y)
  c.stroke()
}

/** One clove of garlic in the top right corner of the board. squash 0..1 flattens it and splits the skin. */
export function drawGarlic(c: CanvasRenderingContext2D, x: number, y: number, squash: number) {
  const fl = 1 + squash * 0.7
  const hgt = 1 - squash * 0.55
  c.save()
  c.translate(x, y)
  // contact shadow
  const sh = c.createRadialGradient(2, 7, 1, 2, 7, 18 * fl)
  sh.addColorStop(0, 'rgba(60,34,12,0.45)')
  sh.addColorStop(1, 'rgba(60,34,12,0)')
  c.fillStyle = sh
  c.beginPath()
  c.ellipse(2, 7, 18 * fl, 6 * fl, -0.15, 0, Math.PI * 2)
  c.fill()
  c.rotate(-0.28)
  c.scale(fl, hgt)
  // clove body: a crescent with a flat root end (left) and a pointed tip (right)
  const body = () => {
    c.beginPath()
    c.moveTo(-12, 3)
    c.bezierCurveTo(-13, -6, -4, -11, 5, -9)
    c.bezierCurveTo(10, -8, 14, -4, 15, -1)
    c.bezierCurveTo(12, 1, 8, 5, 1, 6)
    c.bezierCurveTo(-5, 7, -10, 6, -12, 3)
    c.closePath()
  }
  body()
  const g = c.createLinearGradient(-6, -10, 3, 7)
  g.addColorStop(0, '#FFFBF2')
  g.addColorStop(0.45, '#F1E6D6')
  g.addColorStop(1, '#C9B49C')
  c.fillStyle = g
  c.fill()
  c.save()
  body()
  c.clip()
  // papery skin: faint purple-pink veins along the clove
  for (let i = 0; i < 7; i++) {
    const t = i / 6
    c.strokeStyle = `rgba(${150 + i * 6},${96 + i * 4},${120},${0.16 + (i % 2) * 0.08})`
    c.lineWidth = 0.5
    c.beginPath()
    c.moveTo(-12, -4 + t * 9)
    c.bezierCurveTo(-4, -8 + t * 12, 6, -7 + t * 10, 15, -1)
    c.stroke()
  }
  // a split in the skin when smacked
  if (squash > 0.3) {
    c.fillStyle = 'rgba(244,232,170,0.95)'
    c.beginPath()
    c.ellipse(1, -1, 7, 2.2, 0.1, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = 'rgba(160,130,110,0.6)'
    c.lineWidth = 0.5
    c.stroke()
  }
  // highlight
  c.fillStyle = 'rgba(255,255,255,0.65)'
  c.beginPath()
  c.ellipse(-2, -6.2, 6, 1.4, -0.12, 0, Math.PI * 2)
  c.fill()
  c.restore()
  // root end: a brownish flat patch
  c.fillStyle = 'rgba(150,110,70,0.85)'
  c.beginPath()
  c.ellipse(-12, 1.5, 1.6, 4, 0.2, 0, Math.PI * 2)
  c.fill()
  // dry tip
  c.strokeStyle = 'rgba(170,140,110,0.9)'
  c.lineWidth = 0.8
  c.beginPath()
  c.moveTo(14.5, -1.2)
  c.lineTo(18, -2.4)
  c.stroke()
  c.restore()
}
