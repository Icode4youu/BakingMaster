import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { levels } from '../data/levels'
import { products } from '../data/products'
import ProductArt from '../components/ProductArt'
import GameDemo from '../components/GameDemo'

const LEVEL_EMOJI = { picklist: '🧺', match: '⚖️', sequence: '📋', final: '👨‍🍳' }

const FEATURES = [
  {
    icon: '📖',
    title: 'Study the recipes first',
    text: 'The Knead-to-Know module covers every ingredient and procedure — with clear tables and easy steps.',
  },
  {
    icon: '🎮',
    title: 'Play 16 challenge levels',
    text: 'LIST-ING!, WIEGH-ING!, ORDER-ING! and BAKE-ING! — 4 games per product, each unlocking the next.',
  },
  {
    icon: '⏱️',
    title: 'Beat the timer',
    text: "Every challenge is a race against the clock. Time's up? No worries — the answer is shown so you learn as you play.",
  },
  {
    icon: '👑',
    title: 'Become a Master',
    text: 'Earn 10 points per correct answer, a badge per level, and a Master badge for every product you finish.',
  },
]

const STEPS = [
  { n: 1, t: 'Pick your baker name', d: 'No account needed — just type a name and start playing in seconds.' },
  { n: 2, t: 'Study the module', d: 'Read the Knead-to-Know recipes. It unlocks Level 1 when finished.' },
  { n: 3, t: 'Beat the levels', d: 'Score 80% or more to unlock the next challenge. Retakes are always free!' },
  { n: 4, t: 'Become a Bake Master', d: 'Master all 4 products — Soft Roll, Cookie, Swiss Roll, and Moist Chocolate Cake.' },
]

import { useScrollReveal } from '../lib/reveal'

export default function Landing() {
  const { user, signIn } = useAuth()
  const [authOpen, setAuthOpen] = useState(false)
  const [name, setName] = useState('')
  const cardRef = useRef(null)

  const openAuth = useCallback(() => setAuthOpen(true), [])
  const closeAuth = useCallback(() => setAuthOpen(false), [])

  useScrollReveal([authOpen])

  useEffect(() => {
    if (user) window.location.hash = '#/'
  }, [user])

  // Header "Sign in" button can ask us to open the modal.
  useEffect(() => {
    const onOpen = () => openAuth()
    window.addEventListener('bake-open-auth', onOpen)
    return () => window.removeEventListener('bake-open-auth', onOpen)
  }, [openAuth])

  // Escape key closes the modal.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && closeAuth()
    if (authOpen) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [authOpen, closeAuth])

  function handleSubmit(e) {
    e.preventDefault()
    signIn(name)
  }

  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setTimeout(openAuth, 500)
  }

  return (
    <div className="landing">
      {/* ---------- HERO ---------- */}
      <section className="lp-hero">
        <div className="lp-floats" aria-hidden="true">
          <span className="lp-float e1">🧁</span>
          <span className="lp-float e2">🥖</span>
          <span className="lp-float e3">🍪</span>
        </div>
        <div className="lp-hero-inner">
          <div className="lp-demo-slot">
            <div className="lp-float-card fc1">🏅 Scale Star</div>
            <div className="lp-float-card fc2">✨ +10 pts</div>
            <GameDemo />
          </div>

          <div className="lp-left">
            <span className="lp-pill">🧁 BAKE MASTER</span>
            <h1>
              Become a<br />
              <span className="lp-accent">Bake Master!</span>
            </h1>
            <p className="lp-sub">
              A fun, gamified way to learn how to bake — study the recipes, beat the challenges,
              and earn your Master badges.
            </p>
            <div className="lp-points">
              <span className="lp-point">📖 Recipe module</span>
              <span className="lp-point">🎮 16 mini-games</span>
              <span className="lp-point">👑 4 Master badges</span>
            </div>
            <div className="lp-cta-row">
              <button className="btn lp-cta-primary" onClick={openAuth}>
                Start your journey <span className="cta-arrow">→</span>
              </button>
            </div>
            <p className="lp-cta-note">Free to play — takes 10 seconds to start baking.</p>
            <div className="lp-products">
              {products.map((p) => (
                <ProductArt key={p.id} product={p} />
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* ---------- PRODUCTS ---------- */}
      <section className="lp-section reveal">
        <div className="lp-inner">
          <span className="lp-sec-kicker">What you'll bake</span>
          <h2 className="lp-sec-title">Four products to master</h2>
          <p className="lp-sec-sub">
            Each one teaches real ingredients, exact measurements, and the correct procedure —
            from soft rolls to fudgy chocolate cake.
          </p>
          <div className="lp-stitch-grid">
            {products.map((p) => (
              <div key={p.id} className="lp-stitch-card">
                <ProductArt product={p} label={false} />
                <strong>{p.name}</strong>
                <p>{p.tagline}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- FEATURES ---------- */}
      <section className="lp-section reveal">
        <div className="lp-inner">
          <span className="lp-sec-kicker">Why you'll love it</span>
          <h2 className="lp-sec-title">Learning that feels like a game</h2>
          <p className="lp-sec-sub">
            No boring lectures — just quick reads, timed mini-games, and rewards that keep you
            coming back.
          </p>
          <div className="lp-feature-grid">
            {FEATURES.map((f) => (
              <div key={f.title} className="lp-feature">
                <span className="lp-feature-icon">{f.icon}</span>
                <strong>{f.title}</strong>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- LEVELS ---------- */}
      <section className="lp-section alt reveal">
        <div className="lp-inner">
          <span className="lp-sec-kicker">The challenge</span>
          <h2 className="lp-sec-title">16 levels, four Masters</h2>
          <p className="lp-sec-sub">
            Every product has 4 game levels. Pass one to unlock the next — can you finish every
            bake?
          </p>
          <div className="lp-level-grid">
            {levels.map((l) => (
              <div key={l.id} className="lp-level">
                <div className="lp-level-head">
                  <span className="lp-level-emoji">{LEVEL_EMOJI[l.type]}</span>
                  <small>{l.productEmoji} {l.productName}</small>
                </div>
                <strong>{l.title}</strong>
                <span className="lp-level-badge">🏅 {l.badge}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- HOW IT WORKS ---------- */}
      <section className="lp-section alt reveal">
        <div className="lp-inner">
          <span className="lp-sec-kicker">Getting started</span>
          <h2 className="lp-sec-title">How it works</h2>
          <div className="lp-steps">
            {STEPS.map((s) => (
              <div key={s.n} className="lp-step">
                <span className="lp-step-num">{s.n}</span>
                <div>
                  <strong>{s.t}</strong>
                  <p>{s.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="lp-section reveal">
        <div className="lp-inner lp-inner-narrow">
          <span className="lp-sec-kicker">Questions</span>
          <h2 className="lp-sec-title">Frequently asked</h2>
          <div className="lp-faq">
            <details>
              <summary>Is BakeMaster free?</summary>
              <p>Yes — everything is free. Just pick a baker name and start playing right away.</p>
            </details>
            <details>
              <summary>Do I need an account to play?</summary>
              <p>No account needed — your progress is saved on this device under your baker name.</p>
            </details>
            <details>
              <summary>Can I play on my phone?</summary>
              <p>Absolutely — the site is fully responsive and works great on phones and tablets.</p>
            </details>
            <details>
              <summary>What happens if the timer runs out?</summary>
              <p>The question counts as wrong and the correct answer is shown — you learn either way. Retakes are always free.</p>
            </details>
            <details>
              <summary>How do I earn Master badges?</summary>
              <p>Pass all 4 levels of a product — LIST-ING!, WIEGH-ING!, ORDER-ING!, and BAKE-ING! — to earn its Master badge.</p>
            </details>
          </div>
        </div>
      </section>

      {/* ---------- FINAL CTA ---------- */}
      <section className="lp-cta">
        <h2>Ready to become a Bake Master?</h2>
        <p>Join now — it's free, and Level 1 is only a recipe away.</p>
        <button className="btn light" onClick={scrollTop}>
          🚀 Start your journey
        </button>
      </section>

      {/* ---------- FOOTER ---------- */}
      <footer className="lp-footer">
        <div className="lp-inner lp-footer-inner">
          <span className="lp-footer-brand">🧁 BakeMaster</span>
          <span className="lp-footer-note">
            Gamified Baking Learning Module
          </span>
        </div>
      </footer>

      {/* ---------- SIGN-IN MODAL ---------- */}
      {authOpen && (
        <div
          className="auth-overlay"
          onClick={(e) => {
            if (!cardRef.current?.contains(e.target)) closeAuth()
          }}
        >
          <div className="landing-card" ref={cardRef}>
            <button className="auth-close" onClick={closeAuth} aria-label="Close">
              ×
            </button>
            <h2 className="auth-title">🧁 What's your baker name?</h2>
            <p className="auth-sub">Your progress is saved on this device — no account needed.</p>
            <form className="login-guest" onSubmit={handleSubmit}>
              <input
                className="quiz-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Chef Marco"
                maxLength={24}
                autoFocus
              />
              <button className="btn primary" type="submit">
                Start baking
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
