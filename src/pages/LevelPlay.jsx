import { useState, useMemo, useEffect } from 'react'
import { getLevel, levels, PASS_PERCENT } from '../data/levels'
import { products } from '../data/products'
import { useProgress } from '../context/ProgressContext'
import { sfx } from '../lib/sfx'
import QuizRunner from '../games/QuizRunner'
import MatchGame from '../games/MatchGame'
import PickList from '../games/PickList'
import SequenceGame from '../games/SequenceGame'
import BakeSim from '../games/BakeSim'

// Convert level data into flat QuizRunner items.
function buildItems(level) {
  switch (level.type) {
    case 'sequence':
      return level.items
    case 'mcq':
      return level.items.map((it) => ({ ...it, kind: 'mcq' }))
    case 'truefalse':
      return level.items.map((it) => ({
        kind: 'mcq',
        prompt: it.statement,
        options: ['True', 'False'],
        answer: it.answer ? 0 : 1,
        explanation: it.explanation,
      }))
    case 'final':
      return level.parts.flatMap((part) =>
        part.items.map((it) => ({
          ...it,
          kind: part.kind === 'wordquest' ? 'text' : it.kind === 'order' ? 'order' : 'mcq',
          prompt: it.prompt || it.clue,
          partLabel: part.label,
        }))
      )
    default:
      return []
  }
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.7,
        dur: 1.8 + Math.random() * 1.8,
        size: 7 + Math.random() * 8,
        color: ['#d14f6a', '#e8a33d', '#2f9e5f', '#7a5ea8', '#e2703a'][i % 5],
        rot: Math.random() * 360,
      })),
    []
  )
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

function Results({ level, result, onRetry }) {
  const next = levels.find((l) => l.id === level.id + 1)
  const { totalPoints, badges, perfectBadges } = useProgress()
  const isFinal = result.passed && !next
  useEffect(() => {
    if (result.passed) sfx.fanfare()
  }, [result.passed])
  return (
    <div className={`results ${result.passed ? 'passed' : 'failed'}`}>
      {result.passed && <Confetti />}
      {level.type === 'sim' && result.passed ? (
        <>
          <div className="bake-result-art" aria-hidden="true">
            {[0, 1, 2].map((k) => (
              <span
                key={k}
                className="bra-steam"
                style={{ left: `${40 + k * 10}%`, animationDelay: `${k * 0.55}s` }}
              />
            ))}
            <div className="bra-plate">
              <span className="bra-food">{level.productEmoji}</span>
            </div>
          </div>
          <h2>Congrats! You made a {level.productName}!</h2>
        </>
      ) : (
        <>
          <div className="results-emoji">{result.perfect ? '💯' : result.passed ? '🎉' : '🧁'}</div>
          <h2>
            {isFinal
              ? 'Congratulations, Bake Master!'
              : result.perfect
                ? 'Perfect score!'
                : result.passed
                  ? 'Level passed!'
                  : 'Keep practicing!'}
          </h2>
        </>
      )}
      <p className="results-score">
        {result.correct} / {result.total} correct — {result.percent}%
      </p>
      {isFinal ? (
        <>
          <p>
            You completed all {levels.length} levels and mastered all {products.length} products!
          </p>
          <p className="results-total">
            Final points: <strong>{totalPoints}</strong> · Badges: <strong>{badges.length}/{levels.length}</strong> ·
            Perfect scores: <strong>{perfectBadges.length}</strong>
          </p>
        </>
      ) : (
        <p>
          {result.passed
            ? `You earned ${result.correct * level.pointsPerCorrect} points and the "${level.badge}" badge${result.perfect ? ' with a perfect-score bonus' : ''}!`
            : `You need at least ${PASS_PERCENT}% to unlock the next level. You can retake this level as many times as you like — learning is the goal!`}
        </p>
      )}
      <div className="results-actions">
        {!result.passed && (
          <button className="btn primary" onClick={onRetry}>Try again</button>
        )}
        {result.passed && next && (
          <a className="btn primary" href={`#/level/${next.id}`}>Next level: {next.title} →</a>
        )}
        {isFinal && (
          <a className="btn primary" href="#/achievements">View achievements →</a>
        )}
        {result.passed && (
          <button className="btn ghost" onClick={onRetry}>Play again</button>
        )}
        <a className="btn ghost" href="#/levels">All levels</a>
      </div>
    </div>
  )
}

export default function LevelPlay({ id }) {
  const level = getLevel(id)
  const { isLevelUnlocked, recordLevelResult } = useProgress()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)

  if (!level) return <div className="page"><p>Level not found.</p></div>

  if (!isLevelUnlocked(level.id)) {
    return (
      <div className="page">
        <a href="#/levels" className="back-link">← All levels</a>
        <div className="locked-screen">
          <div className="results-emoji">🔒</div>
          <h2>{level.productEmoji} {level.title} is locked</h2>
          {level.id === 1 ? (
            <>
              <p>Read the Learning Module first to unlock this challenge.</p>
              <a className="btn primary" href="#/study">Go to Learning Module</a>
            </>
          ) : (
            <>
              <p>Pass the previous challenge to unlock this one.</p>
              <a className="btn primary" href={`#/level/${level.id - 1}`}>Go to previous level</a>
            </>
          )}
        </div>
      </div>
    )
  }

  function handleFinish(correct, total) {
    setResult(recordLevelResult(level.id, correct, total))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="page">
      <a href="#/levels" className="back-link">← All levels</a>
      <header className="level-header">
        <span className="lesson-num">{level.productEmoji} {level.productName} · Level {level.num} of 4</span>
        <h1>{level.title}</h1>
        <p className="page-sub">{level.description}</p>
      </header>

      {result ? (
        <Results level={level} result={result} onRetry={() => { setResult(null); setAttempt(attempt + 1) }} />
      ) : level.type === 'picklist' ? (
        <PickList key={attempt} level={level} onFinish={handleFinish} />
      ) : level.type === 'match' ? (
        <MatchGame key={attempt} level={level} onFinish={handleFinish} />
      ) : level.type === 'sequence' ? (
        <SequenceGame key={attempt} level={level} onFinish={handleFinish} />
      ) : level.type === 'sim' ? (
        <BakeSim key={attempt} level={level} onFinish={handleFinish} />
      ) : (
        <QuizRunner key={attempt} items={buildItems(level)} onFinish={handleFinish} />
      )}
    </div>
  )
}
