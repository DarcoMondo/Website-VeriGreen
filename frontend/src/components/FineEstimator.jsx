import { AlertTriangle, Euro } from 'lucide-react'

export default function FineEstimator({ turnover, riskData }) {
  const maxFine = turnover * 0.05 // 5% of turnover per CSRD Article 51
  const estimatedFine = maxFine * (riskData?.probability || 0.5)

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-EU', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  return (
    <div>
      <h3 className="text-xl font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <AlertTriangle className="w-5 h-5 text-red-600" />
        Potential Regulatory Fine
      </h3>
      <div className="space-y-4">
        <div className="p-6 bg-gradient-to-br from-red-50 to-red-100 rounded-lg border-2 border-red-200">
          <div className="text-center">
            <div className="text-4xl font-bold text-red-700 mb-2">
              {formatCurrency(estimatedFine)}
            </div>
            <p className="text-sm text-red-600">
              Estimated fine if uncorrected
            </p>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
            <span className="text-slate-700">Annual Turnover:</span>
            <span className="font-semibold text-slate-900">
              {formatCurrency(turnover)}
            </span>
          </div>
          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
            <span className="text-slate-700">Maximum Fine (5% of turnover):</span>
            <span className="font-semibold text-slate-900">
              {formatCurrency(maxFine)}
            </span>
          </div>
          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
            <span className="text-slate-700">Risk Probability:</span>
            <span className="font-semibold text-slate-900">
              {((riskData?.probability || 0) * 100).toFixed(1)}%
            </span>
          </div>
        </div>

        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-xs text-yellow-800">
            <strong>Note:</strong> Fines under CSRD Article 51 can reach up to 5% of annual
            turnover. This estimate is based on current risk assessment and may vary based on
            regulatory enforcement.
          </p>
        </div>
      </div>
    </div>
  )
}



