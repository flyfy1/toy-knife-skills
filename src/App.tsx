// Knife Skills / 刀工 (chop.integ.life): a cucumber, a board and a cleaver. Slide to move the knife, tap to chop.
import { useEffect, useRef, useState } from 'react'
import { MoreMenu, pillClass } from './components/MoreMenu'
import { Hint } from './components/Hint'
import { applyMeta, t, tx } from './i18n'
import { startAnalytics, track } from './analytics'
import { arrive, live, trackLanding } from './share'
import { startGame } from './game'

const Q = new URLSearchParams(location.search)
const SHOT = Q.get('shot')
const OG = SHOT === 'og'


type Line = { text: string; id: number; ms: number }

export default function App() {
  const ref = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)
  const [cnt, setCnt] = useState({ veg: 1, n: 0 })
  const [touched, setTouched] = useState(false)
  const [line, setLine] = useState<Line | null>(null)
  const [card, setCard] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    applyMeta('chop')
    if (!SHOT) {
      startAnalytics('chop')
      trackLanding()
      // a portal visit (roll's empty filling bowl): a tag under the counter pill (top-16 clears it), on the board's paper
      arrive('chop', ['top-16', 'bg-[#FFFBF0] text-[#2E2418] font-medium'])
    }
    const g = startGame(
      ref.current!,
      over.current!,
      {
        onCount: (veg, n) => setCnt({ veg, n }),
        onReady: () => {
          if (SHOT === 'card') {
            // the 刀工鉴定书 for the cut cucumber, shown full screen
            void import('./card').then(async (m) => {
              const cd = await m.makeCard('chop', { snap: live.snap?.() ?? null, data: live.data?.() ?? { veg: 1, n: 64, mean: 30, grade: 5 } })
              setCard(cd.url)
              document.body.dataset.ready = '1'
            })
            return
          }
          document.body.dataset.ready = '1'
        },
        onFirst() {
          setTouched(true)
          track('play_start')
        },
        onLine(key, vars, ms) {
          const v = key === 'chop_rival' ? { n: vars.n, veg: tx(`chop_veg${vars.v}`) } : vars
          setLine({ text: tx(key, v), id: performance.now(), ms })
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => setLine(null), ms)
        },
      },
      () => import('./veg2'),
    )
    return () => g.dispose()
  }, [])

  const ui = !SHOT
  return (
    <>
      <canvas ref={ref} />
      <canvas ref={over} className="pointer-events-none fixed inset-0" />
      {OG && (
        <div className="pointer-events-none fixed inset-y-0 left-0 flex w-[44%] flex-col justify-center gap-3 pl-[5%] text-[#FFF8EC]">
          <div className="text-[68px] font-extrabold leading-none tracking-tight">{t('name_chop')}</div>
          <div className="max-w-[17ch] text-[26px] leading-snug text-[#FFF8EC]/80">{t('hint_chop')}</div>
          <div className="mt-2 font-mono text-[18px] text-[#9BD08A]">chop.integ.life</div>
        </div>
      )}
      {card && <img src={card} alt="" className="fixed inset-0 z-30 m-auto max-h-full max-w-full bg-[#2A2420] object-contain" />}
      {!OG && (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-10 flex justify-center select-none">
          <span className={`${pillClass('chop')} tabular-nums`}>{t('chop_count', { v: cnt.veg, n: cnt.n })}</span>
        </div>
      )}
      {ui && line && (
        <div key={line.id} style={{ animationDuration: `${line.ms}ms` }} className="chop-line pointer-events-none fixed inset-x-0 top-[4.25rem] z-10 flex justify-center px-6 select-none">
          <span className="max-w-[340px] rounded-2xl bg-[#FFFDF6]/92 px-3.5 py-1.5 text-center text-[16px] font-medium tracking-wide text-[#2E2418] shadow-[0_4px_14px_rgba(46,36,24,.16)]">
            {line.text}
          </span>
        </div>
      )}
      {ui && <Hint text={t('hint_chop')} hidden={touched} toy="chop" />}
      {!(SHOT && (Q.has('bare') || OG || SHOT === 'card')) && <MoreMenu current="chop" />}
    </>
  )
}
