import { useState, useEffect, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Lock,
  Trash2,
  AlertTriangle,
  Shield,
  Mail,
  Key,
  Sparkles,
  Zap,
  Building2,
  Crown,
  SlidersHorizontal,
  BarChart3,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/Toast'
import api from '../utils/axiosConfig'
import AppBackofficeShell from '../components/AppBackofficeShell'

const PLAN_ICONS = {
  free: Sparkles,
  pro: Zap,
  business: Building2,
  enterprise: Crown,
  custom: SlidersHorizontal,
}

const PLAN_STYLES = {
  free: {
    ring: 'ring-emerald-200',
    bg: 'from-emerald-600 to-teal-600',
    badge: 'bg-emerald-100 text-emerald-800',
    iconWrap: 'bg-white/20',
  },
  pro: {
    ring: 'ring-violet-200',
    bg: 'from-violet-600 to-purple-600',
    badge: 'bg-violet-100 text-violet-800',
    iconWrap: 'bg-white/20',
  },
  business: {
    ring: 'ring-blue-200',
    bg: 'from-blue-600 to-indigo-600',
    badge: 'bg-blue-100 text-blue-800',
    iconWrap: 'bg-white/20',
  },
  enterprise: {
    ring: 'ring-slate-300',
    bg: 'from-slate-800 to-slate-900',
    badge: 'bg-slate-200 text-slate-800',
    iconWrap: 'bg-white/15',
  },
  custom: {
    ring: 'ring-amber-200',
    bg: 'from-amber-600 to-orange-600',
    badge: 'bg-amber-100 text-amber-900',
    iconWrap: 'bg-white/20',
  },
}

const UPGRADE_PLAN = {
  free: 'Pro',
  pro: 'Business',
  business: 'Enterprise',
}

export default function AccountPage() {
  const { t } = useTranslation()
  const { user, changePassword, deleteAccount, signOut } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [stats, setStats] = useState(null)
  const [limits, setLimits] = useState(null)
  const [limitsLoading, setLimitsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLimitsLoading(true)
      try {
        const [statsRes, limitsRes] = await Promise.all([
          api.get('/api/stats'),
          api.get('/api/user/limits'),
        ])
        if (!cancelled) {
          setStats(statsRes.data)
          setLimits(limitsRes.data)
        }
      } catch {
        if (!cancelled) {
          setStats(null)
          setLimits(null)
        }
      } finally {
        if (!cancelled) setLimitsLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const planTier = useMemo(() => {
    const pt = limits?.planTier
    if (pt && PLAN_STYLES[pt]) return pt
    if (!limits) return 'free'
    const d = limits.documentLimit ?? 0
    const s = limits.scansLimit ?? 0
    if (d === 3 && s === 3) return 'free'
    if (d === 50 && s === 50) return 'pro'
    if (d === 200 && s === 200) return 'business'
    if (Math.min(d, s) >= 5000 || Math.max(d, s) >= 10000) return 'enterprise'
    return 'custom'
  }, [limits])

  const styles = PLAN_STYLES[planTier]
  const PlanIcon = PLAN_ICONS[planTier]

  const dailyCap = useMemo(() => {
    if (!limits) return 0
    return Math.min(limits.documentLimit ?? 0, limits.scansLimit ?? 999999)
  }, [limits])

  const historyCap = limits?.historyLimit ?? limits?.documentLimit ?? 0
  const usedToday = limits?.documentsUsedToday ?? 0
  const inHistory = limits?.documentsInHistory ?? 0
  const showUsageBars = dailyCap > 0 && dailyCap < 5000
  const usageDailyPct = showUsageBars ? Math.min(100, Math.round((usedToday / dailyCap) * 100)) : 0
  const usageHistoryPct = showUsageBars && historyCap > 0
    ? Math.min(100, Math.round((inHistory / historyCap) * 100))
    : 0

  const bullets = t(`account.plan.${planTier}.bullets`, { returnObjects: true })
  const bulletList = Array.isArray(bullets) ? bullets : []

  const upgradeTarget = UPGRADE_PLAN[planTier]
  const showUpgrade = Boolean(upgradeTarget)

  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordLoading, setPasswordLoading] = useState(false)

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteEmailConfirm, setDeleteEmailConfirm] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPasswordError('')

    if (!oldPassword || !newPassword || !confirmPassword) {
      setPasswordError(t('account.allFieldsRequired'))
      return
    }
    if (newPassword.length < 8) {
      setPasswordError(t('account.passwordMinLength'))
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t('account.passwordsNoMatch'))
      return
    }
    if (oldPassword === newPassword) {
      setPasswordError(t('account.passwordSameAsOld'))
      return
    }

    setPasswordLoading(true)
    try {
      await changePassword(oldPassword, newPassword)
      toast.success(t('account.passwordChanged'))
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPasswordError(err.message || t('account.changePasswordFailed'))
    } finally {
      setPasswordLoading(false)
    }
  }

  const handleDeleteAccount = async (e) => {
    e.preventDefault()
    setDeleteError('')

    if (!deleteEmailConfirm.trim()) {
      setDeleteError(t('account.enterEmailRequired'))
      return
    }

    setDeleteLoading(true)
    try {
      await deleteAccount(deleteEmailConfirm)
      signOut()
      navigate('/')
    } catch (err) {
      const code = err?.message
      if (code === 'EMAIL_MISMATCH') setDeleteError(t('account.deleteEmailMismatch'))
      else if (code === 'NO_ACCOUNT_EMAIL') setDeleteError(t('account.deleteEmailUnavailable'))
      else if (code === 'NO_COGNITO_USERNAME') setDeleteError(t('account.deleteEmailUnavailable'))
      else if (code === 'ADMIN_DELETE_DISABLED') setDeleteError(t('account.deleteAdminDisabled'))
      else if (code === 'AWS_CREDENTIALS_MISSING') setDeleteError(t('account.deleteAwsCredentialsMissing'))
      else if (code === 'COGNITO_DELETE_FAILED') setDeleteError(t('account.deleteCognitoFailed'))
      else setDeleteError(err.message || t('account.deleteFailed'))
      setDeleteLoading(false)
    }
  }

  return (
    <AppBackofficeShell>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Page header */}
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">{t('account.title')}</h1>
            <p className="text-slate-500 text-sm mt-1">{t('account.subtitle')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/upload"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200/80 transition-colors"
            >
              {t('nav.uploadReport')}
              <ChevronRight className="w-4 h-4" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 bg-white hover:bg-slate-50 rounded-lg border border-slate-200 transition-colors"
            >
              {t('nav.dashboard')}
            </Link>
          </div>
        </header>

        {/* Active plan */}
        <section
          className={`rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden ring-2 ${styles.ring} ring-offset-2 ring-offset-slate-50`}
          aria-labelledby="plan-heading"
        >
          <div className={`bg-gradient-to-br ${styles.bg} px-5 py-5 sm:px-6 sm:py-6 text-white`}>
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-xl ${styles.iconWrap}`}>
                  <PlanIcon className="w-7 h-7 text-white" strokeWidth={1.75} />
                </div>
                <div>
                  <p id="plan-heading" className="text-xs font-semibold uppercase tracking-wider text-white/80">
                    {t('account.planCardTitle')}
                  </p>
                  <h2 className="text-2xl font-bold mt-0.5">{t(`account.plan.${planTier}.name`)}</h2>
                  <p className="text-sm text-white/90 mt-1 max-w-md leading-relaxed">
                    {t(`account.plan.${planTier}.tagline`)}
                  </p>
                  {(planTier === 'custom' || planTier === 'enterprise') && limits && (
                    <p className="text-xs text-white/75 mt-2 font-mono bg-black/10 inline-block px-2 py-1 rounded-md">
                      {t('account.planLimitsMeta', {
                        limit: limits.documentLimit,
                      })}
                    </p>
                  )}
                </div>
              </div>
              {limitsLoading ? (
                <div className="h-10 w-32 bg-white/10 rounded-lg animate-pulse shrink-0" />
              ) : showUpgrade ? (
                <Link
                  to={`/contact?plan=${upgradeTarget}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-slate-900 text-sm font-semibold rounded-xl shadow-md hover:bg-slate-50 transition-colors shrink-0"
                >
                  {t('account.planUpgradeCta')}
                  <ChevronRight className="w-4 h-4" />
                </Link>
              ) : planTier === 'enterprise' ? (
                <span className="text-xs text-white/80 max-w-[200px] text-right">{t('account.planEnterpriseNote')}</span>
              ) : null}
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {limitsLoading ? (
              <div className="space-y-3">
                <div className="h-4 bg-slate-100 rounded w-1/3 animate-pulse" />
                <div className="h-2 bg-slate-100 rounded animate-pulse" />
              </div>
            ) : limits ? (
              <>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-sm font-semibold text-slate-800">{t('account.planDailyUploadsTitle')}</span>
                      <span className="text-sm font-bold text-slate-900 tabular-nums">
                        {usedToday} / {dailyCap >= 5000 ? '—' : dailyCap}
                      </span>
                    </div>
                    {showUsageBars ? (
                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            usageDailyPct >= 90 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${usageDailyPct}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-sm font-semibold text-slate-800">{t('account.planHistoryTitle')}</span>
                      <span className="text-sm font-bold text-slate-900 tabular-nums">
                        {inHistory} / {historyCap >= 5000 ? '—' : historyCap}
                      </span>
                    </div>
                    {showUsageBars ? (
                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            usageHistoryPct >= 90 ? 'bg-amber-500' : 'bg-teal-500'
                          }`}
                          style={{ width: `${usageHistoryPct}%` }}
                        />
                      </div>
                    ) : null}
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">{t('account.planUsageHint')}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    {t('landing.pricing.badge')}
                  </p>
                  <ul className="space-y-2">
                    {bulletList.map((line, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {planTier === 'custom' && (
                  <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                    {t('account.planCustomNote')}
                  </p>
                )}

                {!showUpgrade && planTier !== 'enterprise' && (
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600 hover:text-emerald-700"
                  >
                    {t('account.planContactCta')}
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-500">{t('common.loading')}</p>
            )}
          </div>
        </section>

        {/* Profile + stats */}
        <section className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-2 card flex flex-col justify-center">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">{t('account.profile')}</h2>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
                <span className="text-lg font-bold text-emerald-700">{(user?.email || 'U')[0].toUpperCase()}</span>
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate">{user?.username || user?.email}</p>
                <p className="text-xs text-slate-500 flex items-center gap-1 truncate">
                  <Mail className="w-3 h-3 shrink-0" />
                  {user?.email}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 card">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              {t('account.statsSection')}
            </h2>
            {stats ? (
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-2xl font-bold text-slate-900 tabular-nums">{stats.totalAudits}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{t('account.audits')}</p>
                </div>
                <div className="text-center p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-2xl font-bold text-slate-900 tabular-nums">
                    {stats.averageScore !== null && stats.averageScore !== undefined ? stats.averageScore : '—'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{t('account.avgScore')}</p>
                </div>
                <div className="text-center p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-2xl font-bold text-emerald-600 tabular-nums">{stats.riskDistribution?.low ?? 0}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{t('history.lowRisk')}</p>
                </div>
              </div>
            ) : (
              <div className="h-20 bg-slate-50 rounded-xl animate-pulse" />
            )}
          </div>
        </section>

        {/* Security — omit entirely for Google sign-in (no Cognito password to manage) */}
        {!user?.isGoogleFederated && (
        <section className="card">
          <h2 className="text-lg font-semibold text-slate-800 mb-1 flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-600" />
            {t('account.securitySection')}
          </h2>
            <p className="text-sm text-slate-500 mb-5">{t('account.changePassword')}</p>
              <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('account.currentPassword')}</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      className="input-field pl-10"
                      placeholder={t('account.currentPasswordPlaceholder')}
                      autoComplete="current-password"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('account.newPassword')}</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input-field"
                      placeholder={t('account.newPasswordPlaceholder')}
                      autoComplete="new-password"
                      required
                      minLength={8}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('account.confirmPassword')}</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="input-field"
                      placeholder={t('account.confirmPasswordPlaceholder')}
                      autoComplete="new-password"
                      required
                      minLength={8}
                    />
                  </div>
                </div>
                {passwordError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {passwordError}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="inline-flex items-center gap-2 btn-primary disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  <Key className="w-4 h-4" />
                  {passwordLoading ? t('account.changing') : t('account.changePassword')}
                </button>
              </form>
        </section>
        )}

        {/* Danger zone */}
        <section className="rounded-2xl border border-red-200 bg-red-50/30 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-red-900 mb-1 flex items-center gap-2">
            <Trash2 className="w-5 h-5 text-red-600" />
            {t('account.dangerZone')}
          </h2>
          <p className="text-sm text-slate-600 mb-4 max-w-xl">{t('account.deleteWarning')}</p>
          {!showDeleteConfirm ? (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="px-4 py-2.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 font-medium rounded-xl transition-colors text-sm"
            >
              {t('account.deleteAccount')}
            </button>
          ) : (
            <form onSubmit={handleDeleteAccount} className="space-y-4 max-w-md p-4 bg-white rounded-xl border border-red-200 shadow-sm">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('account.enterEmailConfirm')}</label>
                <input
                  type="email"
                  value={deleteEmailConfirm}
                  onChange={(e) => setDeleteEmailConfirm(e.target.value)}
                  className="input-field"
                  placeholder={user?.email || t('account.enterEmailPlaceholder')}
                  autoComplete="email"
                  required
                />
              </div>
              {deleteError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {deleteError}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false)
                    setDeleteEmailConfirm('')
                    setDeleteError('')
                  }}
                  className="btn-secondary text-sm"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={deleteLoading}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 text-sm"
                >
                  {deleteLoading ? t('account.deleting') : t('account.confirmDeletion')}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </AppBackofficeShell>
  )
}
