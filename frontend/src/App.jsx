import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { useState } from 'react'
import UploadPage from './pages/UploadPage'
import ScanningPage from './pages/ScanningPage'
import DashboardPage from './pages/DashboardPage'
import RemediationPage from './pages/RemediationPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import { AuditContext } from './context/AuditContext'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Header from './components/Header'

function App() {
  const [auditData, setAuditData] = useState(null)
  const [companyInfo, setCompanyInfo] = useState(null)
  const [uploadData, setUploadData] = useState(null)

  return (
    <AuthProvider>
      <AuditContext.Provider value={{ auditData, setAuditData, companyInfo, setCompanyInfo, uploadData, setUploadData }}>
        <Router>
          <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
            <Header />
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <UploadPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/scanning"
                element={
                  <ProtectedRoute>
                    <ScanningPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/remediation"
                element={
                  <ProtectedRoute>
                    <RemediationPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </div>
        </Router>
      </AuditContext.Provider>
    </AuthProvider>
  )
}

export default App

