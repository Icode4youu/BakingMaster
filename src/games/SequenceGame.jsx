import { useMemo, useState } from 'react'
import Timer from '../components/Timer'
import { sfx } from '../lib/sfx'

const TIME_LIMIT = 120

// ORDER-ING! game: place every procedure step into its correct slot.
// Scoring gives partial credit — one point per correctly placed step.
function shuffledIndices(n) {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function SequenceGame({ level, onFinish }) {
  const steps = level.steps // in correct order
  // pool[i] = index into steps; shown scrambled.
  const pool = useMemo(() => shuffledIndices(steps.length), [steps.length])
  const [slots, setSlots] = useState([]) // slots[k] = steps-index placed in position k
  const [checked, setChecked] = useState(false)
  const [timedOut, setTimedOut] = useState(false)

  const placedSet = new Set(slots)
  const filled = slots.length === steps.length
  const correctCount = slots.filter((s, i) => s === i).length

  function place(stepIdx) {
    if (checked || placedSet.has(stepIdx)) return
    setSlots([...slots, stepIdx])
    sfx.tick()
  }

  function removeSlot(i) {
    if (checked) return
    setSlots(slots.filter((_, k) => k !== i))
  }

  function handleCheck() {
    if (!filled) return
    setChecked(true)
    if (correctCount === steps.length) sfx.pop()
    else sfx.buzz()
  }

  function handleTimeout() {
    if (checked) return
    sfx.buzz()
    setTimedOut(true)
    setChecked(true)
  }

  return (
    <div className="sequence-game">
      <Timer seconds={TIME_LIMIT} running={!checked} resetKey={0} onExpire={handleTimeout} />
      {timedOut && (
        <div className="feedback bad">
          <strong>Time's up! The correct order is shown below.</strong>
        </div>
      )}
      <div className="order-picker">
        <div className="order-slots">
          {steps.map((_, slot) => {
            const stepIdx = timedOut ? slot : slots[slot]
            const isRight = checked && stepIdx === slot
            const isWrong = checked && stepIdx !== undefined && stepIdx !== slot
            return (
              <div
                key={slot}
                className={`order-slot ${stepIdx !== undefined ? 'filled' : ''} ${isRight ? 'right' : ''} ${isWrong ? 'wrong' : ''}`}
              >
                <span className="slot-num">{slot + 1}</span>
                {stepIdx !== undefined ? (
                  <span className="slot-text">
                    {steps[stepIdx]}
                    {!checked && (
                      <button className="slot-remove" onClick={() => removeSlot(slot)} aria-label="remove">
                        ×
                      </button>
                    )}
                  </span>
                ) : (
                  <span className="slot-placeholder">Pick a step…</span>
                )}
              </div>
            )
          })}
        </div>
        {!checked && (
          <div className="order-pool">
            {pool.filter((i) => !placedSet.has(i)).map((i) => (
              <button key={i} className="order-chip" onClick={() => place(i)}>
                {steps[i]}
              </button>
            ))}
          </div>
        )}
      </div>

      {checked && (
        <div className={`feedback ${correctCount === steps.length ? 'good' : 'bad'}`}>
          <strong>
            {correctCount === steps.length
              ? 'Perfect procedure! Every step is in place.'
              : `${correctCount} of ${steps.length} steps in the right spot.`}
          </strong>
        </div>
      )}

      <div className="quiz-actions">
        {!checked ? (
          <button className="btn primary" disabled={!filled} onClick={handleCheck}>
            Check order
          </button>
        ) : (
          <button className="btn primary" onClick={() => onFinish(correctCount, steps.length)}>
            See results
          </button>
        )}
      </div>
    </div>
  )
}
