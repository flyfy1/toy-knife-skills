// Lazy chunk: the scallion and the onion (loaded after the first cucumber).
import { type RGB, clamp, makeCanvas, mix, noise1, smooth } from './geom'
import { type VegDef, shadeSkin } from './veg'

const cap = (d: number, c: number) => (d <= 0 ? 0 : d >= c ? 1 : Math.sqrt(1 - (1 - d / c) * (1 - d / c)))

// ---------------------------------------------------------------- onion: a peeled half, flat side down

export function onion(): VegDef {
  const x0 = 140
  const x1 = 290
  const R = 40
  const nz = noise1(61)
  const r = (x: number) => {
    if (x < x0 || x > x1) return 0
    const u = (x - (x0 + x1) / 2) / ((x1 - x0) / 2)
    // fuller at the root end (left), drawn to a point at the neck (right)
    const k = u < 0 ? Math.sqrt(Math.max(0, 1 - Math.pow(-u, 2.4))) : Math.pow(Math.max(0, 1 - u * u), 0.8)
    return R * k
  }
  return {
    id: 'onion',
    x0,
    x1,
    r,
    axisH: () => 0,
    half: true,
    band: [[240, 230, 196], [170, 150, 104]],
    juice: [236, 228, 190],
    wet: [250, 248, 236],
    skin(x, phi, n) {
      // glossy ivory with fine veins along the length, a little yellow-green toward the neck
      const u = (x - x0) / (x1 - x0)
      let base: RGB = mix([238, 228, 192], [222, 220, 160], smooth(0.6, 1, u) * 0.7)
      const vein = Math.abs(Math.sin(phi * 13 + nz(x / 20) * 2))
      if (vein < 0.08) base = mix(base, [200, 186, 130], 0.5 * (1 - vein / 0.08))
      if (u < 0.04) base = mix(base, [168, 130, 84], smooth(0.04, 0, u))
      return shadeSkin(base, n, 0.3, 0.7, 0.42)
    },
    face: onionFace,
  }
}

let onFace: HTMLCanvasElement | null = null
/** Half disc, flat side at the bottom: nested layers, each a pale arc with a translucent line between. */
function onionFace(): HTMLCanvasElement {
  if (onFace) return onFace
  const N = 192
  const H = N / 2
  const img = makeCanvas(N, H)
  const c = img.getContext('2d')!
  const id = c.createImageData(N, H)
  const d = id.data
  const nz = noise1(62)
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N) * 2 - 1
      const v = ((j + 0.5) / H) * 1 - 1 // -1..0, flat side at v = 0
      const p = Math.hypot(u, v)
      if (p > 1) continue
      // layer boundaries, slightly uneven, closer together toward the outside
      const q = Math.pow(p, 0.85) * 9 + nz(Math.atan2(v, u) * 2) * 0.25
      const f = q - Math.floor(q)
      let col: RGB = mix([250, 248, 236], [238, 240, 206], smooth(0.5, 0, p))
      let a = 0.93
      if (f < 0.12) {
        col = mix(col, [214, 220, 180], 1 - f / 0.12)
        a = 0.7
      }
      if (p > 0.965) {
        col = [226, 212, 164]
        a = 1
      }
      const o = (j * N + i) * 4
      d[o] = col[0]
      d[o + 1] = col[1]
      d[o + 2] = col[2]
      d[o + 3] = a * 255 * clamp((1 - p) * N * 0.5, 0, 1)
    }
  }
  c.putImageData(id, 0, 0)
  const g = c.createRadialGradient(N * 0.3, H * 0.4, 2, N * 0.3, H * 0.4, N * 0.4)
  g.addColorStop(0, 'rgba(255,255,255,0.45)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = g
  c.fillRect(0, 0, N, H)
  onFace = img
  return img
}

// ---------------------------------------------------------------- scallion: thin, hollow, white turning green

export function scallion(): VegDef {
  const x0 = 50
  const x1 = 290
  const r = (x: number) => (x < x0 || x > x1 ? 0 : 7 * cap(x - x0, 2) * cap(x1 - x, 3))
  return {
    id: 'scallion',
    x0,
    x1,
    r,
    axisH: () => 7,
    hollow: 0.62,
    band: [[150, 196, 110], [70, 120, 50]],
    juice: [170, 210, 130],
    wet: [230, 245, 220],
    skin(x, _phi, n) {
      const u = (x - x0) / (x1 - x0)
      // green leaves on the left, the white bulb end on the right
      const base: RGB = mix([70, 140, 50], [236, 240, 222], smooth(0.55, 0.85, u))
      return shadeSkin(base, n, 0.25, 0.6, 0.4)
    },
    face: scallionFace,
  }
}

let scFace: HTMLCanvasElement | null = null
function scallionFace(): HTMLCanvasElement {
  if (scFace) return scFace
  const N = 96
  const img = makeCanvas(N, N)
  const c = img.getContext('2d')!
  c.translate(N / 2, N / 2)
  c.fillStyle = '#E4EFD2'
  c.beginPath()
  c.arc(0, 0, N / 2, 0, Math.PI * 2)
  c.arc(0, 0, N * 0.31, 0, Math.PI * 2, true)
  c.fill('evenodd')
  c.strokeStyle = '#6FA04C'
  c.lineWidth = 3
  c.beginPath()
  c.arc(0, 0, N / 2 - 1.5, 0, Math.PI * 2)
  c.stroke()
  scFace = img
  return img
}
