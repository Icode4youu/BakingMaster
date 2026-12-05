import { useEffect, useState } from 'react'
import { useProgress } from '../context/ProgressContext'
import { levels, isProductMastered } from '../data/levels'
import { products } from '../data/products'

const LEVEL_STYLE = {
  picklist: { cls: 't-picklist', icon: '📋' },
  match: { cls: 't-match', icon: '⚖️' },
  sequence: { cls: 't-sequence', icon: '🔢' },
  final: { cls: 't-final', icon: '🏆' },
  sim: { cls: 't-final', icon: '🥣' },
}

// Baker rank tiers — ordered from lowest to highest.
const RANKS = [
  { stars: 0, label: 'Kitchen Newbie', icon: '🌱' },
  { stars: 1, label: 'Junior Baker', icon: '🥄' },
  { stars: 4, label: 'Apprentice Baker', icon: '🧁' },
  { stars: 8, label: 'Skilled Baker', icon: '🥖' },
  { stars: 12, label: 'Expert Baker', icon: '🏆' },
  { stars: 16, label: 'Bake Master', icon: '👑' },
]

function ConfettiBurst() {
  const pieces = Array.from({ length: 44 }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.8,
    dur: 1.7 + Math.random() * 1.9,
    size: 7 + Math.random() * 8,
    color: ['#d14f6a', '#e8a33d', '#2f9e5f', '#7a5ea8', '#e2703a'][i % 5],
    rot: Math.random() * 360,
  }))
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            transform: `rotate(${p.rot}deg)`,
          }}
        />
      ))}
    </div>
  )
}

export default function Achievements() {
  const { totalPoints, stars, badges, perfectBadges, levelResults, newBadges, consumeNewBadges } =
    useProgress()
  const [celebrating, setCelebrating] = useState(false)
  useEffect(() => {
    if (newBadges.length) setCelebrating(true)
  }, [newBadges.length])

  // Baker rank progress — current tier + stars to the next one
  const cur = [...RANKS].reverse().find((r) => stars >= r.stars) || RANKS[0]
  const nxt = RANKS.find((r) => stars < r.stars) || null
  const tierPct = nxt ? Math.round(((stars - cur.stars) / (nxt.stars - cur.stars)) * 100) : 100

  return (
    <div className="page">
      <a href="#/" className="back-link">← Dashboard</a>
      <h1>Achievements</h1>
      <p className="page-sub">Points, stars, badges, and rewards you've earned.</p>

      {/* -------- new badge celebration -------- */}
      {celebrating && (
        <div className="badge-celebrate" role="dialog" aria-label="New badge unlocked">
          <ConfettiBurst />
          <div className="bc-card">
            <span className="bc-emoji">🏅</span>
            <h2>New badge{newBadges.length > 1 ? 's' : ''} unlocked!</h2>
            <div className="bc-list">
              {newBadges.map((b) => (
                <span key={b} className="badge-chip gold">{b}</span>
              ))}
            </div>
            <button
              className="btn primary"
              onClick={() => {
                consumeNewBadges()
                setCelebrating(false)
              }}
            >
              Awesome!
            </button>
          </div>
        </div>
      )}

      <section className="progress-summary">
        <div className="summary-card sc-rust">
          <span className="summary-ic">⭐</span>
          <span className="summary-num">{totalPoints}</span>
          <span className="summary-label">Total points</span>
        </div>
        <div className="summary-card sc-gold">
          <span className="summary-ic">🌟</span>
          <span className="summary-num">{stars}</span>
          <span className="summary-label">Stars earned</span>
        </div>
        <div className="summary-card sc-purple">
          <span className="summary-ic">🏅</span>
          <span className="summary-num">{badges.length}/{levels.length}</span>
          <span className="summary-label">Badges</span>
        </div>
        <div className="summary-card sc-green">
          <span className="summary-ic">💯</span>
          <span className="summary-num">{perfectBadges.length}</span>
          <span className="summary-label">Perfect scores</span>
        </div>
      </section>

      {/* -------- baker rank ladder -------- */}
      <section className="rank-track">
        <div className="rt-now">
          <span className="rt-icon">{cur.icon}</span>
          <div>
            <strong>{cur.label}</strong>
            <small>Current rank</small>
          </div>
        </div>
        <div className="rt-bar-wrap">
          <div className="rt-bar">
            <div className="rt-fill" style={{ width: `${tierPct}%` }} />
          </div>
          {nxt ? (
            <span className="rt-next">
              Next rank: <b>{nxt.icon} {nxt.label}</b> — {nxt.stars - stars} star{nxt.stars - stars === 1 ? '' : 's'} away
            </span>
          ) : (
            <span className="rt-next">👑 Top rank achieved — you're the Bake Master!</span>
          )}
        </div>
      </section>

      <section className="home-section">
        <h2>Master badges</h2>
        <p className="muted">Finish all 4 levels of a product to earn its Master badge.</p>
        <div className="medal-shelf">
          {products.map((p) => {
            const mastered = isProductMastered(p.id, levelResults)
            const done = levels.filter((l) => l.productId === p.id && levelResults[l.id]?.passed).length
            return (
              <div key={p.id} className={`medal ${mastered ? 'earned' : ''}`}>
                <span className="medal-badge">{mastered ? p.emoji : '🔒'}</span>
                <strong>{p.masterBadge}</strong>
                <span className="medal-sub">{p.name} Challenge</span>
                <span className="medal-status">
                  {mastered ? 'Mastered! 👑' : `${done}/4 levels passed`}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="home-section">
        <h2>Level badges</h2>
        {products.map((p) => {
          const productLevels = levels.filter((l) => l.productId === p.id)
          const done = productLevels.filter((l) => levelResults[l.id]?.passed).length
          return (
            <div key={p.id} className="badge-product">
              <div className="bp-head">
                {p.emoji} {p.name}
                <span className="bp-done">{done}/4</span>
              </div>
              <div className="bp-badges">
                {productLevels.map((lvl) => {
                  const earned = badges.includes(lvl.badge)
                  const perfect = perfectBadges.includes(lvl.badge)
                  const style = LEVEL_STYLE[lvl.type] || LEVEL_STYLE.final
                  return (
                    <div
                      key={lvl.id}
                      className={`lb-card ${style.cls} ${earned ? 'earned' : ''} ${perfect ? 'perfect' : ''}`}
                    >
                      {perfect && <span className="lb-stamp">💯</span>}
                      <span className="lb-type">{style.icon} {lvl.title}</span>
                      <strong>{lvl.badge}</strong>
                      <span className="lb-status">
                        {perfect
                          ? 'Perfect score!'
                          : earned
                            ? `Passed (${levelResults[lvl.id]?.percent}%)`
                            : 'Not yet earned'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </section>
    </div>
  )
}
