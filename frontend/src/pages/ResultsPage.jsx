import { useRef, useState } from 'react'
import { Download, RotateCcw } from 'lucide-react'
import { useAudit } from '../context/AuditContext.jsx'
import RiskGauge from '../components/RiskGauge.jsx'
import FineEstimator from '../components/FineEstimator.jsx'
import EsrsChecklist from '../components/EsrsChecklist.jsx'
import GreenwashingSignals from '../components/GreenwashingSignals.jsx'
import EvidenceLocker from '../components/EvidenceLocker.jsx'
import RemediationPlan from '../components/RemediationPlan.jsx'
import { Disclaimer } from '../components/ui.jsx'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'esrs', label: 'ESRS Checklist' },
  { id: 'greenwashing', label: 'Greenwashing Signals' },
  { id: 'evidence', label: 'Evidence Locker' },
  { id: 'remediation', label: 'Remediation Plan' },
]
// What the number on each tab counts (ESRS: standards that are partial or not found, i.e. to review)
const COUNT_LABEL = {
  esrs: ['standard to review', 'standards to review'],
  greenwashing: ['claim flagged', 'claims flagged'],
  evidence: ['comparison', 'comparisons'],
  remediation: ['suggestion', 'suggestions'],
}
const countLabel = (id, n) => COUNT_LABEL[id][n === 1 ? 0 : 1]

const DISCLAIMER = 'Preliminary AI-assisted screening for early-warning purposes only. It indicates whether disclosures appear present and flags potential risk signals; it is not a compliance determination or legal advice.'

function Section({ id, r, expandAll = false }) {
  switch (id) {
    case 'overview':
      return (
        <div className="row g-4">
          <div className="col-lg-8"><RiskGauge exposure={r.regulatoryExposure} /></div>
          <div className="col-lg-4"><FineEstimator turnover={r.turnover} exposure={r.regulatoryExposure} /></div>
        </div>
      )
    case 'esrs':
      return <EsrsChecklist esrs={r.esrs} emissions={r.emissions} doubleMateriality={r.doubleMateriality}
        quantitativeData={r.quantitativeData} expandAll={expandAll} />
    case 'greenwashing':
      return <GreenwashingSignals greenwashing={r.greenwashing} />
    case 'evidence':
      return <EvidenceLocker items={r.evidenceLocker} sources={r.externalSources} />
    case 'remediation':
      return <RemediationPlan plan={r.remediationPlan} />
    default:
      return null
  }
}

function ReportHeader({ r }) {
  return (
    <div>
      <h1 className="h3 mb-1">{r.companyName}</h1>
      <p className="text-body-secondary small mb-0">
        {r.industry} · {new Date(r.auditDate).toLocaleString()} · {r.document.pages} pages ·{' '}
        {r.document.charactersAnalyzed.toLocaleString()} of {r.document.characters.toLocaleString()} characters analysed · {r.model}
      </p>
    </div>
  )
}

export default function ResultsPage() {
  const { result: r, reset } = useAudit()
  const [tab, setTab] = useState('overview')
  const [exporting, setExporting] = useState(false)
  const reportRef = useRef(null)

  const counts = {
    esrs: r.esrs.filter((e) => e.status !== 'indicated').length,
    greenwashing: r.greenwashing.claims.length,
    evidence: r.evidenceLocker.length,
    remediation: r.remediationPlan.length,
  }

  async function downloadPdf() {
    setExporting(true)
    try {
      const { default: html2pdf } = await import('html2pdf.js') // loaded only when needed
      await html2pdf()
        .set({
          margin: 10,
          filename: `verigreen-preaudit-${r.companyName.replace(/\W+/g, '-').toLowerCase()}.pdf`,
          image: { type: 'jpeg', quality: 0.95 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'legacy'], avoid: ['.card', 'tr', 'li'] },
        })
        .from(reportRef.current)
        .save()
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-3">
        <ReportHeader r={r} />
        <div className="d-flex gap-2 flex-shrink-0">
          <button onClick={reset} className="btn btn-outline-secondary d-flex align-items-center gap-2">
            <RotateCcw size={16} /> New analysis
          </button>
          <button onClick={downloadPdf} disabled={exporting} className="btn btn-primary d-flex align-items-center gap-2">
            {exporting ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Download size={16} />} Download PDF
          </button>
        </div>
      </div>

      <div className="mb-3"><Disclaimer>{DISCLAIMER}</Disclaimer></div>

      <div className="card shadow-sm">
        <div className="card-header">
          <ul className="nav nav-tabs card-header-tabs">
            {TABS.map((t) => (
              <li key={t.id} className="nav-item">
                <button type="button" className={`nav-link ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
                  {t.label}
                  {counts[t.id] > 0 && (
                    <span className="badge text-bg-secondary ms-2" title={`${counts[t.id]} ${countLabel(t.id, counts[t.id])}`}>
                      {counts[t.id]}<span className="visually-hidden"> {countLabel(t.id, counts[t.id])}</span>
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="card-body p-4"><Section id={tab} r={r} /></div>
      </div>

      {/* Off-screen, all sections stacked: this is what gets exported to PDF */}
      <div style={{ position: 'fixed', left: '-10000px', top: 0, width: '800px' }} aria-hidden>
        <div ref={reportRef} className="bg-white p-4">
          <p className="text-success fw-semibold small text-uppercase mb-1">VeriGreen · AI-assisted CSRD pre-audit</p>
          <div className="border-bottom pb-3 mb-3"><ReportHeader r={r} /></div>
          <div className="mb-4"><Disclaimer>{DISCLAIMER}</Disclaimer></div>
          <div className="mb-4"><RiskGauge exposure={r.regulatoryExposure} /></div>
          <div className="mb-4"><FineEstimator turnover={r.turnover} exposure={r.regulatoryExposure} /></div>
          {['esrs', 'greenwashing', 'evidence', 'remediation'].map((id) => (
            <div key={id} className="mb-4"><Section id={id} r={r} expandAll /></div>
          ))}
        </div>
      </div>
    </div>
  )
}
