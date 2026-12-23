import { useState } from 'react'
import { CheckCircle2, ChevronDown, CircleDashed, ClipboardList, XCircle } from 'lucide-react'

const STATUS = {
  indicated: { icon: CheckCircle2, cls: 'text-emerald-600', badge: 'bg-emerald-50 text-emerald-700', label: 'Indicated' },
  partial: { icon: CircleDashed, cls: 'text-amber-500', badge: 'bg-amber-50 text-amber-700', label: 'Partial · requires review' },
  missing: { icon: XCircle, cls: 'text-red-500', badge: 'bg-red-50 text-red-700', label: 'Not found' },
}

function Flag({ ok, label }) {
  return (
    <span className={`badge ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
      {ok ? '✓' : '✗'} {label}
    </span>
  )
}

function Standard({ item, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen)
  const s = STATUS[item.status]
  const Icon = s.icon
  return (
    <div className="border border-slate-200 rounded-lg">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-3 p-3 text-left">
        <Icon className={`w-5 h-5 ${s.cls}`} />
        <span className="font-semibold text-slate-900 w-8">{item.code}</span>
        <span className="flex-1 text-slate-700">{item.name}</span>
        <span className={`badge ${s.badge}`}>{s.label}</span>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-4 pb-4 grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-xs font-semibold uppercase text-emerald-700 mb-1">Present in report</div>
            {item.found.length ? <ul className="list-disc pl-5 space-y-1 text-slate-700">{item.found.map((f, i) => <li key={i}>{f}</li>)}</ul>
              : <p className="text-slate-400 italic">Nothing identified</p>}
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-red-700 mb-1">Appears missing</div>
            {item.missing.length ? <ul className="list-disc pl-5 space-y-1 text-slate-700">{item.missing.map((f, i) => <li key={i}>{f}</li>)}</ul>
              : <p className="text-slate-400 italic">No gaps identified</p>}
          </div>
        </div>
      )}
    </div>
  )
}

export default function EsrsChecklist({ esrs, emissions, doubleMateriality, quantitativeData, expandAll = false }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="section-title"><ClipboardList className="w-5 h-5 text-emerald-600" /> Emissions, double materiality & quantitative data</h3>
        <div className="grid sm:grid-cols-3 gap-3 mb-3">
          {['scope1', 'scope2', 'scope3'].map((k, i) => (
            <div key={k} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="font-semibold text-slate-900 mb-2">Scope {i + 1}</div>
              <div className="flex flex-wrap gap-1 mb-2">
                <Flag ok={emissions[k].quantified} label="data" />
                <Flag ok={emissions[k].baseline} label="baseline" />
                <Flag ok={emissions[k].target} label="target" />
              </div>
              {emissions[k].note && <p className="text-xs text-slate-600">{emissions[k].note}</p>}
            </div>
          ))}
        </div>
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-semibold text-slate-900 mr-1">Double materiality</span>
            <Flag ok={doubleMateriality.impactMateriality} label="impact materiality" />
            <Flag ok={doubleMateriality.financialMateriality} label="financial materiality" />
          </div>
          {doubleMateriality.note && <p className="text-xs text-slate-600">{doubleMateriality.note}</p>}
        </div>
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 mt-3">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-semibold text-slate-900 mr-1">Quantitative data</span>
            <Flag ok={quantitativeData.baselines} label="baselines" />
            <Flag ok={quantitativeData.targets} label="targets" />
            <Flag ok={quantitativeData.trends3Years} label="trends (3+ years)" />
            <Flag ok={quantitativeData.methodologies} label="methodologies" />
          </div>
          {quantitativeData.note && <p className="text-xs text-slate-600">{quantitativeData.note}</p>}
        </div>
      </div>

      <div>
        <h3 className="section-title"><ClipboardList className="w-5 h-5 text-emerald-600" /> ESRS Checklist</h3>
        <div className="space-y-2">
          {esrs.map((item) => <Standard key={item.code} item={item} defaultOpen={expandAll} />)}
        </div>
        <p className="text-xs text-slate-400 mt-3">
          Shows whether disclosures appear present in the text, not whether they are compliant.
        </p>
      </div>
    </div>
  )
}
