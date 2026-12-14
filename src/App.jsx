import { useEffect, useRef, useState } from 'react'
import { ProgressProvider, useProgress } from './context/ProgressContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { levels } from './data/levels'
import Home from './pages/Home'
import StudyGuide from './pages/StudyGuide'
import Levels from './pages/Levels'
import LevelPlay from './pages/LevelPlay'
import Achievements from './pages/Achievements'
import ProgressTracker from './pages/ProgressTracker'
import Landing from './pages/Landing'
import ErrorBoundary from './components/ErrorBoundary'
import Icon from './components/Icon'
import { useScrollReveal } from './lib/reveal'

// Tiny hash router so the app works when opened from any static host.
function parseHash() {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return hash.split('/').filter(Boolean)
}

function useHashRoute() {
  const [parts, setParts] = useState(parseHash)
  useEffect(() => {
    const onChange = () => {
      setParts(parseHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return parts
}

function Header() {
  const { totalPoints, stars, cloudUserId, syncError, lastSync } = useProgress()
  const { user, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const menuRef = useRef(null)

  // Close the profile menu when clicking anywhere else.
  useEffect(() => {
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])
  return (
    <header className="site-header">
      <a className="brand" href="#/">
        <span className="brand-icon">🧁</span>
        <span>BakeMaster</span>
      </a>
      {user && (
        <nav>
          <a href="#/">Home</a>
          <a href="#/study">Knead-to-Know</a>
          <a href="#/levels">Whisk Takers</a>
          <a href="#/achievements">Achievements</a>
        </nav>
      )}
      <div className="header-stats">
        {user && (
          <>
            <span className="stat" title="Points">
              <Icon name="star" size={14} /> {totalPoints}<span className="pts-suffix"> pts</span>
            </span>
            <span className="stat" title="Levels passed">
              <Icon name="medal" size={14} /> {stars}/{levels.length}
            </span>
            {cloudUserId && (
              <span
                className={`sync-dot ${syncError ? 'err' : lastSync ? 'ok' : ''}`}
                title={
                  syncError
                    ? `Cloud save failed: ${syncError}`
                    : lastSync
                      ? 'Progress synced to cloud'
                      : 'Syncing…'
                }
              />
            )}
          </>
        )}
        {user ? (
          <div className="user-menu-wrap" ref={menuRef}>
            <button
              className="user-chip"
              title={user.email || user.name || 'Guest'}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {user.picture ? (
                <img src={user.picture} alt="" className="user-avatar" referrerPolicy="no-referrer" />
              ) : (
                <span className="user-avatar guest">{user.name?.[0]?.toUpperCase() ?? 'G'}</span>
              )}
              <span className="user-name">{user.name?.split(' ')[0]}</span>
              <Icon name="arrow" size={12} className={`chev ${menuOpen ? 'up' : ''}`} />
            </button>
            {menuOpen && (
              <div className="user-menu">
                <button
                  className="user-menu-item"
                  onClick={() => {
                    setMenuOpen(false)
                    setConfirmOpen(true)
                  }}
                >
                  <Icon name="lock" size={14} /> Log out
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            className="stat signin-link"
            onClick={() => window.dispatchEvent(new Event('bake-open-auth'))}
          >
            Sign in
          </button>
        )}
      </div>

      {confirmOpen && (
        <div
          className="auth-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmOpen(false)
          }}
        >
          <div className="confirm-modal">
            <h3>Log out?</h3>
            <p>Are you sure you want to log out? Your progress stays saved on this device.</p>
            <div className="confirm-actions">
              <button className="btn ghost" onClick={() => setConfirmOpen(false)}>
                Cancel
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  setConfirmOpen(false)
                  signOut()
                }}
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

const BOTTOM_TABS = [
  { to: '#/', icon: 'home', label: 'Home', match: (p) => !p[0] },
  { to: '#/study', icon: 'study', label: 'Learn', match: (p) => p[0] === 'study' },
  { to: '#/levels', icon: 'game', label: 'Games', match: (p) => p[0] === 'levels' || p[0] === 'level' },
  { to: '#/achievements', icon: 'trophy', label: 'Badges', match: (p) => p[0] === 'achievements' || p[0] === 'progress' },
]

function BottomNav() {
  const parts = useHashRoute()
  return (
    <nav className="bottom-nav">
      {BOTTOM_TABS.map((t) => (
        <a key={t.label} href={t.to} className={t.match(parts) ? 'active' : ''}>
          <span className="bn-icon"><Icon name={t.icon} size={20} /></span>
          <span className="bn-label">{t.label}</span>
        </a>
      ))}
    </nav>
  )
}

function Routed() {
  const parts = useHashRoute()
  const { user } = useAuth()
  useScrollReveal([parts.join('/'), Boolean(user)])

  let content
  if (!user) content = <Landing />
  else if (!parts[0]) content = <Home />
  else if (parts[0] === 'study') content = <StudyGuide />
  else if (parts[0] === 'levels') content = <Levels />
  else if (parts[0] === 'level') content = <LevelPlay key={parts[1]} id={parts[1]} />
  else if (parts[0] === 'achievements') content = <Achievements />
  else if (parts[0] === 'progress') content = <ProgressTracker />
  else content = <Home />

  return (
    <div className="app">
      <Header />
      <main className={user ? '' : 'bare'}>
        <ErrorBoundary>{content}</ErrorBoundary>
      </main>
      {user && <BottomNav />}
      <footer className="site-footer">
        <p>BakeMaster — Gamified Baking Learning Module</p>
      </footer>
    </div>
  )
}

// Progress is stored per signed-in user; remount the provider when the user changes.
function Shell() {
  const { user } = useAuth()
  const storageKey = user ? `bm-progress-${user.id}` : 'bm-progress-guest'
  return (
    <ProgressProvider key={storageKey} storageKey={storageKey}>
      <Routed />
    </ProgressProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  )
}
