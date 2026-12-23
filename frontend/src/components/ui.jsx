import { Info, ShieldAlert } from 'lucide-react'

export const LEVEL_STYLES = {
  high: { color: '#ef4444', badge: 'bg-red-50 text-red-700', label: 'High' },
  medium: { color: '#f59e0b', badge: 'bg-amber-50 text-amber-700', label: 'Medium' },
  low: { color: '#10b981', badge: 'bg-emerald-50 text-emerald-700', label: 'Low' },
}

export function LevelBadge({ level }) {
  const s = LEVEL_STYLES[level] || LEVEL_STYLES.medium
  return <span className={`badge ${s.badge}`}>{s.label}</span>
}

// Shown when the model's "quote" is not an exact substring of the extracted report text
export function UnverifiedQuote() {
  return (
    <span className="badge bg-slate-100 text-slate-600" title="This text was not found verbatim in the extracted report text">
      <ShieldAlert className="w-3 h-3" /> quote not verified
    </span>
  )
}

export function Disclaimer({ children }) {
  return (
    <div className="flex gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
      <Info className="w-4 h-4 shrink-0" />
      <p>{children}</p>
    </div>
  )
}

export function Empty({ children }) {
  return <p className="text-sm text-slate-500 italic">{children}</p>
}
