import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, ArrowLeft, CheckCircle, Download as DownloadIcon } from 'lucide-react'
import { useAuditContext } from '../hooks/useAuditContext'
import RemediationItem from '../components/RemediationItem'

export default function RemediationPage() {
  const navigate = useNavigate()
  const { auditData, companyInfo } = useAuditContext()

  useEffect(() => {
    if (!auditData) {
      navigate('/')
    }
  }, [auditData, navigate])

  if (!auditData) {
    return null
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          <h1 className="text-4xl font-bold text-slate-900 mb-2">
            Action Plan & Remediation
          </h1>
          <p className="text-lg text-slate-600">
            AI-generated corrections to avoid legal penalties
          </p>
        </div>

        {/* Remediation Plan */}
        <div className="card mb-6">
          <div className="flex items-center justify-between mb-6 gap-4">
            <h2 className="text-2xl font-semibold text-slate-800 flex items-center gap-2">
              <FileText className="w-6 h-6 text-emerald-600" />
              Correction List
            </h2>
            <button
              onClick={() => window.print()}
              className="btn-secondary flex items-center gap-2 text-sm px-4 py-2"
            >
              <DownloadIcon className="w-4 h-4" />
              Stampa audit
            </button>
          </div>

          {auditData.remediationPlan && auditData.remediationPlan.length > 0 ? (
            <div className="space-y-4">
              {auditData.remediationPlan.map((item, index) => (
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
                Your sustainability report appears to be compliant with current regulations.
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
    </div>
  )
}

