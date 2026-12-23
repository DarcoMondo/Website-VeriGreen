import { Euro } from 'lucide-react'
import { Disclaimer, SectionTitle } from './ui.jsx'

const LEVEL_WEIGHT = { high: 1, medium: 0.6, low: 0.25 }
const eur = (n) => new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)

// Theoretical maximum exposure under CSRD Article 51: 5% of annual turnover,
// scaled by risk level and model confidence. Purely illustrative.
export default function FineEstimator({ turnover, exposure }) {
  const maxFine = turnover * 0.05
  const weight = LEVEL_WEIGHT[exposure.level] ?? 0.6
  const illustrative = maxFine * weight * exposure.confidence

  return (
    <div>
      <SectionTitle icon={Euro}>Fine Estimator</SectionTitle>
      <div className="alert alert-danger text-center">
        <div className="fs-2 fw-bold">{eur(illustrative)}</div>
        <div className="small">illustrative exposure indicator</div>
      </div>
      <table className="table table-sm">
        <tbody>
          <tr><td>Annual turnover</td><td className="text-end fw-semibold">{eur(turnover)}</td></tr>
          <tr><td>Theoretical cap (5% of turnover)</td><td className="text-end fw-semibold">{eur(maxFine)}</td></tr>
          <tr><td>Risk level weight ({exposure.level})</td><td className="text-end fw-semibold">× {weight}</td></tr>
          <tr><td>Confidence indicator</td><td className="text-end fw-semibold">× {exposure.confidence.toFixed(2)}</td></tr>
        </tbody>
      </table>
      <Disclaimer>
        For pre-audit purposes only. Actual penalties are set by national transposition laws and
        enforcement authorities; this figure is not a prediction of any fine.
      </Disclaimer>
    </div>
  )
}
