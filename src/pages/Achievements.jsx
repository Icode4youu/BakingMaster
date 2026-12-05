import { useProgress } from '../context/ProgressContext'
import { levels, isProductMastered } from '../data/levels'
import { products } from '../data/products'

export default function Achievements() {
  const { totalPoints, stars, badges, perfectBadges, levelResults } = useProgress()

  return (
    <div className="page">
      <a href="#/" className="back-link">← Dashboard</a>
      <h1>Achievements</h1>
      <p className="page-sub">Points, stars, badges, and rewards you've earned.</p>

      <section className="progress-summary">
        <div className="summary-card">
          <span className="summary-num">{totalPoints}</span>
          <span className="summary-label">Total points</span>
        </div>
        <div className="summary-card">
          <span className="summary-num">⭐ {stars}</span>
          <span className="summary-label">Stars earned</span>
        </div>
        <div className="summary-card">
          <span className="summary-num">{badges.length}/{levels.length}</span>
          <span className="summary-label">Badges</span>
        </div>
        <div className="summary-card">
          <span className="summary-num">💯 {perfectBadges.length}</span>
          <span className="summary-label">Perfect scores</span>
        </div>
      </section>

      <section className="home-section">
        <h2>Master badges</h2>
        <p className="muted">Finish all 4 levels of a product to earn its Master badge.</p>
        <div className="badge-grid">
          {products.map((p) => {
            const mastered = isProductMastered(p.id, levelResults)
            const done = levels.filter((l) => l.productId === p.id && levelResults[l.id]?.passed).length
            return (
              <div key={p.id} className={`badge-card ${mastered ? 'earned perfect' : ''}`}>
                <span className="badge-card-icon">{mastered ? '👑' : p.emoji}</span>
                <strong>{p.masterBadge}</strong>
                <span className="badge-card-sub">{p.name} Challenge</span>
                <span className="badge-card-status">
                  {mastered ? 'Mastered!' : `${done}/4 levels passed`}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="home-section">
        <h2>Level badges</h2>
        <div className="badge-grid">
          {levels.map((lvl) => {
            const earned = badges.includes(lvl.badge)
            const perfect = perfectBadges.includes(lvl.badge)
            return (
              <div key={lvl.id} className={`badge-card ${earned ? 'earned' : ''} ${perfect ? 'perfect' : ''}`}>
                <span className="badge-card-icon">{perfect ? '💯' : earned ? '🏅' : '🔒'}</span>
                <strong>{lvl.badge}</strong>
                <span className="badge-card-sub">
                  {lvl.productEmoji} {lvl.productName} · {lvl.title}
                </span>
                <span className="badge-card-status">
                  {perfect ? 'Perfect score!' : earned ? `Passed (${levelResults[lvl.id]?.percent}%)` : 'Not yet earned'}
                </span>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
