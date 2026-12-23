import { Gauge } from 'lucide-react'
import { LevelBadge, SectionTitle, levelOf } from './ui.jsx'

// Regulatory Exposure Indicator: circular gauge = confidence score, colour = risk level
export default function RiskGauge({ exposure }) {
  const { level, confidence, summary, reasons } = exposure
  const { variant, label } = levelOf(level)
  // Arc needs >= 3:1 against the card (WCAG 1.4.11): danger and success pass (4.5:1),
  // warning yellow does not (1.6:1), so it uses Bootstrap's dark warning tone (8:1).
  const color = variant === 'warning' ? 'var(--bs-warning-text-emphasis)' : `var(--bs-${variant})`
  const pct = Math.round(confidence * 100)
  const r = 70
  const c = 2 * Math.PI * r

  return (
    <div>
      <SectionTitle icon={Gauge}>Regulatory Exposure Indicator</SectionTitle>
      <div className="row g-4 align-items-start">
        <div className="col-md-auto text-center">
          <div className="position-relative d-inline-block">
            <svg width="180" height="180" viewBox="0 0 180 180" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="90" cy="90" r={r} stroke="var(--bs-secondary-bg)" strokeWidth="14" fill="none" />
              <circle cx="90" cy="90" r={r} stroke={color} strokeWidth="14" fill="none" strokeLinecap="round"
                strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} />
            </svg>
            <div className="position-absolute top-50 start-50 translate-middle">
              <div className={`fs-4 fw-bold text-${variant}-emphasis`}>{label}</div>
              <div className="small text-body-secondary">confidence {pct}%</div>
            </div>
          </div>
        </div>
        <div className="col-md">
          <p className="mb-2">Risk level <LevelBadge level={level} /></p>
          {summary && <p>{summary}</p>}
          {reasons.length > 0 && (
            <ul className="mb-2">
              {reasons.map((reason, i) => <li key={i}>{reason}</li>)}
            </ul>
          )}
          <p className="small text-body-secondary mb-0">
            Confidence is the model's confidence in its screening, not a probability of enforcement.
          </p>
        </div>
      </div>
    </div>
  )
}
