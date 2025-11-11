import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth()
  
  console.log('🔒 ProtectedRoute - loading:', loading, 'isAuthenticated:', isAuthenticated);

  if (loading) {
    console.log('🔒 ProtectedRoute - showing loading spinner');
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!isAuthenticated) {
    console.log('🔒 ProtectedRoute - NOT authenticated, redirecting to /login');
    return <Navigate to="/login" replace />
  }

  console.log('🔒 ProtectedRoute - authenticated, rendering children');
  return children
}
