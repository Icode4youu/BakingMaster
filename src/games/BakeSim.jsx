import { useEffect, useMemo, useRef, useState } from 'react'
import Timer from '../components/Timer'
import { sfx } from '../lib/sfx'

const TIME_LIMIT = 150

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Counter layout — the real ingredients sit around the bowl like objects
// on a workbench (percent positions relative to the counter stage).
const SLOTS = [
  { l: '7%', t: '5%' }, { l: '23%', t: '1%' }, { l: '40%', t: '4%' },
  { l: '57%', t: '1%' }, { l: '74%', t: '4%' }, { l: '88%', t: '8%' },
  { l: '4%', t: '52%' }, { l: '16%', t: '74%' }, { l: '34%', t: '82%' },
  { l: '60%', t: '82%' }, { l: '78%', t: '74%' }, { l: '90%', t: '52%' },
  { l: '47%', t: '86%' }, { l: '13%', t: '30%' }, { l: '84%', t: '30%' },
]

// What each item does INSIDE the bowl, derived from its label.
// Ingredient words are checked first; everything else is a tool/action.
function fxOf(opt) {
  const l = opt.label.toLowerCase()
  if (/brush|frost|dust|torch/.test(l)) return 'tool' // action labels w/ ingredient words
  if (/egg/.test(l)) return 'egg'
  if (/cocoa/.test(l)) return 'cocoa'
  if (/water|milk|oil/.test(l)) return 'liquid'
  if (/butter|chips|jam|cream/.test(l)) return 'chunk'
  if (/flour|sugar|soda|salt|powder|yeast|dry/.test(l)) return 'dry'
  return 'tool'
}

// Batter color contribution per deposit type (RGB).
const FX_RGB = {
  dry: [240, 223, 174],
  cocoa: [104, 66, 42],
  liquid: [247, 237, 210],
  egg: [246, 207, 99],
  chunk: [233, 192, 124],
}

// Blend all deposits into the current batter color.
function mixColor(deposits) {
  if (!deposits.length) return null
  const base = [236, 225, 200]
  let [r, g, b, w] = [...base, 1]
  for (const d of deposits) {
    const c = FX_RGB[d.fx] || base
    const weight = d.fx === 'cocoa' ? 3 : 1
    r += c[0] * weight
    g += c[1] * weight
    b += c[2] * weight
    w += weight
  }
  return `rgb(${Math.round(r / w)}, ${Math.round(g / w)}, ${Math.round(b / w)})`
}

// Renders the custom illustrated icon when the item has one, else the emoji.
function ItemIcon({ opt, className = 'bicon' }) {
  const [err, setErr] = useState(false)
  if (opt.img && !err) {
    return <img className={`${className}-img`} src={opt.img} alt={opt.label} onError={() => setErr(true)} />
  }
  return <span className={className}>{opt.icon}</span>
}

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
      <ItemIcon opt={opt} className="bicon toss" />
    </span>
  )
}

// BAKE-ING! final game: the counter holds only the recipe's real
// ingredients — tap one, pick the right amount, and it pours into the
// bowl. The bowl fills up for real: liquids raise the level, eggs crack
// in, and every item stays visible in the mix.
export default function BakeSim({ level, onFinish }) {
  const steps = level.sim
  const [done, setDone] = useState(() => new Set()) // stepIdx of measured items
  const [mistakes, setMistakes] = useState(0)
  const [pick, setPick] = useState(null) // {opt, pos} waiting for an amount
  const [deposits, setDeposits] = useState([]) // ingredients in the bowl
  const [piece, setPiece] = useState(null) // {fx, icon, key} visible last drop
  const [toolAnim, setToolAnim] = useState(null) // {icon, key}
  const [swirlKey, setSwirlKey] = useState(0)
  const [finished, setFinished] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [shake, setShake] = useState(null)
  const [wobble, setWobble] = useState(false)
  const [drag, setDrag] = useState(null)
  const [zoneHot, setZoneHot] = useState(false)
  const [toss, setToss] = useState(null)
  const bowlRef = useRef(null)
  const busy = useRef(false)

  // Everything on the counter: the recipe's ingredients (+ any impostors).
  const items = useMemo(
    () =>
      shuffle([
        ...steps.map((s, i) => ({ ...s.item, stepIdx: i })),
        ...(level.simExtras || []).map((e) => ({ ...e, stepIdx: -1 })),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [level]
  )

  const doneCount = done.size
  const fillH = Math.min(96, 14 + deposits.length * 10)
  const mixCol = mixColor(deposits)

  function tossInto(opt, pos) {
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
      const fx = fxOf(opt)
      const key = Date.now()
      if (fx === 'tool') {
        setPiece(null)
        setToolAnim({ icon: opt.icon, key })
        setSwirlKey((k) => k + 1)
        setTimeout(() => setToolAnim(null), 900)
      } else {
        setDeposits((d) => [...d, { key, fx, icon: opt.icon }])
        setPiece({ fx, icon: opt.icon, key })
      }
      setToss(null)
      setWobble(true)
      setTimeout(() => setWobble(false), 500)
      busy.current = false
      const next = new Set(done)
      next.add(opt.stepIdx)
      setDone(next)
      if (next.size === steps.length) {
        setFinished(true)
        sfx.fanfare()
      }
    }, 560)
  }

  function slip(opt) {
    sfx.buzz()
    setMistakes((m) => m + 1)
    setShake(opt.label)
    setTimeout(() => setShake(null), 450)
  }

  function attempt(opt, pos) {
    if (finished || busy.current || done.has(opt.stepIdx)) return
    if (opt.stepIdx < 0) {
      slip(opt)
      return
    }
    // Ingredient with a measurement? Ask "how much?" first.
    if (opt.amount) {
      sfx.tick()
      setPick({ opt, pos })
      return
    }
    tossInto(opt, pos)
  }

  function chooseAmount(choice) {
    const { opt, pos } = pick
    setPick(null)
    if (choice === opt.amount) {
      tossInto(opt, pos)
    } else {
      slip(opt)
    }
  }

  function startDrag(e, opt) {
    if (finished || busy.current || done.has(opt.stepIdx)) return
    e.preventDefault()
    sfx.tick()
    setDrag({ opt, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY })
  }

  // While dragging, follow the pointer; releasing over the bowl (or a plain
  // tap anywhere) selects the item.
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
          Measured {doneCount} of {steps.length} ingredients
        </span>
        <span>Slips: {mistakes}</span>
      </div>

      {/* ---------- cartoon kitchen scene ---------- */}
      <div className="bake-scene">
        <div className="bake-wall" aria-hidden="true">
          <span className="bake-note" style={{ left: '7%', top: '14%', transform: 'rotate(-5deg)' }} />
          <span className="bake-note" style={{ left: '15%', top: '22%', transform: 'rotate(3deg)' }} />
          <span className="bake-note" style={{ left: '80%', top: '12%', transform: 'rotate(4deg)' }} />
          <span className="bake-note" style={{ left: '88%', top: '20%', transform: 'rotate(-3deg)' }} />
        </div>
        <div className="bake-counter">
          <div className="bake-pin" aria-hidden="true">
            <i className="ph" />
            <i className="pb" />
            <i className="ph" />
          </div>

          {/* the recipe's ingredients on the counter */}
          {!finished &&
            items.map((opt, i) => {
              const used = done.has(opt.stepIdx)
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
                  <ItemIcon opt={opt} />
                  <span className="blabel">{opt.label}</span>
                </button>
              )
            })}

          <div
            ref={bowlRef}
            className={`bake-bowlzone bake-station ${zoneHot ? 'over' : ''} ${wobble ? 'wobble' : ''}`}
          >
            <span className="bake-drop-hint">{zoneHot ? 'Release to add!' : 'Drop items here'}</span>
            <div className="bake-mixer" aria-hidden="true">
              <i className="m-body" />
              <i className="m-vent" />
              <i className="m-beater" />
              <i className="m-beater m2" />
            </div>
            <div className="bake-bowl">
              {/* batter — starts empty, fills & recolors as items land */}
              {mixCol && (
                <div key={deposits.length} className="bake-fill" style={{ height: fillH, background: mixCol }}>
                  <div className="bake-surface" style={{ background: mixCol }} />
                  {swirlKey > 0 && <span key={swirlKey} className="bake-swirl" />}
                  {/* the last thing dropped in, sitting on the surface */}
                  {piece?.fx === 'egg' && (
                    <span key={piece.key} className="bake-egg">
                      <i className="yolk" />
                    </span>
                  )}
                  {piece?.fx === 'dry' && <span key={piece.key} className="bake-mound" />}
                  {piece?.fx === 'cocoa' && <span key={piece.key} className="bake-mound cocoa" />}
                  {piece?.fx === 'chunk' && (
                    <span key={piece.key} className="bake-piece">
                      {piece.icon}
                    </span>
                  )}
                </div>
              )}
              {/* every ingredient you've measured stays in the mix */}
              <div className="bake-added">
                {deposits.map((d, i) => (
                  <span
                    key={d.key}
                    className="bake-chip"
                    style={{ left: `${10 + ((i * 19) % 72)}%`, top: `${(i * 23) % 58}%` }}
                  >
                    {d.icon}
                  </span>
                ))}
              </div>
              <div className="bake-bowl-body" />
              <div className="bake-bowl-rim" />
              {deposits.length > 0 && (
                <>
                  <span key={`s${deposits.length}`} className="bake-splash" />
                  {[0, 1, 2].map((k) => (
                    <span
                      key={`d${deposits.length}-${k}`}
                      className="bake-drop"
                      style={{
                        left: `${36 + k * 14}%`,
                        background: mixCol,
                        animationDelay: `${k * 50}ms`,
                      }}
                    />
                  ))}
                </>
              )}
              {toolAnim && (
                <span key={toolAnim.key} className="bake-tool-anim">
                  {toolAnim.icon}
                </span>
              )}
              {/* the finished bake rises out of the bowl */}
              {finished && !timedOut && (
                <>
                  <span className="bake-product">{level.productEmoji}</span>
                  {[0, 1, 2].map((k) => (
                    <span
                      key={`st${k}`}
                      className="bake-steam"
                      style={{ left: `${40 + k * 10}%`, animationDelay: `${k * 0.55}s` }}
                    />
                  ))}
                </>
              )}
            </div>
          </div>

          {/* amount picker — "how much of this do you need?" */}
          {pick && (
            <div className="bake-picker">
              <ItemIcon opt={pick.opt} className="bicon bp" />
              <strong className="bp-title">{pick.opt.label}</strong>
              <span className="bp-q">{steps[pick.opt.stepIdx].action} How much do you need?</span>
              <div className="bp-choices">
                {pick.opt.choices.map((c) => (
                  <button key={c} type="button" className="bp-chip" onClick={() => chooseAmount(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {!finished && !pick && (
        <p className="bake-action">
          <strong>Tip:</strong> tap an ingredient, then pick the right amount for the recipe.
        </p>
      )}

      {finished && (
        <div className={`feedback ${timedOut ? 'bad' : 'good'}`}>
          <strong>
            {timedOut
              ? `Time's up! You measured ${doneCount} of ${steps.length} ingredients.`
              : mistakes === 0
                ? 'Perfect recipe — every measurement was right! 👨‍🍳'
                : `All ingredients in! ${mistakes} slip${mistakes === 1 ? '' : 's'} along the way.`}
          </strong>
        </div>
      )}

      {finished && (
        <div className="quiz-actions">
          <button
            className="btn primary"
            onClick={() => onFinish(timedOut ? doneCount : steps.length, steps.length + mistakes)}
          >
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
