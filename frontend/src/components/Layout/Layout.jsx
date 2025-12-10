import { Outlet, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useCompany } from '../../contexts/CompanyContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { 
  LayoutDashboard, 
  Package, 
  Wrench,
  DollarSign, 
  Settings, 
  LogOut,
  Menu,
  X,
  Building2,
  ChevronDown,
  Globe,
  User,
  Users
} from 'lucide-react'
import { useFastMode } from '../../contexts/FastModeContext'
import { useState, useEffect, useRef } from 'react'
import { usePermission } from '../../contexts/PermissionContext'

export default function Layout() {
  const { user, logout } = useAuth()
  const companyContext = useCompany()
  const { companies = [], selectedCompany, selectCompany } = companyContext || {}
  const { language, changeLanguage, t, supportedLanguages, isLoadingTranslations } = useLanguage()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  // keep a compact icon-only sidebar to match the requested UI
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true)
  const { isCollaborator } = usePermission()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false)
  const [companyMenuOpen, setCompanyMenuOpen] = useState(false)
  const { fastMode, toggle: toggleFastMode } = useFastMode()
  
  const userMenuRef = useRef(null)
  const languageMenuRef = useRef(null)
  const companyMenuRef = useRef(null)

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false)
      }
      if (languageMenuRef.current && !languageMenuRef.current.contains(event.target)) {
        setLanguageMenuOpen(false)
      }
      if (companyMenuRef.current && !companyMenuRef.current.contains(event.target)) {
        setCompanyMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const navigation = [
    { name: t('dashboard'), href: '/dashboard', icon: LayoutDashboard },
    { name: t('assets'), href: '/assets', icon: Package },
    { name: t('maintenance'), href: '/maintenance', icon: Wrench },
    { name: t('tco'), href: '/tco', icon: DollarSign },
    { name: t('settings'), href: '/settings', icon: Settings },
  ]

  // Filter navigation for collaborators: hide users (and companies handled separately in topbar)
  const visibleNavigation = navigation.filter(item => {
    if (isCollaborator) {
      return item.href !== '/users'
    }
    return true
  })

  const isActive = (path) => location.pathname === path

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 z-40 lg:hidden ${sidebarOpen ? '' : 'pointer-events-none'}`}>
        <div 
          className={`fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm transition-opacity duration-300 ${sidebarOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setSidebarOpen(false)}
        />
        
        <div className={`fixed inset-y-0 left-0 flex flex-col w-72 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
            <div className="flex items-center space-x-3">
                <div className="h-9 w-9 rounded-lg bg-brand-gradient text-white flex items-center justify-center font-bold text-base shadow-md">P</div>
              <span className="text-gray-900 text-xl font-bold tracking-tight">Patrimon</span>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="text-gray-500 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-100 transition-all">
              <X size={22} />
            </button>
          </div>
          <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
            {visibleNavigation.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`group flex items-center px-4 py-3 text-base font-medium rounded-xl transition-all duration-200 ${
                    isActive(item.href)
                        ? 'bg-brand-gradient text-white shadow-md'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <Icon className={`mr-3 h-5 w-5 ${isActive(item.href) ? 'text-white' : 'text-gray-500 group-hover:text-gray-700'} transition-colors`} />
                  {item.name}
                </Link>
              )
            })}
          </nav>
          
          {/* user mobile footer removed to keep the sidebar minimal per design */}
        </div>
      </div>

      {/* Desktop sidebar */}
      <div
        className={`hidden lg:fixed lg:inset-y-0 lg:flex ${sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'} lg:flex-col transition-all duration-300 ease-in-out`}
        onMouseEnter={() => setSidebarCollapsed(false)}
        onMouseLeave={() => setSidebarCollapsed(true)}
      > 
        <div className="flex flex-col flex-1 min-h-0 bg-white border-r border-gray-200 shadow-lg">
          <div className="relative flex items-center h-16 px-4 border-b border-gray-200">
            <div className="flex items-center justify-center w-full">
                <div className="h-9 w-9 rounded-lg bg-brand-gradient text-white flex items-center justify-center font-bold text-base shadow-md">P</div>
            </div>
          </div>
          <nav className="flex-1 px-3 py-4 overflow-y-auto">
            <ul className={`space-y-2 flex flex-col ${sidebarCollapsed ? 'items-center' : 'items-start pl-2'}`}>
              {visibleNavigation.map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)
                return (
                  <li key={item.name} className="w-full">
                    <Link
                      to={item.href}
                      title={item.name}
                      className={`group flex items-center ${sidebarCollapsed ? 'justify-center w-10 h-10 mx-auto' : 'justify-start w-full px-3 py-2'} rounded-xl transition-all duration-200 ${
                        active
                            ? 'bg-brand-gradient text-white shadow-md'
                          : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${active ? 'text-white' : ''} transition-colors`} />
                      {!sidebarCollapsed && (
                        <span className={`ml-3 text-sm font-medium ${active ? 'text-white' : 'text-gray-700'}`}>
                          {item.name}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          {/* user section intentionally removed - compact icon-only sidebar per design */}
        </div>
      </div>

      {/* Main content */}
      <div className={`${sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'} flex flex-col flex-1 transition-all duration-300`}>
        {/* Top Navbar - Mobile */}
        <div className="sticky top-0 z-10 flex-shrink-0 flex h-16 bg-white shadow lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="px-4 border-r border-gray-200 text-gray-500 focus:outline-none"
          >
            <Menu size={22} />
          </button>
          <div className="flex-1 flex items-center justify-between px-4">
            <span className="text-xl font-bold text-primary-600">Patrimon</span>
            
            {/* Mobile right section */}
            <div className="flex items-center space-x-2">
              
              {/* Companies Link - Mobile (hidden for collaborators) */}
              { !isCollaborator && (
                <Link
                  to="/companies"
                  className={`flex items-center p-2 rounded-md ${
                    isActive('/companies')
                      ? 'bg-gray-100 text-gray-900'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Building2 size={18} />
                </Link>
              )}

              {/* Language selector - Mobile */}
              <div className="relative">
                <button
                  onClick={() => setLanguageMenuOpen(!languageMenuOpen)}
                  className="flex items-center space-x-1 text-sm text-gray-700 hover:text-gray-900 p-2 rounded-md hover:bg-gray-100"
                >
                  <Globe size={18} />
                  <span className="uppercase">{language}</span>
                </button>
                {languageMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 max-h-64 overflow-y-auto">
                    {supportedLanguages && supportedLanguages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => {
                          changeLanguage(lang.code);
                          setLanguageMenuOpen(false);
                        }}
                        className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 ${
                          language === lang.code ? 'bg-gray-50 text-gray-700 font-semibold' : 'text-gray-700'
                        }`}
                      >
                        <span className="mr-2">{lang.flag}</span>
                        {lang.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Top Navbar - Desktop */}
        <div className="hidden lg:block sticky top-0 z-10 flex-shrink-0 bg-white border-b border-gray-200 shadow-sm">
          <div className="flex items-center justify-between h-16 px-6">
            {/* Left section */}
            <div className="flex items-center space-x-4">
              <h1 className="text-lg font-semibold text-gray-800">
                {/* Page title can be added here dynamically */}
              </h1>
            </div>

            {/* Right section - Users, Companies Link, Company Selector, Language, User */}
            <div className="flex items-center space-x-4">
                {/* Users link (re-added to topbar) - hidden for collaborators */}
                { !isCollaborator && (
                  <Link
                    to="/users"
                    className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg text-base font-medium transition-all ${
                      isActive('/users')
                        ? 'bg-primary-50 text-primary-700 shadow-sm'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Users size={20} />
                    <span>{t('users')}</span>
                  </Link>
                )}

              {/* Companies Link (hidden for collaborators) */}
              { !isCollaborator && (
                <Link
                  to="/companies"
                  className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg text-base font-medium transition-all ${
                    isActive('/companies')
                      ? 'bg-primary-50 text-primary-700 shadow-sm'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Building2 size={20} />
                  <span>{t('companies')}</span>
                </Link>
              )}

              {/* Company selector dropdown */}
              {companies.length > 0 && (
                <div className="relative" ref={companyMenuRef}>
                  <button
                    onClick={() => setCompanyMenuOpen(!companyMenuOpen)}
                    className="flex items-center space-x-3 bg-gray-50 px-4 py-2.5 rounded-lg hover:bg-gray-100 transition-all border border-gray-200"
                  >
                    <Building2 size={20} className="text-primary-600" />
                    <span className="text-base font-medium text-gray-900">
                      {selectedCompany?.name || t('selectCompany')}
                    </span>
                    <ChevronDown size={18} className={`text-gray-500 transition-transform ${companyMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  
                  {companyMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl py-2 z-50 border border-gray-200 max-h-96 overflow-y-auto">
                      {companies.map(company => (
                        <Link
                          key={company.id}
                          to={`/companies/${company.id}`}
                          onClick={() => {
                            selectCompany(company);
                            setCompanyMenuOpen(false);
                          }}
                          className={`block px-4 py-3 text-base hover:bg-gray-50 transition-colors ${
                            selectedCompany?.id === company.id ? 'bg-primary-50 text-primary-700 font-medium' : 'text-gray-700'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <Building2 size={18} className={selectedCompany?.id === company.id ? 'text-primary-600' : 'text-gray-400'} />
                              <span>{company.name}</span>
                            </div>
                            {selectedCompany?.id === company.id && (
                              <svg className="w-5 h-5 text-primary-600" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            )}
                          </div>
                          {company.description && (
                            <p className="mt-1 text-sm text-gray-500 truncate">{company.description}</p>
                          )}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
              
              {/* Language selector */}
              <div className="relative" ref={languageMenuRef}>
                <button
                  onClick={() => !isLoadingTranslations && setLanguageMenuOpen(!languageMenuOpen)}
                  disabled={isLoadingTranslations}
                  className={`flex items-center space-x-2 text-base text-gray-700 hover:text-gray-900 px-4 py-2.5 rounded-lg hover:bg-gray-100 transition-all ${isLoadingTranslations ? 'opacity-50 cursor-wait' : ''}`}
                >
                  {isLoadingTranslations ? (
                    <div className="animate-spin h-5 w-5 border-2 border-primary-600 border-t-transparent rounded-full"></div>
                  ) : (
                    <Globe size={20} />
                  )}
                  <span className="font-medium uppercase">{language}</span>
                  <ChevronDown size={16} className={`transition-transform ${languageMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {languageMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl py-2 z-50 border border-gray-200 max-h-96 overflow-y-auto">
                    {supportedLanguages && supportedLanguages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => {
                          changeLanguage(lang.code);
                          setLanguageMenuOpen(false);
                        }}
                        className={`block w-full text-left px-4 py-2.5 text-base hover:bg-gray-50 transition-colors ${
                          language === lang.code ? 'bg-primary-50 text-primary-700 font-semibold' : 'text-gray-700'
                        }`}
                      >
                        <span className="mr-2">{lang.flag}</span>
                        {lang.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* User menu */}
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-3"
                >
                        <div className="flex items-center space-x-3 px-2 py-1">
                        <div className="h-10 w-10 rounded-full bg-brand-gradient flex items-center justify-center text-white font-semibold shadow-md text-base">
                          {user?.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="text-left">
                          <p className="text-base font-semibold text-gray-900">{user?.name}</p>
                          <p className="text-sm text-gray-500 capitalize">
                            {user?.roles?.[0]?.name ? t(user.roles[0].name) : t('collaborator')}
                          </p>
                        </div>
                      </div>
                  <ChevronDown size={18} className={`text-gray-400 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl py-2 z-50 border border-gray-200">
                    <div className="px-4 py-3 border-b border-gray-200">
                      <p className="text-base font-semibold text-gray-900">{user?.name}</p>
                      <p className="text-sm text-gray-500 truncate mt-0.5">{user?.email}</p>
                      <p className="text-sm text-primary-600 capitalize font-medium mt-1">
                        {user?.roles?.[0]?.name ? t(user.roles[0].name) : t('collaborator')}
                      </p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center space-x-3 px-4 py-3 text-base text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <User size={18} />
                      <span>{t('profile')}</span>
                    </Link>
                    <hr className="my-2 border-gray-200" />
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="flex items-center space-x-3 w-full text-left px-4 py-3 text-base text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut size={18} />
                      <span>{t('logout')}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <main className="flex-1">
          <div className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
