import { CheckCircle, XCircle } from 'lucide-react'

export default function ESRSChecklist({ csrdGaps }) {
  const items = [
    {
      key: 'scope1',
      label: 'Scope 1 Emissions (Direct)',
      data: csrdGaps?.scope1,
    },
    {
      key: 'scope2',
      label: 'Scope 2 Emissions (Indirect - Energy)',
      data: csrdGaps?.scope2,
    },
    {
      key: 'scope3',
      label: 'Scope 3 Emissions (Value Chain)',
      data: csrdGaps?.scope3,
    },
    {
      key: 'doubleMateriality',
      label: 'Double Materiality Assessment',
      data: csrdGaps?.doubleMateriality,
    },
  ]

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div
          key={item.key}
          className="flex items-start gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200"
        >
          <div className="flex-shrink-0 mt-1">
            {item.data?.found ? (
              <CheckCircle className="w-6 h-6 text-emerald-600" />
            ) : (
              <XCircle className="w-6 h-6 text-red-600" />
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <h4 className="font-medium text-slate-900">{item.label}</h4>
              <span
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  item.data?.found
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {item.data?.found ? 'FOUND' : 'MISSING'}
              </span>
            </div>
            {item.data?.details && (
              <p className="text-sm text-slate-600 mt-1">{item.data.details}</p>
            )}
          </div>
        </div>
      ))}

      {csrdGaps?.esrsDisclosures && (
        <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <h4 className="font-medium text-slate-900 mb-3">
            Additional ESRS Disclosures
          </h4>
          {csrdGaps.esrsDisclosures.found ? (
            <p className="text-sm text-emerald-700">
              ✓ Required ESRS disclosures are present
            </p>
          ) : (
            <div>
              <p className="text-sm text-red-700 mb-2">
                ⚠️ Missing mandatory disclosures:
              </p>
              <ul className="space-y-1">
                {csrdGaps.esrsDisclosures.missing?.map((item, idx) => (
                  <li key={idx} className="text-sm text-slate-700 flex items-start gap-2">
                    <span className="text-red-500 mt-1">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}



