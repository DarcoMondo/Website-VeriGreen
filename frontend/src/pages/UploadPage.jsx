import { useRef, useState } from 'react'
import { AlertCircle, FileText, ScanSearch, UploadCloud, X } from 'lucide-react'
import { useAudit } from '../context/AuditContext.jsx'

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
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Pre-audit a sustainability report</h1>
        <p className="text-slate-600 mt-2">
          Upload a report and get a preliminary screening of ESRS disclosure gaps, greenwashing risk
          signals and suggested rewrites, before you publish.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={submit} className="card space-y-6">
        {/* Drag & drop */}
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
            dragging ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 hover:border-emerald-400'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          {file ? (
            <div className="flex items-center justify-center gap-3">
              <FileText className="w-8 h-8 text-emerald-600" />
              <div className="text-left">
                <div className="font-medium text-slate-900">{file.name}</div>
                <div className="text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(1)} MB</div>
              </div>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setFile(null) }}
                className="p-1 rounded hover:bg-slate-100"
                aria-label="Remove file"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
          ) : (
            <>
              <UploadCloud className="w-10 h-10 text-slate-400 mx-auto mb-2" />
              <div className="font-medium text-slate-700">Drop your sustainability report here</div>
              <div className="text-sm text-slate-500">or click to browse · PDF up to {MAX_MB} MB</div>
            </>
          )}
        </div>
        {fileError && <p className="text-sm text-red-600 -mt-4">{fileError}</p>}

        {/* Company details */}
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="sm:col-span-2 block">
            <span className="text-sm font-medium text-slate-700">Company name</span>
            <input
              className="input-field mt-1"
              placeholder="e.g. Acme Industries"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Industry</span>
            <select
              className="input-field mt-1"
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
            >
              {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Annual turnover (EUR)</span>
            <input
              className="input-field mt-1"
              type="number"
              min="1"
              placeholder="e.g. 250000000"
              value={form.turnover}
              onChange={(e) => setForm({ ...form, turnover: e.target.value })}
            />
          </label>
        </div>

        <button type="submit" disabled={!canSubmit} className="btn-primary w-full">
          <ScanSearch className="w-5 h-5" /> Run pre-audit
        </button>
      </form>
    </div>
  )
}
