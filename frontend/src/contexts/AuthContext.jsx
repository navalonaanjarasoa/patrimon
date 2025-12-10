import { createContext, useContext, useState, useEffect } from 'react'
import { authService } from '../services'
import toast from 'react-hot-toast'

const AuthContext = createContext({})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadUser = async () => {
      const storedUser = localStorage.getItem('user')
      const token = localStorage.getItem('token')
      
      console.log('🔄 AuthContext - Loading user from localStorage')
      console.log('  Token exists:', !!token)
      console.log('  User exists:', !!storedUser)
      
      if (storedUser && token) {
        try {
          const parsedUser = JSON.parse(storedUser)
          setUser(parsedUser)
          console.log('✅ AuthContext - User loaded:', parsedUser.email)
          console.log('  User roles:', parsedUser.roles)
          
          // Automatically refresh user data from server to get latest roles/permissions
          try {
            console.log('🔄 AuthContext - Refreshing user data from server...')
            const freshUser = await authService.getCurrentUser()
            setUser(freshUser)
            localStorage.setItem('user', JSON.stringify(freshUser))
            console.log('✅ AuthContext - User refreshed with latest data')
            console.log('  Fresh user roles:', freshUser.roles)
          } catch (refreshError) {
            console.warn('⚠️  Could not refresh user data:', refreshError)
            // Keep the stored user data if refresh fails
          }
        } catch (error) {
          console.error('❌ Error parsing stored user:', error)
          localStorage.removeItem('user')
          localStorage.removeItem('token')
        }
      } else {
        console.log('⚠️  AuthContext - No user in localStorage')
      }
      setLoading(false)
    }

    loadUser()
  }, [])

  const login = async (credentials) => {
    try {
      console.log('🔐 AuthContext - Calling authService.login')
      const data = await authService.login(credentials)
      console.log('✅ AuthContext - Login response received:', {
        hasToken: !!data.token,
        hasUser: !!data.user,
        userEmail: data.user?.email
      })
      
      setUser(data.user)
      console.log('✅ AuthContext - User state updated')
      
      toast.success('Login successful!')
      return data
    } catch (error) {
      console.error('❌ AuthContext - Login error:', error)
      toast.error(error.response?.data?.message || 'Login error')
      throw error
    }
  }

  const register = async (userData) => {
    try {
      const data = await authService.register(userData)
      // Only set the authenticated user if backend returned a token
      if (data.token) {
        setUser(data.user)
        toast.success('Registration successful!')
      } else {
        // Ensure we don't keep a stale token/user
        localStorage.removeItem('token')
        localStorage.removeItem('user')
      }
      return data
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration error')
      throw error
    }
  }

  const logout = async () => {
    try {
      await authService.logout()
      setUser(null)
      toast.success('Logout successful')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  const refreshUser = async () => {
    try {
      const userData = await authService.getCurrentUser()
      setUser(userData)
      localStorage.setItem('user', JSON.stringify(userData))
      return userData
    } catch (error) {
      console.error('Error refreshing user:', error)
      throw error
    }
  }

  const updateUser = (userData) => {
    setUser(userData)
    localStorage.setItem('user', JSON.stringify(userData))
  }

  // Helper function to check if user has a role
  const hasRole = (roleName) => {
    if (!user) return false
    // Check if user has roles array (Spatie)
    if (user.roles && Array.isArray(user.roles)) {
      return user.roles.some(role => role.name === roleName)
    }
    // Fallback to direct role property
    return user.role === roleName
  }

  // Helper function to check if user has a permission
  const hasPermission = (permissionName) => {
    if (!user) return false
    
    // Check direct permissions
    if (user.permissions && Array.isArray(user.permissions)) {
      if (user.permissions.some(perm => perm.name === permissionName)) {
        return true
      }
    }
    
    // Check role permissions
    if (user.roles && Array.isArray(user.roles)) {
      for (const role of user.roles) {
        if (role.permissions && Array.isArray(role.permissions)) {
          if (role.permissions.some(perm => perm.name === permissionName)) {
            return true
          }
        }
      }
    }
    
    return false
  }

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    refreshUser,
    updateUser,
    hasRole,
    hasPermission,
    isAuthenticated: !!user,
    isSuperAdmin: hasRole('super_admin'),
    isAdmin: hasRole('admin') || hasRole('super_admin'),
    isCollaborator: hasRole('collaborator'),
  }

  console.log('🎯 AuthContext - Current state:', {
    hasUser: !!user,
    userEmail: user?.email,
    loading,
    isAuthenticated: !!user
  })

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
