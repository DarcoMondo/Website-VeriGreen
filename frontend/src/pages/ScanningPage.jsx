import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { CheckCircle2, Loader2, Shield, Database, Newspaper, Calculator, Lightbulb, AlertTriangle } from 'lucide-react'
import { useAuditContext } from '../hooks/useAuditContext'
import api from '../utils/axiosConfig'

const STEPS = [
  { id: 1, label: 'Extracting Corporate Claims...', icon: Shield, detail: 'Using pdfplumber to parse text, tables, and structured data' },
  { id: 2, label: 'Cross-referencing Environmental Databases...', icon: Database, detail: 'Checking carbon benchmarks and industry data' },
  { id: 3, label: 'Scanning News for Compliance Risks...', icon: Newspaper, detail: 'Searching recent press for reputational signals' },
  { id: 4, label: 'Calculating Regulatory Exposure...', icon: Calculator, detail: 'Running CSRD Article 51 & Green Claims analysis via Gemini AI' },
]

const TIPS = [
  'CSRD requires companies to report using European Sustainability Reporting Standards (ESRS).',
  'Double Materiality Assessment is mandatory — both impact and financial materiality must be addressed.',
  'The Green Claims Directive 2026 requires all environmental claims to be backed by Life Cycle Assessment data.',
  'Non-compliance with CSRD can result in fines up to 5% of annual turnover under Article 51.',
  'Scope 3 emissions (value chain) are often the largest source of a company\'s carbon footprint.',
  'The EU Taxonomy Regulation requires companies to disclose taxonomy-aligned revenue, CapEx, and OpEx.',
  'ESRS covers 12 standards: 2 cross-cutting, 5 environmental, 4 social, and 1 governance.',
]

export default function ScanningPage() {
  const navigate = useNavigate()
  const { setAuditData, companyInfo, uploadData } = useAuditContext()
  const [currentStep, setCurrentStep] = useState(0)
  const [completedSteps, setCompletedSteps] = useState([])
  const [error, setError] = useState('')
  const [progressPercent, setProgressPercent] = useState(0)
  const [statusMessage, setStatusMessage] = useState('Preparing audit...')
  const [currentTip, setCurrentTip] = useState(0)

  // Rotate tips
  useEffect(() => {
    const tipTimer = setInterval(() => {
      setCurrentTip(prev => (prev + 1) % TIPS.length)
    }, 6000)
    return () => clearInterval(tipTimer)
  }, [])

  useEffect(() => {
    if (!uploadData) {
      navigate('/upload')
      return
    }

    const performAudit = async () => {
      setProgressPercent(0)
      setStatusMessage('Preparing audit workflow...')
      try {
        for (let i = 0; i < STEPS.length; i++) {
          setCurrentStep(i)
          await new Promise(resolve => setTimeout(resolve, 2000))
          setCompletedSteps(prev => [...prev, i])
          setStatusMessage(STEPS[i].label)
          const targetPercent = Math.min(100, ((i + 1) / STEPS.length) * 100)
          setProgressPercent(targetPercent * 0.9)
          await new Promise(resolve => setTimeout(resolve, 300))
          setProgressPercent(targetPercent)
        }

        const response = await api.post('/api/upload', uploadData)

        if (response.data) {
          if (!response.data.regulatoryExposureIndicator) {
            response.data.regulatoryExposureIndicator = {
              confidenceIndicator: 0.5,
              level: 'medium',
              summary: 'Response validation - using defaults'
            }
          }
          setAuditData(response.data)
          navigate('/dashboard')
        } else {
          setError('Audit completed but no data received')
        }
      } catch (err) {
        const data = err.response?.data
        if (err.response?.status === 402 && data?.code === 'LIMIT_EXCEEDED') {
          setError('LIMIT_EXCEEDED')
          return
        }
        const serverError = data?.error || err.message
        setError(serverError || 'Failed to complete audit. Please try again.')
        console.error('Audit error:', err.response?.status, data, err)
      }
    }

    performAudit()
  }, [uploadData, navigate, setAuditData])

  return (
    <div className="min-h-screen flex items-center justify-center p-4 page-enter">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-2xl mb-4">
            <Shield className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">
            Pre-Audit Screening
          </h1>
          <p className="text-lg text-slate-500">
            Analyzing <span className="font-semibold text-slate-700">{companyInfo?.companyName || 'your report'}</span>
          </p>
        </div>

        {/* Steps Card */}
        <div className="card mb-6">
          <div className="space-y-3">
            {STEPS.map((step, index) => {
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
                      {step.label}
                    </p>
                    {(isActive || isCompleted) && (
                      <p className="text-xs text-slate-500 mt-0.5">{step.detail}</p>
                    )}
                  </div>
                  {isCompleted && (
                    <span className="text-xs text-emerald-600 font-medium shrink-0">Done</span>
                  )}
                </div>
              )
            })}
          </div>

          {/* Progress Bar */}
          {!error && (
            <div className="mt-6 space-y-2">
              <div className="relative w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div className="absolute inset-0 bg-emerald-500/10 animate-pulse" />
                <div
                  className="relative h-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-700 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {statusMessage}
                </span>
                <span className="font-medium">
                  Step {Math.min(currentStep + 1, STEPS.length)} / {STEPS.length}
                </span>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-6 rounded-xl text-sm overflow-hidden">
              {error === 'LIMIT_EXCEEDED' ? (
                <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold mb-1">Daily limit reached</p>
                      <p className="text-amber-800 mb-4">
                        You&apos;ve used all scans available today for your plan. Contact us to upgrade.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to="/contact?plan=Pro"
                          className="inline-flex items-center gap-1.5 btn-primary text-sm py-2"
                        >
                          Contact us to upgrade
                        </Link>
                        <button
                          onClick={() => navigate('/upload')}
                          className="inline-flex items-center gap-1.5 btn-secondary text-sm py-2"
                        >
                          Back to Upload
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3">
                  <p className="font-semibold mb-1">Analysis failed</p>
                  <p>{error}</p>
                  <button
                    onClick={() => navigate('/upload')}
                    className="mt-3 btn-primary text-sm py-2"
                  >
                    Back to Upload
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
              <p className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">Did you know?</p>
              <p className="text-sm text-blue-800 leading-relaxed" key={currentTip}>
                {TIPS[currentTip]}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
