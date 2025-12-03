import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from 'react-query'
import { Toaster } from 'react-hot-toast'

import { AuthProvider } from './contexts/AuthContext'
import { CompanyProvider } from './contexts/CompanyContext'
import { PermissionProvider } from './contexts/PermissionContext'
import { LanguageProvider } from './contexts/LanguageContext'
import { ProtectedRoute } from './components/ProtectedRoute'

// Pages
import Login from './pages/Auth/Login'
import Register from './pages/Auth/Register'
import Dashboard from './pages/Dashboard/Dashboard'
import AssetListNew from './pages/Assets/AssetListNew'
import AssetDetail from './pages/Assets/AssetDetail'
import AssetCreate from './pages/Assets/AssetCreate'
import AssetDebug from './pages/Assets/AssetDebug'
import MaintenanceList from './pages/Maintenance/MaintenanceList'
import TcoPage from './pages/Tco/TcoPage'
import Settings from './pages/Settings/Settings'
import Profile from './pages/Profile/Profile'
import UserManagement from './pages/Users/UserManagement'
import { CompanyList, CompanyDetail } from './pages/Companies'
import TestPage from './pages/TestPage'
import Layout from './components/Layout/Layout'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <PermissionProvider>
            <CompanyProvider>
              <Router>
                <Routes>
                  {/* Public routes */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/test" element={<TestPage />} />

                {/* Protected routes */}
                <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                
                {/* Assets */}
                <Route path="/assets" element={<AssetListNew />} />
                <Route path="/assets/create" element={<AssetCreate />} />
                <Route path="/assets/debug" element={<AssetDebug />} />
                <Route path="/assets/:id" element={<AssetDetail />} />
                <Route path="/assets/:id/edit" element={<AssetCreate />} />
                
                {/* Companies */}
                <Route path="/companies" element={<CompanyList />} />
                <Route path="/companies/:id" element={<CompanyDetail />} />
                <Route path="/companies/:id/edit" element={<CompanyDetail />} />
                
                {/* Maintenance */}
                <Route path="/maintenance" element={<MaintenanceList />} />
                
                {/* TCO */}
                <Route path="/tco" element={<TcoPage />} />
                
                {/* Users */}
                <Route path="/users" element={<UserManagement />} />
                
                {/* Settings */}
                <Route path="/settings" element={<Settings />} />
                {/* Profile */}
                <Route path="/profile" element={<Profile />} />
              </Route>

              {/* 404 */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
            <Toaster 
              position="top-right"
              toastOptions={{
                duration: 3000,
                style: {
                  background: '#363636',
                  color: '#fff',
                },
                success: {
                  duration: 3000,
                  iconTheme: {
                    primary: '#10b981',
                    secondary: '#fff',
                  },
                },
                error: {
                  duration: 4000,
                  iconTheme: {
                    primary: '#ef4444',
                    secondary: '#fff',
                  },
                },
              }}
            />
          </Router>
        </CompanyProvider>
      </PermissionProvider>
    </AuthProvider>
    </LanguageProvider>
  </QueryClientProvider>
)
}

export default App
