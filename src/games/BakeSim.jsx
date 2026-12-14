import { useEffect, useMemo, useRef, useState } from 'react'
import Timer from '../components/Timer'
import { sfx } from '../lib/sfx'

const TIME_LIMIT = 150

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

function itemKey(opt) {
  return `${opt.stepIdx}:${opt.label}`
}

function shelfKey(opt) {
  const fx = fxOf(opt)
  if (fx === 'dry' || fx === 'cocoa') return 'dry'
  if (fx === 'liquid' || fx === 'egg' || fx === 'chunk') return 'wet'
  return 'tools'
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
function ItemIcon({ opt, className = 'bs-icon', imgClassName }) {
  const [err, setErr] = useState(false)
  if (opt.img && !err) {
    return (
      <img
        className={imgClassName || `${className}-img`}
        src={opt.img}
        alt=""
        aria-hidden="true"
        onError={() => setErr(true)}
      />
    )
  }
  return (
    <span className={className} aria-hidden="true">
      {opt.icon}
    </span>
  )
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
      <ItemIcon opt={opt} className="bicon toss" imgClassName="bicon-img toss-img" />
    </span>
  )
}

// BAKE-ING! final game: pick each ingredient from the pantry, measure the
// right amount on the scale panel, and watch it pour into the bowl. The
// bowl fills up for real — liquids raise the level, eggs crack in, and
// every item stays visible in the mix.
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
  const [feedback, setFeedback] = useState(null)
  const [liveMessage, setLiveMessage] = useState({ key: 0, text: '' })
  const bowlRef = useRef(null)
  const scaleRef = useRef(null)
  const cardRefs = useRef(new Map())
  const busy = useRef(false)

  // Everything on the counter, arranged in recipe order (+ any impostors).
  const items = useMemo(
    () => [
      ...steps.map((s, i) => ({ ...s.item, stepIdx: i })),
      ...(level.simExtras || []).map((e) => ({ ...e, stepIdx: -1 })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [level]
  )

  const shelves = useMemo(() => {
    const groups = [
      { key: 'dry', title: 'Dry shelf', hint: 'flour, leavening & seasoning', items: [] },
      { key: 'wet', title: 'Wet & rich shelf', hint: 'eggs, dairy & fats', items: [] },
      { key: 'tools', title: 'Tools shelf', hint: 'prep, mixing & finishing', items: [] },
    ]
    items.forEach((item) => {
      groups.find((group) => group.key === shelfKey(item))?.items.push(item)
    })
    return groups.filter((group) => group.items.length > 0)
  }, [items])

  const doneCount = done.size
  const fillH = Math.min(64, 12 + deposits.length * 8)
  const mixCol = mixColor(deposits)

  function announce(text) {
    setLiveMessage((current) => ({ key: current.key + 1, text }))
  }

  function focusFirstAvailable(completed = done) {
    const nextItem = items.find((item) => item.stepIdx >= 0 && !completed.has(item.stepIdx))
    if (!nextItem) return
    cardRefs.current.get(itemKey(nextItem))?.focus({ preventScroll: true })
  }

  function tossInto(opt, pos) {
    busy.current = true
    setFeedback(null)
    const bowl = bowlRef.current?.getBoundingClientRect()
    setToss({
      opt,
      from: pos,
      to: bowl
        ? { x: bowl.left + bowl.width / 2, y: bowl.top + 30 }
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
      const successText = opt.amount
        ? `Correct — ${opt.amount} of ${opt.label} added.`
        : `${opt.label} added to the mix.`
      setFeedback({ type: 'success', text: successText })
      if (next.size === steps.length) {
        setFinished(true)
        sfx.fanfare()
        announce('All ingredients measured. Bake complete!')
      } else {
        announce(successText)
        focusFirstAvailable(next)
      }
    }, 560)
  }

  function slip(opt, detail = `${opt.label} is not part of this recipe.`, refocus = false) {
    sfx.buzz()
    setMistakes((m) => m + 1)
    setFeedback({ type: 'error', text: detail })
    announce(`Recipe slip — ${detail}`)
    setShake(opt.label)
    setTimeout(() => setShake(null), 450)
    if (refocus) {
      setTimeout(() => cardRefs.current.get(itemKey(opt))?.focus({ preventScroll: true }), 0)
    }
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
      setFeedback(null)
      setPick({ opt, pos })
      announce(`${opt.label} selected. Choose the correct measurement.`)
      return
    }
    tossInto(opt, pos)
  }

  function chooseAmount(choice) {
    if (!pick) return
    const { opt, pos } = pick
    setPick(null)
    if (choice === opt.amount) {
      tossInto(opt, pos)
    } else {
      slip(opt, `Not quite — ${opt.label} needs ${opt.amount}.`, true)
    }
  }

  function startDrag(e, opt) {
    if (finished || busy.current || done.has(opt.stepIdx)) return
    e.preventDefault()
    sfx.tick()
    setDrag({ opt, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY })
  }

  function selectByKeyboard(e, opt) {
    if (e.repeat || (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar')) return
    e.preventDefault()
    const rect = e.currentTarget.getBoundingClientRect()
    attempt(opt, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  }

  useEffect(() => {
    if (pick) scaleRef.current?.focus({ preventScroll: true })
  }, [pick])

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
    setFeedback({ type: 'error', text: `Time's up — ${doneCount} of ${steps.length} ingredients measured.` })
    announce(`Time's up. ${doneCount} of ${steps.length} ingredients measured.`)
  }

  const remaining = steps.length - doneCount
  const instructionOpt = pick?.opt || drag?.opt || null
  let instructionTitle = 'Choose an ingredient from the pantry'
  let instructionDetail = 'Tap a card, drag it toward the bowl, or press Enter on a focused card.'
  let instructionIcon = '🥣'

  if (timedOut) {
    instructionTitle = "Time's up — check your bake"
    instructionDetail = 'Review what you measured, then try the recipe again.'
    instructionIcon = '⏱️'
  } else if (finished) {
    instructionTitle = 'Bake complete — nice work!'
    instructionDetail = 'Your ingredients are mixed and ready for the results.'
    instructionIcon = level.productEmoji
  } else if (pick) {
    instructionTitle = `Measure the ${pick.opt.label}`
    instructionDetail = 'Choose the correct recipe amount on the scale below.'
  } else if (drag) {
    instructionTitle = zoneHot ? 'Release it over the bowl' : `Bring the ${drag.opt.label} to the bowl`
    instructionDetail = drag.opt.amount
      ? 'You will choose its measurement before it goes into the mix.'
      : 'Release over the bowl to add it to the mix.'
  } else if (doneCount > 0) {
    instructionTitle = 'Choose the next ingredient'
    instructionDetail = `${remaining} ingredient${remaining === 1 ? '' : 's'} left to measure.`
  }

  return (
    <div className="bs-sim">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        <span key={liveMessage.key}>{liveMessage.text}</span>
      </div>

      <div className="bs-topbar">
        <div className="bs-timer-row">
          <Timer seconds={TIME_LIMIT} running={!finished} resetKey={0} onExpire={handleTimeout} />
          <div className="bs-hud">
            <span className="bs-pill">
              <i className="bs-pill-dot" />
              Measured <strong>{doneCount}/{steps.length}</strong>
            </span>
            <span className={`bs-pill ${mistakes ? 'warn' : ''}`}>Recipe slips: {mistakes}</span>
          </div>
        </div>

        <ol className="bs-recipe-trail" aria-label="Recipe ingredient progress">
          {steps.map((step, index) => {
            const complete = done.has(index)
            const active = pick?.opt.stepIdx === index
            const stateText = complete
              ? `measured${step.item.amount ? `, ${step.item.amount}` : ''}`
              : active
                ? 'being measured'
                : 'not yet measured'
            return (
              <li
                key={`${step.item.label}-${index}`}
                className={`bs-step ${complete ? 'done' : ''} ${active ? 'active' : ''}`}
                aria-current={active ? 'step' : undefined}
                aria-label={`${step.item.label}, ${stateText}`}
              >
                <span className="bs-step-status" aria-hidden="true">
                  {complete ? '✓' : active ? '•' : ''}
                </span>
                <span className="bs-step-icon" aria-hidden="true">
                  <ItemIcon opt={step.item} />
                </span>
                <span className="bs-step-copy">
                  <span className="bs-step-label">{step.item.label}</span>
                  {(complete || active) && (
                    <span className="bs-step-amount">
                      {complete ? step.item.amount || 'added' : 'measuring'}
                    </span>
                  )}
                </span>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="bs-workbench">
        {/* ---------- pantry: the recipe's ingredients ---------- */}
        <div className="bs-pantry">
          <div className="bs-section-head">
            <span className="bs-kicker">INGREDIENT PANTRY</span>
            <span className="bs-subhint">tap, drag, or press Enter</span>
          </div>

          <div className="bs-shelves">
            {shelves.map((shelf) => (
              <section className="bs-shelf-section" key={shelf.key} aria-labelledby={`bs-shelf-${shelf.key}`}>
                <div className="bs-shelf-head">
                  <h3 id={`bs-shelf-${shelf.key}`}>{shelf.title}</h3>
                  <span>{shelf.hint}</span>
                </div>
                <div className="bs-grid bs-shelf-grid">
                  {shelf.items.map((opt) => {
                    const key = itemKey(opt)
                    const used = done.has(opt.stepIdx)
                    return (
                      <button
                        key={key}
                        ref={(node) => {
                          if (node) cardRefs.current.set(key, node)
                          else cardRefs.current.delete(key)
                        }}
                        type="button"
                        disabled={used || finished}
                        className={`bs-card ${used ? 'used' : ''} ${shake === opt.label ? 'shake' : ''} ${
                          drag?.opt.label === opt.label ? 'dragging' : ''
                        }`}
                        aria-label={
                          used
                            ? `${opt.label}, already measured${opt.amount ? `, ${opt.amount}` : ''}`
                            : `Select ${opt.label}`
                        }
                        onPointerDown={(e) => startDrag(e, opt)}
                        onKeyDown={(e) => selectByKeyboard(e, opt)}
                      >
                        {used && <span className="bs-check">✓</span>}
                        <span className="bs-card-art">
                          <ItemIcon opt={opt} />
                        </span>
                        <span className="bs-card-label">{opt.label}</span>
                        {used && <span className="bs-card-amt">{opt.amount || 'added'}</span>}
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>

        {/* ---------- mixing station: bowl + scale panel ---------- */}
        <div className="bs-board">
          <div className="bs-section-head">
            <span className="bs-kicker">MIXING STATION</span>
            <span className="bs-subhint">{pick ? 'weigh it!' : drag ? 'bring it over' : 'ready'}</span>
          </div>

          <div className={`bs-instruction ${pick ? 'measure' : ''} ${drag ? 'dragging' : ''}`}>
            <span className="bs-instruction-art" aria-hidden="true">
              {instructionOpt ? <ItemIcon opt={instructionOpt} /> : <span>{instructionIcon}</span>}
            </span>
            <div className="bs-instruction-copy">
              <strong>{instructionTitle}</strong>
              <span>{instructionDetail}</span>
              {feedback && (
                <span className={`bs-action-feedback ${feedback.type}`}>{feedback.text}</span>
              )}
            </div>
          </div>

          <div
            ref={bowlRef}
            className={`bs-station bake-station ${zoneHot ? 'over' : ''} ${wobble ? 'wobble' : ''} ${
              pick ? 'measuring' : ''
            } ${drag ? 'targeted' : ''} ${finished ? 'complete' : ''}`}
          >
            <div className="bake-mixer" aria-hidden="true">
              <i className="m-body" />
              <i className="m-vent" />
              <i className="m-beater" />
              <i className="m-beater m2" />
            </div>
            <div className="bs-bowl-wrap">
              <span className="bs-drop-ring" aria-hidden="true" />
              <div className="bake-bowl">
                {mixCol && (
                  <div key={deposits.length} className="bake-fill" style={{ height: fillH, background: mixCol }}>
                    <div className="bake-surface" style={{ background: mixCol }} />
                    {swirlKey > 0 && <span key={swirlKey} className="bake-swirl" />}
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
            <span className="bs-station-hint">
              {zoneHot
                ? drag?.opt.amount
                  ? 'release to measure!'
                  : 'release to add!'
                : drag
                  ? 'bring it to the bowl'
                  : pick
                    ? 'measure first, then pour'
                    : 'tap a card or drag it here'}
            </span>
          </div>

          {/* scale panel — "how much do you need?" */}
          {pick ? (
            <div ref={scaleRef} className="bs-scale" role="group" aria-labelledby="bs-scale-title" tabIndex={-1}>
              <span className="bs-scale-art">
                <ItemIcon opt={pick.opt} className="bicon bp" imgClassName="bs-scale-img" />
              </span>
              <div className="bs-scale-body">
                <strong id="bs-scale-title">{pick.opt.label}</strong>
                <span>{steps[pick.opt.stepIdx].action} How much?</span>
              </div>
              <div className="bs-choices">
                {pick.opt.choices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    className="bs-choice"
                    aria-label={`${choice} for ${pick.opt.label}`}
                    onClick={() => chooseAmount(choice)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="bs-scale idle">
              <strong>{finished ? 'Bake complete! 🎉' : 'Recipe scale ready'}</strong>
              <span>
                {finished
                  ? 'Check your results below.'
                  : `${remaining} ingredient${remaining === 1 ? '' : 's'} remaining. Choose a pantry card to measure it.`}
              </span>
            </div>
          )}
        </div>
      </div>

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
