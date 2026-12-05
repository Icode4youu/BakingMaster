import { useState } from 'react'
import Timer from '../components/Timer'
import { sfx } from '../lib/sfx'

const TIME_LIMIT = 50

// Unified quiz engine. Items have kind: 'mcq' | 'text' | 'order'.
// Shows immediate feedback with an explanation after every answer.

function normalize(s) {
  return s.trim().toLowerCase().replace(/\s+/g, ' ')
}

function OrderPicker({ steps, value, onChange }) {
  // value: array of step indices in chosen order
  const remaining = steps.map((_, i) => i).filter((i) => !value.includes(i))
  return (
    <div className="order-picker">
      <div className="order-slots">
        {steps.map((_, slot) => (
          <div key={slot} className={`order-slot ${value[slot] !== undefined ? 'filled' : ''}`}>
            <span className="slot-num">{slot + 1}</span>
            {value[slot] !== undefined ? (
              <span className="slot-text">
                {steps[value[slot]]}
                <button
                  className="slot-remove"
                  onClick={() => onChange(value.filter((_, i) => i !== slot))}
                  aria-label="remove"
                >
                  ×
                </button>
              </span>
            ) : (
              <span className="slot-placeholder">Pick a step…</span>
            )}
          </div>
        ))}
      </div>
      <div className="order-pool">
        {remaining.map((i) => (
          <button key={i} className="order-chip" onClick={() => onChange([...value, i])}>
            {steps[i]}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function QuizRunner({ items, onFinish }) {
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState(null) // option index (mcq) or text or order array
  const [checked, setChecked] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [correctCount, setCorrectCount] = useState(0)

  const item = items[index]
  const isLast = index === items.length - 1

  const answered =
    item.kind === 'text'
      ? typeof picked === 'string' && picked.trim().length > 0
      : item.kind === 'order'
        ? Array.isArray(picked) && picked.length === item.steps.length
        : picked !== null

  function isCorrect() {
    if (item.kind === 'text') {
      const ans = normalize(picked)
      return item.accept.map(normalize).includes(ans)
    }
    if (item.kind === 'order') {
      const pick = picked ?? []
      return item.correct.every((v, i) => pick[i] === v)
    }
    return picked === item.answer
  }

  const correct = checked ? isCorrect() : null

  function handleCheck() {
    if (!answered) return
    setChecked(true)
    if (isCorrect()) {
      setCorrectCount((c) => c + 1)
      sfx.pop()
    } else {
      sfx.buzz()
    }
  }

  // Timer ran out: reveal the answer and count it as wrong.
  function handleTimeout() {
    if (checked) return
    sfx.buzz()
    setTimedOut(true)
    setChecked(true)
  }

  function handleNext() {
    if (isLast) {
      onFinish(correctCount, items.length)
      return
    }
    setIndex(index + 1)
    setPicked(null)
    setChecked(false)
    setTimedOut(false)
  }

  return (
    <div className="quiz">
      <div className="quiz-progress">
        <div className="quiz-progress-bar" style={{ width: `${(index / items.length) * 100}%` }} />
      </div>
      <p className="quiz-counter">
        Question {index + 1} of {items.length}
      </p>
      <Timer
        seconds={TIME_LIMIT}
        running={!checked}
        resetKey={index}
        onExpire={handleTimeout}
      />

      {item.partLabel && <p className="part-label">{item.partLabel}</p>}
      <h3 className="quiz-prompt">{item.prompt || item.clue}</h3>

      {item.emoji && <div className="quiz-emoji">{item.emoji}</div>}

      {item.kind === 'text' && (
        <input
          className="quiz-input"
          type="text"
          value={picked ?? ''}
          disabled={checked}
          onChange={(e) => setPicked(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (checked ? handleNext() : handleCheck())}
          placeholder="Type your answer…"
          autoFocus
        />
      )}

      {item.kind === 'mcq' && (
        <div className="quiz-options">
          {item.options.map((opt, i) => {
            let cls = 'quiz-option'
            if (checked) {
              if (i === item.answer) cls += ' correct'
              else if (i === picked) cls += ' wrong'
            } else if (i === picked) cls += ' selected'
            return (
              <button key={i} className={cls} disabled={checked} onClick={() => setPicked(i)}>
                <span className="opt-letter">{String.fromCharCode(65 + i)}</span>
                {opt}
              </button>
            )
          })}
        </div>
      )}

      {item.kind === 'order' && (
        <OrderPicker steps={item.steps} value={picked ?? []} onChange={(v) => !checked && setPicked(v)} />
      )}
      {item.kind === 'order' && checked && !correct && (
        <p className="correct-order">
          Correct order: {item.correct.map((s, i) => `${i + 1}. ${item.steps[s]}`).join(' → ')}
        </p>
      )}

      {checked && (
        <div className={`feedback ${correct ? 'good' : 'bad'}`}>
          <strong>{correct ? 'Correct!' : timedOut ? `Time's up! The answer is "${item.kind === 'text' ? item.answer : item.kind === 'mcq' ? item.options[item.answer] : 'shown above'}".` : `Not quite — the answer is "${item.kind === 'text' ? item.answer : item.kind === 'mcq' ? item.options[item.answer] : 'shown above'}".`}</strong>
          {item.explanation && <p>{item.explanation}</p>}
        </div>
      )}

      <div className="quiz-actions">
        {!checked ? (
          <button className="btn primary" disabled={!answered} onClick={handleCheck}>
            Check answer
          </button>
        ) : (
          <button className="btn primary" onClick={handleNext}>
            {isLast ? 'See results' : 'Next question'}
          </button>
        )}
      </div>
    </div>
  )
}
