import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, Loader2, Shield, Database, Newspaper, Calculator, Lightbulb, AlertTriangle } from 'lucide-react'
import { useAuditContext } from '../hooks/useAuditContext'
import api from '../utils/axiosConfig'
import AppBackofficeShell from '../components/AppBackofficeShell'

const STEP_KEYS = [
  { id: 1, labelKey: 'scanning.step1Label', detailKey: 'scanning.step1Detail', icon: Shield },
  { id: 2, labelKey: 'scanning.step2Label', detailKey: 'scanning.step2Detail', icon: Database },
  { id: 3, labelKey: 'scanning.step3Label', detailKey: 'scanning.step3Detail', icon: Newspaper },
  { id: 4, labelKey: 'scanning.step4Label', detailKey: 'scanning.step4Detail', icon: Calculator },
]

const TIP_KEYS = ['scanning.tips.0', 'scanning.tips.1', 'scanning.tips.2', 'scanning.tips.3', 'scanning.tips.4', 'scanning.tips.5', 'scanning.tips.6']

// Progress curve: reaches ~85% in ~70s, never stalls
function timeBasedProgress(elapsedSeconds) {
  return Math.min(90, 5 + 85 * (1 - Math.exp(-elapsedSeconds / 35)))
}

export default function ScanningPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { setAuditData, companyInfo, uploadData } = useAuditContext()
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [currentTip, setCurrentTip] = useState(0)
  const [isComplete, setIsComplete] = useState(false)
  const [startTime, setStartTime] = useState(null)

  const progressPercent = isComplete ? 100 : Math.round(timeBasedProgress(elapsedSeconds))
  const currentStep = Math.min(STEP_KEYS.length - 1, Math.floor((progressPercent / 90) * STEP_KEYS.length))
  const completedSteps = Array.from({ length: currentStep }, (_, i) => i)
  const estimatedRemaining = Math.max(0, 60 - elapsedSeconds)

  // Format M:SS
  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  // Rotate tips
  useEffect(() => {
    const tipTimer = setInterval(() => {
      setCurrentTip(prev => (prev + 1) % TIP_KEYS.length)
    }, 6000)
    return () => clearInterval(tipTimer)
  }, [])

  // Elapsed time ticker
  useEffect(() => {
    if (!startTime || isComplete || error) return
    const timer = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000))
    }, 1000)
    return () => clearInterval(timer)
  }, [startTime, isComplete, error])

  // Sync status message with current step
  useEffect(() => {
    if (!isComplete && !error && elapsedSeconds > 0) {
      setStatusMessage(t(STEP_KEYS[currentStep].labelKey))
    }
  }, [currentStep, isComplete, error, elapsedSeconds, t])

  useEffect(() => {
    if (!uploadData) {
      navigate('/upload', { replace: true })
      return
    }
    let cancelled = false
    setStatusMessage(t('scanning.preparing'))
    setStartTime(Date.now())

    const performAudit = async () => {
      setStatusMessage(t('scanning.preparingWorkflow'))
      try {
        const apiPromise = api.post('/api/upload', uploadData)

        if (cancelled) return
        const response = await apiPromise

        if (cancelled) return
        if (response.data?.auditId) {
          setStatusMessage(t('scanning.complete'))
          setIsComplete(true)
          await new Promise(r => setTimeout(r, 400))
          if (cancelled) return
          navigate(`/dashboard?highlight=${response.data.auditId}`, { replace: true })
          return
        }
        if (response.data) {
          if (!response.data.regulatoryExposureIndicator) {
            response.data.regulatoryExposureIndicator = {
              confidenceIndicator: 0.5,
              level: 'medium',
              summary: 'Response validation - using defaults'
            }
          }
          setAuditData(response.data)
          setStatusMessage(t('scanning.complete'))
          setIsComplete(true)
          await new Promise(r => setTimeout(r, 700))
          if (cancelled) return
          const aid = response.data?.auditId
          navigate(aid != null ? `/dashboard/${aid}` : '/dashboard')
        } else {
          setError(t('scanning.noDataReceived'))
        }
      } catch (err) {
        if (cancelled) return
        const data = err.response?.data
        if (
          err.response?.status === 402 &&
          (data?.code === 'LIMIT_EXCEEDED' ||
            data?.code === 'DAILY_LIMIT_EXCEEDED' ||
            data?.code === 'HISTORY_LIMIT_EXCEEDED')
        ) {
          setError(
            data?.code === 'HISTORY_LIMIT_EXCEEDED' ? 'HISTORY_LIMIT_EXCEEDED' : 'LIMIT_EXCEEDED'
          )
          return
        }
        const isTimeout = err.code === 'ECONNABORTED' || err.message?.includes('timeout')
        const serverError = isTimeout
          ? (t('scanning.timeoutError') || 'L\'analisi richiede più tempo del previsto. Riprova con un PDF più piccolo o attendi e riprova.')
          : (data?.error || err?.message || (err?.toString && err.toString()) || '')
        setError(serverError || t('scanning.auditFailed'))
        console.error('Audit error:', err?.response?.status, data, err)
      }
    }

    performAudit()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t is stable, avoid re-running audit on language change
  }, [uploadData, navigate, setAuditData])

  return (
    <AppBackofficeShell className="flex flex-col items-center justify-center">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-2xl mb-4">
            <Shield className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">
            {t('scanning.title')}
          </h1>
          <p className="text-lg text-slate-500">
            {t('scanning.analyzingReport')} <span className="font-semibold text-slate-700">{companyInfo?.companyName || t('scanning.yourReport')}</span>
          </p>
        </div>

        {/* Steps Card */}
        <div className="card mb-6">
          <div className="space-y-3">
            {STEP_KEYS.map((step, index) => {
              const StepIcon = step.icon
              const isActive = currentStep === index && !error
              const isCompleted = completedSteps.includes(index)

              return (
                <div
                  key={step.id}
                  className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all duration-300 ${
                    isActive
                      ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                      : isCompleted
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-slate-100 bg-slate-50/50'
                  }`}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex-shrink-0">
                    {isCompleted ? (
                      <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      </div>
                    ) : isActive ? (
                      <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                        <Loader2 className="w-5 h-5 text-emerald-600 animate-spin" />
                      </div>
                    ) : (
                      <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
                        <StepIcon className="w-5 h-5 text-slate-400" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`font-medium text-sm ${isActive || isCompleted ? 'text-slate-900' : 'text-slate-400'}`}>
                      {t(step.labelKey)}
                    </p>
                    {(isActive || isCompleted) && (
                      <p className="text-xs text-slate-500 mt-0.5">{t(step.detailKey)}</p>
                    )}
                  </div>
                  {isCompleted && (
                    <span className="text-xs text-emerald-600 font-medium shrink-0">{t('scanning.done')}</span>
                  )}
                </div>
              )
            })}
          </div>

          {/* Progress Bar */}
          {!error && (
            <div className="mt-6 space-y-2">
              <div className="relative w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div className={`absolute inset-0 ${isComplete ? 'bg-emerald-500/20' : 'bg-emerald-500/10 animate-pulse'}`} />
                <div
                  className="relative h-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-700 ease-out"
                  style={{ width: `${Math.min(progressPercent, 100)}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  {isComplete ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  )}
                  {statusMessage}
                </span>
                <div className="flex items-center gap-4">
                  {!isComplete && (
                    <>
                      <span>{t('scanning.elapsed', { time: formatTime(elapsedSeconds) })}</span>
                      <span className="font-medium">
                        {estimatedRemaining > 5
                          ? t('scanning.estimatedRemaining', { count: estimatedRemaining })
                          : t('scanning.takingLonger')}
                      </span>
                    </>
                  )}
                  <span className="font-medium">
                    {isComplete
                      ? `${STEP_KEYS.length}/${STEP_KEYS.length}`
                      : t('scanning.step', { current: Math.min(currentStep + 1, STEP_KEYS.length), total: STEP_KEYS.length })}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-6 rounded-xl text-sm overflow-hidden">
              {error === 'LIMIT_EXCEEDED' || error === 'HISTORY_LIMIT_EXCEEDED' ? (
                <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold mb-1">
                        {error === 'HISTORY_LIMIT_EXCEEDED'
                          ? t('scanning.historyLimitReached')
                          : t('scanning.dailyLimitReached')}
                      </p>
                      <p className="text-amber-800 mb-4">
                        {error === 'HISTORY_LIMIT_EXCEEDED'
                          ? t('scanning.historyLimitMessage')
                          : t('scanning.dailyLimitMessage')}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to="/contact?plan=Pro"
                          className="inline-flex items-center gap-1.5 btn-primary text-sm py-2"
                        >
                          {t('scanning.contactToUpgrade')}
                        </Link>
                        <button
                          onClick={() => navigate('/upload')}
                          className="inline-flex items-center gap-1.5 btn-secondary text-sm py-2"
                        >
                          {t('scanning.backToUpload')}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3">
                  <p className="font-semibold mb-1">{t('scanning.analysisFailed')}</p>
                  <p>{error}</p>
                  <button
                    onClick={() => navigate('/upload')}
                    className="mt-3 btn-primary text-sm py-2"
                  >
                    {t('scanning.backToUpload')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tips Carousel */}
        {!error && (
          <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-4 flex items-start gap-3 transition-all duration-500">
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
      </div>
    </AppBackofficeShell>
  )
}
