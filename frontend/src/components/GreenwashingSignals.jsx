import { AlertTriangle } from 'lucide-react'
import { Disclaimer, Empty, LevelBadge, SectionTitle, UnverifiedQuote } from './ui.jsx'

const CLAIM_TYPE = {
  vague_term: 'Vague term',
  unsubstantiated: 'Unsubstantiated claim (no LCA proof)',
  missing_context: 'Missing context',
}

export default function GreenwashingSignals({ greenwashing }) {
  const { riskSignalsDetected, vagueTerms, claims } = greenwashing
  return (
    <div>
      <SectionTitle icon={AlertTriangle}>Greenwashing Risk Signals</SectionTitle>
      <p className={`fw-semibold ${riskSignalsDetected ? 'text-warning-emphasis' : 'text-success'}`}>
        {riskSignalsDetected ? 'Potential greenwashing risk signals detected.' : 'No potential greenwashing risk signals identified.'}
      </p>

      <h6>Vague terms without substantiation</h6>
      <div className="mb-4">
        {vagueTerms.length
          ? vagueTerms.map((t, i) => <span key={i} className="badge text-bg-warning me-1">“{t}”</span>)
          : <Empty>None identified.</Empty>}
      </div>

      <h6>Claims requiring review</h6>
      {claims.length ? (
        <ul className="list-group mb-4">
          {claims.map((c, i) => (
            <li key={i} className="list-group-item">
              <div className="d-flex flex-wrap gap-1 mb-2">
                <LevelBadge level={c.severity} />
                <span className="badge text-bg-light border">{CLAIM_TYPE[c.type]}</span>
                {!c.verified && <UnverifiedQuote />}
              </div>
              <blockquote className="blockquote fs-6 fst-italic mb-1">“{c.claim}”</blockquote>
              <p className="mb-0 small text-body-secondary">{c.issue}</p>
            </li>
          ))}
        </ul>
      ) : <div className="mb-4"><Empty>No specific claims flagged.</Empty></div>}

      <Disclaimer>These are potential risk signals for human review, not a finding of greenwashing.</Disclaimer>
    </div>
  )
}
