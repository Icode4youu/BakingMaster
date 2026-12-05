import { useEffect, useState } from 'react'
import { useProgress } from '../context/ProgressContext'
import { useAuth } from '../context/AuthContext'
import { levels, isProductMastered } from '../data/levels'
import { products } from '../data/products'
import Icon from '../components/Icon'

const cards = [
  { to: '#/study', icon: 'study', title: 'Knead-to-Know', text: 'Recipes & techniques' },
  { to: '#/levels', icon: 'game', title: 'Whisk Takers', text: '16 challenge levels' },
  { to: '#/achievements', icon: 'trophy', title: 'Achievements', text: 'Badges & rewards' },
  { to: '#/progress', icon: 'chart', title: 'Progress', text: 'Your journey' },
]

// Baker rank tiers — ordered from lowest to highest.
const RANKS = [
  { stars: 0, label: 'Kitchen Newbie', icon: '🌱' },
  { stars: 1, label: 'Junior Baker', icon: '🥄' },
  { stars: 4, label: 'Apprentice Baker', icon: '🧁' },
  { stars: 8, label: 'Skilled Baker', icon: '🥖' },
  { stars: 12, label: 'Expert Baker', icon: '🏆' },
  { stars: 16, label: 'Bake Master', icon: '👑' },
]

function rankFor(stars) {
  return [...RANKS].reverse().find((r) => stars >= r.stars) || RANKS[0]
}

// Daily visit streak — bumps when you open the app on consecutive days.
function useStreak() {
  const [streak, setStreak] = useState(0)
  useEffect(() => {
    try {
      const raw = localStorage.getItem('bm-streak')
      const today = new Date().toDateString()
      const yesterday = new Date(Date.now() - 864e5).toDateString()
      const rec = raw ? JSON.parse(raw) : null
      const next = rec?.last === today ? rec.count : rec?.last === yesterday ? rec.count + 1 : 1
      localStorage.setItem('bm-streak', JSON.stringify({ last: today, count: next }))
      setStreak(next)
    } catch {
      setStreak(0)
    }
  }, [])
  return streak
}

export default function Home() {
  const { studyDone, levelResults, totalPoints, stars, badges, perfectBadges, isLevelUnlocked } =
    useProgress()
  const { user } = useAuth()
  const next = levels.find((l) => !levelResults[l.id]?.passed)
  const rank = rankFor(stars)
  const nextRank = RANKS.find((r) => stars < r.stars) || null
  const tierPct = nextRank
    ? Math.round(((stars - rank.stars) / (nextRank.stars - rank.stars)) * 100)
    : 100
  const streak = useStreak()
  const pct = Math.round((stars / levels.length) * 100)

  return (
    <div className="home">
      {/* ---------- bakeshop scene: tile wall, wooden counter, products on display ---------- */}
      <section className="shop-hero">
        <div className="shop-wall" aria-hidden="true">
          <span className="shop-sign">★ OPEN · FRESH DAILY ★</span>
        </div>
        <div className="shop-counter">
          <div className="shop-prodrow" aria-hidden="true">
            {products.map((p) => (
              <span key={p.id} className="shop-prod">{p.emoji}</span>
            ))}
          </div>
          <div className="shop-card">
            <span className="store-kicker">🧁 BAKE MASTER BAKESHOP</span>
            <h1>{user ? `Welcome back, ${user.name.split(' ')[0]}!` : 'Become a Bake Master!'}</h1>
            <p className="store-sub">
              Study the recipes, beat the challenges, earn your Master badges.
            </p>
            <div className="hero-meta">
              <span className="rank-plaque">{rank.icon} {rank.label}</span>
              {streak > 0 && <span className="streak-chip">🔥 {streak}-day streak</span>}
            </div>
            <div className="hero-progress">
              <div className="hero-progress-track">
                <div className="hero-progress-fill" style={{ width: `${pct}%` }} />
              </div>
              <span className="hero-progress-label">{stars}/{levels.length} levels · {pct}%</span>
            </div>
            <div className="hero-actions">
              <a className="btn primary" href={studyDone ? '#/levels' : '#/study'}>
                {studyDone ? 'Play Whisk Takers 🎮' : 'Start Learning 📖'}
              </a>
              <a className="btn ghost" href="#/achievements">🏅 Achievements</a>
            </div>
          </div>

          <aside className="special-tag">
            <span className="special-pin">📌</span>
            <small>TODAY'S SPECIAL</small>
            {studyDone && next ? (
              <>
                <strong>{next.productEmoji} {next.title}</strong>
                <p>{next.productName} · {next.description}</p>
                <a className="btn light small" href={`#/level/${next.id}`}>Play now →</a>
              </>
            ) : studyDone && !next ? (
              <>
                <strong><Icon name="trophy" size={15} /> All products mastered!</strong>
                <p>You finished every challenge — check your rewards.</p>
                <a className="btn light small" href="#/achievements">Achievements →</a>
              </>
            ) : (
              <>
                <strong><Icon name="study" size={15} /> Knead-to-Know</strong>
                <p>Finish reading the module to unlock Level 1.</p>
                <a className="btn light small" href="#/study">Study now →</a>
              </>
            )}
          </aside>
        </div>
      </section>

      {/* ---------- hanging price tags ---------- */}
      <section className="tag-row">
        <span className="price-tag"><b>{totalPoints}</b> points</span>
        <span className="price-tag"><b>{stars}/{levels.length}</b> levels</span>
        <span className="price-tag"><b>{badges.length}</b> badges</span>
        <span className="price-tag"><b>{perfectBadges.length}</b> perfect</span>
      </section>

      {!studyDone && (
        <p className="notice" style={{ marginTop: 16 }}>
          📖 Start with the <a href="#/study" className="inline-link">Knead-to-Know module</a> — the
          challenges unlock once you've finished reading.
        </p>
      )}

      {/* ---------- menu tiles ---------- */}
      <nav className="menu-row">
        {cards.map((c) => (
          <a key={c.title} href={c.to} className="menu-tile">
            <span className="mt-icon"><Icon name={c.icon} size={20} /></span>
            <strong>{c.title}</strong>
            <p>{c.text}</p>
            <Icon name="arrow" size={15} className="mt-arrow" />
          </a>
        ))}
      </nav>

      {/* ---------- display case: each product card holds its own bake tray ---------- */}
      <section className="case-sec">
        <div className="sec-head">
          <h2><Icon name="trophy" size={18} /> Display case</h2>
          <span className="sec-note">Pass a level to fill the cup — fill all 4 to master the product</span>
        </div>
        <div className="case-grid">
          {products.map((p) => {
            const productLevels = levels.filter((l) => l.productId === p.id)
            const done = productLevels.filter((l) => levelResults[l.id]?.passed).length
            const mastered = isProductMastered(p.id, levelResults)
            return (
              <div key={p.id} className={`case-card ${mastered ? 'mastered' : ''}`}>
                <div className="case-head">
                  <span className="case-emoji">{mastered ? '👑' : p.emoji}</span>
                  <div className="case-title">
                    <strong>{p.name}</strong>
                    <small>{mastered ? p.masterBadge : `${done}/4 levels`}</small>
                  </div>
                  {mastered && <span className="tray-master">MASTER</span>}
                </div>
                <div className="tray">
                  {productLevels.map((l) => {
                    const passed = levelResults[l.id]?.passed
                    const unlocked = isLevelUnlocked(l.id)
                    const cls = passed ? 'done' : unlocked ? 'open' : 'locked'
                    return (
                      <a
                        key={l.id}
                        href={unlocked ? `#/level/${l.id}` : '#/levels'}
                        className={`cup ${cls}`}
                        title={`${l.title}${passed ? ' ✓' : unlocked ? '' : ' 🔒'}`}
                      >
                        {passed ? p.emoji : unlocked ? l.num : '🔒'}
                      </a>
                    )
                  })}
                </div>
                <div className="mini-bar">
                  <div className={`mini-bar-fill ${mastered ? 'ok' : ''}`} style={{ width: `${(done / 4) * 100}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ---------- bottom split: baker rank + chalkboard ---------- */}
      <div className="dash-cols">
        <div className="rank-track">
          <div className="rt-now">
            <span className="rt-icon">{rank.icon}</span>
            <div>
              <strong>{rank.label}</strong>
              <small>Current rank</small>
            </div>
          </div>
          <div className="rt-bar-wrap">
            <div className="rt-bar">
              <div className="rt-fill" style={{ width: `${tierPct}%` }} />
            </div>
            {nextRank ? (
              <span className="rt-next">
                Next rank: <b>{nextRank.icon} {nextRank.label}</b> — {nextRank.stars - stars}{' '}
                star{nextRank.stars - stars === 1 ? '' : 's'} away · {badges.length}/{levels.length} badges
              </span>
            ) : (
              <span className="rt-next">👑 Top rank — you're the Bake Master! · {badges.length}/{levels.length} badges</span>
            )}
          </div>
        </div>

        <aside className="dash-side">
          <div className="chalk-board">
            <small className="side-label">✏️ How it works</small>
            <ol className="chalk-steps">
              <li><b>Read</b> — study the recipes</li>
              <li><b>Play</b> — 4 levels per product</li>
              <li><b>Pass</b> — score 80%+ to advance</li>
              <li><b>Master</b> — finish all 4 to earn the badge</li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  )
}
