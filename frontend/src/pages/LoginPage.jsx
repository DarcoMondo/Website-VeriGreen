import { useState } from 'react'
import { Leaf } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { isCognitoConfigured } from '../config/cognito.js'

const TITLES = {
  signin: 'Sign in to VeriGreen',
  signup: 'Create your account',
  confirm: 'Verify your email',
  forgot: 'Reset your password',
  reset: 'Choose a new password',
}
const SUBMIT = { signin: 'Sign in', signup: 'Create account', confirm: 'Verify email', forgot: 'Send reset code', reset: 'Update password' }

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
      if (e.code === 'UserNotConfirmedException') go('confirm', 'Your email is not verified yet. Enter the code we sent you.')
      else setError(e.message || 'Something went wrong')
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

  const needsPassword = mode === 'signin' || mode === 'signup' || mode === 'reset'
  const needsCode = mode === 'confirm' || mode === 'reset'

  return (
    <div className="d-flex min-vh-100 align-items-center bg-body-tertiary py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-sm-10 col-md-6 col-lg-4">
            <h1 className="h4 text-center mb-4 d-flex align-items-center justify-content-center gap-2">
              <Leaf className="text-success" /> VeriGreen <span className="badge text-bg-success fs-6">demo</span>
            </h1>
            <div className="card shadow-sm">
              <div className="card-body p-4">
                {!isCognitoConfigured ? (
                  <>
                    <h2 className="h5 card-title mb-3">Amazon Cognito is not configured</h2>
                    <p className="card-text">
                      Set <code>COGNITO_USER_POOL_ID</code> and <code>COGNITO_CLIENT_ID</code> in <code>.env</code>,
                      then rebuild with <code>docker compose up --build</code>.
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="h5 card-title mb-3">{TITLES[mode]}</h2>
                    {info && <div className="alert alert-success small">{info}</div>}
                    {error && <div className="alert alert-danger small">{error}</div>}

                    <form onSubmit={submit}>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="email">Email</label>
                        <input id="email" className="form-control" type="email" autoComplete="email" required
                          value={email} onChange={(e) => setEmail(e.target.value)} disabled={mode === 'confirm' || mode === 'reset'} />
                      </div>
                      {needsCode && (
                        <div className="mb-3">
                          <label className="form-label" htmlFor="code">Verification code</label>
                          <input id="code" className="form-control" inputMode="numeric" autoComplete="one-time-code" required
                            value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
                        </div>
                      )}
                      {needsPassword && (
                        <div className="mb-3">
                          <label className="form-label" htmlFor="password">{mode === 'reset' ? 'New password' : 'Password'}</label>
                          <input id="password" className="form-control" type="password" required minLength={8}
                            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                            value={password} onChange={(e) => setPassword(e.target.value)} />
                          {mode !== 'signin' && (
                            <div className="form-text">At least 8 characters, with upper and lower case letters and a number.</div>
                          )}
                        </div>
                      )}
                      <button type="submit" disabled={busy} className="btn btn-primary w-100">
                        {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
                        {SUBMIT[mode]}
                      </button>
                    </form>

                    <div className="text-center small mt-3">
                      {mode === 'signin' && (
                        <>
                          <div>No account? <Link onClick={() => go('signup')}>Create one</Link></div>
                          <div><Link onClick={() => go('forgot')}>Forgot your password?</Link></div>
                        </>
                      )}
                      {mode === 'signup' && <div>Already registered? <Link onClick={() => go('signin')}>Sign in</Link></div>}
                      {mode === 'confirm' && (
                        <div>Didn't get it?{' '}
                          <Link onClick={() => run(async () => { await auth.resendCode(email); setInfo('A new code is on its way.') })}>Resend code</Link>
                        </div>
                      )}
                      {(mode === 'forgot' || mode === 'reset' || mode === 'confirm') && (
                        <div><Link onClick={() => go('signin')}>Back to sign in</Link></div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
            <p className="text-center text-body-secondary small mt-3">Authentication by Amazon Cognito</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function Link({ onClick, children }) {
  return <button type="button" onClick={onClick} className="btn btn-link btn-sm p-0 align-baseline">{children}</button>
}
