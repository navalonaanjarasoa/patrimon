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
    const loadUser = () => {
      const storedUser = localStorage.getItem('user')
      const token = localStorage.getItem('token')
      
      if (storedUser && token) {
        setUser(JSON.parse(storedUser))
      }
      setLoading(false)
    }

    loadUser()
  }, [])

  const login = async (credentials) => {
    try {
      const data = await authService.login(credentials)
      setUser(data.user)
      toast.success('Connexion réussie!')
      return data
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur de connexion')
      throw error
    }
  }

  const register = async (userData) => {
    try {
      const data = await authService.register(userData)
      setUser(data.user)
      toast.success('Inscription réussie!')
      return data
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur d\'inscription')
      throw error
    }
  }

  const logout = async () => {
    try {
      await authService.logout()
      setUser(null)
      toast.success('Déconnexion réussie')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  const updateUser = (userData) => {
    setUser(userData)
    localStorage.setItem('user', JSON.stringify(userData))
  }

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateUser,
    isAuthenticated: !!user,
    isSuperAdmin: user?.role === 'super_admin',
    isAdmin: user?.role === 'admin' || user?.role === 'super_admin',
    isCollaborator: user?.role === 'collaborator',
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
