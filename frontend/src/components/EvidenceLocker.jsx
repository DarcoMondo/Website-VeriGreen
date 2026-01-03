import { AlertTriangle, CheckCircle, HelpCircle, ExternalLink } from 'lucide-react'

export default function EvidenceLocker({ evidence }) {
  if (!evidence || evidence.length === 0) {
    return (
      <div className="text-center py-8 text-slate-600">
        <p>No contextual information comparisons available</p>
      </div>
    )
  }

  const getVerdictIcon = (verdict) => {
    const verdictUpper = verdict?.toUpperCase()
    if (verdictUpper === 'POTENTIAL_INCONSISTENCY' || verdictUpper?.includes('INCONSISTENCY')) {
      return <AlertTriangle className="w-5 h-5 text-red-600" />
    } else if (verdictUpper === 'CONSISTENT_WITH' || verdictUpper?.includes('CONSISTENT')) {
      return <CheckCircle className="w-5 h-5 text-emerald-600" />
    } else {
      return <HelpCircle className="w-5 h-5 text-yellow-600" />
    }
  }

  const getVerdictColor = (verdict) => {
    const verdictUpper = verdict?.toUpperCase()
    if (verdictUpper === 'POTENTIAL_INCONSISTENCY' || verdictUpper?.includes('INCONSISTENCY')) {
      return 'border-red-200 bg-red-50'
    } else if (verdictUpper === 'CONSISTENT_WITH' || verdictUpper?.includes('CONSISTENT')) {
      return 'border-emerald-200 bg-emerald-50'
    } else {
      return 'border-yellow-200 bg-yellow-50'
    }
  }

  const formatVerdictLabel = (verdict) => {
    const verdictUpper = verdict?.toUpperCase()
    if (verdictUpper === 'POTENTIAL_INCONSISTENCY' || verdictUpper?.includes('INCONSISTENCY')) {
      return 'POTENTIAL INCONSISTENCY'
    } else if (verdictUpper === 'CONSISTENT_WITH' || verdictUpper?.includes('CONSISTENT')) {
      return 'CONSISTENT WITH'
    } else {
      return 'REQUIRES FURTHER REVIEW'
    }
  }

  return (
    <div className="space-y-4">
      {evidence.map((item, index) => (
        <div
          key={index}
          className={`p-6 rounded-lg border-2 ${getVerdictColor(item.verdict)}`}
        >
          <div className="flex items-start gap-3 mb-4">
            {getVerdictIcon(item.verdict)}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    item.verdict?.toUpperCase() === 'POTENTIAL_INCONSISTENCY' || item.verdict?.toUpperCase()?.includes('INCONSISTENCY')
                      ? 'bg-red-100 text-red-800'
                      : item.verdict?.toUpperCase() === 'CONSISTENT_WITH' || item.verdict?.toUpperCase()?.includes('CONSISTENT')
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {formatVerdictLabel(item.verdict)}
                </span>
                <span className="text-xs text-slate-500">
                  Source: {item.source || 'Unknown'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-white rounded-lg border border-slate-200">
              <h5 className="font-semibold text-slate-800 mb-2 text-sm">
                Corporate Claim
              </h5>
              <p className="text-sm text-slate-700 italic">
                "{item.corporateClaim || 'N/A'}"
              </p>
            </div>
            <div className="p-4 bg-white rounded-lg border border-slate-200">
              <h5 className="font-semibold text-slate-800 mb-2 text-sm">
                External Context Signal
              </h5>
              <p className="text-sm text-slate-700 mb-2">
                {item.externalFact || 'No external context data available'}
              </p>
              {item.sourceUrl && (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                >
                  <ExternalLink className="w-3 h-3" />
                  View Source
                </a>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

