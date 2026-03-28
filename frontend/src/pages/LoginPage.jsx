import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation, Trans } from 'react-i18next'
import { LogIn, Mail, Lock, KeyRound, CheckCircle2, AlertTriangle } from 'lucide-react'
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

export default function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const {
    signIn,
    forgotPassword,
    confirmPassword,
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
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('')
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false)
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false)
  const [forgotPasswordError, setForgotPasswordError] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [confirmPasswordLoading, setConfirmPasswordLoading] = useState(false)
  const [confirmPasswordError, setConfirmPasswordError] = useState('')
  const [confirmPasswordSuccess, setConfirmPasswordSuccess] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const handleGoogleLogin = async () => {
    setError('')
    setGoogleLoading(true)
    try {
      await signInWithGoogle({ postLoginPath: '/upload' })
    } catch (err) {
      setError(err.message || t('login.signInError'))
      setGoogleLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signIn(email, password)
      navigate('/upload')
    } catch (err) {
      setError(err.message || t('login.signInError'))
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async (e) => {
    e.preventDefault()
    setForgotPasswordError('')
    setForgotPasswordSuccess(false)
    if (!forgotPasswordEmail) {
      setForgotPasswordError(t('login.enterEmail'))
      return
    }
    setForgotPasswordLoading(true)
    try {
      await forgotPassword(forgotPasswordEmail)
      setForgotPasswordSuccess(true)
    } catch (err) {
      setForgotPasswordError(err.message || t('login.forgotPasswordError'))
    } finally {
      setForgotPasswordLoading(false)
    }
  }

  const handleConfirmPassword = async (e) => {
    e.preventDefault()
    setConfirmPasswordError('')
    setConfirmPasswordSuccess(false)
    if (!verificationCode || !newPassword || !confirmNewPassword) {
      setConfirmPasswordError(t('login.allFieldsRequired'))
      return
    }
    if (newPassword.length < 8) {
      setConfirmPasswordError(t('login.passwordMinLength'))
      return
    }
    if (newPassword !== confirmNewPassword) {
      setConfirmPasswordError(t('login.passwordsNoMatch'))
      return
    }
    setConfirmPasswordLoading(true)
    try {
      await confirmPassword(forgotPasswordEmail, verificationCode, newPassword)
      setConfirmPasswordSuccess(true)
      setTimeout(() => {
        setShowForgotPassword(false)
        setForgotPasswordEmail('')
        setVerificationCode('')
        setNewPassword('')
        setConfirmNewPassword('')
        setForgotPasswordSuccess(false)
        setConfirmPasswordSuccess(false)
      }, 2000)
    } catch (err) {
      setConfirmPasswordError(err.message || t('login.resetPasswordError'))
    } finally {
      setConfirmPasswordLoading(false)
    }
  }

  const primaryBtn =
    'w-full btn-primary text-sm py-2.5 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-emerald-600/15'

  return (
    <>
      <SeoHead
        path="/login"
        title={t('seo.login.title')}
        description={t('seo.login.description')}
      />
      <AuthPageShell>
        <div className="w-full max-w-5xl flex flex-col lg:flex-row lg:items-center lg:justify-center gap-5 lg:gap-8">
          <AuthMarketingAside />
          <div className="flex-1 flex flex-col items-center w-full max-w-md mx-auto lg:max-w-[440px]">
            <AuthBrandHeader subtitle={t('login.title')} />
            <AuthFormCard className="w-full">
              <AuthSectionTitle icon={LogIn}>{t('login.signIn')}</AuthSectionTitle>

              {hostedUiAvailable && (
                <div className="mb-4 space-y-2">
                  <AuthGoogleButton loading={googleLoading} onClick={handleGoogleLogin}>
                    {googleLoading ? t('login.googleRedirecting') : t('login.continueWithGoogle')}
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
                  <AuthDivider label={t('login.orContinueWithEmail')} />
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <AuthFieldLabel>{t('login.email')}</AuthFieldLabel>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={authInputClassName()}
                      placeholder={t('login.placeholderEmail')}
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>
                <div>
                  <AuthFieldLabel>{t('login.password')}</AuthFieldLabel>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={authInputClassName()}
                      placeholder={t('login.placeholderPassword')}
                      required
                      autoComplete="current-password"
                    />
                  </div>
                  <div className="mt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotPassword(true)
                        setForgotPasswordEmail(email)
                        setError('')
                      }}
                      className="text-sm text-emerald-600 hover:text-emerald-700 font-semibold"
                    >
                      {t('login.forgotPassword')}
                    </button>
                  </div>
                </div>
                {error && (
                  <div className="rounded-lg bg-red-50 border border-red-200/80 text-red-800 px-3 py-2 text-xs sm:text-sm leading-relaxed">
                    {error}
                  </div>
                )}
                <button type="submit" disabled={loading} className={primaryBtn}>
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                      {t('login.signingIn')}
                    </>
                  ) : (
                    <>
                      <LogIn className="w-5 h-5" />
                      {t('login.submit')}
                    </>
                  )}
                </button>
              </form>

              <p className="mt-4 text-center text-xs sm:text-sm text-slate-600">
                {t('login.noAccount')}{' '}
                <Link to="/signup" className="text-emerald-600 hover:text-emerald-800 font-semibold">
                  {t('login.signUp')}
                </Link>
              </p>
            </AuthFormCard>

            {showForgotPassword && (
              <AuthFormCard className="w-full mt-4">
                <AuthSectionTitle icon={KeyRound}>{t('login.resetPasswordTitle')}</AuthSectionTitle>

                {!forgotPasswordSuccess ? (
                  <form onSubmit={handleForgotPassword} className="space-y-3">
                    <div>
                      <AuthFieldLabel>{t('login.emailAddress')}</AuthFieldLabel>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                        <input
                          type="email"
                          value={forgotPasswordEmail}
                          onChange={(e) => setForgotPasswordEmail(e.target.value)}
                          className={authInputClassName()}
                          placeholder={t('login.placeholderEmail')}
                          required
                        />
                      </div>
                      <p className="text-xs text-slate-500 mt-1.5">{t('login.weWillSendCode')}</p>
                    </div>
                    {forgotPasswordError && (
                      <div className="rounded-lg bg-red-50 border border-red-200/80 text-red-800 px-3 py-2 text-xs sm:text-sm flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 shrink-0" />
                        {forgotPasswordError}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotPassword(false)
                          setForgotPasswordEmail('')
                          setForgotPasswordError('')
                        }}
                        className="btn-secondary flex-1 rounded-lg py-2.5 text-sm"
                      >
                        {t('common.cancel')}
                      </button>
                      <button
                        type="submit"
                        disabled={forgotPasswordLoading}
                        className={`${primaryBtn} flex-1`}
                      >
                        {forgotPasswordLoading ? t('login.sending') : t('login.sendCode')}
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmPassword} className="space-y-3">
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-900 px-3 py-2 text-xs sm:text-sm flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                      {t('login.verificationCodeSent', { email: forgotPasswordEmail })}
                    </div>
                    <div>
                      <AuthFieldLabel>{t('login.verificationCode')}</AuthFieldLabel>
                      <input
                        type="text"
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                        className={authInputClassName('pl-4')}
                        placeholder={t('login.enter6DigitCode')}
                        required
                      />
                    </div>
                    <div>
                      <AuthFieldLabel>{t('login.newPassword')}</AuthFieldLabel>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className={authInputClassName()}
                          placeholder={t('login.enterNewPassword')}
                          required
                          minLength={8}
                        />
                      </div>
                    </div>
                    <div>
                      <AuthFieldLabel>{t('login.confirmNewPassword')}</AuthFieldLabel>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                        <input
                          type="password"
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          className={authInputClassName()}
                          placeholder={t('login.confirmNewPasswordPlaceholder')}
                          required
                          minLength={8}
                        />
                      </div>
                    </div>
                    {confirmPasswordError && (
                      <div className="rounded-lg bg-red-50 border border-red-200/80 text-red-800 px-3 py-2 text-xs sm:text-sm flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 shrink-0" />
                        {confirmPasswordError}
                      </div>
                    )}
                    {confirmPasswordSuccess && (
                      <div className="rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-900 px-3 py-2 text-xs sm:text-sm flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                        {t('login.passwordResetSuccess')}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotPassword(false)
                          setForgotPasswordEmail('')
                          setVerificationCode('')
                          setNewPassword('')
                          setConfirmNewPassword('')
                          setForgotPasswordSuccess(false)
                          setConfirmPasswordError('')
                        }}
                        className="btn-secondary flex-1 rounded-lg py-2.5 text-sm"
                      >
                        {t('common.cancel')}
                      </button>
                      <button
                        type="submit"
                        disabled={confirmPasswordLoading || confirmPasswordSuccess}
                        className={`${primaryBtn} flex-1`}
                      >
                        {confirmPasswordLoading
                          ? t('login.resetting')
                          : confirmPasswordSuccess
                            ? t('login.success')
                            : t('login.resetPassword')}
                      </button>
                    </div>
                  </form>
                )}
              </AuthFormCard>
            )}
          </div>
        </div>
      </AuthPageShell>
    </>
  )
}
