// Tiny sound effects using the Web Audio API — no audio files needed.
let ctx = null
let muted = localStorage.getItem('bm-muted') === '1'
const listeners = new Set()

export function isMuted() {
  return muted
}

export function setMuted(v) {
  muted = v
  localStorage.setItem('bm-muted', v ? '1' : '0')
  listeners.forEach((f) => f(v))
}

export function onMuteChange(f) {
  listeners.add(f)
  return () => listeners.delete(f)
}

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(freq, { at = 0, dur = 0.12, type = 'sine', gain = 0.14 } = {}) {
  if (muted) return
  try {
    const c = ac()
    const t = c.currentTime + at
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(c.destination)
    o.start(t)
    o.stop(t + dur + 0.02)
  } catch {
    // audio unavailable – stay silent
  }
}

export const sfx = {
  pop() {
    tone(520)
    tone(780, { at: 0.06, dur: 0.14 })
  },
  buzz() {
    tone(180, { type: 'square', dur: 0.16, gain: 0.08 })
    tone(130, { at: 0.09, type: 'square', dur: 0.22, gain: 0.08 })
  },
  fanfare() {
    ;[523, 659, 784, 1047].forEach((f, i) =>
      tone(f, { at: i * 0.09, dur: 0.24, type: 'triangle', gain: 0.16 })
    )
  },
  tick() {
    tone(880, { dur: 0.04, gain: 0.04 })
  },
}
