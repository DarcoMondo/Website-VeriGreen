import { useTranslation } from 'react-i18next'

export default function SanctionRiskGauge({ riskData }) {
  const { t } = useTranslation()
  const confidenceIndicator = riskData?.confidenceIndicator ?? 0.5
  const level = riskData?.level || 'medium'
  const percentage = Math.min(100, Math.max(0, confidenceIndicator * 100))

  const summaryText =
    riskData?.usingDefaults ? t('dashboard.defaultRiskSummary') : riskData?.summary

  const getColor = () => {
    switch (level) {
      case 'high':
        return '#ef4444'
      case 'medium':
        return '#f59e0b'
      case 'low':
        return '#10b981'
      default:
        return '#64748b'
    }
  }

  const getGradientId = () => `gauge-gradient-${level}`

  const radius = 85
  const strokeWidth = 14
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (percentage / 100) * circumference
  const svgSize = 260
  const center = svgSize / 2

  return (
    <div className="flex flex-col md:flex-row items-center justify-center py-6 gap-8">
      <div className="relative" style={{ width: `${svgSize}px`, height: `${svgSize}px` }}>
        <svg className="transform -rotate-90" width={svgSize} height={svgSize}>
          <defs>
            <linearGradient id={getGradientId()} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={getColor()} stopOpacity="0.7" />
              <stop offset="100%" stopColor={getColor()} stopOpacity="1" />
            </linearGradient>
          </defs>
          <circle
            cx={center}
            cy={center}
            r={radius}
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {[0, 25, 50, 75, 100].map((tick) => {
            const angle = (tick / 100) * 360 - 90
            const rad = (angle * Math.PI) / 180
            const innerR = radius - strokeWidth / 2 - 4
            const outerR = radius + strokeWidth / 2 + 4
            return (
              <line
                key={tick}
                x1={center + innerR * Math.cos(rad)}
                y1={center + innerR * Math.sin(rad)}
                x2={center + outerR * Math.cos(rad)}
                y2={center + outerR * Math.sin(rad)}
                stroke="#cbd5e1"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            )
          })}
          <circle
            cx={center}
            cy={center}
            r={radius}
            stroke={`url(#${getGradientId()})`}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
          {percentage > 0 && (() => {
            const angle = (percentage / 100) * 360 - 90
            const rad = (angle * Math.PI) / 180
            return (
              <circle
                cx={center + radius * Math.cos(rad)}
                cy={center + radius * Math.sin(rad)}
                r={strokeWidth / 2 + 2}
                fill={getColor()}
                opacity={0.3}
              />
            )
          })()}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-4xl font-bold text-slate-900 tabular-nums">
              {percentage.toFixed(1)}%
            </div>
            <div className="text-xs text-slate-500 mt-1 font-medium">{t('dashboard.exposureIndicator')}</div>
          </div>
        </div>
      </div>
      <div className="flex-1 max-w-md">
        <div className="text-xl font-bold text-slate-900 mb-1">
          {t('dashboard.regulatoryExposureIndicatorTitle')}
        </div>
        <div className="text-sm text-slate-500 mb-4">
          {t('dashboard.regulatoryExposureIndicatorDesc')}
        </div>
        {summaryText ? (
          <p className="text-sm text-slate-600 mb-4 p-3 bg-slate-50 rounded-lg border border-slate-100 whitespace-pre-wrap leading-relaxed">
            {summaryText}
          </p>
        ) : null}
        {riskData?.reasons && riskData.reasons.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              {t('dashboard.riskSignalsIdentified')}
            </p>
            <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {riskData.reasons.map((reason, idx) => (
                <li key={idx} className="text-xs sm:text-sm text-slate-600 flex items-start gap-2.5">
                  <span
                    className="mt-2 w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: getColor() }}
                    aria-hidden
                  />
                  <span className="leading-relaxed">{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
