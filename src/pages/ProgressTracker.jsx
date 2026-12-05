import { useProgress } from '../context/ProgressContext'
import { levels, PASS_PERCENT } from '../data/levels'

export default function ProgressTracker() {
  const { studyDone, levelResults, totalPoints } = useProgress()

  const passed = Object.values(levelResults).filter((r) => r.passed).length
  const overallPct = Math.round((passed / levels.length) * 100)

  return (
    <div className="page">
      <a href="#/" className="back-link">← Dashboard</a>
      <h1>Progress Tracker</h1>
      <p className="page-sub">Completed levels and learning progress.</p>

      <section className="tracker-overall">
        <div className="tracker-bar-label">
          <strong>Overall completion</strong>
          <span>
            {studyDone ? 'Learning Module ✓' : 'Learning Module pending'} · {passed}/{levels.length} levels · {totalPoints} pts
          </span>
        </div>
        <div className="tracker-bar">
          <div className="tracker-bar-fill" style={{ width: `${overallPct}%` }} />
        </div>
      </section>

      <div className="level-list">
        <div className={`level-card ${studyDone ? 'passed' : 'locked'}`}>
          <div className="level-icon">{studyDone ? '📖' : '🔒'}</div>
          <div className="level-info">
            <h3>Learning Module</h3>
            <p>Knead-to-Know reading material required before Level 1.</p>
            <p className="level-meta">{studyDone ? 'Completed' : 'Not yet completed'}</p>
          </div>
          <div className="level-action">
            <a className="btn ghost" href="#/study">{studyDone ? 'Review' : 'Read now'}</a>
          </div>
        </div>

        {levels.map((lvl) => {
          const r = levelResults[lvl.id]
          return (
            <div key={lvl.id} className={`level-card ${r?.passed ? 'passed' : ''}`}>
              <div className="level-icon">
                {r?.passed ? (r.perfect ? '💯' : '⭐') : r ? '🎮' : '🔒'}
              </div>
              <div className="level-info">
                <h3>
                  {lvl.productEmoji} {lvl.productName} · {lvl.title}
                </h3>
                <p className="level-meta">
                  {r
                    ? `Best: ${r.correct}/${r.total} correct (${r.percent}%)${r.passed ? ' — Passed' : ` — Needs ${PASS_PERCENT}%`}`
                    : 'Not attempted yet'}
                </p>
                {r && (
                  <div className="mini-bar">
                    <div
                      className={`mini-bar-fill ${r.passed ? 'ok' : ''}`}
                      style={{ width: `${r.percent}%` }}
                    />
                  </div>
                )}
              </div>
              <div className="level-action">
                {r?.passed && <span className="done-chip">✓ {lvl.badge}</span>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
