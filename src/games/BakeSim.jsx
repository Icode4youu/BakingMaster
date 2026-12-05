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

// Counter layout — items sit around the bowl like objects on a workbench
// (percent positions relative to the counter stage).
const SLOTS = [
  { l: '5%', t: '4%' }, { l: '17%', t: '0%' }, { l: '29%', t: '6%' },
  { l: '66%', t: '2%' }, { l: '78%', t: '0%' }, { l: '88%', t: '6%' },
  { l: '3%', t: '40%' }, { l: '12%', t: '64%' },
  { l: '88%', t: '42%' }, { l: '80%', t: '66%' },
  { l: '22%', t: '80%' }, { l: '38%', t: '86%' },
  { l: '56%', t: '86%' }, { l: '72%', t: '80%' },
]

// An item tossed into the bowl — arcs through the air, then plops in.
function TossChip({ opt, from, to }) {
  return (
    <span
      className="bake-toss"
      style={{
        '--fx': `${from.x}px`,
        '--fy': `${from.y}px`,
        '--tx': `${to.x}px`,
        '--ty': `${to.y}px`,
        '--apex': `${Math.min(from.y, to.y) - 90}px`,
      }}
    >
      {opt.icon}
    </span>
  )
}

// BAKE-ING! final game: the counter holds every tool & ingredient — drag
// (or tap) them into the bowl in correct recipe order. Wrong picks bounce.
export default function BakeSim({ level, onFinish }) {
  const steps = level.sim
  const [idx, setIdx] = useState(0) // next expected step
  const [mistakes, setMistakes] = useState(0)
  const [added, setAdded] = useState([]) // items in the bowl
  const [finished, setFinished] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [shake, setShake] = useState(null)
  const [wobble, setWobble] = useState(false)
  const [drag, setDrag] = useState(null)
  const [zoneHot, setZoneHot] = useState(false)
  const [toss, setToss] = useState(null)
  const bowlRef = useRef(null)
  const busy = useRef(false)

  // Everything on the counter: the real sequence items + impostors.
  const items = useMemo(
    () =>
      shuffle([
        ...steps.map((s, i) => ({ ...s.item, stepIdx: i })),
        ...(level.simExtras || []).map((e) => ({ ...e, stepIdx: -1 })),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [level]
  )

  const step = steps[Math.min(idx, steps.length - 1)]
  const batter = BATTER[level.productId] || BATTER['soft-roll']

  function attempt(opt, pos) {
    if (finished || busy.current) return
    if (opt.stepIdx === idx) {
      // Toss it into the bowl in an arc, then land with a splash.
      busy.current = true
      const bowl = bowlRef.current?.getBoundingClientRect()
      setToss({
        opt,
        from: pos,
        to: bowl
          ? { x: bowl.left + bowl.width / 2, y: bowl.top + 34 }
          : { x: pos.x, y: pos.y - 80 },
      })
      setTimeout(() => {
        sfx.pop()
        setAdded((a) => [...a, step.item])
        setToss(null)
        setWobble(true)
        setTimeout(() => setWobble(false), 500)
        busy.current = false
        if (idx + 1 === steps.length) {
          setFinished(true)
          sfx.fanfare()
        } else {
          setIdx((i) => i + 1)
        }
      }, 560)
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
      if (over || tap) attempt(drag.opt, { x: e.clientX, y: e.clientY })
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
          {/* objects scattered on the counter */}
          {!finished &&
            items.map((opt, i) => {
              const used = opt.stepIdx >= 0 && opt.stepIdx < idx
              const slot = SLOTS[i % SLOTS.length]
              return (
                <button
                  key={opt.label}
                  type="button"
                  className={`bake-item ${used ? 'used' : ''} ${shake === opt.label ? 'shake' : ''} ${
                    drag?.opt.label === opt.label ? 'dragging' : ''
                  }`}
                  style={{ left: slot.l, top: slot.t }}
                  onPointerDown={(e) => startDrag(e, opt)}
                >
                  <span className="bicon">{opt.icon}</span>
                  <span className="blabel">{opt.label}</span>
                </button>
              )
            })}

          <div
            ref={bowlRef}
            className={`bake-bowlzone bake-station ${zoneHot ? 'over' : ''} ${wobble ? 'wobble' : ''}`}
          >
            <span className="bake-drop-hint">{zoneHot ? 'Release to add!' : 'Drop items here'}</span>
            <div className="bake-bowl">
              <div
                key={added.length}
                className="bake-batter"
                style={{
                  background: batter,
                  '--fill': 0.3 + (added.length / steps.length) * 0.7,
                }}
              />
              <div className="bake-bowl-body" />
              <div className="bake-bowl-rim" />
              {added.length > 0 && (
                <>
                  <span key={`s${added.length}`} className="bake-splash" />
                  {[0, 1, 2].map((k) => (
                    <span
                      key={`d${added.length}-${k}`}
                      className="bake-drop"
                      style={{
                        left: `${36 + k * 14}%`,
                        background: batter,
                        animationDelay: `${k * 50}ms`,
                      }}
                    />
                  ))}
                </>
              )}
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
        <p className="bake-action">
          <strong>Next:</strong> {step.action}
        </p>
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
      {toss && <TossChip opt={toss.opt} from={toss.from} to={toss.to} />}
    </div>
  )
}
