import { Info, ShieldAlert } from 'lucide-react'

// Bootstrap contextual colour per risk level
export const LEVELS = {
  high: { variant: 'danger', label: 'High' },
  medium: { variant: 'warning', label: 'Medium' },
  low: { variant: 'success', label: 'Low' },
}
export const levelOf = (level) => LEVELS[level] || LEVELS.medium

export function LevelBadge({ level }) {
  const l = levelOf(level)
  return <span className={`badge text-bg-${l.variant}`}>{l.label}</span>
}

// Shown when the model's "quote" is not an exact substring of the extracted report text
export function UnverifiedQuote() {
  return (
    <span className="badge text-bg-secondary" title="This text was not found verbatim in the extracted report text">
      <ShieldAlert size={12} /> quote not verified
    </span>
  )
}

export function Disclaimer({ children }) {
  return (
    <div className="alert alert-warning d-flex gap-2 small mb-0" role="alert">
      <Info size={16} className="flex-shrink-0 mt-1" />
      <div>{children}</div>
    </div>
  )
}

export function Empty({ children }) {
  return <p className="text-body-secondary fst-italic small mb-0">{children}</p>
}

export function SectionTitle({ icon: Icon, children }) {
  return (
    <h5 className="d-flex align-items-center gap-2 mb-3">
      <Icon size={20} /> {children}
    </h5>
  )
}
