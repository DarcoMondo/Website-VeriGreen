import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation, Trans } from 'react-i18next'
import { UserPlus, Mail, Lock, Shield, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import AuthGoogleButton from '../components/AuthGoogleButton'
import SeoHead from '../components/SeoHead'
import {
  AuthPageShell,
  AuthMarketingAside,
  AuthBrandHeader,
  AuthFormCard,
  AuthSectionTitle,
  AuthDivider,
  AuthFieldLabel,
  authInputClassName,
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

  const primaryBtn =
    'w-full btn-primary text-sm py-2.5 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-emerald-600/15'

  if (success) {
    return (
      <>
        <SeoHead
          path="/signup"
          title={t('seo.signup.title')}
          description={t('seo.signup.description')}
        />
        <AuthPageShell>
          <div className="w-full max-w-5xl flex flex-col lg:flex-row lg:items-center lg:justify-center gap-5 lg:gap-8">
            <AuthMarketingAside />
            <div className="flex-1 flex flex-col items-center w-full max-w-md mx-auto lg:max-w-[440px]">
              <AuthBrandHeader
                title={t('signup.verifyEmailTitle')}
                subtitle={t('signup.verificationCodeSent', { email })}
                icon={Shield}
              />
              <AuthFormCard className="w-full">
                <AuthSectionTitle icon={CheckCircle2}>{t('signup.verificationCode')}</AuthSectionTitle>
                <form onSubmit={handleVerify} className="space-y-3">
                  <div>
                    <AuthFieldLabel>{t('signup.verificationCode')}</AuthFieldLabel>
                    <input
                      type="text"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      className={authInputClassName('pl-4 tracking-widest text-center text-base font-mono')}
                      placeholder={t('signup.enter6DigitCode')}
                      required
                      autoComplete="one-time-code"
                    />
                  </div>
                  {error && (
                    <div className="rounded-lg bg-red-50 border border-red-200/80 text-red-800 px-3 py-2 text-xs sm:text-sm">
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
                        <CheckCircle2 className="w-5 h-5" />
                        {t('signup.verifyEmail')}
                      </>
                    )}
                  </button>
                </form>
              </AuthFormCard>
            </div>
          </div>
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
        <div className="w-full max-w-5xl flex flex-col lg:flex-row lg:items-center lg:justify-center gap-5 lg:gap-8">
          <AuthMarketingAside />
          <div className="flex-1 flex flex-col items-center w-full max-w-md mx-auto lg:max-w-[440px]">
            <AuthBrandHeader subtitle={t('signup.subtitle')} />
            <AuthFormCard className="w-full">
              <AuthSectionTitle icon={UserPlus}>{t('signup.createAccount')}</AuthSectionTitle>

              {hostedUiAvailable && (
                <div className="mb-4 space-y-2">
                  <AuthGoogleButton loading={googleLoading} onClick={handleGoogleSignUp}>
                    {googleLoading ? t('signup.googleRedirecting') : t('signup.continueWithGoogle')}
                  </AuthGoogleButton>
                  <p className="text-xs text-slate-500 text-center leading-snug px-1">
                    <Trans
                      i18nKey="auth.googleLegalNote"
                      components={{
                        terms: (
                          <Link
                            to="/terms"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-600 font-medium underline hover:text-emerald-700"
                          />
                        ),
                        privacy: (
                          <Link
                            to="/privacy"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-600 font-medium underline hover:text-emerald-700"
                          />
                        ),
                      }}
                    />
                  </p>
                  <AuthDivider label={t('signup.orContinueWithEmail')} />
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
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
                <label className="flex items-start gap-2 cursor-pointer group rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50/80 p-2.5 transition-colors">
                  <input
                    type="checkbox"
                    className="mt-0.5 rounded-md border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    checked={acceptedLegal}
                    onChange={(e) => setAcceptedLegal(e.target.checked)}
                  />
                  <span className="text-sm text-slate-600 leading-relaxed">
                    <Trans
                      i18nKey="signup.legalCheckbox"
                      components={{
                        terms: (
                          <Link
                            to="/terms"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-600 font-semibold underline underline-offset-2 hover:text-emerald-700"
                          />
                        ),
                        privacy: (
                          <Link
                            to="/privacy"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-600 font-semibold underline underline-offset-2 hover:text-emerald-700"
                          />
                        ),
                      }}
                    />
                  </span>
                </label>
                {error && (
                  <div className="rounded-lg bg-red-50 border border-red-200/80 text-red-800 px-3 py-2 text-xs sm:text-sm leading-relaxed">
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
                      <UserPlus className="w-5 h-5" />
                      {t('signup.createAccount')}
                    </>
                  )}
                </button>
              </form>

              <p className="mt-4 text-center text-xs sm:text-sm text-slate-600">
                {t('signup.alreadyHaveAccount')}{' '}
                <Link to="/login" className="text-emerald-600 hover:text-emerald-800 font-semibold">
                  {t('signup.signIn')}
                </Link>
              </p>
            </AuthFormCard>
          </div>
        </div>
      </AuthPageShell>
    </>
  )
}
