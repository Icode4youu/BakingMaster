import { useProgress } from '../context/ProgressContext'
import { useAuth } from '../context/AuthContext'
import { levels, isProductMastered } from '../data/levels'
import { products } from '../data/products'
import ProductArt from '../components/ProductArt'
import Icon from '../components/Icon'

const cards = [
  { to: '#/study', icon: 'study', title: 'Knead-to-Know', text: 'Recipes & techniques', cls: 'blue' },
  { to: '#/levels', icon: 'game', title: 'Whisk Takers', text: '16 challenge levels', cls: 'green' },
  { to: '#/achievements', icon: 'trophy', title: 'Achievements', text: 'Badges & rewards', cls: 'yellow' },
  { to: '#/progress', icon: 'chart', title: 'Progress', text: 'Your journey', cls: 'purple' },
]

function rankFor(stars) {
  if (stars >= levels.length) return { label: 'Bake Master', icon: '👑' }
  if (stars >= 12) return { label: 'Expert Baker', icon: '🏆' }
  if (stars >= 8) return { label: 'Skilled Baker', icon: '🥖' }
  if (stars >= 4) return { label: 'Apprentice Baker', icon: '🧁' }
  if (stars >= 1) return { label: 'Junior Baker', icon: '🥄' }
  return { label: 'Kitchen Newbie', icon: '🌱' }
}

export default function Home() {
  const { studyDone, levelResults, totalPoints, stars, badges, perfectBadges, isLevelUnlocked } =
    useProgress()
  const { user } = useAuth()
  const next = levels.find((l) => !levelResults[l.id]?.passed)
  const rank = rankFor(stars)
  const pct = Math.round((stars / levels.length) * 100)

  return (
    <div className="home">
      <section className="hero-banner hero-slim">
        <div className="hero-inner">
          <div className="hero-greet">
            <span className="hero-kicker">� BAKE MASTER</span>
            <span className="rank-chip">{rank.icon} {rank.label}</span>
          </div>
          <h1>{user ? `Welcome back, ${user.name.split(' ')[0]}!` : 'Become a Bake Master!'}</h1>
          <div className="hero-progress">
            <div className="hero-progress-track">
              <div className="hero-progress-fill" style={{ width: `${pct}%` }} />
            </div>
            <span className="hero-progress-label">{stars}/{levels.length} levels · {pct}%</span>
          </div>
          <div className="hero-actions">
            <a className="btn light" href={studyDone ? '#/levels' : '#/study'}>
              {studyDone ? 'Play Whisk Takers 🎮' : 'Start Learning 📖'}
            </a>
            <a className="btn outline" href="#/achievements">🏅 Achievements</a>
          </div>
        </div>
        <div className="hero-stats">
          <div className="hero-stat"><span>{totalPoints}</span><small>Points</small></div>
          <div className="hero-stat"><span>{stars}/{levels.length}</span><small>Levels</small></div>
          <div className="hero-stat"><span>{badges.length}</span><small>Badges</small></div>
          <div className="hero-stat"><span>{perfectBadges.length}</span><small>Perfect</small></div>
        </div>
      </section>

      {!studyDone && (
        <p className="notice">
          📖 Start with the <a href="#/study" className="inline-link">Knead-to-Know module</a> — the
          challenges unlock once you've finished reading.
        </p>
      )}

      <div className="home-grid">
        <div className="home-main">
          <section className="hub-grid compact">
            {cards.map((c) => (
              <a key={c.title} href={c.to} className={`hub-card ${c.cls}`}>
                <span className="hub-icon"><Icon name={c.icon} size={22} /></span>
                <div>
                  <strong>{c.title}</strong>
                  <p>{c.text}</p>
                </div>
                <Icon name="arrow" size={16} className="hub-arrow" />
              </a>
            ))}
          </section>

          <section className="home-section tight">
            <h2>Products you'll master</h2>
            <div className="product-strip">
              {products.map((p) => (
                <ProductArt key={p.id} product={p} />
              ))}
            </div>
          </section>

          <section className="home-section tight">
            <h2><Icon name="trophy" size={18} /> Bakery shelf</h2>
            <div className="shelf-grid">
              {products.map((p) => {
                const done = levels.filter((l) => l.productId === p.id && levelResults[l.id]?.passed).length
                const mastered = isProductMastered(p.id, levelResults)
                return (
                  <div key={p.id} className={`shelf-card ${mastered ? 'mastered' : ''}`}>
                    <span className="shelf-emoji">{mastered ? '👑' : p.emoji}</span>
                    <strong>{p.name}</strong>
                    <span className="shelf-meta">
                      {mastered ? p.masterBadge : `${done}/4 levels`}
                    </span>
                    <div className="mini-bar">
                      <div className={`mini-bar-fill ${mastered ? 'ok' : ''}`} style={{ width: `${(done / 4) * 100}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        <aside className="home-side">
          <div className="side-card next-card">
            <small className="side-label">Up next</small>
            {studyDone && next ? (
              <>
                <strong>{next.productEmoji} {next.title}</strong>
                <p>{next.productName} · {next.description}</p>
                <a className="btn primary small" href={`#/level/${next.id}`}>Play now</a>
              </>
            ) : studyDone && !next ? (
              <>
                <strong><Icon name="trophy" size={15} /> All products mastered!</strong>
                <p>View your achievements</p>
                <a className="btn primary small" href="#/achievements">Achievements</a>
              </>
            ) : (
              <>
                <strong><Icon name="study" size={15} /> Knead-to-Know</strong>
                <p>Finish reading to unlock Level 1.</p>
                <a className="btn primary small" href="#/study">Study now</a>
              </>
            )}
          </div>

          <div className="side-card">
            <small className="side-label">Level map</small>
            <div className="level-map">
              {levels.map((l) => {
                const passed = levelResults[l.id]?.passed
                const unlocked = isLevelUnlocked(l.id)
                const cls = passed ? 'done' : unlocked ? 'open' : 'locked'
                return (
                  <a
                    key={l.id}
                    href={unlocked ? `#/level/${l.id}` : '#/levels'}
                    className={`map-dot ${cls}`}
                    title={`${l.productName}: ${l.title}${passed ? ' ✓' : unlocked ? '' : ' 🔒'}`}
                  >
                    {passed ? '✓' : unlocked ? l.id : '🔒'}
                  </a>
                )
              })}
            </div>
          </div>

          <div className="side-card">
            <small className="side-label">How it works</small>
            <ol className="mini-steps">
              <li><b>Read</b> — study the recipes</li>
              <li><b>Play</b> — 4 levels per product</li>
              <li><b>Pass</b> — score 80%+ to advance</li>
              <li><b>Master</b> — finish all 4 to earn the badge</li>
            </ol>
          </div>

          <div className="side-card">
            <small className="side-label">Badges earned</small>
            {badges.length ? (
              <div className="badge-row">
                {badges.map((b) => (
                  <span key={b} className="badge-chip" title={b}>{b}</span>
                ))}
              </div>
            ) : (
              <p className="side-empty">No badges yet — pass a level to earn your first! 🏅</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
