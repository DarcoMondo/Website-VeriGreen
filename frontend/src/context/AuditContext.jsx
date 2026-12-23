import { createContext, useContext, useState } from 'react'
import { useAuth } from './AuthContext.jsx'

// Global state for the audit flow: audit data, company information and upload status.
// step: upload -> scanning -> results
const AuditContext = createContext(null)

// XMLHttpRequest (rather than fetch) because it reports upload progress
function postWithProgress(url, body, token, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', url)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded, e.total)
    xhr.upload.onload = () => onProgress(null, null) // upload complete: keep the last known size
    xhr.onload = () => {
      let data = {}
      try { data = JSON.parse(xhr.responseText) } catch { /* non-JSON error page */ }
      resolve({ status: xhr.status, data })
    }
    xhr.onerror = () => reject(new Error('Network error: is the backend running?'))
    xhr.send(body)
  })
}

export function AuditProvider({ children }) {
  const { getIdToken, signOut } = useAuth()
  const [step, setStep] = useState('upload')
  const [company, setCompany] = useState(null)
  const [fileInfo, setFileInfo] = useState(null)
  const [upload, setUpload] = useState({ loaded: 0, total: 0, done: false })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function startAudit(file, companyInfo) {
    setCompany(companyInfo)
    setFileInfo({ name: file.name, size: file.size })
    setUpload({ loaded: 0, total: file.size, done: false })
    setError('')
    setResult(null)
    setStep('scanning')

    const body = new FormData()
    body.append('file', file)
    body.append('companyName', companyInfo.companyName)
    body.append('industry', companyInfo.industry)
    body.append('turnover', companyInfo.turnover)

    try {
      // The frontend automatically attaches the Cognito ID token to API requests
      const token = await getIdToken()
      const { status, data } = await postWithProgress('/api/audit', body, token, (loaded, total) =>
        setUpload((u) => (loaded === null ? { ...u, loaded: u.total, done: true } : { loaded, total, done: loaded >= total })),
      )
      if (status === 401) {
        signOut()
        throw new Error(data.error || 'Session expired, please sign in again.')
      }
      if (status < 200 || status >= 300) throw new Error(data.error || `Request failed (${status})`)
      setResult(data)
      setStep('results')
    } catch (e) {
      setError(e.message || 'Something went wrong')
      setStep('upload')
    }
  }

  function reset() {
    setStep('upload')
    setResult(null)
    setError('')
  }

  return (
    <AuditContext.Provider value={{ step, company, fileInfo, upload, result, error, startAudit, reset }}>
      {children}
    </AuditContext.Provider>
  )
}

export const useAudit = () => useContext(AuditContext)
