import { levels, PASS_PERCENT, isProductMastered } from '../data/levels'
import { products } from '../data/products'
import { useProgress } from '../context/ProgressContext'
import Icon from '../components/Icon'

export default function Levels() {
  const { studyDone, isLevelUnlocked, levelResults, totalPoints } = useProgress()

  return (
    <div className="page">
      <a href="#/" className="back-link">← Dashboard</a>
      <h1>Whisk Takers — Challenges</h1>
      <p className="page-sub">
        Complete all 4 levels of a product to become its Master. Pass each level ({PASS_PERCENT}% or
        higher) to unlock the next. Total points: <strong>{totalPoints}</strong>
      </p>
      {!studyDone && (
        <p className="notice">
          📖 Read the <a href="#/study">Learning Module</a> first — Level 1 unlocks once you've
          finished it.
        </p>
      )}

      {products.map((p) => {
        const productLevels = levels.filter((l) => l.productId === p.id)
        const mastered = isProductMastered(p.id, levelResults)
        const unlocked = isLevelUnlocked(productLevels[0].id)
        return (
          <section key={p.id} className="product-section">
            <h2 className="product-heading">
              <span className="product-emoji-head">{p.emoji}</span> {p.name} Challenge
              {mastered && <span className="master-chip">👑 {p.masterBadge}</span>}
              {!unlocked && <span className="locked-chip">🔒</span>}
            </h2>
            <div className="level-grid">
              {productLevels.map((lvl) => {
                const open = isLevelUnlocked(lvl.id)
                const result = levelResults[lvl.id]
                return (
                  <div
                    key={lvl.id}
                    data-product={lvl.productId}
                    className={`level-card ${open ? 'unlocked' : 'locked'} ${result?.passed ? 'passed' : ''}`}
                  >
                    <div className="level-icon">
                      <Icon
                        name={result?.perfect ? 'spark' : result?.passed ? 'star' : open ? 'play' : 'lock'}
                        size={22}
                      />
                    </div>
                    <div className="level-info">
                      <h3>
                        Level {lvl.num}: {lvl.title}
                      </h3>
                      <p>{lvl.description}</p>
                      <p className="level-meta">
                        Badge: {lvl.badge} · {lvl.pointsPerCorrect} pts per correct answer
                        {result && ` · Best: ${result.percent}%`}
                      </p>
                    </div>
                    <div className="level-action">
                      {open ? (
                        <a className="btn primary" href={`#/level/${lvl.id}`}>
                          {result?.passed ? 'Play again' : 'Play'}
                        </a>
                      ) : (
                        <span className="locked-label">Locked</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
