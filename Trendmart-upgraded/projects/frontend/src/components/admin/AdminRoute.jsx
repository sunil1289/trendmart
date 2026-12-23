import { Navigate, useLocation } from 'react-router-dom'
import { adminService } from '../../services/adminService'

/** Only renders its children when an administrator token is present. The API re-checks it on every call. */
export default function AdminRoute({ children }) {
  const location = useLocation()
  if (!adminService.hasToken()) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />
  }
  return children
}
