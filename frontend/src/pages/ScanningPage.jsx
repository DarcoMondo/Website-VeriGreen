import { useEffect, useState } from 'react'
import { CheckCircle2, FileText, Loader2 } from 'lucide-react'
import { useAudit } from '../context/AuditContext.jsx'

// The backend runs the analysis pipeline in a single request, so after the upload the stages
// advance on a timer to show what is happening; the last stage stays active until the response
// arrives. The upload bar, instead, reflects the real bytes sent.
const STAGES = [
  { label: 'Extracting Corporate Claims', detail: 'PDF text extraction', at: 0 },
  { label: 'Cross-referencing with Global Environmental Databases', detail: 'Fetching external data (Wikipedia, Carbon Interface)', at: 3 },
  { label: 'Scanning News for Compliance Risks', detail: 'NewsAPI integration', at: 6 },
  { label: 'Calculating Regulatory Exposure Indicator', detail: 'Risk assessment based on CSRD Article 51 (Gemini analysis)', at: 10 },
]

const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1)

function ProgressBar({ value }) {
  return (
    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
      <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-200" style={{ width: `${value}%` }} />
    </div>
  )
}

export default function ScanningPage() {
  const { company, fileInfo, upload } = useAudit()
  const [elapsed, setElapsed] = useState(0) // seconds since the upload finished

  useEffect(() => {
    if (!upload.done) return
    const id = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [upload.done])

  const uploadPct = upload.total ? Math.min(100, Math.round((upload.loaded / upload.total) * 100)) : 0
  const current = upload.done ? STAGES.reduce((acc, s, i) => (elapsed >= s.at ? i : acc), 0) : -1
  // Overall bar: upload = first 20%, then the stages ease towards 95% until the response arrives
  const overall = upload.done ? Math.min(95, 20 + 75 * (1 - Math.exp(-elapsed / 25))) : uploadPct * 0.2

  return (
    <div className="max-w-xl mx-auto card">
      <h2 className="text-xl font-bold text-slate-900">Analysing {company?.companyName}…</h2>
      <p className="text-sm text-slate-500 mt-1 mb-6">
        Large reports can take a minute or two{upload.done ? ` · ${elapsed}s` : ''}
      </p>

      {/* Upload */}
      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <FileText className="w-5 h-5 text-emerald-600 shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-slate-900 truncate">{fileInfo?.name}</div>
            <div className="text-xs text-slate-500 tabular-nums">
              {upload.done ? `Uploaded · ${mb(upload.total)} MB` : `Uploading · ${mb(upload.loaded)} / ${mb(upload.total)} MB`}
            </div>
          </div>
          <span className="text-sm font-semibold text-slate-700 tabular-nums">
            {upload.done ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : `${uploadPct}%`}
          </span>
        </div>
        <ProgressBar value={uploadPct} />
      </div>

      {/* Analysis stages */}
      <ol className="space-y-4 mb-6">
        {STAGES.map((s, i) => {
          const done = i < current
          const active = i === current
          return (
            <li key={s.label} className="flex gap-3">
              {done ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : active ? (
                <Loader2 className="w-5 h-5 text-emerald-600 animate-spin shrink-0 mt-0.5" />
              ) : (
                <span className="w-5 h-5 rounded-full border-2 border-slate-200 shrink-0 mt-0.5" />
              )}
              <div>
                <div className={`font-medium ${done || active ? 'text-slate-900' : 'text-slate-400'}`}>{s.label}</div>
                <div className="text-xs text-slate-500">{s.detail}</div>
              </div>
            </li>
          )
        })}
      </ol>

      <div className="flex justify-between text-xs text-slate-500 mb-1">
        <span>Overall progress</span>
        <span className="tabular-nums">{Math.round(overall)}%</span>
      </div>
      <ProgressBar value={overall} />
    </div>
  )
}
