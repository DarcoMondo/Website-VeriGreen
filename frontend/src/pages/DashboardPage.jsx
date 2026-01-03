import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shield, AlertTriangle, CheckCircle, XCircle, ArrowRight, TrendingUp, Download as DownloadIcon } from 'lucide-react'
import { useAuditContext } from '../hooks/useAuditContext'
import SanctionRiskGauge from '../components/SanctionRiskGauge'
import ESRSChecklist from '../components/ESRSChecklist'
import ESRSDetailedChecklist from '../components/ESRSDetailedChecklist'
import EvidenceLocker from '../components/EvidenceLocker'
import FineEstimator from '../components/FineEstimator'
import { saveAuditAsPdf } from '../utils/saveAuditPdf'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { auditData, companyInfo } = useAuditContext()
  const [riskLevel, setRiskLevel] = useState('medium')
  const [riskLocked, setRiskLocked] = useState(false)

  useEffect(() => {
    if (!riskLocked && auditData?.sanctionRisk) {
      setRiskLevel(auditData.sanctionRisk.level || 'medium')
      setRiskLocked(true)
    }
  }, [auditData, riskLocked])

  useEffect(() => {
    if (!auditData) {
      navigate('/')
      return
    }
    setRiskLevel(auditData.sanctionRisk?.level || 'medium')
  }, [auditData, navigate])

  if (!auditData) {
    return null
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
                Executive Summary Dashboard
              </h1>
              <p className="text-lg text-slate-600">
                Compliance Shield Verdict for {auditData.companyName || companyInfo?.companyName}
              </p>
            </div>
            <button
              onClick={async () => {
                try {
                  const companyName = auditData.companyName || companyInfo?.companyName || 'audit'
                  const filename = `audit-report-${companyName.replace(/\s+/g, '-').toLowerCase()}`
                  await saveAuditAsPdf(filename, {
                    includeRemediation: true,
                    auditData: auditData
                  })
                } catch (error) {
                  console.error('Error saving PDF:', error)
                }
              }}
              className="btn-secondary flex items-center gap-2 text-sm px-4 py-2"
            >
              <DownloadIcon className="w-4 h-4" />
              Save audit
            </button>
          </div>
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-sm text-amber-800">
              <strong>Disclaimer:</strong> This analysis provides a preliminary compliance assessment and does not constitute legal advice. 
              Results should be validated by certified CSRD experts. This tool is designed to assist with pre-compliance screening, 
              not to replace professional legal audit services.
            </p>
          </div>
        </div>

        {/* Sanction Risk Gauge - Top Bar */}
        <div className="card mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold text-slate-800 flex items-center gap-2">
              <Shield className="w-6 h-6 text-emerald-600" />
              Sanction Risk Assessment
            </h2>
            <div
              className={`px-4 py-2 rounded-lg border-2 font-semibold ${getRiskColor(riskLevel)}`}
            >
              {riskLevel.toUpperCase()} RISK
            </div>
          </div>
          <SanctionRiskGauge riskData={auditData.sanctionRisk} />
        </div>

        {/* Main Panel Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Fine Estimator */}
          <div className="card">
            <FineEstimator
              turnover={auditData.turnover || companyInfo?.turnover || 0}
              riskData={auditData.sanctionRisk}
            />
          </div>

          {/* Greenwashing Detection */}
          <div className="card">
            <h3 className="text-xl font-semibold text-slate-800 mb-4 flex items-center gap-2">
              {auditData.greenwashing?.detected ? (
                <AlertTriangle className="w-5 h-5 text-red-600" />
              ) : (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              )}
              Greenwashing Detection
            </h3>
            {auditData.greenwashing?.detected ? (
              <div className="space-y-3">
                <p className="text-red-700 font-medium">
                  ⚠️ Vague or unsubstantiated claims detected
                </p>
                {auditData.greenwashing.vagueTerms?.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-slate-700 mb-2">Problematic Terms:</p>
                    <div className="flex flex-wrap gap-2">
                      {auditData.greenwashing.vagueTerms.map((term, idx) => (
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
                {auditData.greenwashing.claims?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-slate-700 mb-2">Specific Claims:</p>
                    <div className="space-y-2">
                      {auditData.greenwashing.claims.slice(0, 3).map((claim, idx) => (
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
                ✓ No significant greenwashing indicators detected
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
          <ESRSDetailedChecklist csrdGaps={auditData.csrdGaps} />
        </div>

        {/* Evidence Locker */}
        <div className="card mb-6">
          <h3 className="text-xl font-semibold text-slate-800 mb-4">
            Evidence Locker: Corporate Claims vs. External Facts
          </h3>
          <EvidenceLocker evidence={auditData.evidenceLocker} />
        </div>

        {/* Action Button */}
        <div className="flex flex-wrap justify-between gap-3">
          <button
            onClick={() => navigate('/remediation')}
            className="btn-primary flex items-center gap-2 text-lg px-8 py-3"
          >
            View Remediation Plan
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  )
}

