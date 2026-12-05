import { useEffect, useRef, useState } from 'react'

// Countdown timer that calls onExpire once when it reaches 0.
// `running` pauses/resumes; `resetKey` restarts the countdown.
export default function Timer({ seconds = 20, running = true, resetKey, onExpire }) {
  const [left, setLeft] = useState(seconds)
  const expired = useRef(false)
  const onExpireRef = useRef(onExpire)
  onExpireRef.current = onExpire

  useEffect(() => {
    setLeft(seconds)
    // Block expiry until the countdown actually ticks down again.
    expired.current = true
  }, [resetKey, seconds])

  useEffect(() => {
    if (!running) return
    if (left <= 0) {
      if (!expired.current) {
        expired.current = true
        onExpireRef.current?.()
      }
      return
    }
    // Time remains → arm the timer so it can expire when it reaches 0.
    expired.current = false
    const t = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [running, left])

  const low = left <= 5
  return (
    <div className={`timer ${low ? 'low' : ''}`} aria-label={`${left} seconds left`}>
      <span className="timer-num">⏱ {left}s</span>
      <div className="timer-track">
        <div className="timer-bar" style={{ width: `${(left / seconds) * 100}%` }} />
      </div>
    </div>
  )
}
