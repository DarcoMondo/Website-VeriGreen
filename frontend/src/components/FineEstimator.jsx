import { Euro } from 'lucide-react'
import { Disclaimer } from './ui.jsx'

const LEVEL_WEIGHT = { high: 1, medium: 0.6, low: 0.25 }
const eur = (n) => new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)

// Theoretical maximum exposure under CSRD Article 51: 5% of annual turnover,
// scaled by risk level and model confidence. Purely illustrative.
export default function FineEstimator({ turnover, exposure }) {
  const maxFine = turnover * 0.05
  const weight = LEVEL_WEIGHT[exposure.level] ?? 0.6
  const illustrative = maxFine * weight * exposure.confidence

  const rows = [
    ['Annual turnover', eur(turnover)],
    ['Theoretical cap (5% of turnover)', eur(maxFine)],
    [`Risk level weight (${exposure.level})`, `× ${weight}`],
    ['Model confidence', `× ${exposure.confidence.toFixed(2)}`],
  ]

  return (
    <div>
      <h3 className="section-title"><Euro className="w-5 h-5 text-red-600" /> Fine Estimator</h3>
      <div className="p-5 rounded-lg bg-red-50 border border-red-200 text-center mb-4">
        <div className="text-3xl font-bold text-red-700">{eur(illustrative)}</div>
        <div className="text-xs text-red-600 mt-1">illustrative exposure indicator</div>
      </div>
      <dl className="space-y-1.5 text-sm mb-4">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between p-2 bg-slate-50 rounded">
            <dt className="text-slate-600">{k}</dt>
            <dd className="font-semibold text-slate-900 tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <Disclaimer>
        For pre-audit purposes only. Actual penalties are set by national transposition laws and
        enforcement authorities; this figure is not a prediction of any fine.
      </Disclaimer>
    </div>
  )
}
