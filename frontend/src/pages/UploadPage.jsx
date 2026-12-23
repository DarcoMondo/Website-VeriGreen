import { useRef, useState } from 'react'
import { FileText, ScanSearch, UploadCloud, X } from 'lucide-react'
import { useAudit } from '../context/AuditContext.jsx'
import { formatSize } from '../components/ui.jsx'

const MAX_MB = 100
const INDUSTRIES = [
  'Energy', 'Utilities', 'Manufacturing', 'Chemicals', 'Automotive', 'Construction',
  'Transport', 'Logistics', 'Agriculture', 'Food', 'Retail', 'Fashion', 'Technology',
  'Finance', 'Services',
]

export default function UploadPage() {
  const { startAudit, error } = useAudit()
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [fileError, setFileError] = useState('')
  const [form, setForm] = useState({ companyName: '', industry: 'Manufacturing', turnover: '' })

  function pickFile(f) {
    if (!f) return
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setFileError('Only PDF files are accepted.')
      return
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setFileError(`File is larger than ${MAX_MB} MB.`)
      return
    }
    setFileError('')
    setFile(f)
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    pickFile(e.dataTransfer.files?.[0])
  }

  const canSubmit = file && form.companyName.trim() && Number(form.turnover) > 0

  function submit(e) {
    e.preventDefault()
    if (canSubmit) startAudit(file, { ...form, turnover: Number(form.turnover) })
  }

  return (
    <div className="row justify-content-center">
      <div className="col-lg-8">
        <div className="text-center mb-4">
          <h1 className="h3">Pre-audit a sustainability report</h1>
          <p className="text-body-secondary">
            Upload a report and get a preliminary screening of ESRS disclosure gaps, greenwashing risk
            signals and suggested rewrites, before you publish.
          </p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={submit} className="card shadow-sm">
          <div className="card-body p-4">
            {/* Drag & drop */}
            <div
              role="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`border border-2 rounded-3 p-5 text-center mb-3 ${dragging ? 'border-primary bg-primary-subtle' : 'bg-body-tertiary'}`}
            >
              <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="d-none"
                onChange={(e) => pickFile(e.target.files?.[0])} />
              {file ? (
                <div className="d-flex align-items-center justify-content-center gap-3">
                  <FileText size={32} className="text-primary" />
                  <div className="text-start">
                    <div className="fw-semibold">{file.name}</div>
                    <div className="small text-body-secondary">{formatSize(file.size)}</div>
                  </div>
                  <button type="button" className="btn btn-sm btn-outline-secondary" aria-label="Remove file"
                    onClick={(e) => { e.stopPropagation(); setFile(null) }}>
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <>
                  <UploadCloud size={40} className="text-body-secondary mb-2" />
                  <div className="fw-semibold">Drop your sustainability report here</div>
                  <div className="small text-body-secondary">or click to browse · PDF up to {MAX_MB} MB</div>
                </>
              )}
            </div>
            {fileError && <div className="alert alert-danger py-2 small">{fileError}</div>}

            {/* Company details */}
            <div className="row g-3 mb-4">
              <div className="col-12">
                <label className="form-label" htmlFor="company">Company name</label>
                <input id="company" className="form-control" placeholder="e.g. Acme Industries"
                  value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              </div>
              <div className="col-sm-6">
                <label className="form-label" htmlFor="industry">Industry</label>
                <select id="industry" className="form-select" value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}>
                  {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
                </select>
              </div>
              <div className="col-sm-6">
                <label className="form-label" htmlFor="turnover">Annual turnover (EUR)</label>
                <input id="turnover" className="form-control" type="number" min="1" placeholder="e.g. 250000000"
                  value={form.turnover} onChange={(e) => setForm({ ...form, turnover: e.target.value })} />
              </div>
            </div>

            <button type="submit" disabled={!canSubmit} className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-2">
              <ScanSearch size={18} /> Run pre-audit
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
