import { useState } from 'react'
import { ClipboardList } from 'lucide-react'
import { SectionTitle } from './ui.jsx'

const STATUS = {
  indicated: { variant: 'success', label: 'Indicated' },
  partial: { variant: 'warning', label: 'Partial · requires review' },
  missing: { variant: 'danger', label: 'Not found' },
}

function Flag({ ok, label }) {
  return <span className={`badge me-1 ${ok ? 'text-bg-success' : 'text-bg-light border'}`}>{ok ? '✓' : '✗'} {label}</span>
}

function List({ items, empty }) {
  return items.length ? <ul className="mb-0">{items.map((f, i) => <li key={i}>{f}</li>)}</ul>
    : <p className="text-body-secondary fst-italic mb-0">{empty}</p>
}

export default function EsrsChecklist({ esrs, emissions, doubleMateriality, quantitativeData, expandAll = false }) {
  const [open, setOpen] = useState(() => new Set(expandAll ? esrs.map((e) => e.code) : []))
  const toggle = (code) => setOpen((prev) => {
    const next = new Set(prev)
    next.has(code) ? next.delete(code) : next.add(code)
    return next
  })

  return (
    <div>
      <SectionTitle icon={ClipboardList}>Emissions, double materiality & quantitative data</SectionTitle>
      <div className="row g-3 mb-3">
        {['scope1', 'scope2', 'scope3'].map((k, i) => (
          <div key={k} className="col-md-4">
            <div className="card h-100">
              <div className="card-body">
                <h6 className="card-title">Scope {i + 1}</h6>
                <div className="mb-2">
                  <Flag ok={emissions[k].quantified} label="data" />
                  <Flag ok={emissions[k].baseline} label="baseline" />
                  <Flag ok={emissions[k].target} label="target" />
                </div>
                {emissions[k].note && <p className="card-text small text-body-secondary">{emissions[k].note}</p>}
              </div>
            </div>
          </div>
        ))}
      </div>
      <ul className="list-group mb-4">
        <li className="list-group-item">
          <strong className="me-2">Double materiality</strong>
          <Flag ok={doubleMateriality.impactMateriality} label="impact materiality" />
          <Flag ok={doubleMateriality.financialMateriality} label="financial materiality" />
          {doubleMateriality.note && <div className="small text-body-secondary mt-1">{doubleMateriality.note}</div>}
        </li>
        <li className="list-group-item">
          <strong className="me-2">Quantitative data</strong>
          <Flag ok={quantitativeData.baselines} label="baselines" />
          <Flag ok={quantitativeData.targets} label="targets" />
          <Flag ok={quantitativeData.trends3Years} label="trends (3+ years)" />
          <Flag ok={quantitativeData.methodologies} label="methodologies" />
          {quantitativeData.note && <div className="small text-body-secondary mt-1">{quantitativeData.note}</div>}
        </li>
      </ul>

      <SectionTitle icon={ClipboardList}>ESRS Checklist</SectionTitle>
      <div className="accordion">
        {esrs.map((item) => {
          const s = STATUS[item.status]
          const isOpen = open.has(item.code)
          return (
            <div key={item.code} className="accordion-item">
              <h2 className="accordion-header">
                <button type="button" className={`accordion-button ${isOpen ? '' : 'collapsed'}`} onClick={() => toggle(item.code)}>
                  <span className="flex-grow-1"><strong className="me-2">{item.code}</strong> {item.name}</span>
                  <span className={`badge text-bg-${s.variant} me-3`}>{s.label}</span>
                </button>
              </h2>
              <div className={`accordion-collapse collapse ${isOpen ? 'show' : ''}`}>
                <div className="accordion-body row">
                  <div className="col-md-6">
                    <h6 className="text-success">Present in report</h6>
                    <List items={item.found} empty="Nothing identified" />
                  </div>
                  <div className="col-md-6">
                    <h6 className="text-danger">Appears missing</h6>
                    <List items={item.missing} empty="No gaps identified" />
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <p className="small text-body-secondary mt-2 mb-0">
        Shows whether disclosures appear present in the text, not whether they are compliant.
      </p>
    </div>
  )
}
