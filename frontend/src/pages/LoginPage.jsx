import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LogIn, Mail, Lock, Shield, KeyRound, CheckCircle2, AlertTriangle } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export default function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { signIn, forgotPassword, confirmPassword, isAuthenticated, loading: authLoading } = useAuth()

  // If already logged in, redirect to upload
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate('/upload', { replace: true })
    }
  }, [isAuthenticated, authLoading, navigate])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  
  // Forgot Password State
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('')
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false)
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false)
  const [forgotPasswordError, setForgotPasswordError] = useState('')
  
  // Confirm Password State
  const [verificationCode, setVerificationCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [confirmPasswordLoading, setConfirmPasswordLoading] = useState(false)
  const [confirmPasswordError, setConfirmPasswordError] = useState('')
  const [confirmPasswordSuccess, setConfirmPasswordSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await signIn(email, password)
      navigate('/upload')
    } catch (err) {
      setError(err.message || 'Failed to sign in. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async (e) => {
    e.preventDefault()
    setForgotPasswordError('')
    setForgotPasswordSuccess(false)
    
    if (!forgotPasswordEmail) {
      setForgotPasswordError('Please enter your email address')
      return
    }

    setForgotPasswordLoading(true)

    try {
      await forgotPassword(forgotPasswordEmail)
      setForgotPasswordSuccess(true)
    } catch (err) {
      setForgotPasswordError(err.message || 'Failed to send password reset code. Please check your email address.')
    } finally {
      setForgotPasswordLoading(false)
    }
  }

  const handleConfirmPassword = async (e) => {
    e.preventDefault()
    setConfirmPasswordError('')
    setConfirmPasswordSuccess(false)

    if (!verificationCode || !newPassword || !confirmNewPassword) {
      setConfirmPasswordError('All fields are required')
      return
    }

    if (newPassword.length < 8) {
      setConfirmPasswordError('Password must be at least 8 characters long')
      return
    }

    if (newPassword !== confirmNewPassword) {
      setConfirmPasswordError('Passwords do not match')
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
      setConfirmPasswordError(err.message || 'Failed to reset password. Please check your verification code.')
    } finally {
      setConfirmPasswordLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
            <Shield className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-2">
            VeriGreen
          </h1>
          <p className="text-lg text-slate-600">
            {t('login.title')}
          </p>
        </div>

        <div className="card">
          <h2 className="text-2xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
            <LogIn className="w-6 h-6 text-emerald-600" />
            {t('login.signIn')}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                {t('login.email')}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-10"
                  placeholder="your.email@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                {t('login.password')}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pl-10"
                  placeholder="Enter your password"
                  required
                />
              </div>

              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(true)
                    setForgotPasswordEmail(email)
                    setError('')
                  }}
                  className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
                >
                  {t('login.forgotPassword')}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary text-lg py-3 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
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

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-600">
              {t('login.noAccount')}{' '}
              <Link to="/signup" className="text-emerald-600 hover:text-emerald-700 font-medium">
                {t('login.signUp')}
              </Link>
            </p>
          </div>
        </div>

        {/* Forgot Password Modal */}
        {showForgotPassword && (
          <div className="card mt-6">
            <h2 className="text-2xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
              <KeyRound className="w-6 h-6 text-emerald-600" />
              Reset Password
            </h2>

            {!forgotPasswordSuccess ? (
              <form onSubmit={handleForgotPassword} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="email"
                      value={forgotPasswordEmail}
                      onChange={(e) => setForgotPasswordEmail(e.target.value)}
                      className="input-field pl-10"
                      placeholder="your.email@example.com"
                      required
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    We'll send a verification code to your email
                  </p>
                </div>

                {forgotPasswordError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    {forgotPasswordError}
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(false)
                      setForgotPasswordEmail('')
                      setForgotPasswordError('')
                    }}
                    className="btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotPasswordLoading}
                    className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {forgotPasswordLoading ? 'Sending...' : 'Send Code'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmPassword} className="space-y-6">
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-lg flex items-center gap-2 mb-4">
                  <CheckCircle2 className="w-5 h-5" />
                  Verification code sent to {forgotPasswordEmail}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Verification Code
                  </label>
                  <input
                    type="text"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    className="input-field"
                    placeholder="Enter 6-digit code"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input-field pl-10"
                      placeholder="Enter new password (min 8 characters)"
                      required
                      minLength={8}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="input-field pl-10"
                      placeholder="Confirm new password"
                      required
                      minLength={8}
                    />
                  </div>
                </div>

                {confirmPasswordError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    {confirmPasswordError}
                  </div>
                )}

                {confirmPasswordSuccess && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-lg flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" />
                    Password reset successfully! Redirecting to login...
                  </div>
                )}

                <div className="flex gap-3">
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
                    className="btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={confirmPasswordLoading || confirmPasswordSuccess}
                    className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {confirmPasswordLoading ? 'Resetting...' : confirmPasswordSuccess ? 'Success!' : 'Reset Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

