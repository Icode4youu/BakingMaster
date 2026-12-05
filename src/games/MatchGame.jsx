import { useState } from 'react'
import Timer from '../components/Timer'
import { sfx } from '../lib/sfx'

const TIME_LIMIT = 120 // seconds for the whole matching board

// WIEGH-ING! game: match each ingredient to its correct amount.
export default function MatchGame({ level, onFinish }) {
  const [matches, setMatches] = useState({}) // leftIndex -> rightKey
  const [checked, setChecked] = useState(false)
  const [timedOut, setTimedOut] = useState(false)

  const allMatched = Object.keys(matches).length === level.left.length

  function correctCount() {
    return level.left.filter((_, i) => matches[i] === level.answers[i]).length
  }

  function handleCheck() {
    setChecked(true)
    if (correctCount() === level.left.length) sfx.pop()
    else sfx.buzz()
  }

  function handleTimeout() {
    if (checked) return
    sfx.buzz()
    setTimedOut(true)
    setChecked(true)
  }

  function handleFinish() {
    onFinish(correctCount(), level.left.length)
  }

  return (
    <div className="match-game">
      <Timer seconds={TIME_LIMIT} running={!checked} resetKey={0} onExpire={handleTimeout} />
      {timedOut && (
        <div className="feedback bad">
          <strong>Time's up! Check the correct answers below.</strong>
        </div>
      )}
      <div className="match-grid">
        {level.left.map((name, i) => {
          const chosen = matches[i]
          const isRight = checked && chosen === level.answers[i]
          const isWrong = checked && chosen && chosen !== level.answers[i]
          return (
            <div key={name} className={`match-card ${isRight ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}>
              <span className="match-emoji">{level.productEmoji}</span>
              <h4>{name}</h4>
              <select
                value={chosen ?? ''}
                disabled={checked}
                onChange={(e) => setMatches({ ...matches, [i]: e.target.value })}
              >
                <option value="">Choose an amount…</option>
                {level.right.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.key}. {r.text}
                  </option>
                ))}
              </select>
              {isWrong && (
                <p className="match-hint">
                  Correct: {level.answers[i]}. {level.right.find((r) => r.key === level.answers[i]).text}
                </p>
              )}
            </div>
          )
        })}
      </div>
      <div className="quiz-actions">
        {!checked ? (
          <button className="btn primary" disabled={!allMatched} onClick={handleCheck}>
            Check matches
          </button>
        ) : (
          <button className="btn primary" onClick={handleFinish}>
            See results
          </button>
        )}
      </div>
    </div>
  )
}
