import { useEffect, useState } from 'react'

// A tiny self-playing preview of the Word Quest game for the landing hero.
const ROUNDS = [
  { clue: 'Makes bread dough rise', word: 'YEAST' },
  { clue: 'Main structure of bread', word: 'FLOUR' },
  { clue: 'Sweetens the dough', word: 'SUGAR' },
]

export default function GameDemo() {
  const [wi, setWi] = useState(0)
  const [filled, setFilled] = useState(0)
  const [ok, setOk] = useState(false)

  const { clue, word } = ROUNDS[wi]

  useEffect(() => {
    let t
    if (!ok && filled < word.length) {
      t = setTimeout(() => setFilled((f) => f + 1), 320)
    } else if (!ok) {
      t = setTimeout(() => setOk(true), 350)
    } else {
      t = setTimeout(() => {
        setOk(false)
        setFilled(0)
        setWi((w) => (w + 1) % ROUNDS.length)
      }, 1700)
    }
    return () => clearTimeout(t)
  }, [filled, ok, word.length, wi])

  const pool = word.split('').map((l, i) => ({ id: i, l }))

  return (
    <div className="demo-card" aria-hidden="true">
      <div className="demo-top">
        <span className="demo-kicker">Whisk Takers · Mini-Game</span>
        <span className="demo-timer"><i /></span>
      </div>
      <p className="demo-clue">{clue}?</p>
      <div className="demo-boxes">
        {word.split('').map((l, i) => (
          <span
            key={i}
            className={`demo-box ${i < filled ? 'filled' : ''} ${ok ? 'ok' : ''}`}
          >
            {i < filled || ok ? l : ''}
          </span>
        ))}
      </div>
      <div className="demo-pool">
        {pool.map((t) => (
          <span key={t.id} className={`demo-tile ${t.id < filled ? 'used' : ''}`}>
            {t.l}
          </span>
        ))}
      </div>
      <div className="demo-result">
        {ok && <span className="demo-badge">✨ Correct! +10 pts</span>}
      </div>
    </div>
  )
}
