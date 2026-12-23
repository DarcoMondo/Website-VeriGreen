import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { AuditProvider } from './context/AuditContext.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <AuditProvider>
        <App />
      </AuditProvider>
    </AuthProvider>
  </React.StrictMode>,
)
