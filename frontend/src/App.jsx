import { Leaf, LogOut } from 'lucide-react'
import { useAuth } from './context/AuthContext.jsx'
import { useAudit } from './context/AuditContext.jsx'
import LoginPage from './pages/LoginPage.jsx'
import UploadPage from './pages/UploadPage.jsx'
import ScanningPage from './pages/ScanningPage.jsx'
import ResultsPage from './pages/ResultsPage.jsx'

export default function App() {
  const { user, loading, signOut } = useAuth()
  const { step, reset } = useAudit()

  if (loading) {
    return (
      <div className="d-flex min-vh-100 align-items-center justify-content-center">
        <div className="spinner-border text-primary" role="status"><span className="visually-hidden">Loading…</span></div>
      </div>
    )
  }
  if (!user) return <LoginPage />

  return (
    <div className="d-flex flex-column min-vh-100 bg-body-tertiary">
      <nav className="navbar bg-body border-bottom">
        <div className="container">
          <button onClick={reset} className="navbar-brand btn btn-link text-decoration-none d-flex align-items-center gap-2 p-0">
            <Leaf size={20} className="text-success" /> VeriGreen <span className="badge text-bg-success">demo</span>
          </button>
          <div className="d-flex align-items-center gap-3">
            <span className="text-body-secondary small d-none d-sm-inline">{user.email}</span>
            <button onClick={() => { reset(); signOut() }} className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1">
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </div>
      </nav>

      <main className="container py-4 flex-grow-1">
        {step === 'upload' && <UploadPage />}
        {step === 'scanning' && <ScanningPage />}
        {step === 'results' && <ResultsPage />}
      </main>

      <footer className="container text-center text-body-secondary small py-4">
        Preliminary screening tool for demonstration purposes. Output is AI-generated and does not
        constitute a compliance determination or legal advice.
      </footer>
    </div>
  )
}
