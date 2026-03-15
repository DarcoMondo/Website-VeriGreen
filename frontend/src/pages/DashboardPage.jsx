import { useEffect, useState, useRef, useMemo } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Shield, AlertTriangle, CheckCircle, XCircle, ArrowRight, TrendingUp, Download as DownloadIcon, FileText, RefreshCw } from 'lucide-react'
import { useAuditContext } from '../hooks/useAuditContext'
import SanctionRiskGauge from '../components/SanctionRiskGauge'
import ESRSChecklist from '../components/ESRSChecklist'
import ESRSDetailedChecklist from '../components/ESRSDetailedChecklist'
import EvidenceLocker from '../components/EvidenceLocker'
import FineEstimator from '../components/FineEstimator'
import RemediationItem from '../components/RemediationItem'
import { saveAuditAsPdf } from '../utils/saveAuditPdf'

export default function DashboardPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { auditData, companyInfo, setAuditData, setUploadData, setCompanyInfo } = useAuditContext()
  const [riskLevel, setRiskLevel] = useState('medium')
  const [riskLocked, setRiskLocked] = useState(false)
  const [activeTab, setActiveTab] = useState('dashboard')
  const esrsChecklistRef = useRef(null)

  // Build safe data with defaults — BEFORE any hooks that use it
  const safeAuditData = useMemo(() => {
    if (!auditData) return null
    return {
      ...auditData,
      regulatoryExposureIndicator: auditData.regulatoryExposureIndicator || {
        confidenceIndicator: 0.5,
        level: 'medium',
        summary: 'Using default values'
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
  }, [auditData])

  // ALL hooks MUST be called before any return — React rule
  useEffect(() => {
    if (!auditData) {
      navigate('/')
      return
    }

    if (!riskLocked && safeAuditData?.regulatoryExposureIndicator) {
      setRiskLevel(safeAuditData.regulatoryExposureIndicator.level || 'medium')
      setRiskLocked(true)
    }

    if (location.pathname === '/remediation' || location.state?.tab === 'remediation') {
      setActiveTab('remediation')
    }
  }, [auditData, safeAuditData, navigate, location, riskLocked])

  // Early returns AFTER all hooks
  if (!auditData || !safeAuditData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-600 mb-4">Loading audit data...</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
          >
            Go to Upload Page
          </button>
        </div>
      </div>
    )
  }

  const getRiskColor = (level) => {
    switch (level) {
      case 'high':
        return 'text-red-600 bg-red-50 border-red-200'
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      case 'low':
        return 'text-emerald-600 bg-emerald-50 border-emerald-200'
      default:
        return 'text-slate-600 bg-slate-50 border-slate-200'
    }
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold text-slate-900 mb-2">
                {activeTab === 'dashboard' ? 'Preliminary Assessment' : 'Action Plan & Remediation'}
              </h1>
              <p className="text-lg text-slate-600">
                {activeTab === 'dashboard' 
                  ? `Pre-Audit Risk Screening for ${safeAuditData.companyName || companyInfo?.companyName || 'Company'}`
                  : 'AI-assisted suggestions for further review'
                }
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setAuditData(null)
                  setUploadData(null)
                  setCompanyInfo(null)
                  navigate('/')
                }}
                className="flex items-center gap-2 text-sm px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg font-medium transition-colors"
                title="Upload a new document to generate a new report"
              >
                <RefreshCw className="w-4 h-4" />
                New Report
              </button>
              <button
                onClick={async () => {
                  try {
                    if (esrsChecklistRef.current) {
                      esrsChecklistRef.current.expandAll()
                      await new Promise(resolve => setTimeout(resolve, 300))
                    }
                    
                    const companyName = safeAuditData.companyName || companyInfo?.companyName || 'audit'
                    const filename = `audit-report-${companyName.replace(/\s+/g, '-').toLowerCase()}`
                    await saveAuditAsPdf(filename, {
                      includeRemediation: true,
                      auditData: safeAuditData
                    })
                  } catch (error) {
                    console.error('Error saving PDF:', error)
                  }
                }}
                className="btn-secondary flex items-center gap-2 text-sm px-4 py-2"
              >
                <DownloadIcon className="w-4 h-4" />
                Download full report
              </button>
            </div>
          </div>
          
          {/* Tabs */}
          <div className="mt-6 flex gap-2 border-b border-slate-200">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-6 py-3 font-medium transition-colors border-b-2 ${
                activeTab === 'dashboard'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Shield className="w-4 h-4 inline-block mr-2" />
              Audit
            </button>
            <button
              onClick={() => setActiveTab('remediation')}
              className={`px-6 py-3 font-medium transition-colors border-b-2 ${
                activeTab === 'remediation'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-4 h-4 inline-block mr-2" />
              Remediation Plan
            </button>
          </div>
          
          {activeTab === 'dashboard' && (
            <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                <strong>Disclaimer:</strong> This analysis is generated for informational and pre-audit purposes only. 
                It does not constitute legal advice, certification, or a determination of regulatory compliance. 
                Final assessment must be performed by qualified professionals. This tool is an AI-assisted early-warning 
                and quality screening system, not a replacement for professional legal audit services.
              </p>
            </div>
          )}
        </div>

        {/* Dashboard Tab Content */}
        {activeTab === 'dashboard' && (
          <>
            {/* Regulatory Exposure Indicator - Top Bar */}
            <div className="card mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold text-slate-800 flex items-center gap-2">
              <Shield className="w-6 h-6 text-emerald-600" />
              Regulatory Exposure Indicator
            </h2>
            <div
              className={`px-4 py-2 rounded-lg border-2 font-semibold ${getRiskColor(riskLevel)}`}
            >
              {riskLevel.toUpperCase()} EXPOSURE
            </div>
          </div>
          <SanctionRiskGauge riskData={safeAuditData.regulatoryExposureIndicator} />
        </div>

        {/* Main Panel Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Fine Estimator */}
          <div className="card">
            <FineEstimator
              turnover={safeAuditData.turnover || companyInfo?.turnover || 0}
              riskData={safeAuditData.regulatoryExposureIndicator}
            />
          </div>

          {/* Greenwashing Risk Signals */}
          <div className="card">
            <h3 className="text-xl font-semibold text-slate-800 mb-4 flex items-center gap-2">
              {safeAuditData.greenwashing?.greenwashingRiskSignalsDetected ? (
                <AlertTriangle className="w-5 h-5 text-red-600" />
              ) : (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              )}
              Potential Greenwashing Risk Signals
            </h3>
            {safeAuditData.greenwashing?.greenwashingRiskSignalsDetected ? (
              <div className="space-y-3">
                <p className="text-red-700 font-medium">
                  ⚠️ Potential vague or unsubstantiated claims identified
                </p>
                {safeAuditData.greenwashing.vagueTerms?.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-slate-700 mb-2">Problematic Terms:</p>
                    <div className="flex flex-wrap gap-2">
                      {safeAuditData.greenwashing.vagueTerms.map((term, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm"
                        >
                          {term}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {safeAuditData.greenwashing.claims?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-slate-700 mb-2">Specific Claims:</p>
                    <div className="space-y-2">
                      {safeAuditData.greenwashing.claims.slice(0, 3).map((claim, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                          <p className="text-sm text-slate-800 font-medium">{claim.claim}</p>
                          <p className="text-xs text-slate-600 mt-1">{claim.issue}</p>
                          <span
                            className={`inline-block mt-2 px-2 py-1 rounded text-xs font-medium ${
                              claim.severity === 'high'
                                ? 'bg-red-100 text-red-800'
                                : claim.severity === 'medium'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {claim.severity} severity
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-emerald-700">
                ✓ No significant greenwashing risk signals identified in preliminary review
              </p>
            )}
          </div>
        </div>

        {/* ESRS Detailed Checklist */}
        <div className="card mb-6">
          <h3 className="text-xl font-semibold text-slate-800 mb-4">
            Comprehensive ESRS Compliance Checklist
          </h3>
          <p className="text-sm text-slate-600 mb-4">
            Detailed verification of all European Sustainability Reporting Standards (ESRS 1, ESRS 2, E1-E5, S1-S4, G1)
          </p>
          <ESRSDetailedChecklist ref={esrsChecklistRef} csrdGaps={safeAuditData.csrdGaps} />
        </div>

          {/* Evidence Locker */}
        <div className="card mb-6">
          <h3 className="text-xl font-semibold text-slate-800 mb-4">
            Contextual Information: Corporate Claims vs. External Context Signals
          </h3>
          <p className="text-sm text-slate-600 mb-4">
            External data (news, Wikipedia, benchmarks) is provided as contextual information and 
            reputational or consistency signals. This does not constitute factual proof or legal evidence.
          </p>
          <EvidenceLocker evidence={safeAuditData.evidenceLocker} />
        </div>
          </>
        )}

        {/* Remediation Tab Content */}
        {activeTab === 'remediation' && (
          <div>
            {/* Remediation Plan */}
            <div className="card mb-6">
              <div className="flex items-center justify-between mb-6 gap-4">
                <h2 className="text-2xl font-semibold text-slate-800 flex items-center gap-2">
                  <FileText className="w-6 h-6 text-emerald-600" />
                  Correction List
                </h2>
              </div>

              {safeAuditData.remediationPlan && safeAuditData.remediationPlan.length > 0 ? (
                <div className="space-y-4">
                  {safeAuditData.remediationPlan.map((item, index) => (
                    <RemediationItem key={index} item={item} index={index + 1} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
                  <p className="text-lg text-slate-700 font-medium">
                    No critical remediation items identified
                  </p>
                  <p className="text-slate-600 mt-2">
                    No critical areas requiring immediate review were identified in this preliminary assessment.
                  </p>
                </div>
              )}
            </div>

            {/* Summary */}
            <div className="card bg-gradient-to-r from-emerald-50 to-slate-50 border-emerald-200">
              <h3 className="text-xl font-semibold text-slate-800 mb-3">
                Next Steps
              </h3>
              <ul className="space-y-2 text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <span>Review each remediation item and implement suggested changes</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <span>Ensure all mandatory ESRS disclosures are included</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <span>Verify claims with Life Cycle Assessment (LCA) documentation</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <span>Re-run audit after implementing changes</span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
