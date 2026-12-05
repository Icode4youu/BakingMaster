import { useEffect, useMemo, useRef, useState } from 'react'
import Timer from '../components/Timer'
import { sfx } from '../lib/sfx'

const TIME_LIMIT = 150

// Batter color inside the bowl, per product.
const BATTER = {
  'soft-roll': '#f0d289',
  cookie: '#d9a05b',
  'swiss-roll': '#f7e7b4',
  'moist-chocolate': '#8a5a3a',
}

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// The item that animates flying from the shelf into the bowl.
function FlyChip({ opt, from, to }) {
  const [go, setGo] = useState(false)
  useEffect(() => {
    const r = requestAnimationFrame(() => setGo(true))
    return () => cancelAnimationFrame(r)
  }, [])
  return (
    <span
      className="bake-fly"
      style={{
        left: go ? to.x : from.x,
        top: go ? to.y : from.y,
        transform: `translate(-50%, -50%) scale(${go ? 0.3 : 1})`,
        opacity: go ? 0.4 : 1,
      }}
    >
      {opt.icon}
    </span>
  )
}

// BAKE-ING! final game: perform the recipe for real — drag (or tap) the
// correct tool/ingredient into the bowl for every step, in order.
export default function BakeSim({ level, onFinish }) {
  const steps = level.sim
  const [idx, setIdx] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [added, setAdded] = useState([])
  const [finished, setFinished] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [shake, setShake] = useState(null)
  const [drag, setDrag] = useState(null) // { opt, x, y, sx, sy }
  const [zoneHot, setZoneHot] = useState(false)
  const [fly, setFly] = useState(null)
  const bowlRef = useRef(null)
  const busy = useRef(false)

  const step = steps[Math.min(idx, steps.length - 1)]
  const options = useMemo(
    () => shuffle([step.item, ...step.decoys]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [idx]
  )
  const batter = BATTER[level.productId] || BATTER['soft-roll']

  function attempt(opt, rect) {
    if (finished || busy.current) return
    if (opt.label === step.item.label) {
      // Send the item flying into the bowl, then advance the step.
      busy.current = true
      const bowl = bowlRef.current?.getBoundingClientRect()
      setFly({
        opt,
        from: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
        to: bowl
          ? { x: bowl.left + bowl.width / 2, y: bowl.top + 30 }
          : { x: rect.left, y: rect.top - 60 },
      })
      setTimeout(() => {
        sfx.pop()
        setAdded((a) => [...a, step.item])
        setFly(null)
        busy.current = false
        if (idx + 1 === steps.length) {
          setFinished(true)
          sfx.fanfare()
        } else {
          setIdx((i) => i + 1)
        }
      }, 460)
    } else {
      sfx.buzz()
      setMistakes((m) => m + 1)
      setShake(opt.label)
      setTimeout(() => setShake(null), 450)
    }
  }

  function startDrag(e, opt) {
    if (finished || busy.current) return
    e.preventDefault()
    sfx.tick()
    setDrag({ opt, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY })
  }

  // While dragging, follow the pointer; releasing over the bowl (or a plain
  // tap anywhere) uses the item.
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
      if (over || tap) attempt(drag.opt, { left: e.clientX, top: e.clientY, width: 0, height: 0 })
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

      {/* ---------- cartoon kitchen scene ---------- */}
      <div className="bake-scene">
        <div className="bake-wall" aria-hidden="true" />
        <div className="bake-counter">
          <div ref={bowlRef} className={`bake-bowlzone bake-station ${zoneHot ? 'over' : ''}`}>
            <span className="bake-drop-hint">{zoneHot ? 'Release to add!' : 'Drop items here'}</span>
            <div className="bake-bowl">
              <div
                className="bake-batter"
                style={{ background: batter, transform: `scaleX(${0.3 + (added.length / steps.length) * 0.7})` }}
              />
              <div className="bake-bowl-body" />
              <div className="bake-bowl-rim" />
              <div className="bake-added">
                {added.map((it, i) => (
                  <span
                    key={i}
                    className="bake-chip"
                    title={it.label}
                    style={{ left: `${8 + ((i * 23) % 72)}%`, top: `${(i * 29) % 52}%` }}
                  >
                    {it.icon}
                  </span>
                ))}
              </div>
            </div>
          </div>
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
      {fly && <FlyChip opt={fly.opt} from={fly.from} to={fly.to} />}
    </div>
  )
}
