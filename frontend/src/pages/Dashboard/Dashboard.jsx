import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { usePermission } from '../../contexts/PermissionContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { dashboardService, companyService } from '../../services'
import { Package, Wrench, AlertCircle, TrendingUp, DollarSign, Building2, MapPin } from 'lucide-react'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js'

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

export default function Dashboard() {
  const { user } = useAuth()
  const { hasRole, isCollaborator } = usePermission()
  const { t, language } = useLanguage()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [companies, setCompanies] = useState([])
  const [selectedCompany, setSelectedCompany] = useState('')

  // Debug: log user data to check if company is loaded
  useEffect(() => {
    console.log('=== DEBUG DASHBOARD USER ===')
    console.log('User:', user)
    console.log('User.company:', user?.company)
    console.log('User.companies:', user?.companies)
  }, [user])

  // Charger les entreprises pour le filtre (admin/super_admin seulement)
  useEffect(() => {
    const fetchCompanies = async () => {
      if (hasRole('super_admin') || hasRole('admin')) {
        try {
          const response = await companyService.getAll()
          const normalize = (res) => {
            if (Array.isArray(res)) return res
            if (res && Array.isArray(res.data)) return res.data
            if (res && Array.isArray(res.data?.data)) return res.data.data
            if (res && Array.isArray(res.companies)) return res.companies
            return []
          }
          const companyList = normalize(response)
          setCompanies(companyList)
        } catch (error) {
          console.error('Error fetching companies:', error)
        }
      }
    }
    fetchCompanies()
  }, [hasRole])

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Si selectedCompany est une chaîne vide, ne pas l'inclure dans les params
        const params = {}
        if (selectedCompany && selectedCompany !== '') {
          params.company_id = selectedCompany
        }
        const data = await dashboardService.getStats(params)
        setStats(data)
      } catch (error) {
        console.error('Error fetching stats:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [selectedCompany])

  // Debug: log user data to check if company is loaded
  useEffect(() => {
    console.log('=== DEBUG DASHBOARD USER ===')
    console.log('User:', user)
    console.log('User.company:', user?.company)
    console.log('User.companies:', user?.companies)
  }, [user])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const statCards = [
    {
      name: t('total_assets'),
      value: stats?.totalAssets || '0',
      icon: Package,
      color: 'bg-primary-500',
    },
    {
      name: t('in_maintenance'),
      value: stats?.assetsInMaintenance || '0',
      icon: Wrench,
      color: 'bg-yellow-500',
    },
    {
      name: t('due_maintenance'),
      value: stats?.dueMaintenance || '0',
      icon: AlertCircle,
      color: 'bg-red-500',
    },
    {
      name: t('total_value'),
      value: `${parseFloat(stats?.totalValue || 0).toLocaleString(language === 'en' ? 'en-US' : 'fr-FR')} €`,
      icon: TrendingUp,
      color: 'bg-green-500',
    },
  ]

  return (
    <div>
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {t('welcome')}, {user?.name}
            </h1>
            <p className="mt-6 text-gray-600">
              {t('dashboard_overview')}
            </p>
          </div>
          
          {/* Filtre d'entreprise pour admin/super_admin */}
          {(hasRole('super_admin') || hasRole('admin')) && companies.length > 0 && (
            <div className="w-full md:w-64">
              <label htmlFor="company-filter" className="block text-sm font-medium text-gray-700 mb-2">
                {t('filter_by_company')}
              </label>
              <select
                id="company-filter"
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">{t('all_companies')}</option>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Section Entreprise - UNIQUEMENT pour les Collaborateurs */}
      {isCollaborator && user?.company && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6 p-4">
          <div className="flex flex-wrap items-center gap-6">
            {/* Nom de l'entreprise */}
            <div className="flex items-center space-x-2">
              <div className="bg-gray-100 p-2 rounded-lg">
                <Building2 className="h-5 w-5 text-gray-700" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">{user.company.name}</h2>
            </div>

            {/* Informations en ligne */}
            {user.company.address && (
              <div className="flex items-center space-x-2">
                <MapPin className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Adresse</p>
                  <p className="text-xs text-gray-900 font-medium">{user.company.address}</p>
                </div>
              </div>
            )}

            {user.company.tax_id && (
              <div className="flex items-center space-x-2">
                <svg className="h-4 w-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Tax ID</p>
                  <p className="text-xs text-gray-900 font-medium">{user.company.tax_id}</p>
                </div>
              </div>
            )}

            {user.company.created_at && (
              <div className="flex items-center space-x-2">
                <svg className="h-4 w-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Créé le</p>
                  <p className="text-xs text-gray-900 font-medium">
                    {new Date(user.company.created_at).toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </p>
                </div>
              </div>
            )}

            {/* Badge Actif - aligné à gauche aussi */}
            <span className="px-2.5 py-1 bg-green-50 text-green-700 text-xs font-semibold rounded-full border border-green-200">
              ● Actif
            </span>
          </div>
        </div>
      )}

      {/* Fallback: afficher les données de companies[0] si company n'existe pas encore - UNIQUEMENT pour Collaborateurs */}
      {isCollaborator && !user?.company && user?.companies && user.companies.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6 p-4">
          <div className="flex flex-wrap items-center gap-6">
            {/* Nom de l'entreprise */}
            <div className="flex items-center space-x-2">
              <div className="bg-gray-100 p-2 rounded-lg">
                <Building2 className="h-5 w-5 text-gray-700" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">{user.companies[0].name}</h2>
            </div>

            {/* Informations en ligne */}
            {user.companies[0].address && (
              <div className="flex items-center space-x-2">
                <MapPin className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Adresse</p>
                  <p className="text-xs text-gray-900 font-medium">{user.companies[0].address}</p>
                </div>
              </div>
            )}

            {user.companies[0].tax_id && (
              <div className="flex items-center space-x-2">
                <svg className="h-4 w-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Tax ID</p>
                  <p className="text-xs text-gray-900 font-medium">{user.companies[0].tax_id}</p>
                </div>
              </div>
            )}

            {user.companies[0].created_at && (
              <div className="flex items-center space-x-2">
                <svg className="h-4 w-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Créé le</p>
                  <p className="text-xs text-gray-900 font-medium">
                    {new Date(user.companies[0].created_at).toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </p>
                </div>
              </div>
            )}

            {/* Badge Actif - aligné à gauche aussi */}
            <span className="px-2.5 py-1 bg-green-50 text-green-700 text-xs font-semibold rounded-full border border-green-200">
              ● Actif
            </span>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.name} className="card">
              <div className="flex items-center">
                <div className={`${stat.color} rounded-md p-3`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                  <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Cost Summary */}
      {stats?.costSummary && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">{t('total_acquisition_cost')}</p>
                <p className="text-xl font-bold text-gray-900">
                  {parseFloat(stats.costSummary.total_purchase_cost).toLocaleString(language === 'en' ? 'en-US' : 'fr-FR')} €
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-primary-600" />
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">{t('total_maintenance_cost')}</p>
                <p className="text-xl font-bold text-gray-900">
                  {parseFloat(stats.costSummary.total_maintenance_cost).toLocaleString(language === 'en' ? 'en-US' : 'fr-FR')} €
                </p>
              </div>
              <Wrench className="w-8 h-8 text-orange-600" />
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">{t('average_value_per_asset')}</p>
                <p className="text-xl font-bold text-gray-900">
                  {parseFloat(stats.costSummary.average_asset_value).toLocaleString(language === 'en' ? 'en-US' : 'fr-FR')} €
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600" />
            </div>
          </div>
        </div>
      )}

      {/* Charts and Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Assets by Category Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h3 className="text-lg font-semibold text-gray-900">
              {t('assets_by_category')}
            </h3>
          </div>
          <div className="overflow-x-auto">
            {stats?.assetsByCategory && stats.assetsByCategory.length > 0 ? (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('category_column')}
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('assets_column')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {stats.assetsByCategory.map((category, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-3 h-3 rounded-full mr-3" style={{
                            backgroundColor: ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6'][index % 5]
                          }}></div>
                          <span className="text-sm font-medium text-gray-900">
                            {category.category || 'N/A'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                          {category.count}
                        </span>
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-gray-50 font-bold">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {t('total_row')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        {stats.assetsByCategory.reduce((sum, cat) => sum + cat.count, 0)}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div className="text-center py-12">
                <Package className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500">{t('no_category_data')}</p>
                <p className="text-sm text-gray-400 mt-1">{t('add_categories_hint')}</p>
              </div>
            )}
          </div>
        </div>

        {/* Assets by Status */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {t('assets_by_status')}
          </h3>
          {stats?.assetsByStatus && stats.assetsByStatus.length > 0 ? (
            <div className="space-y-4">
              {stats.assetsByStatus.map((item) => {
                const statusLabels = {
                  available: { label: t('available'), color: 'bg-green-500' },
                  in_use: { label: t('in_use'), color: 'bg-primary-500' },
                  maintenance: { label: t('in_maintenance'), color: 'bg-yellow-500' },
                  retired: { label: t('retired'), color: 'bg-gray-500' },
                };
                const config = statusLabels[item.status] || { label: item.status, color: 'bg-gray-500' };
                
                return (
                  <div key={item.status} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${config.color}`}></div>
                      <span className="text-sm font-medium text-gray-700">
                        {config.label}
                      </span>
                    </div>
                    <span className="text-lg font-bold text-gray-900">{item.count}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">{t('no_status_data')}</p>
            </div>
          )}
        </div>
      </div>

      {/* Maintenance Trends */}
      {stats?.maintenanceTrends && stats.maintenanceTrends.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              {t('maintenance_trends')}
            </h3>
            {stats.maintenancePeriod && stats.maintenancePeriod.first_date && stats.maintenancePeriod.last_date && (
              <span className="text-sm text-gray-600">
                {new Date(stats.maintenancePeriod.first_date).toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR')}
                {' '} - {' '}
                {new Date(stats.maintenancePeriod.last_date).toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR')}
              </span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('day')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('maintenance_count')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('total_cost')} (€)
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stats.maintenanceTrends.map((trend, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {new Date(trend.day).toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-700">
                      {trend.count}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-gray-900">
                      {parseFloat(trend.total_cost).toLocaleString(language === 'en' ? 'en-US' : 'fr-FR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })} €
                    </td>
                  </tr>
                ))}
                {/* Ligne de total */}
                <tr className="bg-gray-50 font-semibold">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {t('total')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                    {stats.maintenanceTrends.reduce((sum, t) => sum + parseInt(t.count), 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                    {stats.maintenanceTrends.reduce((sum, t) => sum + parseFloat(t.total_cost), 0).toLocaleString(language === 'en' ? 'en-US' : 'fr-FR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })} €
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent Activities and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activities */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {t('recent_activities')}
          </h3>
          {stats?.recentActivities && stats.recentActivities.length > 0 ? (
            <div className="space-y-3">
              {stats.recentActivities.slice(0, 5).map((activity) => (
                <div key={activity.id} className="flex items-start border-b border-gray-200 pb-3 last:border-0">
                  <Wrench className="w-5 h-5 text-primary-600 mt-0.5 mr-3 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {activity.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      {activity.asset_name} • {activity.performed_date}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-gray-900 ml-2">
                    {parseFloat(activity.cost || 0).toLocaleString(language === 'en' ? 'en-US' : 'fr-FR')} €
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">{t('no_recent_activities')}</p>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {t('quick_actions')}
          </h3>
          <div className="space-y-3">
            <Link
              to="/assets/create"
              className="block p-3 bg-primary-50 hover:bg-primary-100 rounded-md transition-colors"
            >
              <p className="font-medium text-primary-900">{t('add_asset')}</p>
              <p className="text-sm text-primary-700">{t('register_new_asset')}</p>
            </Link>
            <Link
              to="/maintenance"
              className="block p-3 bg-yellow-50 hover:bg-yellow-100 rounded-md transition-colors"
            >
              <p className="font-medium text-yellow-900">{t('schedule_maintenance')}</p>
              <p className="text-sm text-yellow-700">{t('create_preventive_maintenance')}</p>
            </Link>
            <Link
              to="/tco"
              className="block p-3 bg-green-50 hover:bg-green-100 rounded-md transition-colors"
            >
              <p className="font-medium text-green-900">{t('view_tco')}</p>
              <p className="text-sm text-green-700">{t('view_tco_details')}</p>
            </Link>
          </div>
        </div>
      </div>

      {/* Subscription Info */}
      {user?.subscriptions && user.subscriptions.length > 0 && (
        <div className="mt-6">
          <div className="card bg-gradient-to-r from-primary-500 to-primary-600">
            <div className="text-white">
              <h3 className="text-lg font-semibold mb-2">
                {t('plan')}: {user.subscriptions[0].plan_name}
              </h3>
              <p className="text-sm opacity-90">
                {t('status')}: {user.subscriptions[0].status === 'trial' ? t('trial_period') : t('active')}
              </p>
              {user.subscriptions[0].end_date && (
                <p className="text-sm opacity-90">
                  {t('expires_on')}: {new Date(user.subscriptions[0].end_date).toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

