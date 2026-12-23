import { useEffect, useState } from 'react'
import { CheckCircle2, Circle, FileText } from 'lucide-react'
import { useAudit } from '../context/AuditContext.jsx'
import { formatSize } from '../components/ui.jsx'

// The backend runs the analysis pipeline in a single request, so after the upload the stages
// advance on a timer to show what is happening; the last stage stays active until the response
// arrives. The upload bar, instead, reflects the real bytes sent.
const STAGES = [
  { label: 'Extracting Corporate Claims', detail: 'PDF text extraction', at: 0 },
  { label: 'Cross-referencing with Global Environmental Databases', detail: 'Fetching external data (Wikipedia, Carbon Interface)', at: 3 },
  { label: 'Scanning News for Compliance Risks', detail: 'NewsAPI integration', at: 6 },
  { label: 'Calculating Regulatory Exposure Indicator', detail: 'Risk assessment based on CSRD Article 51 (Gemini analysis)', at: 10 },
]

function ProgressBar({ value, animated = false, label }) {
  return (
    <div className="progress" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin="0" aria-valuemax="100">
      <div className={`progress-bar ${animated ? 'progress-bar-striped progress-bar-animated' : ''}`} style={{ width: `${value}%` }} />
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
    <div className="row justify-content-center">
      <div className="col-lg-7">
        <div className="card shadow-sm">
          <div className="card-body p-4">
            <h2 className="h5">Analysing {company?.companyName}…</h2>
            <p className="text-body-secondary small">
              Large reports can take a minute or two{upload.done ? ` · ${elapsed}s` : ''}
            </p>

            {/* Upload */}
            <div className="border rounded p-3 mb-4">
              <div className="d-flex align-items-center gap-2 mb-2">
                <FileText size={18} className="text-primary flex-shrink-0" />
                <span className="fw-semibold text-truncate flex-grow-1">{fileInfo?.name}</span>
                <span className="small text-body-secondary">
                  {upload.done ? `Uploaded · ${formatSize(upload.total)}` : `${formatSize(upload.loaded)} / ${formatSize(upload.total)} · ${uploadPct}%`}
                </span>
              </div>
              <ProgressBar value={uploadPct} animated={!upload.done} label="Upload progress" />
            </div>

            {/* Analysis stages */}
            <ul className="list-group list-group-flush mb-4">
              {STAGES.map((s, i) => {
                const done = i < current
                const active = i === current
                return (
                  <li key={s.label} className="list-group-item d-flex gap-3 px-0">
                    {done ? <CheckCircle2 size={20} className="text-success flex-shrink-0" />
                      : active ? <span className="spinner-border spinner-border-sm text-primary flex-shrink-0" style={{ width: 20, height: 20 }} aria-hidden="true" />
                      : <Circle size={20} className="text-body-tertiary flex-shrink-0" />}
                    <div>
                      <div className={done || active ? 'fw-semibold' : 'text-body-secondary'}>{s.label}</div>
                      <div className="small text-body-secondary">{s.detail}</div>
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="d-flex justify-content-between small text-body-secondary mb-1">
              <span>Overall progress</span>
              <span>{Math.round(overall)}%</span>
            </div>
            <ProgressBar value={overall} animated label="Overall progress" />
          </div>
        </div>
      </div>
    </div>
  )
}
