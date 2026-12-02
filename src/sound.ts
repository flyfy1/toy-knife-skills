// Knife Skills' sound (spec section 6), synthesised. Each chop is two sounds 12 ms apart: the cut (per
// vegetable), then the board (short and dry: three decaying sines, no ring, unlike knock's wooden fish).
import { audio } from './engine/AudioEngine'
import type { VegId } from './veg'

const quiet = () => document.hidden
const jit = () => 0.96 + Math.random() * 0.08

function board(gain = 1, delay = 0) {
  const p = jit()
  audio.tone({ freq: 180 * p, freqEnd: 150 * p, type: 'sine', dur: 0.06, gain: 0.32 * gain, attack: 0.002, delay })
  audio.tone({ freq: 420 * p, type: 'sine', dur: 0.04, gain: 0.16 * gain, attack: 0.002, delay })
  audio.tone({ freq: 1100 * p, type: 'sine', dur: 0.02, gain: 0.07 * gain, attack: 0.001, delay })
}

export const sound = {
  unlock() {
    audio.unlock()
  },
  chop(veg: VegId, t: number) {
    if (quiet()) return
    if (veg === 'cucumber') audio.noise({ dur: 0.025, gain: t <= 2 ? 0.06 : 0.12, filter: 'highpass', freq: 3000, q: 0.7, attack: 0.002 })
    else if (veg === 'carrot') {
      audio.tone({ freq: 2600, freqEnd: 1400, type: 'triangle', dur: 0.006, gain: 0.12, attack: 0.001 })
      audio.noise({ dur: 0.018, gain: 0.12, filter: 'bandpass', freq: 1800, q: 1.4, attack: 0.001 })
    } else if (veg === 'scallion') audio.noise({ dur: 0.012, gain: 0.05, filter: 'highpass', freq: 5000, q: 0.7, attack: 0.001 })
    else {
      audio.noise({ dur: 0.03, gain: 0.1, filter: 'bandpass', freq: 2500, q: 1.1, attack: 0.002 })
      audio.noise({ dur: 0.025, gain: 0.05, filter: 'bandpass', freq: 2300, q: 1.1, attack: 0.002, delay: 0.02 })
    }
    board(t <= 2 ? 0.8 : 1, 0.012)
  },
  /** a chunk tipping over: two soft thuds */
  chunk() {
    if (quiet()) return
    audio.tone({ freq: 90, freqEnd: 70, type: 'sine', dur: 0.08, gain: 0.3, attack: 0.004 })
    audio.tone({ freq: 90, freqEnd: 70, type: 'sine', dur: 0.07, gain: 0.18, attack: 0.004, delay: 0.11 })
  },
  sweep() {
    if (quiet()) return
    audio.noise({ dur: 0.4, gain: 0.09, filter: 'lowpass', freq: 900, freqEnd: 2400, q: 0.6, attack: 0.08 })
  },
  /** the next vegetable stops: a soft knock */
  roll() {
    if (quiet()) return
    audio.tone({ freq: 140, freqEnd: 110, type: 'sine', dur: 0.07, gain: 0.18, attack: 0.003 })
  },
  garlic() {
    if (quiet()) return
    board(2)
    audio.noise({ dur: 0.07, gain: 0.14, filter: 'bandpass', freq: 300, q: 1.2, attack: 0.002, delay: 0.005 })
  },
  /** the carrot slice, far away under the fridge */
  farTick() {
    if (quiet()) return
    audio.tone({ freq: 2000, type: 'sine', dur: 0.015, gain: 0.03, attack: 0.001 })
  },
}
