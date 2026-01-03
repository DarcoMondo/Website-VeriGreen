import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { useState } from 'react'
import UploadPage from './pages/UploadPage'
import ScanningPage from './pages/ScanningPage'
import DashboardPage from './pages/DashboardPage'
import RemediationPage from './pages/RemediationPage'
import { AuditContext } from './context/AuditContext'

function App() {
  const [auditData, setAuditData] = useState(null)
  const [companyInfo, setCompanyInfo] = useState(null)
  const [uploadData, setUploadData] = useState(null)

  return (
    <AuditContext.Provider value={{ auditData, setAuditData, companyInfo, setCompanyInfo, uploadData, setUploadData }}>
      <Router>
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
          <Routes>
            <Route path="/" element={<UploadPage />} />
            <Route path="/scanning" element={<ScanningPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/remediation" element={<RemediationPage />} />
          </Routes>
        </div>
      </Router>
    </AuditContext.Provider>
  )
}

export default App

