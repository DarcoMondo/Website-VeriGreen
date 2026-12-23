import { Wrench } from 'lucide-react'
import { Disclaimer, Empty, LevelBadge, SectionTitle, UnverifiedQuote } from './ui.jsx'

export default function RemediationPlan({ plan }) {
  return (
    <div>
      <SectionTitle icon={Wrench}>Remediation Plan</SectionTitle>
      {plan.length ? plan.map((r, i) => (
        <div key={i} className="card mb-3">
          <div className="card-header d-flex flex-wrap align-items-center gap-2">
            <strong>{i + 1}. {r.issue}</strong>
            <LevelBadge level={r.priority} />
            {r.esrsStandard && <span className="badge text-bg-light border">ESRS {String(r.esrsStandard).replace(/^ESRS\s*/i, '')}</span>}
          </div>
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-6">
                <div className="alert alert-danger mb-0 h-100">
                  <div className="small fw-semibold text-uppercase mb-1">Current text {r.currentText && !r.verified && <UnverifiedQuote />}</div>
                  {r.currentText || <span className="fst-italic">No direct quote</span>}
                </div>
              </div>
              <div className="col-md-6">
                <div className="alert alert-success mb-0 h-100">
                  <div className="small fw-semibold text-uppercase mb-1">Suggested text</div>
                  {r.suggestedText}
                </div>
              </div>
            </div>
            {r.rationale && <p className="small mt-3 mb-0"><strong>Why: </strong>{r.rationale}</p>}
          </div>
        </div>
      )) : <div className="mb-3"><Empty>No remediation suggestions were generated.</Empty></div>}
      <Disclaimer>AI-assisted recommendations for further review, not definitive corrections. Review them with your own legal counsel.</Disclaimer>
    </div>
  )
}
