import { FileText, Copy } from 'lucide-react'
import { useState } from 'react'

export default function RemediationItem({ item, index }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="p-6 bg-slate-50 rounded-lg border border-slate-200 hover:border-emerald-300 transition-colors">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-8 h-8 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-semibold">
          {index}
        </div>
        <div className="flex-1 space-y-4">
          <div>
            <h4 className="font-semibold text-slate-900 mb-2">{item.issue}</h4>
            <p className="text-sm text-slate-600">{item.rationale}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-white rounded-lg border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <h5 className="text-sm font-medium text-red-700">Current Text</h5>
                <button
                  onClick={() => handleCopy(item.currentText)}
                  className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <p className="text-sm text-slate-700 italic bg-red-50 p-2 rounded">
                "{item.currentText}"
              </p>
            </div>

            <div className="p-4 bg-white rounded-lg border-2 border-emerald-200">
              <div className="flex items-center justify-between mb-2">
                <h5 className="text-sm font-medium text-emerald-700 flex items-center gap-1">
                  <FileText className="w-4 h-4" />
                  Suggested Text
                </h5>
                <button
                  onClick={() => handleCopy(item.suggestedText)}
                  className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <p className="text-sm text-slate-700 bg-emerald-50 p-2 rounded">
                "{item.suggestedText}"
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}



