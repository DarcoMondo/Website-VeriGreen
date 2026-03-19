import { AlertTriangle, BarChart3, CheckCircle, Shield, Zap } from 'lucide-react'
import SanctionRiskGauge from './SanctionRiskGauge'

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-EU', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export default function LandingDashboardPreview() {
  // Static preview data for the landing page.
  const companyName = 'Acme Corp'
  const confidenceIndicator = 0.72
  const riskLevel = 'medium'
  const turnover = 10000000

  const maxFine = turnover * 0.05 // 5% of turnover per CSRD Article 51
  const theoreticalMaximumExposure = maxFine * confidenceIndicator
  const displayScore = Math.round((1 - confidenceIndicator) * 100)
  const remediationCount = 3

  const getRiskCardClasses = () => {
    switch (riskLevel) {
      case 'high': return 'bg-red-100'
      case 'medium': return 'bg-amber-100'
      case 'low': return 'bg-emerald-100'
      default: return 'bg-slate-100'
    }
  }

  const getRiskIconClasses = () => {
    switch (riskLevel) {
      case 'high': return 'text-red-600'
      case 'medium': return 'text-amber-600'
      case 'low': return 'text-emerald-600'
      default: return 'text-slate-600'
    }
  }

  return (
    <div className="bg-white rounded-xl border border-white/20 overflow-hidden">
      {/* Compact summary strip (mirrors DashboardPage) */}
      <div className="p-4 border-b border-slate-100">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2 bg-emerald-50 rounded-lg">
              <Shield className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 font-medium">Company</p>
              <p className="text-sm font-bold text-slate-900 truncate">{companyName}</p>
            </div>
          </div>
          <div className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-semibold whitespace-nowrap">
            Preliminary Assessment
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
            <div className="p-2 bg-slate-100 rounded-lg">
              <Zap className="w-4 h-4 text-slate-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 font-medium">Remediations</p>
              <p className="text-sm font-bold text-slate-900">{remediationCount} items</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${displayScore >= 70 ? 'bg-emerald-100' : displayScore >= 40 ? 'bg-amber-100' : 'bg-red-100'}`}>
              <BarChart3 className={`w-4 h-4 ${displayScore >= 70 ? 'text-emerald-600' : displayScore >= 40 ? 'text-amber-600' : 'text-red-600'}`} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 font-medium">Compliance Score</p>
              <p className="text-sm font-bold text-slate-900">{displayScore}/100</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3 col-span-2 sm:col-span-1">
            <div className={`p-2 rounded-lg ${getRiskCardClasses()}`}>
              <Shield className={`w-4 h-4 ${getRiskIconClasses()}`} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 font-medium">Risk Level</p>
              <p className="text-sm font-bold text-slate-900 capitalize">{riskLevel}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main panel */}
      <div className="p-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Regulatory exposure indicator */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/40 overflow-hidden">
            <div className="p-3 border-b border-slate-100">
              <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Regulatory Exposure Indicator
              </p>
            </div>
            <div className="p-2 overflow-hidden">
              <div className="transform scale-[0.78] origin-top-left">
                <SanctionRiskGauge
                  riskData={{
                    confidenceIndicator,
                    level: riskLevel,
                    summary: 'Using default values for the preview',
                    reasons: ['Vague environmental language detected', 'Insufficient methodology evidence', 'Missing verification signals'],
                  }}
                />
              </div>
            </div>
          </div>

          {/* Illustrative maximum exposure (mini version) */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="p-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <p className="text-sm font-semibold text-slate-800">
                  Illustrative Maximum Exposure
                </p>
              </div>
            </div>
            <div className="p-3 space-y-3">
              <div className="text-center">
                <div className="text-2xl font-extrabold text-red-700 tabular-nums">
                  {formatCurrency(theoreticalMaximumExposure)}
                </div>
                <div className="text-xs text-red-600 mt-1">
                  Illustrative maximum exposure if issues remain unaddressed
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                  <span className="text-slate-700">Annual Turnover</span>
                  <span className="font-semibold text-slate-900">{formatCurrency(turnover)}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                  <span className="text-slate-700">Maximum Fine (5%)</span>
                  <span className="font-semibold text-slate-900">{formatCurrency(maxFine)}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                  <span className="text-slate-700">Confidence Indicator</span>
                  <span className="font-semibold text-slate-900">{(confidenceIndicator * 100).toFixed(1)}%</span>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2">
                <p className="text-[11px] text-yellow-800">
                  Note: illustrative pre-audit estimate only (not legal advice).
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Greenwashing signals preview */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-white">
          <div className="p-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <p className="text-sm font-semibold text-slate-800">
                Potential Greenwashing Risk Signals
              </p>
            </div>
          </div>
          <div className="p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5" />
              <p className="text-xs text-slate-600">
                Preview: automated scanning may flag vague or unsubstantiated environmental claims.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

