import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend } from 'chart.js'
import { Pie, Bar, Line } from 'react-chartjs-2'
import { DollarSign, TrendingUp, Package, AlertCircle } from 'lucide-react'
import api from '../../services/api'
import toast from 'react-hot-toast'

// Register ChartJS components
ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend)

export default function TcoPage() {
  const [tcoData, setTcoData] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [dataResponse, summaryResponse] = await Promise.all([
        api.get('/tco'),
        api.get('/tco/summary')
      ])
      setTcoData(dataResponse.data)
      setSummary(summaryResponse.data)
    } catch (error) {
      console.error('Error fetching TCO data:', error)
      toast.error('Erreur lors du chargement des données TCO')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Prepare chart data
  const categoryChartData = summary?.by_category ? {
    labels: summary.by_category.map(c => c.category),
    datasets: [{
      label: 'TCO par catégorie',
      data: summary.by_category.map(c => parseFloat(c.total_tco)),
      backgroundColor: [
        'rgba(255, 99, 132, 0.6)',
        'rgba(54, 162, 235, 0.6)',
        'rgba(255, 206, 86, 0.6)',
        'rgba(75, 192, 192, 0.6)',
        'rgba(153, 102, 255, 0.6)',
      ],
      borderColor: [
        'rgba(255, 99, 132, 1)',
        'rgba(54, 162, 235, 1)',
        'rgba(255, 206, 86, 1)',
        'rgba(75, 192, 192, 1)',
        'rgba(153, 102, 255, 1)',
      ],
      borderWidth: 1,
    }]
  } : null

  const costBreakdownData = summary?.summary ? {
    labels: ['CAPEX', 'OPEX', 'Maintenance'],
    datasets: [{
      label: 'Répartition des coûts',
      data: [
        parseFloat(summary.summary.total_capex || 0),
        parseFloat(summary.summary.total_opex || 0),
        parseFloat(summary.summary.total_maintenance || 0),
      ],
      backgroundColor: [
        'rgba(255, 99, 132, 0.6)',
        'rgba(54, 162, 235, 0.6)',
        'rgba(75, 192, 192, 0.6)',
      ],
    }]
  } : null

  const topAssetsData = {
    labels: tcoData.slice(0, 10).map(item => item.asset?.name || 'N/A'),
    datasets: [{
      label: 'TCO Total (€)',
      data: tcoData.slice(0, 10).map(item => parseFloat(item.tco_total)),
      backgroundColor: 'rgba(54, 162, 235, 0.6)',
      borderColor: 'rgba(54, 162, 235, 1)',
      borderWidth: 1,
    }]
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">TCO (Total Cost of Ownership)</h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Actifs avec TCO</p>
              <p className="text-2xl font-bold text-gray-900">
                {summary?.summary?.total_assets || 0}
              </p>
            </div>
            <Package className="w-10 h-10 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">TCO Total</p>
              <p className="text-2xl font-bold text-gray-900">
                {parseFloat(summary?.summary?.total_tco || 0).toLocaleString('fr-FR')} €
              </p>
            </div>
            <DollarSign className="w-10 h-10 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">TCO Moyen</p>
              <p className="text-2xl font-bold text-gray-900">
                {parseFloat(summary?.summary?.average_tco || 0).toLocaleString('fr-FR')} €
              </p>
            </div>
            <TrendingUp className="w-10 h-10 text-purple-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">TCO Annuel Moyen</p>
              <p className="text-2xl font-bold text-gray-900">
                {parseFloat(summary?.summary?.average_annual_tco || 0).toLocaleString('fr-FR')} €
              </p>
            </div>
            <AlertCircle className="w-10 h-10 text-orange-600" />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TCO by Category */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">TCO par Catégorie</h2>
          {categoryChartData && summary.by_category.length > 0 ? (
            <Pie data={categoryChartData} options={{ responsive: true, maintainAspectRatio: true }} />
          ) : (
            <div className="text-center py-12 text-gray-500">
              Aucune donnée de catégorie disponible
            </div>
          )}
        </div>

        {/* Cost Breakdown */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Répartition des Coûts</h2>
          {costBreakdownData ? (
            <Pie data={costBreakdownData} options={{ responsive: true, maintainAspectRatio: true }} />
          ) : (
            <div className="text-center py-12 text-gray-500">
              Aucune donnée disponible
            </div>
          )}
        </div>
      </div>

      {/* Top 10 Assets by TCO */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Top 10 Actifs par TCO</h2>
        {tcoData.length > 0 ? (
          <Bar 
            data={topAssetsData} 
            options={{ 
              responsive: true, 
              maintainAspectRatio: true,
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    callback: function(value) {
                      return value.toLocaleString('fr-FR') + ' €'
                    }
                  }
                }
              },
              plugins: {
                tooltip: {
                  callbacks: {
                    label: function(context) {
                      return context.parsed.y.toLocaleString('fr-FR') + ' €'
                    }
                  }
                }
              }
            }} 
          />
        ) : (
          <div className="text-center py-12 text-gray-500">
            Aucun actif avec TCO
          </div>
        )}
      </div>

      {/* Detailed Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Détails TCO par Actif</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actif</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Catégorie</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">CAPEX</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">OPEX</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Maintenance</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">TCO Total</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">TCO Annuel</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {tcoData.length > 0 ? (
                tcoData.map((item) => {
                  const capex = parseFloat(item.capex_purchase_price || 0) + 
                               parseFloat(item.capex_installation || 0) + 
                               parseFloat(item.capex_training || 0) + 
                               parseFloat(item.capex_other || 0)
                  const opex = parseFloat(item.opex_energy || 0) + 
                              parseFloat(item.opex_consumables || 0) + 
                              parseFloat(item.opex_insurance || 0) + 
                              parseFloat(item.opex_other || 0)
                  const maintenance = parseFloat(item.maintenance_preventive || 0) + 
                                    parseFloat(item.maintenance_corrective || 0) + 
                                    parseFloat(item.maintenance_parts || 0)
                  
                  return (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Link 
                          to={`/assets/${item.asset?.id}`} 
                          className="text-blue-600 hover:text-blue-900 font-medium"
                        >
                          {item.asset?.name || 'N/A'}
                        </Link>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {item.asset?.category?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {capex.toLocaleString('fr-FR')} €
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {opex.toLocaleString('fr-FR')} €
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {maintenance.toLocaleString('fr-FR')} €
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 text-right">
                        {parseFloat(item.tco_total).toLocaleString('fr-FR')} €
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {parseFloat(item.tco_annual).toLocaleString('fr-FR')} €
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        <Link
                          to={`/assets/${item.asset?.id}`}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Voir détails
                        </Link>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                    Aucune donnée TCO disponible. Les données TCO sont calculées automatiquement lors de la consultation d'un actif.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
