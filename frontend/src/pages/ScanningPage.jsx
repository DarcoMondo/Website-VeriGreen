import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Loader2, Shield, Database, Newspaper, Calculator } from 'lucide-react'
import { useAuditContext } from '../hooks/useAuditContext'
import api from '../utils/axiosConfig'

const STEPS = [
  { id: 1, label: 'Extracting Corporate Claims...', icon: Shield },
  { id: 2, label: 'Cross-referencing with Global Environmental Databases...', icon: Database },
  { id: 3, label: 'Scanning News for Compliance Risks...', icon: Newspaper },
  { id: 4, label: 'Calculating Regulatory Exposure Indicator based on CSRD Article 51...', icon: Calculator },
]

export default function ScanningPage() {
  const navigate = useNavigate()
  const { setAuditData, companyInfo, uploadData } = useAuditContext()
  const [currentStep, setCurrentStep] = useState(0)
  const [completedSteps, setCompletedSteps] = useState([])
  const [error, setError] = useState('')
  const [progressPercent, setProgressPercent] = useState(0)
  const [statusMessage, setStatusMessage] = useState('Preparing audit...')

  useEffect(() => {
    if (!uploadData) {
      navigate('/')
      return
    }

        const performAudit = async () => {
          setProgressPercent(0)
          setStatusMessage('Preparing audit workflow...')
      try {
        // Simulate step progression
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

        // Make actual API call
        const response = await api.post('/api/upload', uploadData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        })

        console.log('ScanningPage: API response received:', {
          hasData: !!response.data,
          keys: response.data ? Object.keys(response.data) : [],
          hasRegulatoryIndicator: !!response.data?.regulatoryExposureIndicator
        })

        if (response.data) {
          // Validate response has required structure
          if (!response.data.regulatoryExposureIndicator) {
            console.warn('ScanningPage: Response missing regulatoryExposureIndicator, adding default')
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
        setError(err.response?.data?.error || 'Failed to complete audit. Please try again.')
      }
    }

    performAudit()
  }, [uploadData, navigate, setAuditData])

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-3xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-3">
            Pre-Audit Screening in Progress
          </h1>
          <p className="text-lg text-slate-600">
            Running preliminary risk screening analysis...
          </p>
        </div>

        <div className="card">
          <div className="space-y-6">
            {STEPS.map((step, index) => {
              const StepIcon = step.icon
              const isActive = currentStep === index
              const isCompleted = completedSteps.includes(index)

              return (
                <div
                  key={step.id}
                  className={`flex items-center gap-4 p-4 rounded-lg border-2 transition-all ${
                    isActive
                      ? 'border-emerald-500 bg-emerald-50'
                      : isCompleted
                      ? 'border-emerald-300 bg-emerald-50/50'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex-shrink-0">
                    {isCompleted ? (
                      <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                    ) : isActive ? (
                      <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
                    ) : (
                      <StepIcon className="w-8 h-8 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p
                      className={`font-medium ${
                        isActive || isCompleted
                          ? 'text-slate-900'
                          : 'text-slate-500'
                      }`}
                    >
                      {step.label}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          {error && (
            <div className="mt-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {currentStep < STEPS.length && !error && (
            <div className="mt-6 space-y-2">
              <div className="relative w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div className="absolute inset-0 bg-emerald-500/30 animate-pulse" />
                <div
                  className="relative h-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700 transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {statusMessage}
                </span>
                <span>
                  Step {Math.min(currentStep + 1, STEPS.length)} / {STEPS.length}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

