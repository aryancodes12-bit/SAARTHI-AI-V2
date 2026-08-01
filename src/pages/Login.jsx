import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader, Mail, Lock, Eye, EyeOff } from 'lucide-react'
import AuthShell from '../components/AuthShell'
import { signInWithGoogle, signInWithEmail, resetPassword, logOut } from '../firebase/auth'
import { getUserProfile } from '../firebase/firestore'

const GoogleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
)

export default function Login() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('google')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showForgot, setShowForgot] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotSent, setForgotSent] = useState(false)

  const routeAfterLogin = (profile) => {
    if (!profile?.onboardingComplete && profile?.role === 'customer') {
      return navigate('/onboarding')
    }
    navigate('/dashboard')
  }

  const handleGoogle = async () => {
    setLoading(true)
    setError('')
    const params = new URLSearchParams(window.location.search)
    const { success, user, error: err } = await signInWithGoogle()
    setLoading(false)

    if (success) {
      const profile = await getUserProfile(user.uid)
      const isAdminLogin = params.get('redirect') === 'admin'
      if (isAdminLogin) {
        if (profile?.role === 'admin') navigate('/admin')
        else { setError('Access denied: Admins only'); await logOut() }
      } else {
        routeAfterLogin(profile)
      }
    } else {
      setError(err || 'Google sign-in failed')
    }
  }

  const handleEmail = async (e) => {
    e.preventDefault()
    if (!email || !password) { setError('Please fill in all fields'); return }
    setLoading(true)
    setError('')
    const { success, user, error: err } = await signInWithEmail(email, password)
    setLoading(false)

    if (success) {
      const profile = await getUserProfile(user.uid)
      routeAfterLogin(profile)
    } else {
      setError(err || 'Sign-in failed')
    }
  }

  const handleForgot = async (e) => {
    e.preventDefault()
    const target = forgotEmail || email
    if (!/\S+@\S+\.\S+/.test(target)) { setError('Please enter your email address to reset your password'); return }
    setLoading(true)
    setError('')
    const { success, error: err } = await resetPassword(target)
    setLoading(false)
    if (success) setForgotSent(true)
    else setError(err || 'Could not send reset link')
  }

  return (
    <AuthShell opener="Phir se raah pakdein." subtitle="Sign in — Saarthi remembers the road you are on.">
      <div className="flex border-b border-megh/20">
        {[
          { id: 'google', label: 'Google' },
          { id: 'email', label: 'Email' },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); setError('') }}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              tab === t.id ? 'text-raat border-b-2 border-diya' : 'text-megh hover:text-raat'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-6 pb-9">
        {tab === 'google' && (
          <div className="space-y-4">
            <p className="text-megh text-xs text-center">
              Sign in instantly with your Google account.
            </p>
            <button
              onClick={handleGoogle}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2.5 border border-megh/25 rounded-lg py-2.5 text-sm font-medium text-raat hover:border-diya hover:text-diya-hover transition disabled:opacity-60"
            >
              {loading ? <Loader size={16} className="animate-spin" /> : <><GoogleIcon /> Continue with Google</>}
            </button>
          </div>
        )}

        {tab === 'email' && (
          <>
          <form onSubmit={handleEmail} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-raat/70 mb-1.5">Email address</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-megh" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-dhoop/50 border border-megh/25 rounded-lg pl-9 pr-3 py-2.5 text-sm text-raat placeholder:text-megh/60 focus:outline-none focus:border-diya transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-raat/70 mb-1.5">Password</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-megh" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-dhoop/50 border border-megh/25 rounded-lg pl-9 pr-9 py-2.5 text-sm text-raat placeholder:text-megh/60 focus:outline-none focus:border-diya transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-megh hover:text-raat"
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end -mt-1">
              <button
                type="button"
                onClick={() => { setShowForgot(v => !v); setForgotSent(false); setError('') }}
                className="text-xs text-megh hover:text-raat transition font-medium"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-diya text-raat py-2.5 rounded-lg text-sm font-semibold hover:bg-diya-hover transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? <Loader size={16} className="animate-spin" /> : 'Sign in'}
            </button>
          </form>

          {showForgot && !forgotSent && (
            <form onSubmit={handleForgot} className="bg-dhoop/60 border border-megh/20 rounded-lg p-3.5 space-y-2.5">
              <p className="text-xs text-raat/80 font-medium">
                We&apos;ll email you a link to set a new password.
              </p>
              <input
                type="email"
                value={forgotEmail}
                onChange={e => setForgotEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-safed border border-megh/25 rounded-lg px-3 py-2 text-xs text-raat placeholder:text-megh/60 focus:outline-none focus:border-diya transition"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-raat text-safed py-2 rounded-lg text-xs font-semibold hover:bg-raat-light transition disabled:opacity-60"
              >
                {loading ? 'Sending…' : 'Send reset link'}
              </button>
            </form>
          )}

          {showForgot && forgotSent && (
            <div className="bg-dhoop/60 border border-megh/20 rounded-lg p-3.5 text-xs text-megh flex items-start gap-2">
              <Mail size={14} className="text-diya shrink-0 mt-0.5" />
              <span>
                <span className="text-raat font-medium">Reset link sent.</span> Check your inbox
                (and spam folder) — the link expires in one hour.
              </span>
            </div>
          )}
          </>
        )}

        {error && (
          <div className="mt-4 px-3 py-2.5 bg-sindoor/10 border border-sindoor/25 rounded-lg text-sindoor text-xs text-center">
            {error}
          </div>
        )}

        <p className="text-center text-xs text-megh mt-6">
          New to SaarthiAI?{' '}
          <button onClick={() => navigate('/signup')} className="text-raat font-semibold hover:text-diya-hover transition">
            Create account
          </button>
        </p>

        <p className="text-center text-[10px] text-megh/70 mt-4">
          Consent-first · DPDP 2023 · IRDAI Registered
        </p>
      </div>
    </AuthShell>
  )
}
