import { useState } from 'react'
import { AlertCircle, CheckCircle2, Leaf, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { isCognitoConfigured } from '../config/cognito.js'

const TITLES = {
  signin: 'Sign in to VeriGreen',
  signup: 'Create your account',
  confirm: 'Verify your email',
  forgot: 'Reset your password',
  reset: 'Choose a new password',
}

export default function LoginPage() {
  const auth = useAuth()
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const go = (next, message = '') => {
    setMode(next)
    setError('')
    setInfo(message)
    setCode('')
  }

  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      if (e.code === 'UserNotConfirmedException') {
        go('confirm', 'Your email is not verified yet. Enter the code we sent you.')
      } else {
        setError(e.message || 'Something went wrong')
      }
    } finally {
      setBusy(false)
    }
  }

  function submit(e) {
    e.preventDefault()
    if (mode === 'signin') run(() => auth.signIn(email, password))
    if (mode === 'signup') run(async () => {
      await auth.signUp(email, password)
      go('confirm', `We sent a verification code to ${email}.`)
    })
    if (mode === 'confirm') run(async () => {
      await auth.confirmSignUp(email, code)
      if (password) await auth.signIn(email, password)
      else go('signin', 'Email verified. You can now sign in.')
    })
    if (mode === 'forgot') run(async () => {
      await auth.forgotPassword(email)
      go('reset', `If an account exists for ${email}, we sent a reset code.`)
    })
    if (mode === 'reset') run(async () => {
      await auth.confirmNewPassword(email, code, password)
      go('signin', 'Password updated. Sign in with your new password.')
    })
  }

  if (!isCognitoConfigured) {
    return (
      <Shell title="Amazon Cognito is not configured">
        <p className="text-sm text-slate-600">
          Set <code className="bg-slate-100 px-1 rounded">COGNITO_USER_POOL_ID</code> and{' '}
          <code className="bg-slate-100 px-1 rounded">COGNITO_CLIENT_ID</code> in <code className="bg-slate-100 px-1 rounded">.env</code>,
          then rebuild with <code className="bg-slate-100 px-1 rounded">docker compose up --build</code>.
        </p>
      </Shell>
    )
  }

  const needsPassword = mode === 'signin' || mode === 'signup' || mode === 'reset'
  const needsCode = mode === 'confirm' || mode === 'reset'

  return (
    <Shell title={TITLES[mode]}>
      {info && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> {info}
        </div>
      )}
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Email</span>
          <input className="input-field mt-1" type="email" autoComplete="email" required
            value={email} onChange={(e) => setEmail(e.target.value)} disabled={mode === 'confirm' || mode === 'reset'} />
        </label>
        {needsCode && (
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Verification code</span>
            <input className="input-field mt-1 tracking-widest" inputMode="numeric" autoComplete="one-time-code" required
              value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
          </label>
        )}
        {needsPassword && (
          <label className="block">
            <span className="text-sm font-medium text-slate-700">{mode === 'reset' ? 'New password' : 'Password'}</span>
            <input className="input-field mt-1" type="password" required minLength={8}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password} onChange={(e) => setPassword(e.target.value)} />
            {mode !== 'signin' && (
              <span className="text-xs text-slate-500">At least 8 characters, with upper and lower case letters and a number.</span>
            )}
          </label>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          {{ signin: 'Sign in', signup: 'Create account', confirm: 'Verify email', forgot: 'Send reset code', reset: 'Update password' }[mode]}
        </button>
      </form>

      <div className="mt-5 text-sm text-center space-y-2 text-slate-600">
        {mode === 'signin' && (
          <>
            <p>No account? <Link onClick={() => go('signup')}>Create one</Link></p>
            <p><Link onClick={() => go('forgot')}>Forgot your password?</Link></p>
          </>
        )}
        {mode === 'signup' && <p>Already registered? <Link onClick={() => go('signin')}>Sign in</Link></p>}
        {mode === 'confirm' && (
          <p>Didn't get it?{' '}
            <Link onClick={() => run(async () => { await auth.resendCode(email); setInfo('A new code is on its way.') })}>Resend code</Link>
          </p>
        )}
        {(mode === 'forgot' || mode === 'reset' || mode === 'confirm') && (
          <p><Link onClick={() => go('signin')}>Back to sign in</Link></p>
        )}
      </div>
    </Shell>
  )
}

function Link({ onClick, children }) {
  return <button type="button" onClick={onClick} className="font-medium text-emerald-700 hover:underline">{children}</button>
}

function Shell({ title, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 font-bold text-xl text-slate-900 mb-6">
          <Leaf className="w-6 h-6 text-emerald-600" /> VeriGreen
          <span className="badge bg-emerald-50 text-emerald-700">demo</span>
        </div>
        <div className="card">
          <h1 className="text-xl font-bold text-slate-900 mb-5">{title}</h1>
          {children}
        </div>
        <p className="text-center text-xs text-slate-400 mt-4">Authentication by Amazon Cognito</p>
      </div>
    </div>
  )
}
