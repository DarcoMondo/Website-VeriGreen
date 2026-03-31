import { Navigate, useParams } from 'react-router-dom'

/** Legacy /processing/:auditId → dashboard list with row highlight */
export default function ProcessingRedirect() {
  const { auditId } = useParams()
  return <Navigate to={`/dashboard?highlight=${auditId}`} replace />
}
