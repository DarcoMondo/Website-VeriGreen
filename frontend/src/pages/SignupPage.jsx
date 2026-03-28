import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation, Trans } from 'react-i18next'
import { UserPlus, Mail, Lock, Shield, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import AuthGoogleButton from '../components/AuthGoogleButton'
import SeoHead from '../components/SeoHead'
import {
  AuthPageShell,
  AuthUnifiedLayout,
  AuthFormHeading,
  AuthDivider,
  AuthFieldLabel,
  authInputClassName,
  authPrimaryButtonClass,
} from '../components/auth/AuthPageChrome'

export default function SignupPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const {
    signUp,
    confirmSignUp,
    isAuthenticated,
    loading: authLoading,
    signInWithGoogle,
    hostedUiAvailable,
  } = useAuth()

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate('/upload', { replace: true })
    }
  }, [isAuthenticated, authLoading, navigate])

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [verificationCode, setVerificationCode] = useState('')
  const [username, setUsername] = useState('')
  const [acceptedLegal, setAcceptedLegal] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const primaryBtn = authPrimaryButtonClass()

  const handleGoogleSignUp = async () => {
    setError('')
    setGoogleLoading(true)
    try {
      await signInWithGoogle({ postLoginPath: '/upload' })
    } catch (err) {
      setError(err.message || t('signup.signUpError'))
      setGoogleLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!acceptedLegal) {
      setError(t('signup.mustAcceptLegal'))
      return
    }
    if (password !== confirmPassword) {
      setError(t('signup.passwordsNoMatch'))
      return
    }
    if (password.length < 8) {
      setError(t('signup.passwordMinLength'))
      return
    }
    setLoading(true)
    try {
      const result = await signUp(email, password, { email })
      setUsername(result.user.getUsername())
      setSuccess(true)
    } catch (err) {
      setError(err.message || t('signup.signUpError'))
    } finally {
      setLoading(false)
    }
  }

  const handleVerify = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await confirmSignUp(username, verificationCode)
      navigate('/login')
    } catch (err) {
      setError(err.message || t('signup.verificationCodeError'))
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <>
        <SeoHead
          path="/signup"
          title={t('seo.signup.title')}
          description={t('seo.signup.description')}
        />
        <AuthPageShell>
          <AuthUnifiedLayout>
            <AuthFormHeading eyebrow={t('signup.verifyEyebrow')} title={t('signup.verifyEmailTitle')} />
            <p className="text-sm text-slate-500 -mt-3 mb-6 leading-relaxed">
              {t('signup.verificationCodeSent', { email })}
            </p>
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center">
                <Shield className="w-8 h-8 text-emerald-600" strokeWidth={1.5} />
              </div>
            </div>
            <form onSubmit={handleVerify} className="space-y-3.5">
              <div>
                <AuthFieldLabel>{t('signup.verificationCode')}</AuthFieldLabel>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  className={authInputClassName('pl-4 tracking-[0.2em] text-center text-base font-mono')}
                  placeholder={t('signup.enter6DigitCode')}
                  required
                  autoComplete="one-time-code"
                />
              </div>
              {error && (
                <div className="rounded-xl bg-red-50 border border-red-100 text-red-800 px-3 py-2.5 text-xs sm:text-sm">
                  {error}
                </div>
              )}
              <button type="submit" disabled={loading} className={primaryBtn}>
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                    {t('signup.verifying')}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5 opacity-95" />
                    {t('signup.verifyEmail')}
                  </>
                )}
              </button>
            </form>
          </AuthUnifiedLayout>
        </AuthPageShell>
      </>
    )
  }

  return (
    <>
      <SeoHead
        path="/signup"
        title={t('seo.signup.title')}
        description={t('seo.signup.description')}
      />
      <AuthPageShell>
        <AuthUnifiedLayout>
          <AuthFormHeading eyebrow={t('signup.eyebrow')} title={t('signup.createAccount')} />
          <p className="text-sm text-slate-500 -mt-3 mb-5 leading-relaxed">{t('signup.subtitle')}</p>

          {hostedUiAvailable && (
            <div className="mb-5 space-y-3">
              <AuthGoogleButton loading={googleLoading} onClick={handleGoogleSignUp}>
                {googleLoading ? t('signup.googleRedirecting') : t('signup.continueWithGoogle')}
              </AuthGoogleButton>
              <p className="text-[11px] text-slate-500 text-center leading-snug px-1">
                <Trans
                  i18nKey="auth.googleLegalNote"
                  components={{
                    terms: (
                      <Link
                        to="/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-600 font-semibold underline underline-offset-2 hover:text-emerald-500"
                      />
                    ),
                    privacy: (
                      <Link
                        to="/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-600 font-semibold underline underline-offset-2 hover:text-emerald-500"
                      />
                    ),
                  }}
                />
              </p>
              <AuthDivider label={t('signup.orContinueWithEmail')} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <AuthFieldLabel>{t('signup.emailAddress')}</AuthFieldLabel>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={authInputClassName()}
                  placeholder={t('signup.placeholderEmail')}
                  required
                  autoComplete="email"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <AuthFieldLabel>{t('signup.password')}</AuthFieldLabel>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={authInputClassName()}
                    placeholder={t('signup.placeholderPassword')}
                    required
                    minLength={8}
                    autoComplete="new-password"
                  />
                </div>
              </div>
              <div>
                <AuthFieldLabel>{t('signup.confirmPassword')}</AuthFieldLabel>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={authInputClassName()}
                    placeholder={t('signup.placeholderConfirmPassword')}
                    required
                    minLength={8}
                    autoComplete="new-password"
                  />
                </div>
              </div>
            </div>
            <label className="flex items-start gap-2.5 cursor-pointer rounded-xl border border-slate-200 bg-white hover:border-emerald-200/80 px-3 py-2.5 transition-colors">
              <input
                type="checkbox"
                className="mt-0.5 rounded-md border-slate-300 text-emerald-600 focus:ring-emerald-500"
                checked={acceptedLegal}
                onChange={(e) => setAcceptedLegal(e.target.checked)}
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                <Trans
                  i18nKey="signup.legalCheckbox"
                  components={{
                    terms: (
                      <Link
                        to="/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-600 font-semibold underline underline-offset-2 hover:text-emerald-500"
                      />
                    ),
                    privacy: (
                      <Link
                        to="/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-600 font-semibold underline underline-offset-2 hover:text-emerald-500"
                      />
                    ),
                  }}
                />
              </span>
            </label>
            {error && (
              <div className="rounded-xl bg-red-50 border border-red-100 text-red-800 px-3 py-2.5 text-xs sm:text-sm leading-relaxed">
                {error}
              </div>
            )}
            <button type="submit" disabled={loading} className={primaryBtn}>
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                  {t('signup.creatingAccount')}
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5 opacity-95" />
                  {t('signup.createAccount')}
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            {t('signup.alreadyHaveAccount')}{' '}
            <Link
              to="/login"
              className="font-semibold text-emerald-600 hover:text-emerald-500 underline underline-offset-2"
            >
              {t('signup.signIn')}
            </Link>
          </p>
        </AuthUnifiedLayout>
      </AuthPageShell>
    </>
  )
}
