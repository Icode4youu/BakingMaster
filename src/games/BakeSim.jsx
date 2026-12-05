import { useEffect, useMemo, useState } from 'react'
import Timer from '../components/Timer'
import { sfx } from '../lib/sfx'

const TIME_LIMIT = 150

// BAKE-ING! final game: perform the recipe for real — pick (or drag) the
// correct tool/ingredient into the workbench for every step, in order.
function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function BakeSim({ level, onFinish }) {
  const steps = level.sim
  const [idx, setIdx] = useState(0) // current step
  const [mistakes, setMistakes] = useState(0)
  const [added, setAdded] = useState([]) // items dropped into the workbench
  const [finished, setFinished] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [shake, setShake] = useState(null) // label of wrong pick
  const [drag, setDrag] = useState(null) // { opt, x, y, moved }
  const [zoneHot, setZoneHot] = useState(false)

  const step = steps[Math.min(idx, steps.length - 1)]
  const options = useMemo(
    () => shuffle([step.item, ...step.decoys]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [idx]
  )

  function attempt(opt) {
    if (finished) return
    if (opt.label === step.item.label) {
      sfx.pop()
      setAdded((a) => [...a, step.item])
      if (idx + 1 === steps.length) {
        setFinished(true)
        sfx.fanfare()
      } else {
        setIdx((i) => i + 1)
      }
    } else {
      sfx.buzz()
      setMistakes((m) => m + 1)
      setShake(opt.label)
      setTimeout(() => setShake(null), 450)
    }
  }

  function startDrag(e, opt) {
    if (finished) return
    e.preventDefault()
    sfx.tick()
    setDrag({ opt, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY })
  }

  // Track the pointer while dragging; a release on the workbench (or a simple
  // tap) uses the item.
  useEffect(() => {
    if (!drag) return
    const onMove = (e) => {
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.bake-station')
      setZoneHot(!!over)
      setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY })
    }
    const onUp = (e) => {
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.bake-station')
      const tap = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 12
      if (over || tap) attempt(drag.opt)
      setDrag(null)
      setZoneHot(false)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag === null])

  function handleTimeout() {
    if (finished) return
    sfx.buzz()
    setTimedOut(true)
    setFinished(true)
  }

  return (
    <div className="bake-sim">
      <Timer seconds={TIME_LIMIT} running={!finished} resetKey={0} onExpire={handleTimeout} />

      <div className="bake-meta">
        <span>
          Step {Math.min(idx + 1, steps.length)} of {steps.length}
        </span>
        <span>Slips: {mistakes}</span>
      </div>

      <div className={`bake-station ${zoneHot ? 'over' : ''}`}>
        <span className="bake-station-emoji">🥣</span>
        <p className="bake-station-label">
          {added.length ? 'On the workbench:' : 'Workbench — drag the right item here'}
        </p>
        <div className="bake-added">
          {added.map((it, i) => (
            <span key={i} className="bake-chip" title={it.label}>
              {it.icon}
            </span>
          ))}
        </div>
      </div>

      {!finished && (
        <>
          <p className="bake-action">
            <strong>Step {idx + 1}:</strong> {step.action}
          </p>
          <div className="bake-shelf">
            {options.map((opt) => (
              <button
                key={opt.label}
                type="button"
                className={`bake-item ${shake === opt.label ? 'shake' : ''} ${
                  drag?.opt.label === opt.label ? 'dragging' : ''
                }`}
                onPointerDown={(e) => startDrag(e, opt)}
              >
                <span className="bicon">{opt.icon}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {finished && (
        <div className={`feedback ${timedOut ? 'bad' : 'good'}`}>
          <strong>
            {timedOut
              ? `Time's up! You finished ${added.length} of ${steps.length} steps.`
              : mistakes === 0
                ? 'Flawless bake — not a single slip! 👨‍🍳'
                : `Bake complete with ${mistakes} slip${mistakes === 1 ? '' : 's'}.`}
          </strong>
        </div>
      )}

      {finished && (
        <div className="quiz-actions">
          <button className="btn primary" onClick={() => onFinish(added.length, steps.length + mistakes)}>
            See results
          </button>
        </div>
      )}

      {drag && (
        <div className="bake-ghost" style={{ left: drag.x, top: drag.y }}>
          {drag.opt.icon} {drag.opt.label}
        </div>
      )}
    </div>
  )
}
