import { createContext, useContext, useEffect, useState, useCallback } from 'react'

const PROFILE_KEY = 'bm-profile-v1'

const AuthContext = createContext(null)

// Local-only profile: the player just picks a baker name.
// Progress is saved on this device — no account or server needed.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PROFILE_KEY)
      if (raw) setUser(JSON.parse(raw))
    } catch {
      // ignore corrupted storage
    }
    setLoading(false)
  }, [])

  const signIn = useCallback((name) => {
    const profile = {
      id: `baker-${(name || 'Guest').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      name: name?.trim() || 'Guest',
      guest: true,
    }
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
    setUser(profile)
  }, [])

  const signOut = useCallback(() => {
    localStorage.removeItem(PROFILE_KEY)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
