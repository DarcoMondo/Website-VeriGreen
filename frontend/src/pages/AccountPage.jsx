import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { User, Lock, Trash2, AlertTriangle, CheckCircle2, Shield, Mail, Key } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/Toast'
import api from '../utils/axiosConfig'

export default function AccountPage() {
  const { t } = useTranslation()
  const { user, changePassword, deleteAccount, signOut } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  
  // Stats
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/api/stats').then(res => setStats(res.data)).catch(() => {})
  }, [])

  // Change Password State
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordLoading, setPasswordLoading] = useState(false)

  // Delete Account State
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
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

    if (!deletePassword) {
      setDeleteError(t('account.enterPasswordConfirm'))
      return
    }

    setDeleteLoading(true)
    try {
      await deleteAccount(deletePassword)
      signOut()
      navigate('/')
    } catch (err) {
      setDeleteError(err.message || t('account.deleteFailed'))
      setDeleteLoading(false)
    }
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 page-enter">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-1 flex items-center gap-3">
            <User className="w-7 h-7 text-emerald-600" />
            {t('account.title')}
          </h1>
          <p className="text-slate-500">
            {t('account.subtitle')}
          </p>
        </div>

        <div className="space-y-5">
          {/* Profile Card */}
          <div className="card">
            <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-600" />
              {t('account.profile')}
            </h2>
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center">
                <span className="text-xl font-bold text-emerald-700">
                  {(user?.email || 'U')[0].toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-900">{user?.username || user?.email}</p>
                <p className="text-sm text-slate-500 flex items-center gap-1 truncate">
                  <Mail className="w-3.5 h-3.5" />
                  {user?.email}
                </p>
              </div>
            </div>

            {/* Quick Stats */}
            {stats && (
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div className="text-center p-3 bg-slate-50 rounded-lg">
                  <p className="text-2xl font-bold text-slate-900">{stats.totalAudits}</p>
                  <p className="text-xs text-slate-500">{t('account.audits')}</p>
                </div>
                <div className="text-center p-3 bg-slate-50 rounded-lg">
                  <p className="text-2xl font-bold text-slate-900">
                    {stats.averageScore !== null ? stats.averageScore : '—'}
                  </p>
                  <p className="text-xs text-slate-500">{t('account.avgScore')}</p>
                </div>
                <div className="text-center p-3 bg-slate-50 rounded-lg">
                  <p className="text-2xl font-bold text-slate-900">{stats.riskDistribution?.low || 0}</p>
                  <p className="text-xs text-slate-500">{t('history.lowRisk')}</p>
                </div>
              </div>
            )}
          </div>

          {/* Change Password Card */}
          <div className="card">
            <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Key className="w-5 h-5 text-emerald-600" />
              {t('account.changePassword')}
            </h2>
            <form onSubmit={handleChangePassword} className="space-y-4">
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
                className="btn-primary w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {passwordLoading ? t('account.changing') : t('account.changePassword')}
              </button>
            </form>
          </div>

          {/* Delete Account Card */}
          <div className="card border-red-200 bg-red-50/20">
            <h2 className="text-lg font-semibold text-red-800 mb-2 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-600" />
              {t('account.dangerZone')}
            </h2>
            <p className="text-sm text-slate-600 mb-4">
              {t('account.deleteWarning')}
            </p>

            {!showDeleteConfirm ? (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="px-4 py-2 bg-white hover:bg-red-50 text-red-600 border border-red-200 font-medium rounded-lg transition-colors text-sm"
              >
                {t('account.deleteAccount')}
              </button>
            ) : (
              <form onSubmit={handleDeleteAccount} className="space-y-4 p-4 bg-white rounded-xl border border-red-200">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {t('account.enterPasswordConfirm')}
                  </label>
                  <input
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    className="input-field"
                    placeholder={t('account.enterPasswordPlaceholder')}
                    required
                  />
                </div>

                {deleteError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {deleteError}
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteConfirm(false)
                      setDeletePassword('')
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
          </div>
        </div>
      </div>
    </div>
  )
}
