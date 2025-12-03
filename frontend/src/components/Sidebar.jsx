import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  Wrench,
  TrendingUp,
  Settings,
  Building2,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react'
import { usePermission } from '../contexts/PermissionContext'
import { useLanguage } from '../contexts/LanguageContext'

const Sidebar = ({ isOpen, isMobile, toggleSidebar, closeSidebar }) => {
  const { hasPermission, hasRole } = usePermission()
  const { t } = useLanguage()

  const navigation = [
    {
      name: t('dashboard'),
      href: '/dashboard',
      icon: LayoutDashboard,
      permission: null, // Everyone can access
    },
    {
      name: t('assets'),
      href: '/assets',
      icon: Package,
      permission: 'view assets',
    },
    {
      name: t('maintenance'),
      href: '/maintenance',
      icon: Wrench,
      permission: 'view maintenance',
    },
    {
      name: t('tco'),
      href: '/tco',
      icon: TrendingUp,
      permission: 'view tco',
    },
    {
      name: t('companies'),
      href: '/companies',
      icon: Building2,
      permission: null,
      show: hasRole('system_admin'),
    },
    {
      name: t('settings'),
      href: '/settings',
      icon: Settings,
      permission: null,
    },
  ].filter(item => {
    // Filter based on explicit show property
    if (item.show === false) return false
    if (item.show === true) return true
    
    // Filter based on permissions
    if (item.permission) {
      return hasPermission(item.permission)
    }
    return true
  })

  // Mobile Sidebar (Full-screen overlay)
  if (isMobile) {
    return (
      <>
        {/* Backdrop */}
        {isOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity"
            onClick={closeSidebar}
          />
        )}

        {/* Mobile Sidebar */}
        <aside
          className={`fixed top-0 left-0 z-50 h-full w-72 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:hidden ${
            isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Mobile Header */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
            <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-brand-gradient rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">P</span>
                </div>
                <span className="text-lg font-semibold text-gray-900">Patrimon</span>
              </div>
            <button
              onClick={closeSidebar}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mobile Navigation */}
          <nav className="flex-1 p-3 overflow-y-auto">
            <ul className="space-y-1">
              {navigation.map((item) => (
                <li key={item.name}>
                  <NavLink
                    to={item.href}
                    onClick={closeSidebar}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium transition-all ${
                        isActive
                          ? 'bg-primary-50 text-primary-700'
                          : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                      `
                    }
                  >
                    <item.icon className="w-5 h-5 flex-shrink-0" />
                    <span>{item.name}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      </>
    )
  }

  // Desktop Sidebar (compact icon-only)
  return (
    <aside className="hidden lg:flex lg:flex-col bg-white border-r border-gray-200 w-20">
      {/* Desktop Header (compact) */}
      <div className="flex items-center justify-center h-16 border-b border-gray-200">
              <div className="w-8 h-8 bg-brand-gradient rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">P</span>
              </div>
      </div>

      {/* Desktop Navigation */}
      <nav className="flex-1 p-3 overflow-y-auto flex flex-col items-center">
        <ul className="space-y-3 mt-2">
          {navigation.map((item) => (
            <li key={item.name}>
              <NavLink
                to={item.href}
                className={({ isActive }) =>
                  `flex items-center justify-center w-10 h-10 rounded-lg transition-colors ${
                    isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                  }`
                }
                title={item.name}
              >
                <item.icon className="w-5 h-5" />
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}

export default Sidebar
