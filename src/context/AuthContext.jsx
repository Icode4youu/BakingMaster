import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const GUEST_KEY = 'bm-guest-v1'
const OLD_PROFILE_KEY = 'bm-profile-v1'

const AuthContext = createContext(null)

function fromSupabaseUser(u) {
  const meta = u.user_metadata ?? {}
  return {
    id: u.id,
    name: meta.full_name || meta.name || u.email?.split('@')[0] || 'User',
    email: u.email,
    picture: meta.avatar_url || meta.picture || null,
  }
}

function restoreGuest() {
  try {
    const raw = localStorage.getItem(GUEST_KEY) || localStorage.getItem(OLD_PROFILE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore corrupted storage
  }
  return null
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!supabase)

  useEffect(() => {
    if (!supabase) {
      // No Supabase configured – restore guest session only.
      setUser(restoreGuest())
      return
    }

    // Restore guest if no supabase session yet
    setUser(restoreGuest())

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        localStorage.removeItem(GUEST_KEY)
        localStorage.removeItem(OLD_PROFILE_KEY)
        setUser(fromSupabaseUser(data.session.user))
      }
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        localStorage.removeItem(GUEST_KEY)
        localStorage.removeItem(OLD_PROFILE_KEY)
        setUser(fromSupabaseUser(session.user))
      } else {
        setUser((prev) => (prev?.guest ? prev : null))
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return { error: 'Supabase is not configured yet.' }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/' },
    })
    return { error: error?.message ?? null }
  }, [])

  const signInWithEmail = useCallback(async (email, password) => {
    if (!supabase) return { error: 'Supabase is not configured yet.' }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error?.message ?? null }
  }, [])

  const signUpWithEmail = useCallback(async (name, email, password) => {
    if (!supabase) return { error: 'Supabase is not configured yet.' }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    })
    return { error: error?.message ?? null }
  }, [])

  const signInAsGuest = useCallback((name) => {
    const guest = {
      id: `guest-${Date.now()}`,
      name: name || 'Guest',
      email: null,
      picture: null,
      guest: true,
    }
    localStorage.setItem(GUEST_KEY, JSON.stringify(guest))
    setUser(guest)
  }, [])

  const signOut = useCallback(async () => {
    localStorage.removeItem(GUEST_KEY)
    localStorage.removeItem(OLD_PROFILE_KEY)
    if (supabase) await supabase.auth.signOut()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, loading, signInWithGoogle, signInWithEmail, signUpWithEmail, signInAsGuest, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
