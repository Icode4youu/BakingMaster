import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { levels, PASS_PERCENT } from '../data/levels'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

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

function hasProgress(s) {
  return s.studyDone || Object.keys(s.levelResults || {}).length > 0
}

// Merge two progress states, keeping the best result per level.
function mergeProgress(a, b) {
  const levelResults = { ...a.levelResults }
  for (const [id, r] of Object.entries(b.levelResults || {})) {
    if (!levelResults[id] || r.percent > levelResults[id].percent) {
      levelResults[id] = r
    }
  }
  return { studyDone: a.studyDone || b.studyDone, levelResults }
}

// storageKey is per-user, so each signed-in account keeps its own progress.
// Signed-in (non-guest) users also sync their progress to the Supabase
// `progress` table so it follows them across devices. When a guest signs
// in, any existing guest progress is merged in and uploaded to the cloud.
export function ProgressProvider({ storageKey = 'bm-progress-guest', children }) {
  const { user } = useAuth()
  const cloudUserId = user && !user.guest && supabase ? user.id : null
  const cloudLoaded = useRef(false)
  const [state, setState] = useState(() => loadState(storageKey))
  const [syncError, setSyncError] = useState(null)
  const [lastSync, setLastSync] = useState(0)

  const pushToCloud = useCallback(
    (s) => {
      if (!cloudUserId) return
      const points = levels.reduce(
        (sum, lvl) => sum + (s.levelResults[lvl.id] ? s.levelResults[lvl.id].correct * lvl.pointsPerCorrect : 0),
        0
      )
      supabase
        .from('progress')
        .upsert({
          user_id: cloudUserId,
          data: { ...s, _name: user.name, _points: points },
          updated_at: new Date().toISOString(),
        })
        .then(({ error }) => {
          if (error) {
            console.warn('Cloud progress save failed:', error.message)
            setSyncError(error.message)
          } else {
            setSyncError(null)
            setLastSync(Date.now())
          }
        })
        .catch((err) => {
          console.warn('Cloud progress save threw:', err)
          setSyncError(String(err?.message || err))
        })
    },
    [cloudUserId, user]
  )

  // Load cloud progress for signed-in users; merge in any guest progress
  // stored on this device so it migrates to the account on next save.
  useEffect(() => {
    if (!cloudUserId) return
    let cancelled = false
    supabase
      .from('progress')
      .select('data')
      .eq('user_id', cloudUserId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        const local = loadState(storageKey)
        const guest = loadState('bm-progress-guest')
        if (error) {
          console.warn('Cloud progress load failed:', error.message)
          setSyncError(error.message)
          const fallback = hasProgress(local) ? local : guest
          if (hasProgress(fallback)) setState({ ...initialState, ...fallback })
        } else {
          const cloud = data?.data || initialState
          // Merge cloud + this device's progress (per-user key AND any guest
          // progress) so nothing earned offline gets wiped on first sync.
          const merged = mergeProgress(mergeProgress(cloud, local), guest)
          const next = { ...initialState, ...merged }
          setState(next)
          // Re-push right away so leaderboard fields (_name/_points) get
          // written even for progress saved before they existed.
          pushToCloud(next)
        }
        cloudLoaded.current = true
      })
      .catch((err) => {
        // Network-level failure: never block saves — mark sync as offline.
        if (cancelled) return
        console.warn('Cloud progress load threw:', err)
        setSyncError(String(err?.message || err))
        cloudLoaded.current = true
      })
    return () => {
      cancelled = true
    }
  }, [cloudUserId])

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(state))
    if (!cloudUserId || !cloudLoaded.current) return
    const t = setTimeout(() => pushToCloud(state), 800)
    return () => clearTimeout(t)
  }, [storageKey, state, cloudUserId, pushToCloud])

  const [newBadges, setNewBadges] = useState([]) // badges earned but not yet celebrated

  const recordLevelResult = useCallback(
    (levelId, correct, total) => {
      const percent = total === 0 ? 0 : Math.round((correct / total) * 100)
      const result = {
        correct,
        total,
        percent,
        passed: percent >= PASS_PERCENT,
        perfect: percent === 100,
      }
      // Queue the badge celebration when a level is passed for the first time
      const wasPassed = !!state.levelResults[levelId]?.passed
      const badge = levels.find((l) => l.id === levelId)?.badge
      if (result.passed && !wasPassed && badge) {
        setNewBadges((nb) => (nb.includes(badge) ? nb : [...nb, badge]))
      }
      setState((s) => {
        const prev = s.levelResults[levelId]
        // Keep the best attempt (points can't go down on a retake)
        if (prev && prev.percent > percent) return s
        return { ...s, levelResults: { ...s.levelResults, [levelId]: result } }
      })
      return result
    },
    [state.levelResults]
  )

  const consumeNewBadges = useCallback(() => {
    const nb = newBadges
    setNewBadges([])
    return nb
  }, [newBadges])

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
        newBadges,
        consumeNewBadges,
        cloudUserId,
        syncError,
        lastSync,
      }}
    >
      {children}
    </ProgressContext.Provider>
  )
}

export function useProgress() {
  return useContext(ProgressContext)
}
