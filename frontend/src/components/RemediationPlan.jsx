import { Wrench } from 'lucide-react'
import { Disclaimer, Empty, LevelBadge, UnverifiedQuote } from './ui.jsx'

export default function RemediationPlan({ plan }) {
  return (
    <div className="space-y-4">
      <h3 className="section-title"><Wrench className="w-5 h-5 text-emerald-600" /> Remediation Plan</h3>
      {plan.length ? plan.map((r, i) => (
        <div key={i} className="border border-slate-200 rounded-lg p-4">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="font-semibold text-slate-900">{i + 1}. {r.issue}</span>
            <LevelBadge level={r.priority} />
            {r.esrsStandard && <span className="badge bg-slate-100 text-slate-600">ESRS {String(r.esrsStandard).replace(/^ESRS\s*/i, '')}</span>}
          </div>
          <div className="grid md:grid-cols-2 gap-3 text-sm mb-3">
            <div className="p-3 rounded-lg bg-red-50 border border-red-100">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-red-700 mb-1">
                Current text {r.currentText && !r.verified && <UnverifiedQuote />}
              </div>
              <p className="text-slate-800">{r.currentText || <span className="italic text-slate-500">No direct quote</span>}</p>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100">
              <div className="text-xs font-semibold uppercase text-emerald-700 mb-1">Suggested text</div>
              <p className="text-slate-800">{r.suggestedText}</p>
            </div>
          </div>
          {r.rationale && <p className="text-sm text-slate-600"><span className="font-medium text-slate-700">Why: </span>{r.rationale}</p>}
        </div>
      )) : <Empty>No remediation suggestions were generated.</Empty>}
      <Disclaimer>AI-assisted recommendations for further review, not definitive corrections. Review them with your own legal counsel.</Disclaimer>
    </div>
  )
}
