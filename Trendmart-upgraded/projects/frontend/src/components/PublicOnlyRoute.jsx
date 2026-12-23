import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Loading } from './Loading'
import { getPostLoginPath } from '../hooks/useAuth'

export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <Loading />

  if (isAuthenticated) {
    // if the user is authenticated, redirect it
    return <Navigate to={getPostLoginPath(location)} replace />
  }

  return children
}