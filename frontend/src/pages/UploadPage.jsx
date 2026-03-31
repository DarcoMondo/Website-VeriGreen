import { useState, useRef, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Upload, FileText, Building2, Briefcase, Euro, History, ChevronRight, Clock, Shield, Sparkles, AlertTriangle, CheckCircle, X, Globe, Loader2 } from 'lucide-react'
import { useAuditContext } from '../hooks/useAuditContext'
import { useToast } from '../components/Toast'
import SeoHead from '../components/SeoHead'
import AppBackofficeShell from '../components/AppBackofficeShell'
import api from '../utils/axiosConfig'

const INDUSTRY_KEYS = [
  'automotive', 'agricultureFood', 'bankingFinance', 'chemicals', 'constructionRealEstate',
  'consumerGoods', 'energyUtilities', 'fashionTextiles', 'healthcarePharma', 'insurance',
  'manufacturing', 'miningMetals', 'oilGas', 'retailEcommerce', 'technologySoftware',
  'telecommunications', 'transportationLogistics', 'travelHospitality', 'wasteManagement', 'other',
]
const INDUSTRY_API_VALUES = {
  automotive: 'Automotive',
  agricultureFood: 'Agriculture & Food',
  bankingFinance: 'Banking & Finance',
  chemicals: 'Chemicals',
  constructionRealEstate: 'Construction & Real Estate',
  consumerGoods: 'Consumer Goods',
  energyUtilities: 'Energy & Utilities',
  fashionTextiles: 'Fashion & Textiles',
  healthcarePharma: 'Healthcare & Pharma',
  insurance: 'Insurance',
  manufacturing: 'Manufacturing',
  miningMetals: 'Mining & Metals',
  oilGas: 'Oil & Gas',
  retailEcommerce: 'Retail & E-commerce',
  technologySoftware: 'Technology & Software',
  telecommunications: 'Telecommunications',
  transportationLogistics: 'Transportation & Logistics',
  travelHospitality: 'Travel & Hospitality',
  wasteManagement: 'Waste Management',
  other: 'Other',
}

export default function UploadPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { setCompanyInfo } = useAuditContext()
  const toast = useToast()
  const [companyName, setCompanyName] = useState('')
  const [industry, setIndustry] = useState('')
  const [turnover, setTurnover] = useState('')
  const [analysisLanguage, setAnalysisLanguage] = useState(() => (i18n.language?.startsWith('it') ? 'it' : 'en'))
  const [file, setFile] = useState(null)

  useEffect(() => {
    setAnalysisLanguage(i18n.language?.startsWith('it') ? 'it' : 'en')
  }, [i18n.language])
  const [dragActive, setDragActive] = useState(false)
  const [error, setError] = useState('')
  const [recentAudits, setRecentAudits] = useState([])
  const [loadingRecent, setLoadingRecent] = useState(true)
  const [limits, setLimits] = useState(null)
  const [showLimitModal, setShowLimitModal] = useState(false)
  /** DAILY_LIMIT_EXCEEDED | HISTORY_LIMIT_EXCEEDED | LIMIT_EXCEEDED (legacy) */
  const [limitModalCode, setLimitModalCode] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  /** null = idle; -1 = upload senza Content-Length totale; 0–99 = % invio; 100 = file inviato, in attesa risposta server */
  const [uploadProgress, setUploadProgress] = useState(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    api.get('/api/audits').then(res => {
      setRecentAudits((res.data.audits || []).slice(0, 3))
    }).catch(() => {}).finally(() => setLoadingRecent(false))
  }, [])

  useEffect(() => {
    api.get('/api/user/limits').then(res => {
      setLimits(res.data)
    }).catch(() => {})
  }, [])

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0]
      const maxSize = 100 * 1024 * 1024

      if (droppedFile.type !== 'application/pdf') {
        setError(t('upload.pdfOnly'))
        setFile(null)
        return
      }
      
      if (droppedFile.size > maxSize) {
        setError(t('upload.fileTooBig', { size: (droppedFile.size / 1024 / 1024).toFixed(2) }))
        setFile(null)
        return
      }
      
      setFile(droppedFile)
      setError('')
    }
  }

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      const maxSize = 100 * 1024 * 1024
      
      if (selectedFile.type !== 'application/pdf') {
        setError(t('upload.pdfOnly'))
        setFile(null)
        return
      }
      
      if (selectedFile.size > maxSize) {
        setError(t('upload.fileTooBig', { size: (selectedFile.size / 1024 / 1024).toFixed(2) }))
        setFile(null)
        return
      }
      
      setFile(selectedFile)
      setError('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!companyName || !industry || !file) {
      setError(t('upload.fillAll'))
      return
    }

    if (limits) {
      const cap = limits.documentLimit ?? 0
      const histCap = limits.historyLimit ?? cap
      const dailyFull = cap > 0 && limits.documentsUsedToday >= cap
      const histFull = histCap > 0 && (limits.documentsInHistory ?? 0) >= histCap
      if (dailyFull) {
        setLimitModalCode('DAILY_LIMIT_EXCEEDED')
        setShowLimitModal(true)
        return
      }
      if (histFull) {
        setLimitModalCode('HISTORY_LIMIT_EXCEEDED')
        setShowLimitModal(true)
        return
      }
    }

    setSubmitting(true)
    setUploadProgress(0)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('companyName', companyName)
      formData.append('industry', industry)
      formData.append('turnover', turnover || '0')
      formData.append('language', analysisLanguage)

      setCompanyInfo({ companyName, industry, turnover: parseFloat(turnover) || 0 })

      const res = await api.post('/api/upload', formData, {
        onUploadProgress: (ev) => {
          if (!ev.total || ev.total <= 0) {
            setUploadProgress((p) => (p === 0 ? -1 : p))
            return
          }
          const pct = Math.min(99, Math.floor((ev.loaded * 100) / ev.total))
          setUploadProgress(ev.loaded >= ev.total ? 100 : pct)
        },
      })

      if (res.data?.auditId) {
        toast.success(t('upload.queuedToast'))
        navigate(`/dashboard?highlight=${res.data.auditId}`)
        return
      }
    } catch (err) {
      const data = err.response?.data
      if (
        err.response?.status === 402 &&
        (data?.code === 'LIMIT_EXCEEDED' ||
          data?.code === 'DAILY_LIMIT_EXCEEDED' ||
          data?.code === 'HISTORY_LIMIT_EXCEEDED')
      ) {
        setLimitModalCode(
          data?.code === 'HISTORY_LIMIT_EXCEEDED'
            ? 'HISTORY_LIMIT_EXCEEDED'
            : 'DAILY_LIMIT_EXCEEDED'
        )
        setShowLimitModal(true)
      } else {
        setError(data?.error || err.message || t('upload.prepareFailed'))
      }
    } finally {
      setSubmitting(false)
      setUploadProgress(null)
    }
  }

  const submitButtonLabel = () => {
    if (!submitting) return t('upload.submit')
    if (uploadProgress === 100) return t('upload.finalizing')
    if (uploadProgress === -1) return t('upload.sendingPdf')
    if (uploadProgress !== null && uploadProgress > 0) {
      return t('upload.sendingPdfProgress', { pct: uploadProgress })
    }
    return t('upload.sendingPdf')
  }

  const progressBarWidth = () => {
    if (uploadProgress === null) return 0
    if (uploadProgress === -1) return 33
    if (uploadProgress === 100) return 100
    return Math.max(5, uploadProgress)
  }

  const isFormComplete = companyName && industry && file

  return (
    <>
      <SeoHead
        path="/upload"
        title={t('seo.upload.title')}
        description={t('seo.upload.description')}
        keywords={t('seo.upload.keywords')}
      />
      <AppBackofficeShell>
      <div className="max-w-6xl mx-auto">
        {/* Welcome Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-emerald-100 rounded-xl">
              <Shield className="w-7 h-7 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
                {t('upload.title')}
              </h1>
              <p className="text-slate-500 mt-0.5">
                {t('upload.subtitle')}
              </p>
              {limits && (
                <div className="text-sm text-slate-500 mt-2 space-y-0.5">
                  <p>
                    <span className="font-medium text-slate-700">{t('upload.dailyUploads')}:</span>{' '}
                    {limits.documentsUsedToday}/{limits.documentLimit}
                  </p>
                  <p>
                    <span className="font-medium text-slate-700">{t('upload.historyStorage')}:</span>{' '}
                    {limits.documentsInHistory ?? 0}/{limits.historyLimit ?? limits.documentLimit}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form — 2/3 width */}
          <div className="lg:col-span-2">
            <div className="card">
              <h2 className="text-xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                {t('upload.configTitle')}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Company Name */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      {t('upload.companyName')} <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="input-field pl-10"
                        placeholder={t('upload.companyPlaceholder')}
                        required
                      />
                    </div>
                  </div>

                  {/* Industry Dropdown */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      {t('upload.industry')} <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                      <select
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        className="input-field pl-10 appearance-none cursor-pointer"
                        required
                      >
                        <option value="" disabled>{t('upload.selectIndustry')}</option>
                        {INDUSTRY_KEYS.map(key => (
                          <option key={key} value={INDUSTRY_API_VALUES[key]}>{t(`industries.${key}`)}</option>
                        ))}
                      </select>
                      <ChevronRight className="absolute right-3 top-1/2 transform -translate-y-1/2 rotate-90 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Turnover */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {t('upload.annualTurnover')}
                  </label>
                  <div className="relative">
                    <Euro className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                    <input
                      type="number"
                      value={turnover}
                      onChange={(e) => setTurnover(e.target.value)}
                      className="input-field pl-10"
                      placeholder="0"
                      min="0"
                      step="1000"
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {t('upload.turnoverHelp')}
                  </p>
                </div>

                {/* Analysis language */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {t('upload.analysisLanguage')}
                  </label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                    <select
                      value={analysisLanguage}
                      onChange={(e) => setAnalysisLanguage(e.target.value)}
                      className="input-field pl-10 appearance-none cursor-pointer"
                    >
                      <option value="en">{t('upload.english')}</option>
                      <option value="it">{t('upload.italian')}</option>
                    </select>
                    <ChevronRight className="absolute right-3 top-1/2 transform -translate-y-1/2 rotate-90 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {t('upload.analysisLanguageHelp')}
                  </p>
                </div>

                {/* File Upload */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {t('upload.reportLabel')} <span className="text-red-400">*</span>
                  </label>
                  <div
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${
                      dragActive
                        ? 'border-emerald-500 bg-emerald-50 scale-[1.01]'
                        : file
                        ? 'border-emerald-400 bg-emerald-50/50'
                        : 'border-slate-300 hover:border-emerald-400 hover:bg-emerald-50/30'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    {file ? (
                      <div className="space-y-2">
                        <div className="inline-flex items-center justify-center w-14 h-14 bg-emerald-100 rounded-xl">
                          <FileText className="w-7 h-7 text-emerald-600" />
                        </div>
                        <p className="text-slate-800 font-semibold">{file.name}</p>
                        <p className="text-sm text-slate-500">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setFile(null)
                            if (fileInputRef.current) fileInputRef.current.value = ''
                          }}
                          className="text-sm text-red-600 hover:text-red-700 font-medium hover:underline"
                        >
                          Remove file
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="inline-flex items-center justify-center w-14 h-14 bg-slate-100 rounded-xl">
                          <Upload className="w-7 h-7 text-slate-400" />
                        </div>
                        <p className="text-slate-700 font-medium">
                          {t('upload.dragDrop')}
                        </p>
                        <p className="text-sm text-slate-500">
                          {t('upload.maxSize')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 text-sm">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {error}
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={!isFormComplete || submitting}
                  className={`w-full text-lg py-3.5 flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 ${
                    isFormComplete && !submitting
                      ? 'btn-primary'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {submitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Shield className="w-5 h-5" />
                  )}
                  {submitButtonLabel()}
                </button>

                {submitting && (
                  <div className="space-y-2">
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      {uploadProgress === -1 ? (
                        <div className="h-full w-[32%] max-w-[45%] rounded-full bg-emerald-400 animate-pulse" />
                      ) : (
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-[width] duration-200 ease-out"
                          style={{ width: `${progressBarWidth()}%` }}
                        />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 text-center leading-relaxed">
                      {t('upload.uploadWaitExplanation')}
                    </p>
                  </div>
                )}

                {/* Form progress indicator */}
                <div className="flex items-center justify-center gap-3 text-xs text-slate-400 pt-1">
                  <span className={`flex items-center gap-1 ${companyName ? 'text-emerald-600' : ''}`}>
                    {companyName ? <CheckCircle className="w-3.5 h-3.5" /> : <span className="w-3.5 h-3.5 rounded-full border border-slate-300 inline-block" />}
                    {t('upload.formCompany')}
                  </span>
                  <span className="text-slate-300">→</span>
                  <span className={`flex items-center gap-1 ${industry ? 'text-emerald-600' : ''}`}>
                    {industry ? <CheckCircle className="w-3.5 h-3.5" /> : <span className="w-3.5 h-3.5 rounded-full border border-slate-300 inline-block" />}
                    {t('upload.formIndustry')}
                  </span>
                  <span className="text-slate-300">→</span>
                  <span className={`flex items-center gap-1 ${file ? 'text-emerald-600' : ''}`}>
                    {file ? <CheckCircle className="w-3.5 h-3.5" /> : <span className="w-3.5 h-3.5 rounded-full border border-slate-300 inline-block" />}
                    {t('upload.formPdf')}
                  </span>
                  <span className="text-slate-300">→</span>
                  <span className="text-slate-400">{t('upload.formAudit')}</span>
                </div>
              </form>
            </div>
          </div>

          {/* Sidebar — 1/3 width */}
          <div className="space-y-5">
            {/* What happens next */}
            <div className="card">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">{t('upload.whatHappensNext')}</h3>
              <ol className="space-y-4">
                {[
                  { step: '1', titleKey: 'upload.step1Title', descKey: 'upload.step1Desc' },
                  { step: '2', titleKey: 'upload.step2Title', descKey: 'upload.step2Desc' },
                  { step: '3', titleKey: 'upload.step3Title', descKey: 'upload.step3Desc' },
                  { step: '4', titleKey: 'upload.step4Title', descKey: 'upload.step4Desc' },
                  { step: '5', titleKey: 'upload.step5Title', descKey: 'upload.step5Desc' },
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-xs font-bold">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{t(item.titleKey)}</p>
                      <p className="text-xs text-slate-500">{t(item.descKey)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Recent Audits */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">{t('upload.recentAudits')}</h3>
                <Link to="/dashboard" className="text-xs text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1">
                  <History className="w-3 h-3" />
                  {t('upload.viewAll')}
                </Link>
              </div>
              {loadingRecent ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="p-3 rounded-lg border border-slate-100">
                      <div className="skeleton h-4 w-28 mb-2" />
                      <div className="skeleton h-3 w-20" />
                    </div>
                  ))}
                </div>
              ) : recentAudits.length > 0 ? (
                <div className="space-y-2">
                  {recentAudits.map((audit) => {
                    const score = audit.confidenceScore !== null && audit.confidenceScore !== undefined
                      ? Math.round((1 - audit.confidenceScore) * 100)
                      : null
                    const riskColors = {
                      low: 'border-l-emerald-500',
                      medium: 'border-l-amber-500',
                      high: 'border-l-red-500',
                      pending: 'border-l-violet-400',
                    }
                    const st = audit.status || 'completed'
                    return (
                      <Link
                        key={audit.id}
                        to={st === 'pending' || st === 'processing' ? `/dashboard?highlight=${audit.id}` : '/dashboard'}
                        className={`block p-3 rounded-lg border border-slate-100 border-l-[3px] ${riskColors[audit.riskLevel] || riskColors.pending} hover:bg-slate-50 transition-colors group`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-slate-800 text-sm truncate">{audit.companyName}</p>
                          {(st === 'pending' || st === 'processing') && (
                            <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 shrink-0">
                              {st === 'pending' ? t('upload.badgeQueued') : t('upload.badgeRunning')}
                            </span>
                          )}
                          {st === 'completed' && score !== null && (
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${
                              score >= 70 ? 'bg-emerald-50 text-emerald-700'
                                : score >= 40 ? 'bg-amber-50 text-amber-700'
                                : 'bg-red-50 text-red-700'
                            }`}>
                              {score}/100
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                          <span>{audit.industry}</span>
                          <span>·</span>
                          <span className="flex items-center gap-0.5">
                            <Clock className="w-3 h-3" />
                            {new Date(audit.createdAt).toLocaleDateString(i18n.language?.startsWith('it') ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-6 text-slate-400">
                  <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">{t('upload.noAuditsYet')}</p>
                  <p className="text-xs">{t('upload.uploadFirstReport')}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Limit exceeded modal */}
        {showLimitModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-100 rounded-xl">
                    <AlertTriangle className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {limitModalCode === 'HISTORY_LIMIT_EXCEEDED'
                        ? t('limitModal.titleHistory')
                        : t('limitModal.titleDaily')}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowLimitModal(false)
                    setLimitModalCode(null)
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  aria-label={t('common.close')}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-slate-600 text-sm mb-6">
                {limitModalCode === 'HISTORY_LIMIT_EXCEEDED'
                  ? t('limitModal.messageHistory')
                  : t('limitModal.messageDaily')}
              </p>
              <div className="flex gap-3">
                <Link
                  to="/contact?plan=Pro"
                  className="flex-1 text-center py-3 rounded-xl font-semibold bg-emerald-500 text-white hover:bg-emerald-600 transition-colors"
                >
                  {t('limitModal.contact')}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setShowLimitModal(false)
                    setLimitModalCode(null)
                  }}
                  className="px-4 py-3 rounded-xl font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      </AppBackofficeShell>
    </>
  )
}
