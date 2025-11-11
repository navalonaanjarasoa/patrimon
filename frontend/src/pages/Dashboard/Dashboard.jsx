import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { dashboardService } from '../../services'
import { Package, Wrench, AlertCircle, TrendingUp, DollarSign } from 'lucide-react'
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend } from 'chart.js'
import { Pie, Line } from 'react-chartjs-2'

// Register ChartJS components
ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend)

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        console.log('📊 Fetching dashboard stats...');
        const data = await dashboardService.getStats()
        console.log('📊 Dashboard stats response:', data);
        console.log('📊 Assets by category:', data?.assetsByCategory);
        console.log('📊 Assets by status:', data?.assetsByStatus);
        console.log('📊 Cost summary:', data?.costSummary);
        setStats(data)
      } catch (error) {
        console.error('❌ Error fetching stats:', error)
        console.error('❌ Error details:', error.response?.data);
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const statCards = [
    {
      name: 'Total Actifs',
      value: stats?.totalAssets || '0',
      icon: Package,
      color: 'bg-blue-500',
    },
    {
      name: 'En Maintenance',
      value: stats?.assetsInMaintenance || '0',
      icon: Wrench,
      color: 'bg-yellow-500',
    },
    {
      name: 'Maintenances Dues',
      value: stats?.dueMaintenance || '0',
      icon: AlertCircle,
      color: 'bg-red-500',
    },
    {
      name: 'Valeur Totale',
      value: `${parseFloat(stats?.totalValue || 0).toLocaleString('fr-FR')} €`,
      icon: TrendingUp,
      color: 'bg-green-500',
    },
  ]

  // Chart data for assets by category
  const categoryChartData = stats?.assetsByCategory && stats.assetsByCategory.length > 0 ? {
    labels: stats.assetsByCategory.map(c => c.category),
    datasets: [{
      label: 'Actifs par Catégorie',
      data: stats.assetsByCategory.map(c => c.count),
      backgroundColor: [
        'rgba(255, 99, 132, 0.6)',
        'rgba(54, 162, 235, 0.6)',
        'rgba(255, 206, 86, 0.6)',
        'rgba(75, 192, 192, 0.6)',
        'rgba(153, 102, 255, 0.6)',
        'rgba(255, 159, 64, 0.6)',
      ],
      borderColor: [
        'rgba(255, 99, 132, 1)',
        'rgba(54, 162, 235, 1)',
        'rgba(255, 206, 86, 1)',
        'rgba(75, 192, 192, 1)',
        'rgba(153, 102, 255, 1)',
        'rgba(255, 159, 64, 1)',
      ],
      borderWidth: 1,
    }]
  } : null

  // Chart data for maintenance trends
  const maintenanceTrendsData = stats?.maintenanceTrends && stats.maintenanceTrends.length > 0 ? {
    labels: stats.maintenanceTrends.map(t => t.month),
    datasets: [
      {
        label: 'Nombre de Maintenances',
        data: stats.maintenanceTrends.map(t => t.count),
        borderColor: 'rgb(54, 162, 235)',
        backgroundColor: 'rgba(54, 162, 235, 0.5)',
        yAxisID: 'y',
      },
      {
        label: 'Coût Total (€)',
        data: stats.maintenanceTrends.map(t => parseFloat(t.total_cost)),
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgba(255, 99, 132, 0.5)',
        yAxisID: 'y1',
      },
    ]
  } : null

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Bienvenue, {user?.name}
        </h1>
        <p className="mt-2 text-gray-600">
          Voici un aperçu de vos actifs
        </p>
      </div>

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
                <p className="text-sm text-gray-600">Coût d'Acquisition Total</p>
                <p className="text-xl font-bold text-gray-900">
                  {parseFloat(stats.costSummary.total_purchase_cost).toLocaleString('fr-FR')} €
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Coût Maintenance Total</p>
                <p className="text-xl font-bold text-gray-900">
                  {parseFloat(stats.costSummary.total_maintenance_cost).toLocaleString('fr-FR')} €
                </p>
              </div>
              <Wrench className="w-8 h-8 text-orange-600" />
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Valeur Moyenne par Actif</p>
                <p className="text-xl font-bold text-gray-900">
                  {parseFloat(stats.costSummary.average_asset_value).toLocaleString('fr-FR')} €
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600" />
            </div>
          </div>
        </div>
      )}

      {/* Charts and Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Assets by Category Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Actifs par Catégorie
          </h3>
          {categoryChartData ? (
            <div className="flex justify-center">
              <div style={{ maxWidth: '300px', maxHeight: '300px' }}>
                <Pie data={categoryChartData} options={{ responsive: true, maintainAspectRatio: true }} />
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">Aucune donnée de catégorie disponible</p>
              <p className="text-sm text-gray-400 mt-1">Ajoutez des catégories à vos actifs</p>
            </div>
          )}
        </div>

        {/* Assets by Status */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Actifs par Statut
          </h3>
          {stats?.assetsByStatus && stats.assetsByStatus.length > 0 ? (
            <div className="space-y-4">
              {stats.assetsByStatus.map((item) => {
                const statusLabels = {
                  available: { label: 'Disponible', color: 'bg-green-500' },
                  in_use: { label: 'En Utilisation', color: 'bg-blue-500' },
                  maintenance: { label: 'En Maintenance', color: 'bg-yellow-500' },
                  retired: { label: 'Retiré', color: 'bg-gray-500' },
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
              <p className="text-gray-500">Aucune donnée de statut disponible</p>
            </div>
          )}
        </div>
      </div>

      {/* Maintenance Trends */}
      {maintenanceTrendsData && (
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Tendances Maintenance (6 derniers mois)
          </h3>
          <Line 
            data={maintenanceTrendsData} 
            options={{ 
              responsive: true,
              interaction: {
                mode: 'index',
                intersect: false,
              },
              stacked: false,
              scales: {
                y: {
                  type: 'linear',
                  display: true,
                  position: 'left',
                  title: {
                    display: true,
                    text: 'Nombre de Maintenances'
                  }
                },
                y1: {
                  type: 'linear',
                  display: true,
                  position: 'right',
                  grid: {
                    drawOnChartArea: false,
                  },
                  title: {
                    display: true,
                    text: 'Coût Total (€)'
                  }
                },
              },
            }} 
          />
        </div>
      )}

      {/* Recent Activities and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activities */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Activités Récentes
          </h3>
          {stats?.recentActivities && stats.recentActivities.length > 0 ? (
            <div className="space-y-3">
              {stats.recentActivities.slice(0, 5).map((activity) => (
                <div key={activity.id} className="flex items-start border-b border-gray-200 pb-3 last:border-0">
                  <Wrench className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {activity.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      {activity.asset_name} • {activity.performed_date}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-gray-900 ml-2">
                    {parseFloat(activity.cost || 0).toLocaleString('fr-FR')} €
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">Aucune activité récente</p>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Actions Rapides
          </h3>
          <div className="space-y-3">
            <Link
              to="/assets/create"
              className="block p-3 bg-primary-50 hover:bg-primary-100 rounded-md transition-colors"
            >
              <p className="font-medium text-primary-900">Ajouter un actif</p>
              <p className="text-sm text-primary-700">Enregistrer un nouveau bien</p>
            </Link>
            <Link
              to="/maintenance"
              className="block p-3 bg-yellow-50 hover:bg-yellow-100 rounded-md transition-colors"
            >
              <p className="font-medium text-yellow-900">Planifier une maintenance</p>
              <p className="text-sm text-yellow-700">Créer un plan de maintenance préventive</p>
            </Link>
            <Link
              to="/tco"
              className="block p-3 bg-green-50 hover:bg-green-100 rounded-md transition-colors"
            >
              <p className="font-medium text-green-900">Consulter le TCO</p>
              <p className="text-sm text-green-700">Voir les coûts totaux de possession</p>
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
                Plan: {user.subscriptions[0].plan_name}
              </h3>
              <p className="text-sm opacity-90">
                Statut: {user.subscriptions[0].status === 'trial' ? 'Période d\'essai' : 'Actif'}
              </p>
              {user.subscriptions[0].end_date && (
                <p className="text-sm opacity-90">
                  Expire le: {new Date(user.subscriptions[0].end_date).toLocaleDateString('fr-FR')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
