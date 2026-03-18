import { useEffect, useState, useRef, useMemo } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { Shield, AlertTriangle, CheckCircle, XCircle, ArrowRight, TrendingUp, Download as DownloadIcon, FileText, RefreshCw, Trash2, ChevronRight, Building2, Calendar, BarChart3, Zap } from 'lucide-react'
import { useAuditContext } from '../hooks/useAuditContext'
import { useToast } from '../components/Toast'
import SanctionRiskGauge from '../components/SanctionRiskGauge'
import ESRSChecklist from '../components/ESRSChecklist'
import ESRSDetailedChecklist from '../components/ESRSDetailedChecklist'
import EvidenceLocker from '../components/EvidenceLocker'
import FineEstimator from '../components/FineEstimator'
import RemediationItem from '../components/RemediationItem'
import { saveAuditAsPdf } from '../utils/saveAuditPdf'
import api from '../utils/axiosConfig'

export default function DashboardPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const { auditData, companyInfo, setAuditData, setUploadData, setCompanyInfo } = useAuditContext()
  const [riskLevel, setRiskLevel] = useState('medium')
  const [riskLocked, setRiskLocked] = useState(false)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [deleting, setDeleting] = useState(false)
  const esrsChecklistRef = useRef(null)

  // Build safe data with defaults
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

  useEffect(() => {
    if (!auditData) {
      navigate('/upload')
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

  if (!auditData || !safeAuditData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-600 mb-4">Loading audit data...</p>
          <button
            onClick={() => navigate('/upload')}
            className="btn-primary"
          >
            Go to Upload Page
          </button>
        </div>
      </div>
    )
  }

  const handleDelete = async () => {
    if (!auditData?.auditId) return
    if (!window.confirm('Are you sure you want to delete this audit? This cannot be undone.')) return
    setDeleting(true)
    try {
      await api.delete(`/api/audits/${auditData.auditId}`)
      toast.success('Audit deleted successfully')
      setAuditData(null)
      setUploadData(null)
      setCompanyInfo(null)
      navigate('/history')
    } catch (err) {
      toast.error('Failed to delete audit')
      console.error('Delete error:', err)
    } finally {
      setDeleting(false)
    }
  }

  const handleDownload = async () => {
    try {
      if (esrsChecklistRef.current) {
        esrsChecklistRef.current.expandAll()
        await new Promise(resolve => setTimeout(resolve, 300))
      }
      const companyName = safeAuditData.companyName || companyInfo?.companyName || 'audit'
      const filename = `audit-report-${companyName.replace(/\s+/g, '-').toLowerCase()}`
      await saveAuditAsPdf(filename, { includeRemediation: true, auditData: safeAuditData })
      toast.success('PDF downloaded successfully')
    } catch (error) {
      toast.error('Failed to download PDF')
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

  return (
    <div className="min-h-screen p-4 sm:p-6 page-enter">
      <div className="max-w-7xl mx-auto">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-sm text-slate-400 mb-6">
          <Link to="/upload" className="hover:text-emerald-600 transition-colors">Audits</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-slate-700 font-medium truncate">{companyName}</span>
        </nav>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className="p-2 bg-slate-100 rounded-lg">
              <Building2 className="w-5 h-5 text-slate-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 font-medium">Company</p>
              <p className="text-sm font-bold text-slate-900 truncate">{companyName}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              displayScore >= 70 ? 'bg-emerald-100' : displayScore >= 40 ? 'bg-amber-100' : 'bg-red-100'
            }`}>
              <BarChart3 className={`w-5 h-5 ${
                displayScore >= 70 ? 'text-emerald-600' : displayScore >= 40 ? 'text-amber-600' : 'text-red-600'
              }`} />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Compliance Score</p>
              <p className="text-sm font-bold text-slate-900">{displayScore}/100</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              riskLevel === 'low' ? 'bg-emerald-100' : riskLevel === 'medium' ? 'bg-amber-100' : 'bg-red-100'
            }`}>
              <Shield className={`w-5 h-5 ${
                riskLevel === 'low' ? 'text-emerald-600' : riskLevel === 'medium' ? 'text-amber-600' : 'text-red-600'
              }`} />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Risk Level</p>
              <p className="text-sm font-bold text-slate-900 capitalize">{riskLevel}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${remediationCount > 0 ? 'bg-amber-100' : 'bg-emerald-100'}`}>
              <Zap className={`w-5 h-5 ${remediationCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`} />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Remediations</p>
              <p className="text-sm font-bold text-slate-900">{remediationCount} item{remediationCount !== 1 ? 's' : ''}</p>
            </div>
          </div>
        </div>

        {/* Header & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {activeTab === 'dashboard' ? 'Preliminary Assessment' : 'Action Plan & Remediation'}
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
              New Report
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

        {/* Tabs */}
        <div className="flex gap-1 border-b border-slate-200 mb-6">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-all duration-200 border-b-2 rounded-t-lg ${
              activeTab === 'dashboard'
                ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Shield className="w-4 h-4" />
            Audit Overview
          </button>
          <button
            onClick={() => setActiveTab('remediation')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-all duration-200 border-b-2 rounded-t-lg ${
              activeTab === 'remediation'
                ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            Remediation
            {remediationCount > 0 && (
              <span className="ml-1 px-2 py-0.5 text-xs font-bold bg-amber-100 text-amber-700 rounded-full">
                {remediationCount}
              </span>
            )}
          </button>
        </div>

        {/* Disclaimer */}
        {activeTab === 'dashboard' && (
          <div className="mb-6 p-3.5 bg-amber-50 border border-amber-200 rounded-xl">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Disclaimer:</strong> This analysis is generated for informational and pre-audit purposes only. 
              It does not constitute legal advice, certification, or a determination of regulatory compliance. 
              Final assessment must be performed by qualified professionals.
            </p>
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
                  Regulatory Exposure Indicator
                </h2>
                <div className={`px-4 py-1.5 rounded-lg border-2 font-semibold text-sm ${getRiskColor(riskLevel)}`}>
                  {riskLevel.toUpperCase()} EXPOSURE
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
                  Potential Greenwashing Risk Signals
                </h3>
                {greenwashingDetected ? (
                  <div className="space-y-3">
                    <p className="text-red-700 font-medium text-sm">
                      ⚠️ Potential vague or unsubstantiated claims identified
                    </p>
                    {safeAuditData.greenwashing.vagueTerms?.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-slate-700 mb-2">Problematic Terms:</p>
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
                        <p className="text-sm font-medium text-slate-700 mb-2">Specific Claims:</p>
                        <div className="space-y-2">
                          {safeAuditData.greenwashing.claims.slice(0, 3).map((claim, idx) => (
                            <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                              <p className="text-sm text-slate-800 font-medium">{claim.claim}</p>
                              <p className="text-xs text-slate-600 mt-1">{claim.issue}</p>
                              <span className={`inline-block mt-2 px-2 py-0.5 rounded text-xs font-medium ${
                                claim.severity === 'high' ? 'bg-red-100 text-red-800'
                                  : claim.severity === 'medium' ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-slate-100 text-slate-800'
                              }`}>
                                {claim.severity} severity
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
                      No significant greenwashing risk signals identified in preliminary review
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* ESRS Detailed Checklist */}
            <div className="card">
              <h3 className="text-xl font-semibold text-slate-800 mb-1">
                ESRS Compliance Checklist
              </h3>
              <p className="text-sm text-slate-500 mb-4">
                Detailed verification of all European Sustainability Reporting Standards
              </p>
              <ESRSDetailedChecklist ref={esrsChecklistRef} csrdGaps={safeAuditData.csrdGaps} />
            </div>

            {/* Evidence Locker */}
            <div className="card">
              <h3 className="text-xl font-semibold text-slate-800 mb-1">
                External Context Signals
              </h3>
              <p className="text-sm text-slate-500 mb-4">
                Corporate claims cross-referenced with news, Wikipedia, and carbon benchmarks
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
                  Correction List
                </h2>
                {remediationCount > 0 && (
                  <span className="text-sm text-slate-500">
                    {remediationCount} item{remediationCount !== 1 ? 's' : ''} to review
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
                    No critical remediation items identified
                  </p>
                  <p className="text-slate-500 mt-2 text-sm">
                    No critical areas requiring immediate review were identified in this preliminary assessment.
                  </p>
                </div>
              )}
            </div>

            {/* Next Steps */}
            <div className="card bg-gradient-to-br from-emerald-50 to-slate-50 border-emerald-200">
              <h3 className="text-lg font-semibold text-slate-800 mb-3">Next Steps</h3>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {[
                  'Review each remediation item and implement suggested changes',
                  'Ensure all mandatory ESRS disclosures are included',
                  'Verify claims with Life Cycle Assessment (LCA) documentation',
                  'Re-run audit after implementing changes',
                ].map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle className="w-4.5 h-4.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
