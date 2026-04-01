import { useEffect, useState, useMemo } from 'react'
import { useNavigate, useLocation, Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Shield, AlertTriangle, CheckCircle, XCircle, ArrowRight, TrendingUp, Download as DownloadIcon, FileText, RefreshCw, Trash2, ChevronRight, Building2, Calendar, BarChart3, Zap, BookMarked, Loader2 } from 'lucide-react'
import { useAuditContext } from '../hooks/useAuditContext'
import { useToast } from '../components/Toast'
import SanctionRiskGauge from '../components/SanctionRiskGauge'
import ESRSDetailedChecklist from '../components/ESRSDetailedChecklist'
import EvidenceLocker from '../components/EvidenceLocker'
import FineEstimator from '../components/FineEstimator'
import RemediationItem from '../components/RemediationItem'
import { saveAuditAsPdf } from '../utils/saveAuditPdf'
import api from '../utils/axiosConfig'
import AppBackofficeShell from '../components/AppBackofficeShell'

export default function DashboardPage() {
  const { t } = useTranslation()
  const { auditId: auditIdParam } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const { auditData, companyInfo, setAuditData, setUploadData, setCompanyInfo } = useAuditContext()
  const [riskLevel, setRiskLevel] = useState('medium')
  const [riskLocked, setRiskLocked] = useState(false)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [deleting, setDeleting] = useState(false)
  const auditNumericId = auditIdParam ? Number(auditIdParam) : NaN
  const [loadStatus, setLoadStatus] = useState(() =>
    !auditIdParam || !Number.isInteger(auditNumericId) || auditNumericId < 1 ? 'error_invalid' : 'loading',
  )

  // Build safe data with defaults (only for the audit in the URL)
  const safeAuditData = useMemo(() => {
    if (!auditData || !Number.isInteger(auditNumericId) || auditData.auditId !== auditNumericId) return null
    return {
      ...auditData,
      regulatoryExposureIndicator: auditData.regulatoryExposureIndicator || {
        confidenceIndicator: 0.5,
        level: 'medium',
        usingDefaults: true,
      },
      greenwashing: auditData.greenwashing || {
        greenwashingRiskSignalsDetected: false,
        vagueTerms: [],
        claims: []
      },
      csrdGaps: auditData.csrdGaps || {},
      remediationPlan: auditData.remediationPlan || [],
      evidenceLocker: auditData.evidenceLocker || {
        newsArticles: [],
        wikipedia: {},
        carbonBenchmark: {}
      }
    }
  }, [auditData, auditNumericId])

  useEffect(() => {
    setRiskLocked(false)
  }, [auditIdParam])

  useEffect(() => {
    if (searchParams.get('tab') === 'remediation' || location.state?.tab === 'remediation') {
      setActiveTab('remediation')
    } else {
      setActiveTab('dashboard')
    }
  }, [auditIdParam, searchParams, location.state])

  useEffect(() => {
    if (!safeAuditData) return
    if (!riskLocked && safeAuditData.regulatoryExposureIndicator) {
      setRiskLevel(safeAuditData.regulatoryExposureIndicator.level || 'medium')
      setRiskLocked(true)
    }
  }, [safeAuditData, riskLocked])

  useEffect(() => {
    if (!auditIdParam || !Number.isInteger(auditNumericId) || auditNumericId < 1) {
      setLoadStatus('error_invalid')
      return
    }

    let cancelled = false
    setLoadStatus('loading')

    api
      .get(`/api/audits/${auditNumericId}`)
      .then((res) => {
        if (cancelled) return
        const audit = res.data
        if (audit.id !== auditNumericId) return
        if (audit.status === 'pending' || audit.status === 'processing') {
          toast.info(t('history.stillProcessing'))
          navigate(`/dashboard?highlight=${auditNumericId}`, { replace: true })
          return
        }
        if (audit.status === 'failed') {
          toast.error(audit.processingError || t('history.auditFailed'))
          navigate('/dashboard', { replace: true })
          return
        }
        setAuditData({
          ...audit.results,
          auditId: audit.id,
          auditUuid: audit.uuid,
        })
        setCompanyInfo({
          companyName: audit.companyName,
          industry: audit.industry,
          turnover: audit.turnover ?? 0,
        })
        setLoadStatus('ready')
      })
      .catch(() => {
        if (cancelled) return
        toast.error(t('history.loadAuditFailed'))
        navigate('/dashboard', { replace: true })
      })

    return () => {
      cancelled = true
    }
  }, [auditIdParam, auditNumericId, navigate, setAuditData, setCompanyInfo, t, toast])

  if (loadStatus === 'error_invalid') {
    return (
      <AppBackofficeShell>
        <div className="max-w-md mx-auto">
          <div className="card text-center p-8">
            <p className="text-slate-600 text-sm mb-6">{t('dashboard.invalidAuditLink')}</p>
            <Link to="/dashboard" className="btn-primary inline-flex items-center justify-center rounded-xl py-3 px-6">
              {t('dashboard.backToAuditList')}
            </Link>
          </div>
        </div>
      </AppBackofficeShell>
    )
  }

  if (loadStatus === 'loading' || !safeAuditData) {
    return (
      <AppBackofficeShell className="flex flex-col items-center justify-center py-24">
        <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mb-4" aria-hidden />
        <p className="text-slate-500 text-sm">{t('dashboard.loading')}</p>
      </AppBackofficeShell>
    )
  }

  const handleDelete = async () => {
    if (!auditData?.auditId) return
    if (!window.confirm(t('dashboard.deleteConfirm'))) return
    setDeleting(true)
    try {
      await api.delete(`/api/audits/${auditData.auditId}`)
      toast.success(t('dashboard.auditDeleted'))
      setAuditData(null)
      setUploadData(null)
      setCompanyInfo(null)
      navigate('/dashboard')
    } catch (err) {
      toast.error(t('dashboard.deleteFailed'))
      console.error('Delete error:', err)
    } finally {
      setDeleting(false)
    }
  }

  const handleDownload = async () => {
    try {
      const companyName = safeAuditData.companyName || companyInfo?.companyName || 'audit'
      const filename = `audit-report-${companyName.replace(/\s+/g, '-').toLowerCase()}`
      await saveAuditAsPdf(filename, { auditData: safeAuditData, companyInfo })
      toast.success(t('dashboard.pdfDownloaded'))
    } catch (error) {
      toast.error(t('dashboard.pdfFailed'))
      console.error('Error saving PDF:', error)
    }
  }

  const getRiskColor = (level) => {
    switch (level) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200'
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      case 'low': return 'text-emerald-600 bg-emerald-50 border-emerald-200'
      default: return 'text-slate-600 bg-slate-50 border-slate-200'
    }
  }

  const companyName = safeAuditData.companyName || companyInfo?.companyName || 'Company'
  const score = safeAuditData.regulatoryExposureIndicator.confidenceIndicator
  const displayScore = Math.round((1 - score) * 100)
  const remediationCount = safeAuditData.remediationPlan?.length || 0
  const greenwashingDetected = safeAuditData.greenwashing?.greenwashingRiskSignalsDetected
  const scoreDrivers = Array.isArray(safeAuditData.scoreDrivers) ? safeAuditData.scoreDrivers : []

  return (
    <AppBackofficeShell>
      <div className="max-w-7xl mx-auto">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-sm text-slate-400 mb-6">
          <Link to="/dashboard" className="hover:text-emerald-600 transition-colors">{t('nav.dashboard')}</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-slate-700 font-medium truncate">{companyName}</span>
        </nav>

        {/* Reader guide — first */}
        <div className="mb-6 rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-slate-50/80 p-4 sm:p-5 shadow-sm">
          <h2 className="text-sm font-bold text-emerald-900 flex items-center gap-2 mb-2">
            <BookMarked className="w-4 h-4 shrink-0" />
            {t('dashboard.readerGuideTitle')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
            {t('dashboard.readerGuideIntro')}
          </p>
          <ol className="space-y-3 text-xs sm:text-sm text-slate-700 list-none">
            <li className="flex gap-2">
              <span className="font-bold text-emerald-700 shrink-0">1.</span>
              <span>
                <span className="font-semibold text-slate-900">{t('dashboard.readerGuideStep1Title')}</span>
                {' — '}
                {t('dashboard.readerGuideStep1Desc')}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-emerald-700 shrink-0">2.</span>
              <span>
                <span className="font-semibold text-slate-900">{t('dashboard.readerGuideStep2Title')}</span>
                {' — '}
                {t('dashboard.readerGuideStep2Desc')}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-emerald-700 shrink-0">3.</span>
              <span>
                <span className="font-semibold text-slate-900">{t('dashboard.readerGuideStep3Title')}</span>
                {' — '}
                {t('dashboard.readerGuideStep3Desc')}
              </span>
            </li>
          </ol>
        </div>

        {/* Header & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {activeTab === 'dashboard' ? t('dashboard.preliminaryAssessment') : t('dashboard.actionPlanRemediation')}
          </h1>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                setAuditData(null)
                setUploadData(null)
                setCompanyInfo(null)
                navigate('/upload')
              }}
              className="flex items-center gap-2 text-sm px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg font-medium transition-all duration-200"
            >
              <RefreshCw className="w-4 h-4" />
              {t('dashboard.newReport')}
            </button>
            {auditData?.auditId && (
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center gap-2 text-sm px-4 py-2 bg-white hover:bg-red-50 text-red-600 border border-slate-200 hover:border-red-200 rounded-lg font-medium transition-all duration-200 disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={handleDownload}
              className="btn-secondary flex items-center gap-2 text-sm px-4 py-2"
            >
              <DownloadIcon className="w-4 h-4" />
              PDF
            </button>
          </div>
        </div>

        {/* Tabs — segmented control */}
        <div
          className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center rounded-2xl bg-slate-100/95 p-1.5 ring-1 ring-slate-200/70 shadow-inner"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dashboard'}
            aria-label={t('dashboard.tabAuditAria')}
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-2.5 sm:py-3 text-sm font-semibold transition-all duration-200 ${
              activeTab === 'dashboard'
                ? 'bg-white text-emerald-800 shadow-md shadow-slate-200/50 ring-1 ring-slate-200/80'
                : 'text-slate-600 hover:bg-white/60 hover:text-slate-800'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Shield className="w-4 h-4 shrink-0" aria-hidden />
              {t('dashboard.auditOverview')}
            </span>
            <span className="text-[11px] font-normal text-slate-500 leading-tight text-center hidden sm:block">
              {t('dashboard.tabAuditHint')}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'remediation'}
            aria-label={t('dashboard.tabRemediationAria')}
            onClick={() => setActiveTab('remediation')}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-2.5 sm:py-3 text-sm font-semibold transition-all duration-200 ${
              activeTab === 'remediation'
                ? 'bg-white text-emerald-800 shadow-md shadow-slate-200/50 ring-1 ring-slate-200/80'
                : 'text-slate-600 hover:bg-white/60 hover:text-slate-800'
            }`}
          >
            <span className="inline-flex items-center gap-2 flex-wrap justify-center">
              <FileText className="w-4 h-4 shrink-0" aria-hidden />
              {t('dashboard.remediationTab')}
              {remediationCount > 0 && (
                <span className="min-w-[1.25rem] px-2 py-0.5 text-center text-xs font-bold bg-amber-100 text-amber-800 rounded-full tabular-nums">
                  {remediationCount}
                </span>
              )}
            </span>
            <span className="text-[11px] font-normal text-slate-500 leading-tight text-center hidden sm:block">
              {t('dashboard.tabRemediationHint')}
            </span>
          </button>
        </div>

        {/* Disclaimer (under tabs, before KPI strip) */}
        {activeTab === 'dashboard' && (
          <div className="mb-6 p-3.5 bg-amber-50 border border-amber-200 rounded-xl">
            <p className="text-xs text-amber-800 leading-relaxed">
              {t('dashboard.disclaimer')}
            </p>
          </div>
        )}

        {/* Summary strip — score & KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className="p-2 bg-slate-100 rounded-lg">
              <Building2 className="w-5 h-5 text-slate-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 font-medium">{t('dashboard.company')}</p>
              <p className="text-sm font-bold text-slate-900 truncate">{companyName}</p>
            </div>
          </div>
          <div
            className="bg-white rounded-xl border border-slate-200/90 p-4 flex items-center gap-3 shadow-sm shadow-slate-200/30 ring-1 ring-slate-100/70 hover:shadow-md transition-shadow duration-300"
            title={t('dashboard.complianceScoreHelp')}
          >
            <div className={`p-2 rounded-lg ${
              displayScore >= 70 ? 'bg-emerald-100' : displayScore >= 40 ? 'bg-amber-100' : 'bg-red-100'
            }`}>
              <BarChart3 className={`w-5 h-5 ${
                displayScore >= 70 ? 'text-emerald-600' : displayScore >= 40 ? 'text-amber-600' : 'text-red-600'
              }`} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 font-medium">{t('dashboard.complianceScore')}</p>
              <p className="text-sm font-bold text-slate-900">{displayScore}/100</p>
              <p className="text-[10px] text-slate-400 mt-0.5 leading-snug line-clamp-2">{t('dashboard.complianceScoreHelp')}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 flex items-center gap-3 shadow-sm shadow-slate-200/30 ring-1 ring-slate-100/70 hover:shadow-md transition-shadow duration-300">
            <div className={`p-2 rounded-lg ${
              riskLevel === 'low' ? 'bg-emerald-100' : riskLevel === 'medium' ? 'bg-amber-100' : 'bg-red-100'
            }`}>
              <Shield className={`w-5 h-5 ${
                riskLevel === 'low' ? 'text-emerald-600' : riskLevel === 'medium' ? 'text-amber-600' : 'text-red-600'
              }`} />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">{t('dashboard.riskLevel')}</p>
              <p className="text-sm font-bold text-slate-900 capitalize">{riskLevel}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 flex items-center gap-3 shadow-sm shadow-slate-200/30 ring-1 ring-slate-100/70 hover:shadow-md transition-shadow duration-300">
            <div className={`p-2 rounded-lg ${remediationCount > 0 ? 'bg-amber-100' : 'bg-emerald-100'}`}>
              <Zap className={`w-5 h-5 ${remediationCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`} />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">{t('dashboard.remediations')}</p>
              <p className="text-sm font-bold text-slate-900">{remediationCount} {remediationCount !== 1 ? t('dashboard.items') : t('dashboard.item')}</p>
            </div>
          </div>
        </div>

        {activeTab === 'dashboard' && scoreDrivers.length > 0 && (
          <div className="mb-6 bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-4 mb-3">
              <h2 className="text-sm font-semibold text-slate-900">{t('dashboard.scoreDriversTitle')}</h2>
              <span className="text-xs text-slate-500">{t('dashboard.scoreDriversSubtitle')}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {scoreDrivers.slice(0, 8).map((d, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900 leading-snug">{d.title || t('common.notAvailable')}</p>
                    {d.severity ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border bg-white text-slate-700 shrink-0">
                        {t(`dashboard.remediationImpact.${String(d.severity).toLowerCase()}`, { defaultValue: String(d.severity) })}
                      </span>
                    ) : null}
                  </div>
                  {d.evidence ? (
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed border-l-2 border-emerald-200 pl-2.5">{d.evidence}</p>
                  ) : null}
                  {d.esrsStandard ? (
                    <p className="text-[10px] text-slate-500 mt-2 font-medium">{d.esrsStandard}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Regulatory Exposure */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-emerald-600" />
                  {t('dashboard.regulatoryExposureIndicator')}
                </h2>
                <div className={`px-4 py-1.5 rounded-lg border-2 font-semibold text-sm ${getRiskColor(riskLevel)}`}>
                  {t(`dashboard.riskExposure.${riskLevel}`, { defaultValue: riskLevel })} {t('dashboard.exposure')}
                </div>
              </div>
              <SanctionRiskGauge riskData={safeAuditData.regulatoryExposureIndicator} />
            </div>

            {/* Two-column panel */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card">
                <FineEstimator
                  turnover={safeAuditData.turnover || companyInfo?.turnover || 0}
                  riskData={safeAuditData.regulatoryExposureIndicator}
                />
              </div>

              <div className="card">
                <h3 className="text-xl font-semibold text-slate-800 mb-4 flex items-center gap-2">
                  {greenwashingDetected ? (
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  ) : (
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                  )}
                  {t('dashboard.greenwashingRiskSignals')}
                </h3>
                {greenwashingDetected ? (
                  <div className="space-y-3">
                    <p className="text-red-700 font-medium text-sm">
                      ⚠️ {t('dashboard.potentialClaimsIdentified')}
                    </p>
                    {safeAuditData.greenwashing.vagueTerms?.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-slate-700 mb-2">{t('dashboard.problematicTerms')}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {safeAuditData.greenwashing.vagueTerms.map((term, idx) => (
                            <span key={idx} className="px-2.5 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                              {term}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {safeAuditData.greenwashing.claims?.length > 0 && (
                      <div className="mt-3">
                        <p className="text-sm font-medium text-slate-700 mb-2">{t('dashboard.specificClaims')}</p>
                        <div className="space-y-2">
                          {safeAuditData.greenwashing.claims.slice(0, 6).map((claim, idx) => (
                            <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                              <p className="text-[10px] font-semibold text-red-600 uppercase tracking-wider mb-0.5">{t('dashboard.claimFromDoc')}</p>
                              <p className="text-sm text-slate-800 font-medium italic">"{claim.claim}"</p>
                              <p className="text-[10px] font-semibold text-amber-600 uppercase tracking-wider mt-2 mb-0.5">{t('dashboard.claimProblem')}</p>
                              <p className="text-xs text-slate-600">{claim.issue}</p>
                              <span className={`inline-block mt-2 px-2 py-0.5 rounded text-xs font-medium ${
                                claim.severity === 'high' ? 'bg-red-100 text-red-800'
                                  : claim.severity === 'medium' ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-slate-100 text-slate-800'
                              }`}>
                                {claim.severity} {t('dashboard.severity')}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                    <CheckCircle className="w-6 h-6 text-emerald-600 shrink-0" />
                    <p className="text-emerald-800 text-sm font-medium">
                      {t('dashboard.noGreenwashingSignals')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* ESRS Detailed Checklist */}
            <div className="card">
              <h3 className="text-xl font-semibold text-slate-800 mb-1">
                {t('dashboard.esrsChecklist')}
              </h3>
              <p className="text-sm text-slate-500 mb-4">
                {t('dashboard.esrsChecklistDesc')}
              </p>
              <ESRSDetailedChecklist csrdGaps={safeAuditData.csrdGaps} />
            </div>

            {/* Evidence Locker */}
            <div className="card">
              <h3 className="text-xl font-semibold text-slate-800 mb-1">
                {t('dashboard.externalContextSignals')}
              </h3>
              <p className="text-sm text-slate-500 mb-4">
                {t('dashboard.externalContextDesc')}
              </p>
              <EvidenceLocker evidence={safeAuditData.evidenceLocker} />
            </div>
          </div>
        )}

        {/* Remediation Tab */}
        {activeTab === 'remediation' && (
          <div className="space-y-6">
            <div className="card">
              <div className="flex items-center justify-between mb-6 gap-4">
                <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-600" />
                  {t('dashboard.correctionList')}
                </h2>
                {remediationCount > 0 && (
                  <span className="text-sm text-slate-500">
                    {remediationCount} {t('dashboard.itemsToReview')}
                  </span>
                )}
              </div>

              {remediationCount > 0 ? (
                <div className="space-y-4">
                  {safeAuditData.remediationPlan.map((item, index) => (
                    <div key={index} className="stagger-item" style={{ animationDelay: `${index * 80}ms` }}>
                      <RemediationItem item={item} index={index + 1} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
                  <p className="text-lg text-slate-700 font-medium">
                    {t('dashboard.noRemediationItems')}
                  </p>
                  <p className="text-slate-500 mt-2 text-sm">
                    {t('dashboard.noRemediationDesc')}
                  </p>
                </div>
              )}
            </div>

            {/* Next Steps */}
            <div className="card bg-gradient-to-br from-emerald-50 to-slate-50 border-emerald-200">
              <h3 className="text-lg font-semibold text-slate-800 mb-3">{t('dashboard.nextSteps')}</h3>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {['nextStep1', 'nextStep2', 'nextStep3', 'nextStep4'].map((key, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle className="w-4.5 h-4.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                    <span>{t(`dashboard.${key}`)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </AppBackofficeShell>
  )
}
