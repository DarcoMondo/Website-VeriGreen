import { Leaf, Loader2, LogOut } from 'lucide-react'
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
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-emerald-600" /></div>
  }
  if (!user) return <LoginPage />

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <button onClick={reset} className="flex items-center gap-2 font-bold text-slate-900">
            <Leaf className="w-5 h-5 text-emerald-600" />
            VeriGreen
            <span className="badge bg-emerald-50 text-emerald-700 ml-1">demo</span>
          </button>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-500 hidden sm:block truncate">{user.email}</span>
            <button onClick={() => { reset(); signOut() }} className="flex items-center gap-1 text-slate-600 hover:text-slate-900">
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8">
        {step === 'upload' && <UploadPage />}
        {step === 'scanning' && <ScanningPage />}
        {step === 'results' && <ResultsPage />}
      </main>

      <footer className="text-center text-xs text-slate-400 py-6 px-4">
        Preliminary screening tool for demonstration purposes. Output is AI-generated and does not
        constitute a compliance determination or legal advice.
      </footer>
    </div>
  )
}
