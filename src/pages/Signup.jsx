import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Loader, User, Mail, Lock, Eye, EyeOff } from 'lucide-react'
import AuthShell from '../components/AuthShell'
import { signInWithGoogle, signUpWithEmail, resendVerificationEmail } from '../firebase/auth'

const GoogleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
)

function getStrength(pw) {
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw)) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  return score
}

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong']
const STRENGTH_BARS = ['', 'bg-sindoor', 'bg-diya', 'bg-diya-light', 'bg-raat']
const STRENGTH_TEXT = ['', 'text-sindoor', 'text-diya-hover', 'text-megh', 'text-raat']

export default function Signup() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('google')
  const [step, setStep] = useState('form')

  const [name, setName] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [resent, setResent] = useState(false)

  const strength = getStrength(password)

  useEffect(() => { setError('') }, [tab, name, email, password, termsAccepted])

  const validate = () => {
    if (!name.trim()) { setError('Please enter your full name'); return false }
    if (!termsAccepted) { setError('Please accept the Terms & Conditions and Privacy Policy'); return false }
    if (tab === 'email') {
      if (!email) { setError('Please enter your email address'); return false }
      if (!/\S+@\S+\.\S+/.test(email)) { setError('Please enter a valid email address'); return false }
      if (password.length < 6) { setError('Password must be at least 6 characters'); return false }
    }
    return true
  }

  const handleGoogle = async () => {
    if (!validate()) return
    setLoading(true)
    const { success, error: err } = await signInWithGoogle()
    setLoading(false)
    if (success) navigate('/onboarding')
    else setError(err || 'Google sign-up failed')
  }

  const handleEmailSignup = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    const { success, error: err, needsVerification } = await signUpWithEmail(email, password, name.trim())
    setLoading(false)
    if (success && needsVerification) {
      setStep('verify')
    } else if (success) {
      navigate('/onboarding')
    } else {
      setError(err || 'Sign-up failed')
    }
  }

  const handleResend = async () => {
    setResent(false)
    await resendVerificationEmail()
    setResent(true)
    setTimeout(() => setResent(false), 5000)
  }

  if (step === 'verify') {
    return (
      <AuthShell opener="Bas ek kadam aur." subtitle="We sent a verification link to your inbox.">
        <div className="p-6 pb-9 text-center">
          <div className="w-12 h-12 bg-dhoop border border-megh/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mail size={20} className="text-raat" />
          </div>
          <h2 className="text-base font-semibold text-raat mb-1">Check your inbox</h2>
          <p className="text-megh text-xs mb-1">We sent a verification link to:</p>
          <p className="text-raat font-medium text-sm mb-6">{email}</p>
          <div className="bg-dhoop/60 border border-megh/20 rounded-lg p-4 text-xs text-megh mb-6 text-left space-y-1">
            <p className="font-medium text-raat">Next steps:</p>
            <p>1. Open the email from SaarthiAI</p>
            <p>2. Click the <strong>Verify Email</strong> link</p>
            <p>3. Come back here and <strong>sign in</strong></p>
          </div>
          <button
            onClick={handleResend}
            disabled={resent}
            className="w-full border border-megh/25 rounded-lg py-2.5 text-xs font-medium text-raat hover:border-diya transition mb-3 disabled:opacity-60"
          >
            {resent ? 'Verification email resent' : 'Resend verification email'}
          </button>
          <button
            onClick={() => navigate('/login')}
            className="w-full bg-diya text-raat py-2.5 rounded-lg text-sm font-semibold hover:bg-diya-hover transition flex items-center justify-center gap-2"
          >
            Go to sign in <ArrowRight size={15} />
          </button>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell opener="The journey begins." subtitle="Create your account — Saarthi will walk the road with you.">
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
        <div className="mb-4">
          <label className="block text-xs font-medium text-raat/70 mb-1.5">
            Full name
          </label>
          <div className="relative">
            <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-megh" />
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Rahul Sharma"
              className="w-full bg-dhoop/50 border border-megh/25 rounded-lg pl-9 pr-3 py-2.5 text-sm text-raat placeholder:text-megh/60 focus:outline-none focus:border-diya transition"
            />
          </div>
        </div>

        {tab === 'email' && (
          <div className="space-y-4 mb-4">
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
                  placeholder="Min. 6 characters"
                  className="w-full bg-dhoop/50 border border-megh/25 rounded-lg pl-9 pr-9 py-2.5 text-sm text-raat placeholder:text-megh/60 focus:outline-none focus:border-diya transition"
                />
                <button type="button" onClick={() => setShowPass(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-megh hover:text-raat" tabIndex={-1}>
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {password.length > 0 && (
                <div className="mt-2">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-all ${strength >= i ? STRENGTH_BARS[strength] : 'bg-megh/20'}`} />
                    ))}
                  </div>
                  <p className={`text-xs mt-1 ${STRENGTH_TEXT[strength]}`}>
                    {STRENGTH_LABELS[strength]}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        <label className="flex items-start gap-2.5 py-3 cursor-pointer mb-4">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={e => setTermsAccepted(e.target.checked)}
            className="mt-0.5 w-4 h-4 text-diya border-megh/30 rounded focus:ring-diya accent-diya"
          />
          <span className="text-xs text-megh">
            I agree to the{' '}
            <a href="/terms.pdf" target="_blank" rel="noopener noreferrer" className="text-raat font-medium underline" onClick={e => e.stopPropagation()}>
              Terms
            </a>
            {' '}and{' '}
            <a href="/privacy.pdf" target="_blank" rel="noopener noreferrer" className="text-raat font-medium underline" onClick={e => e.stopPropagation()}>
              Privacy Policy
            </a>.
          </span>
        </label>

        {tab === 'google' ? (
          <button
            onClick={handleGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 border border-megh/25 rounded-lg py-2.5 text-sm font-medium text-raat hover:border-diya hover:text-diya-hover transition disabled:opacity-60"
          >
            {loading ? <Loader size={16} className="animate-spin" /> : <><GoogleIcon /> Sign up with Google</>}
          </button>
        ) : (
          <button
            onClick={handleEmailSignup}
            disabled={loading}
            className="w-full bg-diya text-raat py-2.5 rounded-lg text-sm font-semibold hover:bg-diya-hover transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? <Loader size={16} className="animate-spin" /> : <>Create account <ArrowRight size={15} /></>}
          </button>
        )}

        {error && (
          <div className="mt-4 px-3 py-2.5 bg-sindoor/10 border border-sindoor/25 rounded-lg text-sindoor text-xs text-center">
            {error}
          </div>
        )}

        <p className="text-center text-xs text-megh mt-6">
          Already have an account?{' '}
          <button onClick={() => navigate('/login')} className="text-raat font-semibold hover:text-diya-hover transition">
            Sign in
          </button>
        </p>

        <p className="text-center text-[10px] text-megh/70 mt-4">
          Free forever · No spam · You stay in control
        </p>
      </div>
    </AuthShell>
  )
}
