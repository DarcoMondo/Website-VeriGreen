import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation, Trans } from 'react-i18next'
import { UserPlus, Mail, Lock, Shield, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import AuthNav from '../components/AuthNav'
import AuthGoogleButton from '../components/AuthGoogleButton'
import SeoHead from '../components/SeoHead'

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

  if (success) {
    return (
      <>
        <SeoHead
          path="/signup"
          title={t('seo.signup.title')}
          description={t('seo.signup.description')}
        />
        <div className="min-h-screen flex items-center justify-center p-4 pt-24 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50 relative">
          <AuthNav />
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
              <Shield className="w-8 h-8 text-emerald-600" />
            </div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">{t('signup.verifyEmailTitle')}</h1>
            <p className="text-lg text-slate-600">{t('signup.verificationCodeSent', { email })}</p>
          </div>
          <div className="card">
            <h2 className="text-2xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              {t('signup.verificationCode')}
            </h2>
            <form onSubmit={handleVerify} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">{t('signup.verificationCode')}</label>
                <input type="text" value={verificationCode} onChange={(e) => setVerificationCode(e.target.value)} className="input-field" placeholder={t('signup.enter6DigitCode')} required />
              </div>
              {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
              <button type="submit" disabled={loading} className="w-full btn-primary text-lg py-3 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                {loading ? <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>{t('signup.verifying')}</> : <><CheckCircle2 className="w-5 h-5" />{t('signup.verifyEmail')}</>}
              </button>
            </form>
          </div>
        </div>
      </div>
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
      <div className="min-h-screen flex items-center justify-center p-4 pt-24 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50 relative">
        <AuthNav />
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
            <Shield className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-2">VeriGreen</h1>
          <p className="text-lg text-slate-600">{t('signup.subtitle')}</p>
        </div>
        <div className="card">
          <h2 className="text-2xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
            <UserPlus className="w-6 h-6 text-emerald-600" />
            {t('signup.createAccount')}
          </h2>
          {hostedUiAvailable && (
            <div className="mb-6 space-y-3">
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
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center" aria-hidden>
                  <span className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-wide">
                  <span className="bg-white px-2 text-slate-400">{t('signup.orContinueWithEmail')}</span>
                </div>
              </div>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t('signup.emailAddress')}</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field pl-10" placeholder={t('signup.placeholderEmail')} required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t('signup.password')}</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field pl-10" placeholder={t('signup.placeholderPassword')} required minLength={8} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t('signup.confirmPassword')}</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="input-field pl-10" placeholder={t('signup.placeholderConfirmPassword')} required minLength={8} />
              </div>
            </div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                checked={acceptedLegal}
                onChange={(e) => setAcceptedLegal(e.target.checked)}
              />
              <span className="text-sm text-slate-600 leading-snug">
                <Trans
                  i18nKey="signup.legalCheckbox"
                  components={{
                    terms: <Link to="/terms" target="_blank" rel="noopener noreferrer" className="text-emerald-600 font-medium underline hover:text-emerald-700" />,
                    privacy: <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="text-emerald-600 font-medium underline hover:text-emerald-700" />,
                  }}
                />
              </span>
            </label>
            {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
            <button type="submit" disabled={loading} className="w-full btn-primary text-lg py-3 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              {loading ? <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>{t('signup.creatingAccount')}</> : <><UserPlus className="w-5 h-5" />{t('signup.createAccount')}</>}
            </button>
          </form>
          <div className="mt-6 text-center">
            <p className="text-sm text-slate-600">
              {t('signup.alreadyHaveAccount')}{' '}
              <Link to="/login" className="text-emerald-600 hover:text-emerald-700 font-medium">{t('signup.signIn')}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
    </>
  )
}
