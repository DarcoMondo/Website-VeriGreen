import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import LandingPage from './pages/LandingPage'
import UploadPage from './pages/UploadPage'
import ScanningPage from './pages/ScanningPage'
import DashboardPage from './pages/DashboardPage'
import AuditHistoryPage from './pages/AuditHistoryPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import AuthCallbackPage from './pages/AuthCallbackPage'
import AccountPage from './pages/AccountPage'
import AboutPage from './pages/AboutPage'
import ContactPage from './pages/ContactPage'
import PrivacyPage from './pages/PrivacyPage'
import TermsPage from './pages/TermsPage'
import NotFoundPage from './pages/NotFoundPage'
import { AuditContext } from './context/AuditContext'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import HistoryRedirect from './components/HistoryRedirect'
import ProcessingRedirect from './components/ProcessingRedirect'
import { ToastProvider } from './components/Toast'

/**
 * Cognito often redirects to site root (e.g. https://xxx.cloudfront.net/?code=… or ?error=…).
 * Forward to /auth/callback so token exchange and error UI run inside the SPA (not Cognito’s static page).
 */
function OAuthRootCatch() {
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    if (location.pathname !== '/') return
    const q = new URLSearchParams(location.search)
    const hasOAuthReturn =
      (q.get('code') && q.get('state')) || q.get('error')
    if (hasOAuthReturn) {
      navigate(`/auth/callback${location.search}`, { replace: true })
    }
  }, [location.pathname, location.search, navigate])
  return null
}

function AppLayout() {
  const location = useLocation()
  // Hide the app Navbar on landing, login, and signup pages
  const hideNavbar = ['/', '/login', '/signup', '/auth/callback', '/contact', '/about', '/privacy', '/terms'].includes(location.pathname)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
      {!hideNavbar && <Navbar />}
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        {/* Protected routes */}
        <Route
          path="/upload"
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
          path="/processing/:auditId"
          element={
            <ProtectedRoute>
              <ProcessingRedirect />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/:auditId"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AuditHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/remediation"
          element={
            <ProtectedRoute>
              <Navigate to="/dashboard" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <HistoryRedirect />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <AccountPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  )
}

function App() {
  const [auditData, setAuditData] = useState(null)
  const [companyInfo, setCompanyInfo] = useState(null)
  const [uploadData, setUploadData] = useState(null)

  return (
    <AuthProvider>
      <ToastProvider>
        <AuditContext.Provider value={{ auditData, setAuditData, companyInfo, setCompanyInfo, uploadData, setUploadData }}>
          <Router>
            <OAuthRootCatch />
            <AppLayout />
          </Router>
        </AuditContext.Provider>
      </ToastProvider>
    </AuthProvider>
  )
}

export default App
