import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  History, Shield, AlertTriangle, CheckCircle, Clock,
  Trash2, ExternalLink, TrendingUp, BarChart3, FileText,
  ChevronRight, ChevronLeft, Loader2, Search, ArrowUpDown, Upload
} from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../utils/axiosConfig'
import AppBackofficeShell from '../components/AppBackofficeShell'
import { useAuditContext } from '../hooks/useAuditContext'
import { useToast } from '../components/Toast'

const RISK_COLORS = {
  low: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  medium: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
  high: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-500' },
}

const PAGE_SIZE = 10

function ScoreBadge({ score }) {
  if (score === null || score === undefined) return null
  const displayScore = Math.round((1 - score) * 100)
  let color = 'text-emerald-600 bg-emerald-50'
  if (displayScore < 40) color = 'text-red-600 bg-red-50'
  else if (displayScore < 70) color = 'text-amber-600 bg-amber-50'
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${color}`}>
      {displayScore}/100
    </span>
  )
}

function StatCard({ icon: Icon, label, value, color = 'emerald' }) {
  const colorMap = {
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    blue: 'bg-blue-50 text-blue-600',
  }
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3 mb-1.5">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${colorMap[color]}`}>
          <Icon className="w-4.5 h-4.5" />
        </div>
        <span className="text-xs text-slate-500 font-medium">{label}</span>
      </div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
    </div>
  )
}

function CustomTooltip({ active, payload, t, locale }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload
    return (
      <div className="bg-white rounded-lg shadow-xl border border-slate-200 p-3">
        <p className="text-sm font-semibold text-slate-900">{data.company}</p>
        <p className="text-xs text-slate-500">{new Date(data.date).toLocaleDateString(locale)}</p>
        <p className="text-sm font-bold text-emerald-600 mt-1">{t('history.score')}: {data.score}/100</p>
      </div>
    )
  }
  return null
}

export default function AuditHistoryPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { setAuditData } = useAuditContext()
  const toast = useToast()
  const [audits, setAudits] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [sortOrder, setSortOrder] = useState('desc')
  const [deletingId, setDeletingId] = useState(null)
  const [openingId, setOpeningId] = useState(null)
  const [page, setPage] = useState(1)

  const highlightId = searchParams.get('highlight')

  const fetchData = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true)
    try {
      const [auditsRes, statsRes] = await Promise.all([
        api.get('/api/audits'),
        api.get('/api/stats'),
      ])
      setAudits(auditsRes.data.audits || [])
      setStats(statsRes.data)
      setError('')
    } catch (err) {
      if (!quiet) setError(t('history.loadFailed'))
      console.error(err)
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [t])

  useEffect(() => {
    fetchData(false)
  }, [fetchData])

  const hasLiveAudits = useMemo(
    () => audits.some((a) => a.status === 'pending' || a.status === 'processing'),
    [audits],
  )

  useEffect(() => {
    if (!hasLiveAudits) return undefined
    const id = setInterval(() => fetchData(true), 3500)
    return () => clearInterval(id)
  }, [hasLiveAudits, fetchData])

  useEffect(() => {
    if (!highlightId || loading) return undefined
    const exists = audits.some((a) => String(a.id) === String(highlightId))
    if (!exists) return undefined
    const t0 = requestAnimationFrame(() => {
      document.getElementById(`audit-row-${highlightId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    })
    const t1 = setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.delete('highlight')
          return next
        },
        { replace: true },
      )
    }, 5000)
    return () => {
      cancelAnimationFrame(t0)
      clearTimeout(t1)
    }
  }, [highlightId, audits, loading, setSearchParams])

  const handleOpenAudit = async (auditId) => {
    const row = audits.find((a) => a.id === auditId)
    if (row?.status === 'pending' || row?.status === 'processing') {
      toast.info(t('history.stillProcessing'))
      return
    }
    setOpeningId(auditId)
    try {
      const res = await api.get(`/api/audits/${auditId}`)
      const audit = res.data
      if (audit.status === 'failed') {
        toast.error(audit.processingError || t('history.auditFailed'))
        setOpeningId(null)
        return
      }
      if (audit.status === 'pending' || audit.status === 'processing') {
        toast.info(t('history.stillProcessing'))
        setOpeningId(null)
        return
      }
      setAuditData({
        ...audit.results,
        auditId: audit.id,
        auditUuid: audit.uuid,
      })
      navigate('/dashboard')
    } catch (err) {
      toast.error(t('history.loadAuditFailed'))
      setOpeningId(null)
    }
  }

  const handleDelete = async (auditId) => {
    if (!window.confirm(t('history.deleteConfirm'))) return
    setDeletingId(auditId)
    try {
      await api.delete(`/api/audits/${auditId}`)
      setAudits(prev => prev.filter(a => a.id !== auditId))
      toast.success(t('history.auditDeleted'))
      const statsRes = await api.get('/api/stats')
      setStats(statsRes.data)
    } catch (err) {
      toast.error(t('history.deleteFailed'))
    } finally {
      setDeletingId(null)
    }
  }

  const filteredAudits = audits
    .filter(a =>
      a.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.industry.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      const dateA = new Date(a.createdAt)
      const dateB = new Date(b.createdAt)
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB
    })

  // Pagination
  const totalPages = Math.ceil(filteredAudits.length / PAGE_SIZE)
  const paginatedAudits = filteredAudits.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  // Reset page when filter changes
  useEffect(() => { setPage(1) }, [searchTerm, sortOrder])

  if (loading) {
    return (
      <AppBackofficeShell className="flex flex-col items-center justify-center py-24">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">{t('history.loadingHistory')}</p>
        </div>
      </AppBackofficeShell>
    )
  }

  return (
    <AppBackofficeShell>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-900 mb-1 flex items-center gap-3">
            <History className="w-7 h-7 text-emerald-600" />
            {t('history.title')}
          </h1>
          <p className="text-slate-500">
            {t('history.subtitle')}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6 text-sm">
            {error}
          </div>
        )}

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <StatCard icon={FileText} label={t('history.totalAudits')} value={stats.totalAudits} color="blue" />
            <StatCard icon={BarChart3} label={t('history.avgScore')} value={stats.averageScore !== null ? `${stats.averageScore}/100` : '—'} color="emerald" />
            <StatCard icon={AlertTriangle} label={t('history.highRisk')} value={stats.riskDistribution?.high || 0} color="red" />
            <StatCard icon={CheckCircle} label={t('history.lowRisk')} value={stats.riskDistribution?.low || 0} color="emerald" />
          </div>
        )}

        {/* Score Trend Chart */}
        {stats?.scoreTrend && stats.scoreTrend.length > 1 && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
            <h2 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
              {t('history.scoreTrend')}
            </h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.scoreTrend}>
                  <defs>
                    <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d) => new Date(d).toLocaleDateString(i18n.language?.startsWith('it') ? 'it-IT' : 'en-GB', { day: '2-digit', month: 'short' })}
                    stroke="#94a3b8"
                    fontSize={11}
                  />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                  <Tooltip content={(props) => <CustomTooltip {...props} t={t} locale={i18n.language?.startsWith('it') ? 'it-IT' : 'en-GB'} />} />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="url(#scoreGradient)"
                    dot={{ fill: '#10b981', strokeWidth: 2, r: 3 }}
                    activeDot={{ r: 5, fill: '#059669' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Audit List */}
        <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-sm shadow-slate-200/40 ring-1 ring-slate-100/70">
          {/* Toolbar */}
          <div className="p-3.5 border-b border-slate-100 flex flex-col sm:flex-row gap-2.5 items-start sm:items-center justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder={t('history.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <button
              onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
              className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-emerald-600 px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sortOrder === 'desc' ? t('history.newestFirst') : t('history.oldestFirst')}
            </button>
          </div>

          {filteredAudits.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-14 h-14 text-slate-200 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-700 mb-1">
                {audits.length === 0 ? t('history.noAudits') : t('history.noResults')}
              </h3>
              <p className="text-sm text-slate-500 mb-6">
                {audits.length === 0 ? t('history.noAuditsDesc') : t('history.noResultsDesc')}
              </p>
              {audits.length === 0 && (
                <button
                  onClick={() => navigate('/upload')}
                  className="btn-primary inline-flex items-center gap-2 text-sm"
                >
                  <Upload className="w-4 h-4" />
                  {t('history.startFirstAudit')}
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-50">
                {paginatedAudits.map((audit, index) => {
                  const st = audit.status || 'completed'
                  const riskColors = RISK_COLORS[audit.riskLevel] || RISK_COLORS.medium
                  const date = new Date(audit.createdAt)
                  const isLive = st === 'pending' || st === 'processing'
                  const isHighlighted = highlightId && String(audit.id) === String(highlightId)
                  return (
                    <div
                      key={audit.id}
                      id={`audit-row-${audit.id}`}
                      className={`p-4 hover:bg-slate-50/80 transition-colors group stagger-item rounded-xl ${
                        isHighlighted ? 'ring-2 ring-violet-400 ring-offset-2 bg-violet-50/40' : ''
                      }`}
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="flex items-center gap-3 sm:gap-4">
                        {/* Risk dot */}
                        <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${isLive ? 'bg-violet-500 animate-pulse' : riskColors.dot}`} />

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-slate-900 text-sm truncate">{audit.companyName}</h3>
                            {isLive && (
                              <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-violet-50 text-violet-700 border border-violet-200 uppercase tracking-wider">
                                {st === 'pending' ? t('history.statusQueued') : t('history.statusRunning')}
                              </span>
                            )}
                            {st === 'failed' && (
                              <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-red-50 text-red-700 border border-red-200 uppercase tracking-wider">
                                {t('history.statusFailed')}
                              </span>
                            )}
                            {st === 'completed' && (
                              <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full ${riskColors.bg} ${riskColors.text} ${riskColors.border} border uppercase tracking-wider`}>
                                {audit.riskLevel || 'medium'}
                              </span>
                            )}
                            {st === 'completed' && <ScoreBadge score={audit.confidenceScore} />}
                            {st === 'completed' && audit.greenwashingDetected && (
                              <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-orange-50 text-orange-600 border border-orange-200">
                                GW
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-400">
                            <span>{audit.industry}</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {date.toLocaleDateString(i18n.language?.startsWith('it') ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                            {audit.filePages && <span>{audit.filePages}p</span>}
                            {audit.remediationCount > 0 && <span>{audit.remediationCount} {t('history.fixes')}</span>}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isLive ? (
                            <span className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-violet-700">
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              {st === 'pending' ? t('history.statusQueued') : t('history.statusRunning')}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenAudit(audit.id)}
                              disabled={openingId === audit.id}
                              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors disabled:opacity-70 disabled:cursor-wait"
                            >
                              {openingId === audit.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <ExternalLink className="w-3.5 h-3.5" />
                              )}
                              <span className="hidden sm:inline">
                                {openingId === audit.id
                                  ? t('history.loading')
                                  : st === 'failed'
                                    ? t('history.errorDetails')
                                    : t('history.view')}
                              </span>
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(audit.id)}
                            disabled={deletingId === audit.id}
                            className="flex items-center p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          >
                            {deletingId === audit.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
                  <p className="text-xs text-slate-400">
                    {t('history.showing', { from: (page - 1) * PAGE_SIZE + 1, to: Math.min(page * PAGE_SIZE, filteredAudits.length), total: filteredAudits.length })}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                          p === page ? 'bg-emerald-600 text-white' : 'text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AppBackofficeShell>
  )
}
