import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Shield,
  Loader2,
  CheckCircle2,
  History,
  Upload,
  Sparkles,
  Clock,
  Lightbulb,
  AlertTriangle,
} from 'lucide-react'
import { useAuditContext } from '../hooks/useAuditContext'
import api from '../utils/axiosConfig'

const TIP_KEYS = ['scanning.tips.0', 'scanning.tips.1', 'scanning.tips.2', 'scanning.tips.3', 'scanning.tips.4', 'scanning.tips.5', 'scanning.tips.6']

function smoothProgress(elapsedSeconds, serverStatus) {
  if (serverStatus === 'processing') {
    return Math.min(92, 12 + 80 * (1 - Math.exp(-elapsedSeconds / 45)))
  }
  return Math.min(35, 8 + 27 * (1 - Math.exp(-elapsedSeconds / 25)))
}

export default function ProcessingPage() {
  const { auditId } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { setAuditData, setCompanyInfo } = useAuditContext()
  const [serverStatus, setServerStatus] = useState(null)
  const [companyLabel, setCompanyLabel] = useState('')
  const [error, setError] = useState('')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [currentTip, setCurrentTip] = useState(0)
  const [pollMs, setPollMs] = useState(2500)
  const startRef = useRef(null)
  const idRef = useRef(null)
  const stoppedRef = useRef(false)

  const numericId = parseInt(auditId, 10)
  const validId = !Number.isNaN(numericId)

  useEffect(() => {
    stoppedRef.current = false
    setError('')
    setServerStatus(null)
  }, [auditId])

  const poll = useCallback(async () => {
    if (!validId || stoppedRef.current) return
    try {
      const res = await api.get(`/api/audits/${numericId}`)
      const a = res.data
      setServerStatus(a.status)
      setCompanyLabel(a.companyName || '')
      if (a.companyName) {
        setCompanyInfo({
          companyName: a.companyName,
          industry: a.industry || '',
          turnover: a.turnover ?? 0,
        })
      }

      if (a.status === 'completed') {
        stoppedRef.current = true
        const results = a.results && typeof a.results === 'object' ? a.results : {}
        if (!results.regulatoryExposureIndicator) {
          results.regulatoryExposureIndicator = {
            confidenceIndicator: 0.5,
            level: 'medium',
            summary: 'Response validation - using defaults',
          }
        }
        setAuditData({
          ...results,
          auditId: a.id,
          auditUuid: a.uuid,
        })
        navigate('/dashboard', { replace: true })
        return
      }
      if (a.status === 'failed') {
        stoppedRef.current = true
        setError(a.processingError || a.error || t('processing.genericFailure'))
        return
      }
    } catch (err) {
      if (err.response?.status === 404) {
        stoppedRef.current = true
        setError(t('processing.notFound'))
      } else {
        setError(err.response?.data?.error || err.message || t('processing.pollFailed'))
      }
    }
  }, [validId, numericId, setAuditData, setCompanyInfo, navigate, t])

  useEffect(() => {
    if (!validId) {
      setError(t('processing.invalidId'))
    }
  }, [validId, t])

  useEffect(() => {
    startRef.current = Date.now()
    const tmr = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startRef.current) / 1000))
    }, 1000)
    return () => clearInterval(tmr)
  }, [])

  useEffect(() => {
    const tipTimer = setInterval(() => {
      setCurrentTip((p) => (p + 1) % TIP_KEYS.length)
    }, 7000)
    return () => clearInterval(tipTimer)
  }, [])

  useEffect(() => {
    if (!validId || error) return

    poll()
    idRef.current = setInterval(poll, pollMs)
    return () => {
      if (idRef.current) clearInterval(idRef.current)
    }
  }, [validId, pollMs, poll, error])

  useEffect(() => {
    if (elapsedSeconds > 120 && pollMs < 5000) {
      setPollMs(5000)
    }
  }, [elapsedSeconds, pollMs])

  const progress = error ? 0 : Math.round(smoothProgress(elapsedSeconds, serverStatus))
  const isQueued = serverStatus === 'pending'
  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  if (!validId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card max-w-md w-full text-center p-8">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <p className="text-slate-700 mb-4">{t('processing.invalidId')}</p>
          <Link to="/upload" className="btn-primary inline-block">{t('processing.backUpload')}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 page-enter">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-2xl mb-4">
            <Shield className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">
            {t('processing.title')}
          </h1>
          <p className="text-lg text-slate-500">
            {companyLabel ? (
              <>
                {t('processing.forCompany')} <span className="font-semibold text-slate-800">{companyLabel}</span>
              </>
            ) : (
              t('processing.subtitle')
            )}
          </p>
        </div>

        <div className="card mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-violet-100 rounded-xl">
              <Sparkles className="w-5 h-5 text-violet-600" />
            </div>
            <div className="text-left">
              <p className="font-semibold text-slate-900">{t('processing.backgroundTitle')}</p>
              <p className="text-sm text-slate-500">{t('processing.backgroundDesc')}</p>
            </div>
          </div>

          {!error && (
            <>
              <div className="flex flex-wrap items-center gap-3 mb-4 text-sm">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                  {isQueued ? (
                    <>
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      {t('processing.statusQueued')}
                    </>
                  ) : (
                    <>
                      <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                      {t('processing.statusRunning')}
                    </>
                  )}
                </span>
                <span className="text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {t('processing.elapsed', { time: formatTime(elapsedSeconds) })}
                </span>
              </div>

              <div className="relative w-full bg-slate-100 rounded-full h-2.5 overflow-hidden mb-2">
                <div
                  className="h-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-700 ease-out"
                  style={{ width: `${Math.min(progress, 100)}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">{t('processing.progressHint')}</p>
            </>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-800 px-4 py-4 text-sm">
              <p className="font-semibold mb-1 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {t('processing.failedTitle')}
              </p>
              <p className="mb-4">{error}</p>
              <div className="flex flex-wrap gap-2">
                <Link to="/upload" className="btn-primary text-sm py-2">{t('processing.tryAgain')}</Link>
                <Link to="/history" className="btn-secondary text-sm py-2">{t('processing.viewHistory')}</Link>
              </div>
            </div>
          )}

          {!error && (
            <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
              <Link
                to="/history"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors text-sm"
              >
                <History className="w-4 h-4" />
                {t('processing.leaveHistory')}
              </Link>
              <Link
                to="/upload"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors text-sm"
              >
                <Upload className="w-4 h-4" />
                {t('processing.newUpload')}
              </Link>
            </div>
          )}
        </div>

        {!error && (
          <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
            <div className="p-1.5 bg-blue-100 rounded-lg shrink-0 mt-0.5">
              <Lightbulb className="w-4 h-4 text-blue-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">{t('scanning.didYouKnow')}</p>
              <p className="text-sm text-blue-800 leading-relaxed" key={currentTip}>
                {t(TIP_KEYS[currentTip])}
              </p>
            </div>
          </div>
        )}

        {!error && serverStatus && (
          <p className="text-center text-xs text-slate-400 mt-6 flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            {t('processing.autoRedirect')}
          </p>
        )}
      </div>
    </div>
  )
}
