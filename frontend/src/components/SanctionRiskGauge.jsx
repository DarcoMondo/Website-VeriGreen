export default function SanctionRiskGauge({ riskData }) {
  const probability = riskData?.probability || 0.5
  const level = riskData?.level || 'medium'
  const percentage = probability * 100
  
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

  const circumference = 2 * Math.PI * 70 // radius = 70
  const offset = circumference - (percentage / 100) * circumference

  return (
    <div className="flex flex-col md:flex-row items-center justify-center py-8 gap-8">
      <div className="relative w-64 h-64">
        <svg className="transform -rotate-90 w-64 h-64">
          {/* Background circle */}
          <circle
            cx="128"
            cy="128"
            r="70"
            stroke="#e2e8f0"
            strokeWidth="16"
            fill="none"
          />
          {/* Progress circle */}
          <circle
            cx="128"
            cy="128"
            r="70"
            stroke={getColor()}
            strokeWidth="16"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-4xl font-bold text-slate-900">
              {percentage.toFixed(1)}%
            </div>
            <div className="text-sm text-slate-600 mt-1">Risk</div>
          </div>
        </div>
      </div>
      <div className="flex-1 max-w-md">
        <div className="text-2xl font-bold text-slate-900 mb-2">
          Sanction Probability
        </div>
        <div className="text-sm text-slate-600 mb-4">
          Based on CSRD Article 51 compliance assessment
        </div>
        {riskData?.reasons && riskData.reasons.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium text-slate-700 mb-2">Risk Factors:</p>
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

