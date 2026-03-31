import { Navigate, useLocation } from 'react-router-dom'

/** Legacy /history URLs → /dashboard (preserve ?highlight= etc.) */
export default function HistoryRedirect() {
  const { search } = useLocation()
  return <Navigate to={`/dashboard${search}`} replace />
}
