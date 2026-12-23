import { useRef, useState } from 'react'
import { Download, Loader2, RotateCcw } from 'lucide-react'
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

function Section({ id, r }) {
  switch (id) {
    case 'overview':
      return (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2"><RiskGauge exposure={r.regulatoryExposure} /></div>
          <FineEstimator turnover={r.turnover} exposure={r.regulatoryExposure} />
        </div>
      )
    case 'esrs':
      return <EsrsChecklist esrs={r.esrs} emissions={r.emissions} doubleMateriality={r.doubleMateriality} quantitativeData={r.quantitativeData} />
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
      <h1 className="text-2xl font-bold text-slate-900">{r.companyName}</h1>
      <p className="text-sm text-slate-500">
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
          pagebreak: { mode: ['css', 'legacy'], avoid: ['.avoid-break'] },
        })
        .from(reportRef.current)
        .save()
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <ReportHeader r={r} />
        <div className="flex gap-2 shrink-0">
          <button onClick={reset} className="btn-secondary"><RotateCcw className="w-4 h-4" /> New analysis</button>
          <button onClick={downloadPdf} disabled={exporting} className="btn-primary">
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Download PDF
          </button>
        </div>
      </div>

      <Disclaimer>
        Preliminary AI-assisted screening for early-warning purposes only. It indicates whether disclosures
        appear present and flags potential risk signals; it is not a compliance determination or legal advice.
      </Disclaimer>

      <div className="card p-0">
        <nav className="flex overflow-x-auto border-b border-slate-200 px-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 -mb-px ${
                tab === t.id ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label}
              {counts[t.id] > 0 && <span className="ml-1.5 badge bg-slate-100 text-slate-600">{counts[t.id]}</span>}
            </button>
          ))}
        </nav>
        <div className="p-6"><Section id={tab} r={r} /></div>
      </div>

      {/* Off-screen, all sections stacked: this is what gets exported to PDF */}
      <div style={{ position: 'fixed', left: '-10000px', top: 0, width: '800px' }} aria-hidden>
        <div ref={reportRef} className="bg-white p-6 space-y-8 text-slate-900">
          <div className="border-b border-slate-200 pb-4">
            <div className="text-xs font-semibold text-emerald-700 uppercase mb-1">VeriGreen · AI-assisted CSRD pre-audit</div>
            <ReportHeader r={r} />
          </div>
          <Disclaimer>
            Preliminary AI-assisted screening for early-warning purposes only. Not a compliance determination or legal advice.
          </Disclaimer>
          <RiskGauge exposure={r.regulatoryExposure} />
          <div className="avoid-break"><FineEstimator turnover={r.turnover} exposure={r.regulatoryExposure} /></div>
          <EsrsChecklist esrs={r.esrs} emissions={r.emissions} doubleMateriality={r.doubleMateriality} quantitativeData={r.quantitativeData} expandAll />
          <GreenwashingSignals greenwashing={r.greenwashing} />
          <EvidenceLocker items={r.evidenceLocker} sources={r.externalSources} />
          <RemediationPlan plan={r.remediationPlan} />
        </div>
      </div>
    </div>
  )
}
