import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  X,
} from 'lucide-react'
import logoImg from '../../assets/logo.png'
import { useAuth } from '../../context/useAuth.js'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.5 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.5 7.4l3.2 2.3C7.6 7.9 9.6 6.6 12 6.6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.5 2.4 12 2.4 8.3 2.4 5.1 4.5 3.5 7.4z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.6c2.5 0 4.6-.8 6.1-2.2l-2.8-2.3c-.8.5-1.8.9-3.3.9-2.5 0-4.6-1.7-5.4-4l-3.2 2.5C5 19.5 8.2 21.6 12 21.6z"
      />
      <path
        fill="#4285F4"
        d="M21.2 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.1 2.4-2.1 3.1l2.8 2.3c1.7-1.6 3.1-4 3.1-7.7z"
      />
    </svg>
  )
}

function GlassInput({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  autoFocus = false,
  required = true,
  rightSlot = null,
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-[#CBD5CA] pl-0.5">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          required={required}
          className={`w-full h-11 px-4 ${rightSlot ? 'pr-11' : ''} rounded-2xl bg-white/[0.045] border border-white/[0.11] text-[14px] text-[#F5F2EA] placeholder:text-white/30 backdrop-blur-md focus:bg-white/[0.07] focus:border-[#A8D5A0]/80 focus:ring-4 focus:ring-[#A8D5A0]/12 focus:outline-none transition-all duration-200`}
        />
        {rightSlot}
      </div>
    </div>
  )
}

function PasswordStrengthBar({ password, confirmPassword }) {
  if (!password) return null
  const checks = [
    password.length >= 8,
    /[A-Za-z]/.test(password),
    /\d/.test(password),
    password === confirmPassword,
  ]
  const score = checks.filter(Boolean).length

  return (
    <div className="space-y-1.5 pt-0.5">
      <div className="grid grid-cols-4 gap-1.5">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`h-1 rounded-full transition-all duration-300 ${
              idx < score
                ? score === 4
                  ? 'bg-[#9EE6B8] shadow-[0_0_10px_rgba(158,230,184,0.6)]'
                  : 'bg-[#E5C687]'
                : 'bg-white/10'
            }`}
          />
        ))}
      </div>
      <p className="text-[11px] text-white/45 pl-0.5">
        Use 8+ characters with at least one letter and one number.
      </p>
    </div>
  )
}

export function AuthModal({ open, initialMode = 'login', onClose, onAuthenticated }) {
  if (!open || typeof document === 'undefined') return null
  return (
    <AuthModalSession
      key={`${initialMode}-${open}`}
      initialMode={initialMode}
      onClose={onClose}
      onAuthenticated={onAuthenticated}
    />
  )
}

function AuthModalSession({ initialMode = 'login', onClose, onAuthenticated }) {
  const { login, signup, loginWithGoogle, sendPasswordReset, isFirebaseConfigured } = useAuth()
  const [mode, setMode] = useState(initialMode) // login | signup | forgot

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 50, sy: 25 })

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  const handleCardMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    setTilt({
      rx: (0.5 - py) * 5,
      ry: (px - 0.5) * 6,
      sx: Math.round(px * 100),
      sy: Math.round(py * 100),
    })
  }

  const resetCardTilt = () => setTilt({ rx: 0, ry: 0, sx: 50, sy: 25 })

  const switchMode = (next) => {
    setMode(next)
    setError('')
    setNotice('')
  }

  const validateClientPassword = (pw) => {
    if (pw.length < 8) return 'Password must be at least 8 characters long.'
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
      return 'Password must contain at least one letter and one number.'
    }
    return null
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')
    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }
    setLoading(true)
    try {
      const authedUser = await login({ email: email.trim(), password })
      onAuthenticated?.(authedUser)
      onClose?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.')
      return
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError('Please enter a valid email address.')
      return
    }
    const pwErr = validateClientPassword(password)
    if (pwErr) {
      setError(pwErr)
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const authedUser = await signup({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      })
      onAuthenticated?.(authedUser)
      onClose?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleAuth = async () => {
    setError('')
    setNotice('')
    setGoogleLoading(true)
    try {
      const authedUser = await loginWithGoogle()
      onAuthenticated?.(authedUser)
      onClose?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleForgot = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError('Please enter your account email address.')
      return
    }
    setLoading(true)
    try {
      await sendPasswordReset(email.trim())
      setNotice('Reset link sent. Check your inbox to choose a new password.')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const copy = {
    login: {
      title: 'Welcome back',
      subtitle: 'Sign in to enter your 3D voice studio.',
    },
    signup: {
      title: 'Create your account',
      subtitle: 'Unlock Voice Studio, Library, and Live Converter.',
    },
    forgot: {
      title: 'Reset password',
      subtitle: 'We’ll send a recovery link straight to your inbox.',
    },
  }[mode]

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      {/* Blurred live 3D site backdrop */}
      <div
        className="animate-backdrop fixed inset-0 bg-[#080C0A]/45 backdrop-blur-[18px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Floating Frosted Crystal Card with Smooth 3D Tilt */}
      <div
        onMouseMove={handleCardMove}
        onMouseLeave={resetCardTilt}
        style={{
          transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="animate-modal-enter relative z-10 w-full max-w-[430px] rounded-[28px] p-[1px] bg-gradient-to-b from-white/25 via-white/10 to-[#E5C687]/25 shadow-[0_32px_90px_rgba(0,0,0,0.75)]"
      >
        {/* Dynamic glass specular sheen */}
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(380px circle at ${tilt.sx}% ${tilt.sy}%, rgba(255,255,255,0.13), transparent 55%)`,
          }}
          className="pointer-events-none absolute inset-0 rounded-[28px] z-20"
        />

        <div className="relative rounded-[27px] bg-[#0B110E]/68 backdrop-blur-3xl px-7 py-7 sm:px-8 sm:py-8 space-y-6">
          {/* Top Brand + Close */}
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#090E0B] border border-white/15 flex items-center justify-center shadow-inner overflow-hidden p-0.5">
                <img src={logoImg} alt="Resona" className="h-full w-full object-contain" />
              </div>
              <span className="font-display text-base font-semibold tracking-tight text-[#F5F2EA]">
                Resona
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close authentication modal"
              className="h-8 w-8 rounded-full bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] flex items-center justify-center text-white/60 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Title */}
          <div className="space-y-1">
            <h2
              id="auth-modal-title"
              className="font-display text-[26px] leading-tight font-semibold tracking-[-0.025em] text-[#F7F4EC]"
            >
              {copy.title}
            </h2>
            <p className="text-[13px] text-white/60">{copy.subtitle}</p>
          </div>

          {/* Segmented Pill Toggle */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 p-1 rounded-full bg-white/[0.05] border border-white/10">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#0B110E] shadow-[0_4px_18px_rgba(255,255,255,0.22)]'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`py-2 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white text-[#0B110E] shadow-[0_4px_18px_rgba(255,255,255,0.22)]'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                Create account
              </button>
            </div>
          )}

          {/* Alerts */}
          {!isFirebaseConfigured && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#E5C687]/10 border border-[#E5C687]/30 text-xs text-[#F5E7C6]"
            >
              <AlertCircle className="h-4 w-4 text-[#E5C687] shrink-0 mt-0.5" />
              <span>
                Add your Firebase Web SDK keys (<code className="font-mono-tech">VITE_FIREBASE_*</code>)
                to the root <code className="font-mono-tech">.env</code> file to enable sign-in.
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-500/12 border border-rose-400/30 text-xs text-rose-100"
            >
              <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-400/12 border border-emerald-300/30 text-xs text-emerald-100">
              <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {/* Google Continue Button */}
          {mode !== 'forgot' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={loading || googleLoading}
                className="btn-sheen w-full h-11 px-4 rounded-2xl bg-white/[0.94] hover:bg-white text-[#0B110E] disabled:opacity-60 text-[13px] font-semibold flex items-center justify-center gap-2.5 cursor-pointer shadow-[0_10px_28px_rgba(0,0,0,0.3)] transition-all"
              >
                {googleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <GoogleIcon />
                )}
                <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] font-medium text-white/40">or</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>
            </div>
          )}

          {/* Login Form */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <GlassInput
                id="login-email"
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@studio.ai"
                autoComplete="email"
                autoFocus
              />

              <GlassInput
                id="login-password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="h-9 w-9 rounded-xl absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center text-white/40 hover:text-white transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-xs font-medium text-[#E5C687] hover:text-[#F5E0B0] transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="btn-sheen w-full h-11 rounded-2xl bg-gradient-to-r from-[#9EE6B8] via-[#B8ECC0] to-[#E5C687] text-[#09100C] font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_12px_32px_rgba(158,230,184,0.3)] hover:shadow-[0_14px_36px_rgba(158,230,184,0.45)] disabled:opacity-60 transition-all cursor-pointer"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{loading ? 'Signing in...' : 'Sign in'}</span>
              </button>
            </form>
          )}

          {/* Signup Form */}
          {mode === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-3.5">
              <GlassInput
                id="signup-name"
                label="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nikhil Palyal"
                autoComplete="name"
                autoFocus
              />

              <GlassInput
                id="signup-email"
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@studio.ai"
                autoComplete="email"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <GlassInput
                  id="signup-password"
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 chars"
                  autoComplete="new-password"
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="h-9 w-9 rounded-xl absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center text-white/40 hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                />

                <GlassInput
                  id="signup-confirm"
                  label="Confirm"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  autoComplete="new-password"
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                      className="h-9 w-9 rounded-xl absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center text-white/40 hover:text-white transition-colors cursor-pointer"
                    >
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                />
              </div>

              <PasswordStrengthBar password={password} confirmPassword={confirmPassword} />

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="btn-sheen w-full h-11 rounded-2xl bg-gradient-to-r from-[#9EE6B8] via-[#B8ECC0] to-[#E5C687] text-[#09100C] font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_12px_32px_rgba(158,230,184,0.3)] hover:shadow-[0_14px_36px_rgba(158,230,184,0.45)] disabled:opacity-60 transition-all cursor-pointer mt-1"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{loading ? 'Creating account...' : 'Create account'}</span>
              </button>
            </form>
          )}

          {/* Forgot Password Form */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <GlassInput
                id="forgot-email"
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@studio.ai"
                autoFocus
              />

              <button
                type="submit"
                disabled={loading}
                className="btn-sheen w-full h-11 rounded-2xl bg-gradient-to-r from-[#9EE6B8] via-[#B8ECC0] to-[#E5C687] text-[#09100C] font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_12px_32px_rgba(158,230,184,0.3)] disabled:opacity-60 transition-all cursor-pointer"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{loading ? 'Sending link...' : 'Send reset link'}</span>
              </button>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-white/60 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to sign in
              </button>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
