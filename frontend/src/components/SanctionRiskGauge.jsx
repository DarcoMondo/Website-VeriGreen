export default function SanctionRiskGauge({ riskData }) {
  const confidenceIndicator = riskData?.confidenceIndicator || 0.5
  const level = riskData?.level || 'medium'
  const percentage = confidenceIndicator * 100
  
  const getColor = () => {
    switch (level) {
      case 'high':
        return '#ef4444' // red
      case 'medium':
        return '#eab308' // yellow
      case 'low':
        return '#10b981' // emerald
      default:
        return '#64748b' // slate
    }
  }

  const radius = 100 // Increased from 85 to 100
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (percentage / 100) * circumference
  const svgSize = 380 // Increased from 320 to 380
  const center = svgSize / 2

  return (
    <div className="flex flex-col md:flex-row items-center justify-center py-8 gap-8">
      <div className="relative" style={{ width: `${svgSize}px`, height: `${svgSize}px` }}>
        <svg className="transform -rotate-90" style={{ width: `${svgSize}px`, height: `${svgSize}px` }}>
          {/* Background circle */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            stroke="#e2e8f0"
            strokeWidth="18"
            fill="none"
          />
          {/* Progress circle */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            stroke={getColor()}
            strokeWidth="18"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-5xl font-bold text-slate-900">
              {percentage.toFixed(1)}%
            </div>
            <div className="text-sm text-slate-600 mt-2 whitespace-nowrap">Exposure Indicator</div>
          </div>
        </div>
      </div>
      <div className="flex-1 max-w-md">
        <div className="text-2xl font-bold text-slate-900 mb-2">
          Regulatory Exposure Indicator
        </div>
        <div className="text-sm text-slate-600 mb-4">
          Preliminary assessment based on CSRD Article 51 risk signals
        </div>
        {riskData?.reasons && riskData.reasons.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium text-slate-700 mb-2">Risk Signals Identified:</p>
            <ul className="space-y-1">
              {riskData.reasons.slice(0, 3).map((reason, idx) => (
                <li key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                  <span className="text-red-500 mt-1">•</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

