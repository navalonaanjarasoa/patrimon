import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { DollarSign, TrendingUp, Package, AlertCircle, Building2, Filter } from 'lucide-react'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { useLanguage } from '../../contexts/LanguageContext'
import { useAuth } from '../../contexts/AuthContext'
import { usePermission } from '../../contexts/PermissionContext'
import Select from '../../components/Common/Select'

export default function TcoPage() {
  const [tcoData, setTcoData] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const { t, language } = useLanguage()
  const { user } = useAuth()
  const { hasRole } = usePermission()
  
  // Filter states
  const [companies, setCompanies] = useState([])
  const [selectedCompany, setSelectedCompany] = useState('')

  useEffect(() => {
    if (hasRole('super_admin') || hasRole('admin')) {
      fetchFilters()
    }
    fetchData()
  }, [])

  useEffect(() => {
    fetchData()
  }, [selectedCompany])

  const fetchFilters = async () => {
    try {
      const companiesRes = await api.get('/companies')
      
      const normalizeData = (res) => {
        if (Array.isArray(res.data)) return res.data
        if (res.data?.data && Array.isArray(res.data.data)) return res.data.data
        if (res.data?.companies) return res.data.companies
        return []
      }
      
      setCompanies(normalizeData(companiesRes))
    } catch (error) {
      console.error('Error fetching filters:', error)
    }
  }

  const fetchData = async () => {
    try {
      setLoading(true)
      
      // Build query params for filters
      const params = {}
      if (selectedCompany) params.company_id = selectedCompany
      
      const [dataResponse, summaryResponse] = await Promise.all([
        api.get('/tco', { params }),
        api.get('/tco/summary', { params })
      ])
      
      console.log('TCO Data Response:', dataResponse.data)
      console.log('TCO Summary Response:', summaryResponse.data)
      
      setTcoData(Array.isArray(dataResponse.data) ? dataResponse.data : [])
      setSummary(summaryResponse.data || { summary: {}, by_category: [] })
    } catch (error) {
      console.error('Error fetching TCO data:', error)
      toast.error(t('tco_loading_error') || 'Erreur lors du chargement des données TCO')
    } finally {
      setLoading(false)
    }
  }
  
  const handleResetFilters = () => {
    setSelectedCompany('')
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Prepare data for tables - with safe parsing
  const costBreakdown = summary?.summary ? {
    capex: parseFloat(summary.summary.total_capex || '0'),
    opex: parseFloat(summary.summary.total_opex || '0'),
    maintenance: parseFloat(summary.summary.total_maintenance || '0'),
  } : { capex: 0, opex: 0, maintenance: 0 }
  
  const totalCost = costBreakdown.capex + costBreakdown.opex + costBreakdown.maintenance
  
  // Safe number formatting helper
  const formatNumber = (value) => {
    const num = parseFloat(value || 0)
    return isNaN(num) ? '0.00' : num.toLocaleString(language === 'en' ? 'en-US' : 'fr-FR', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">{t('tco_title')}</h1>
      </div>

      {/* Filters for Super Admin and Admin */}
      {(hasRole('super_admin') || hasRole('admin')) && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-5 h-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">{t('filters') || 'Filtres'}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label={t('company') || 'Entreprise'}
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              options={[
                { value: '', label: t('all_companies') || 'Toutes les entreprises' },
                ...companies.map(company => ({ value: company.id, label: company.name }))
              ]}
            />
            <div className="flex items-end">
              <button
                onClick={handleResetFilters}
                className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                {t('reset_filters') || 'Réinitialiser'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">{t('assets_with_tco')}</p>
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
              <p className="text-sm text-gray-600">{t('total_tco')}</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(summary?.summary?.total_tco)} €
              </p>
            </div>
            <DollarSign className="w-10 h-10 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">{t('average_tco')}</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(summary?.summary?.average_tco)} €
              </p>
            </div>
            <TrendingUp className="w-10 h-10 text-purple-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">{t('average_annual_tco')}</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(summary?.summary?.average_annual_tco)} €
              </p>
            </div>
            <AlertCircle className="w-10 h-10 text-orange-600" />
          </div>
        </div>
      </div>

      {/* Tables Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TCO by Category Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <Building2 className="w-5 h-5 mr-2 text-blue-600" />
              {t('tco_by_category')}
            </h2>
          </div>
          <div className="overflow-x-auto">
            {summary?.by_category && summary.by_category.length > 0 ? (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('category_column')}
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('assets_column')}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('total_tco_column')}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('average_tco_column')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {summary.by_category.map((category, index) => (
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
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-semibold text-gray-900">
                        {formatNumber(category.total_tco)} €
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                        {formatNumber(category.average_tco)} €
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-gray-50 font-bold">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {t('total_row')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        {summary?.summary?.total_assets || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {formatNumber(summary?.summary?.total_tco)} €
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {formatNumber(summary?.summary?.average_tco)} €
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div className="text-center py-12 text-gray-500">
                {t('no_category_data_available')}
              </div>
            )}
          </div>
        </div>

        {/* Cost Breakdown Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <DollarSign className="w-5 h-5 mr-2 text-green-600" />
              {t('cost_breakdown')}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('cost_type_column')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('amount_column')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('percentage_column')}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-3 h-3 rounded-full mr-3 bg-red-500"></div>
                      <span className="text-sm font-medium text-gray-900">{t('capex_label')}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-semibold text-gray-900">
                    {formatNumber(costBreakdown.capex)} €
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                    <span className="px-2 py-1 rounded-md bg-red-100 text-red-800 font-medium">
                      {totalCost > 0 ? ((costBreakdown.capex / totalCost) * 100).toFixed(1) : '0.0'}%
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-3 h-3 rounded-full mr-3 bg-blue-500"></div>
                      <span className="text-sm font-medium text-gray-900">{t('opex_label')}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-semibold text-gray-900">
                    {formatNumber(costBreakdown.opex)} €
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                    <span className="px-2 py-1 rounded-md bg-blue-100 text-blue-800 font-medium">
                      {totalCost > 0 ? ((costBreakdown.opex / totalCost) * 100).toFixed(1) : '0.0'}%
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-3 h-3 rounded-full mr-3 bg-teal-500"></div>
                      <span className="text-sm font-medium text-gray-900">{t('maintenance_label')}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-semibold text-gray-900">
                    {formatNumber(costBreakdown.maintenance)} €
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                    <span className="px-2 py-1 rounded-md bg-teal-100 text-teal-800 font-medium">
                      {totalCost > 0 ? ((costBreakdown.maintenance / totalCost) * 100).toFixed(1) : '0.0'}%
                    </span>
                  </td>
                </tr>
                <tr className="bg-gray-50 font-bold">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {t('total_row')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                    {formatNumber(totalCost)} €
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                    <span className="px-2 py-1 rounded-md bg-gray-200 text-gray-800 font-medium">
                      100.0%
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Detailed Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">{t('tco_details_by_asset')}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('asset_column')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('category_column')}</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('capex_column')}</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('opex_column')}</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('maintenance_column')}</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('total_tco_column')}</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('annual_tco_column')}</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('actions_column')}</th>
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
                        {formatNumber(capex)} €
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {formatNumber(opex)} €
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {formatNumber(maintenance)} €
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 text-right">
                        {formatNumber(item.tco_total)} €
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {formatNumber(item.tco_annual)} €
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        <Link
                          to={`/assets/${item.asset?.id}`}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          {t('view_details')}
                        </Link>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                    {t('no_tco_data_message')}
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

