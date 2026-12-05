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

export default function Achievements() {
  const { totalPoints, stars, badges, perfectBadges, levelResults } = useProgress()

  return (
    <div className="page">
      <a href="#/" className="back-link">← Dashboard</a>
      <h1>Achievements</h1>
      <p className="page-sub">Points, stars, badges, and rewards you've earned.</p>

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
