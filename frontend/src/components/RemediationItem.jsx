import { FileText, Copy, AlertTriangle, CheckCircle, ArrowRight } from 'lucide-react'
import { useState } from 'react'

export default function RemediationItem({ item, index }) {
  const [copied, setCopied] = useState({})

  const handleCopy = (text, key) => {
    if (!text) return
    navigator.clipboard.writeText(text)
    setCopied(prev => ({ ...prev, [key]: true }))
    setTimeout(() => setCopied(prev => ({ ...prev, [key]: false })), 2000)
  }

  // Support both field name formats from backend
  const issue = item.issue || item.title || 'Remediation Item'
  const rationale = item.rationale || item.description || ''
  const currentText = item.currentText || ''
  const suggestedText = item.suggestedText || ''
  const priority = item.priority || 'medium'
  const esrsStandard = item.esrsStandard || ''

  const getPriorityColor = (p) => {
    switch (p?.toLowerCase()) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'low':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200'
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200'
    }
  }

  return (
    <div className="p-6 bg-slate-50 rounded-lg border border-slate-200 hover:border-emerald-300 transition-colors">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-8 h-8 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-semibold text-sm">
          {index}
        </div>
        <div className="flex-1 space-y-4">
          {/* Header with issue title, priority badge and ESRS standard */}
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <h4 className="font-semibold text-slate-900">{issue}</h4>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${getPriorityColor(priority)}`}>
                {priority.toUpperCase()}
              </span>
              {esrsStandard && (
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                  {esrsStandard}
                </span>
              )}
            </div>
            {rationale && (
              <p className="text-sm text-slate-600">{rationale}</p>
            )}
          </div>

          {/* Current Text vs Suggested Text - only show if we have at least one */}
          {(currentText || suggestedText) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Current Text */}
              <div className="p-4 bg-white rounded-lg border border-red-200">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-sm font-medium text-red-700 flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4" />
                    Current Text
                  </h5>
                  {currentText && (
                    <button
                      onClick={() => handleCopy(currentText, 'current')}
                      className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      {copied.current ? 'Copied!' : 'Copy'}
                    </button>
                  )}
                </div>
                <p className="text-sm text-slate-700 italic bg-red-50 p-3 rounded">
                  {currentText ? `"${currentText}"` : 'No specific text found — this section is missing from the report.'}
                </p>
              </div>

              {/* Suggested Text */}
              <div className="p-4 bg-white rounded-lg border-2 border-emerald-200">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-sm font-medium text-emerald-700 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" />
                    Suggested Text
                  </h5>
                  {suggestedText && (
                    <button
                      onClick={() => handleCopy(suggestedText, 'suggested')}
                      className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      {copied.suggested ? 'Copied!' : 'Copy'}
                    </button>
                  )}
                </div>
                <p className="text-sm text-slate-700 bg-emerald-50 p-3 rounded">
                  {suggestedText ? `"${suggestedText}"` : 'No suggested text available.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
