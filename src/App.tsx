import { useEffect, useRef, useState } from 'react'
import { startGame } from './game'
import { t } from './i18n'

const Q = new URLSearchParams(location.search)
const SHOT = Q.has('shot')

export default function App() {
  const ref = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)
  const [cnt, setCnt] = useState({ veg: 1, n: 0 })

  useEffect(() => {
    const g = startGame(
      ref.current!,
      over.current!,
      {
        onCount: (veg, n) => setCnt({ veg, n }),
        onReady: () => {
          document.body.dataset.ready = '1'
        },
      },
      () => import('./veg2'),
    )
    return () => g.dispose()
  }, [])

  return (
    <>
      <canvas ref={ref} />
      <canvas ref={over} className="pointer-events-none fixed inset-0" />
      <div className="pointer-events-none fixed inset-x-0 top-3 z-10 flex justify-center select-none">
        <span className="rounded-full bg-[#FFFDF6]/90 px-3.5 py-1.5 text-[15px] font-semibold tabular-nums text-[#2E2418] shadow-[0_4px_14px_rgba(46,36,24,.18)]">
          {t('chop_count', { v: cnt.veg, n: cnt.n })}
        </span>
      </div>
      {!SHOT && null}
    </>
  )
}
