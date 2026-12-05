import { useMemo, useState } from 'react'
import Timer from '../components/Timer'
import { sfx } from '../lib/sfx'

const TIME_LIMIT = 90

// LIST-ING! game: tap all the ingredients that belong to the recipe.
// Distractor ingredients are mixed in — picking one costs a point.
function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function PickList({ level, onFinish }) {
  const cards = useMemo(
    () =>
      shuffle([
        ...level.required.map((name) => ({ name, correct: true })),
        ...level.distractors.map((name) => ({ name, correct: false })),
      ]),
    [level]
  )
  const [picked, setPicked] = useState(new Set())
  const [checked, setChecked] = useState(false)
  const [timedOut, setTimedOut] = useState(false)

  const required = new Set(level.required)
  const score = [...picked].filter((n) => required.has(n)).length - [...picked].filter((n) => !required.has(n)).length
  const correct = Math.max(0, score)

  function toggle(name) {
    if (checked) return
    const next = new Set(picked)
    if (next.has(name)) next.delete(name)
    else next.add(name)
    setPicked(next)
    sfx.tick()
  }

  function handleCheck() {
    setChecked(true)
    if ([...picked].every((n) => required.has(n)) && picked.size === required.size) sfx.pop()
    else sfx.buzz()
  }

  function handleTimeout() {
    if (checked) return
    sfx.buzz()
    setTimedOut(true)
    setChecked(true)
  }

  return (
    <div className="picklist">
      <Timer seconds={TIME_LIMIT} running={!checked} resetKey={0} onExpire={handleTimeout} />
      <p className="pick-hint">
        Select all <strong>{level.required.length}</strong> ingredients for the{' '}
        <strong>{level.productName}</strong> recipe. {level.distractors.length} items are impostors!
      </p>
      {timedOut && (
        <div className="feedback bad">
          <strong>Time's up! The correct ingredients are highlighted below.</strong>
        </div>
      )}
      <div className="pick-grid">
        {cards.map((c) => {
          let cls = 'pick-card'
          if (checked) {
            if (c.correct && picked.has(c.name)) cls += ' correct'
            else if (c.correct) cls += ' missed'
            else if (picked.has(c.name)) cls += ' wrong'
          } else if (picked.has(c.name)) cls += ' selected'
          return (
            <button key={c.name} className={cls} disabled={checked} onClick={() => toggle(c.name)}>
              {checked && c.correct && <span className="pick-mark">✓</span>}
              {checked && !c.correct && picked.has(c.name) && <span className="pick-mark">✗</span>}
              {c.name}
            </button>
          )
        })}
      </div>

      {checked && (
        <div className={`feedback ${correct === required.size ? 'good' : 'bad'}`}>
          <strong>
            {correct === required.size
              ? `Perfect pantry! You found all ${required.size} ingredients.`
              : `You found ${correct} of ${required.size} ingredients${[...picked].some((n) => !required.has(n)) ? ' and picked an impostor' : ''}.`}
          </strong>
          {correct < required.size && (
            <p>
              Missing:{' '}
              {level.required.filter((n) => !picked.has(n)).join(', ') || 'none'}
            </p>
          )}
        </div>
      )}

      <div className="quiz-actions">
        {!checked ? (
          <button className="btn primary" disabled={picked.size === 0} onClick={handleCheck}>
            Check my list
          </button>
        ) : (
          <button className="btn primary" onClick={() => onFinish(correct, level.required.length)}>
            See results
          </button>
        )}
      </div>
    </div>
  )
}
