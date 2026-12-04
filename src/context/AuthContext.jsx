import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseProfile,
} from 'firebase/auth'
import { firebaseAuth, isFirebaseConfigured } from '../lib/firebase.js'
import { authApi } from '../utils/api.js'
import { AuthContext } from './useAuth.js'

function mapFirebaseError(err) {
  const code = err?.code || ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with letters and numbers.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.'
    case 'auth/network-request-failed':
      return 'Network error communicating with Firebase Authentication.'
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.'
    case 'auth/cancelled-popup-request':
      return 'Another sign-in popup is already open.'
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site.'
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.'
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is not enabled in Firebase Authentication yet.'
    default:
      return err?.message || 'Authentication failed.'
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured)
  const [authError, setAuthError] = useState(null)
  const syncedUidRef = useRef(null)

  const syncWithBackend = useCallback(async (firebaseUser, forceTokenRefresh = false) => {
    const token = await firebaseUser.getIdToken(forceTokenRefresh)
    const data = await authApi.me(token)
    setUser(data.user)
    syncedUidRef.current = firebaseUser.uid
    return data.user
  }, [])

  useEffect(() => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      return undefined
    }

    let active = true
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      if (!active) return
      if (!firebaseUser) {
        syncedUidRef.current = null
        setUser(null)
        setAuthReady(true)
        return
      }

      if (syncedUidRef.current === firebaseUser.uid) {
        setAuthReady(true)
        return
      }

      try {
        await syncWithBackend(firebaseUser)
        if (active) setAuthError(null)
      } catch (err) {
        if (active) {
          setUser(null)
          syncedUidRef.current = null
          setAuthError(err.message)
        }
      } finally {
        if (active) setAuthReady(true)
      }
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [syncWithBackend])

  const login = useCallback(
    async ({ email, password }) => {
      if (!isFirebaseConfigured || !firebaseAuth) {
        throw new Error(
          'Firebase Web SDK is not configured. Populate VITE_FIREBASE_* variables in the root .env file.',
        )
      }
      try {
        const credential = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password)
        const profile = await syncWithBackend(credential.user)
        setAuthError(null)
        return profile
      } catch (err) {
        if (err?.code?.startsWith?.('auth/')) {
          throw new Error(mapFirebaseError(err))
        }
        throw err
      }
    },
    [syncWithBackend],
  )

  const signup = useCallback(
    async ({ fullName, email, password }) => {
      if (!isFirebaseConfigured || !firebaseAuth) {
        throw new Error(
          'Firebase Web SDK is not configured. Populate VITE_FIREBASE_* variables in the root .env file.',
        )
      }
      const cleanedName = fullName.trim()
      try {
        const credential = await createUserWithEmailAndPassword(
          firebaseAuth,
          email.trim(),
          password,
        )
        await updateFirebaseProfile(credential.user, { displayName: cleanedName })
        const token = await credential.user.getIdToken(true)
        let data = await authApi.me(token)
        if (data?.user?.full_name !== cleanedName) {
          data = await authApi.updateAccount({ full_name: cleanedName }, token)
        }
        setUser(data.user)
        syncedUidRef.current = credential.user.uid
        setAuthError(null)
        return data.user
      } catch (err) {
        if (err?.code?.startsWith?.('auth/')) {
          throw new Error(mapFirebaseError(err))
        }
        throw err
      }
    },
    [],
  )

  const loginWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      throw new Error(
        'Firebase Web SDK is not configured. Populate VITE_FIREBASE_* variables in the root .env file.',
      )
    }
    try {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const credential = await signInWithPopup(firebaseAuth, provider)
      const profile = await syncWithBackend(credential.user)
      setAuthError(null)
      return profile
    } catch (err) {
      if (err?.code?.startsWith?.('auth/')) {
        throw new Error(mapFirebaseError(err))
      }
      throw err
    }
  }, [syncWithBackend])

  const logout = useCallback(async () => {
    if (firebaseAuth) {
      await signOut(firebaseAuth).catch(() => {})
    }
    syncedUidRef.current = null
    setUser(null)
    setAuthError(null)
  }, [])

  const updateProfile = useCallback(async (payload) => {
    const data = await authApi.updateAccount(payload)
    if (firebaseAuth?.currentUser && payload.full_name) {
      await updateFirebaseProfile(firebaseAuth.currentUser, {
        displayName: payload.full_name,
      }).catch(() => {})
    }
    setUser(data.user)
    return data.user
  }, [])

  const sendPasswordReset = useCallback(async (email) => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      throw new Error(
        'Firebase Web SDK is not configured. Populate VITE_FIREBASE_* variables in the root .env file.',
      )
    }
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim())
    } catch (err) {
      throw new Error(mapFirebaseError(err))
    }
  }, [])

  const value = {
    user,
    setUser,
    authReady,
    authError,
    isFirebaseConfigured,
    login,
    signup,
    loginWithGoogle,
    logout,
    updateProfile,
    sendPasswordReset,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
