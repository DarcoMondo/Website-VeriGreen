import { Gauge } from 'lucide-react'
import { LEVEL_STYLES, LevelBadge } from './ui.jsx'

// Regulatory Exposure Indicator: circular gauge = model confidence, colour = risk level
export default function RiskGauge({ exposure }) {
  const { level, confidence, summary, reasons } = exposure
  const color = (LEVEL_STYLES[level] || LEVEL_STYLES.medium).color
  const pct = Math.round(confidence * 100)
  const r = 70
  const c = 2 * Math.PI * r

  return (
    <div>
      <h3 className="section-title"><Gauge className="w-5 h-5 text-emerald-600" /> Regulatory Exposure Indicator</h3>
      <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
        <div className="relative w-44 h-44 shrink-0">
          <svg viewBox="0 0 180 180" className="-rotate-90 w-full h-full">
            <circle cx="90" cy="90" r={r} stroke="#f1f5f9" strokeWidth="14" fill="none" />
            <circle
              cx="90" cy="90" r={r} stroke={color} strokeWidth="14" fill="none" strokeLinecap="round"
              strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold" style={{ color }}>{(LEVEL_STYLES[level] || LEVEL_STYLES.medium).label}</span>
            <span className="text-xs text-slate-500 mt-1">confidence {pct}%</span>
          </div>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2 text-sm text-slate-600">
            Risk level <LevelBadge level={level} />
          </div>
          {summary && <p className="text-sm text-slate-700 leading-relaxed mb-3">{summary}</p>}
          {reasons.length > 0 && (
            <ul className="space-y-1.5">
              {reasons.map((reason, i) => (
                <li key={i} className="text-sm text-slate-600 flex gap-2">
                  <span className="mt-2 w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  {reason}
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-slate-400 mt-3">
            Confidence is the model's self-reported confidence in its screening, not a probability of enforcement.
          </p>
        </div>
      </div>
    </div>
  )
}
