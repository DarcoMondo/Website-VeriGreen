import { useContext } from 'react'
import { AuditContext } from '../context/AuditContext'

export function useAuditContext() {
  const context = useContext(AuditContext)
  if (!context) {
    throw new Error('useAuditContext must be used within AuditContext.Provider')
  }
  return context
}



