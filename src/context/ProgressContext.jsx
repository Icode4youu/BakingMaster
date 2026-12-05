import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { levels, PASS_PERCENT } from '../data/levels'

const initialState = {
  studyDone: false,
  levelResults: {}, // { levelId: { correct, total, percent, passed, perfect } }
}

function loadState(key) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return { ...initialState, ...JSON.parse(raw) }
  } catch {
    // corrupted storage – start fresh
  }
  return initialState
}

const ProgressContext = createContext(null)

// Progress is stored per-player in localStorage.
export function ProgressProvider({ storageKey = 'bm-progress-guest', children }) {
  const [state, setState] = useState(() => loadState(storageKey))

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(state))
  }, [storageKey, state])

  const recordLevelResult = useCallback((levelId, correct, total) => {
    const percent = total === 0 ? 0 : Math.round((correct / total) * 100)
    const result = {
      correct,
      total,
      percent,
      passed: percent >= PASS_PERCENT,
      perfect: percent === 100,
    }
    setState((s) => {
      const prev = s.levelResults[levelId]
      // Keep the best attempt (points can't go down on a retake)
      if (prev && prev.percent > percent) return s
      return { ...s, levelResults: { ...s.levelResults, [levelId]: result } }
    })
    return result
  }, [])

  const resetProgress = useCallback(() => {
    setState(initialState)
    localStorage.removeItem(storageKey)
  }, [storageKey])

  const completeStudy = useCallback(() => {
    setState((s) => ({ ...s, studyDone: true }))
  }, [])

  const isLevelUnlocked = useCallback(
    (levelId) => {
      if (!state.studyDone) return false
      if (Number(levelId) === 1) return true
      const prev = state.levelResults[Number(levelId) - 1]
      return !!prev?.passed
    },
    [state.studyDone, state.levelResults]
  )

  const totalPoints = levels.reduce((sum, lvl) => {
    const r = state.levelResults[lvl.id]
    return sum + (r ? r.correct * lvl.pointsPerCorrect : 0)
  }, 0)

  const stars = Object.values(state.levelResults).filter((r) => r.passed).length
  const badges = levels.filter((l) => state.levelResults[l.id]?.passed).map((l) => l.badge)
  const perfectBadges = levels.filter((l) => state.levelResults[l.id]?.perfect).map((l) => l.badge)

  return (
    <ProgressContext.Provider
      value={{
        ...state,
        completeStudy,
        recordLevelResult,
        resetProgress,
        isLevelUnlocked,
        totalPoints,
        stars,
        badges,
        perfectBadges,
      }}
    >
      {children}
    </ProgressContext.Provider>
  )
}

export function useProgress() {
  return useContext(ProgressContext)
}
