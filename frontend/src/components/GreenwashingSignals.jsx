import { AlertTriangle } from 'lucide-react'
import { Disclaimer, Empty, LevelBadge, UnverifiedQuote } from './ui.jsx'

const CLAIM_TYPE = {
  vague_term: 'Vague term',
  unsubstantiated: 'Unsubstantiated claim (no LCA proof)',
  missing_context: 'Missing context',
}

export default function GreenwashingSignals({ greenwashing }) {
  const { riskSignalsDetected, vagueTerms, claims } = greenwashing
  return (
    <div className="space-y-5">
      <h3 className="section-title"><AlertTriangle className="w-5 h-5 text-amber-500" /> Greenwashing Risk Signals</h3>
      <p className={`text-sm font-medium ${riskSignalsDetected ? 'text-amber-700' : 'text-emerald-700'}`}>
        {riskSignalsDetected ? 'Potential greenwashing risk signals detected.' : 'No potential greenwashing risk signals identified.'}
      </p>

      <div>
        <div className="text-xs font-semibold uppercase text-slate-500 mb-2">Vague terms without substantiation</div>
        {vagueTerms.length ? (
          <div className="flex flex-wrap gap-2">
            {vagueTerms.map((t, i) => <span key={i} className="badge bg-amber-50 text-amber-800 border border-amber-200">“{t}”</span>)}
          </div>
        ) : <Empty>None identified.</Empty>}
      </div>

      <div>
        <div className="text-xs font-semibold uppercase text-slate-500 mb-2">Claims requiring review</div>
        {claims.length ? (
          <ul className="space-y-3">
            {claims.map((c, i) => (
              <li key={i} className="p-3 rounded-lg border border-slate-200">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <LevelBadge level={c.severity} />
                  <span className="badge bg-slate-100 text-slate-700">{CLAIM_TYPE[c.type]}</span>
                  {!c.verified && <UnverifiedQuote />}
                </div>
                <blockquote className="text-sm text-slate-800 border-l-4 border-amber-300 pl-3 italic mb-2">“{c.claim}”</blockquote>
                <p className="text-sm text-slate-600">{c.issue}</p>
              </li>
            ))}
          </ul>
        ) : <Empty>No specific claims flagged.</Empty>}
      </div>

      <Disclaimer>These are potential risk signals for human review, not a finding of greenwashing.</Disclaimer>
    </div>
  )
}
