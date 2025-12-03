import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { assetService, companyService, categoryService } from '../../services'
import { usePermission } from '../../contexts/PermissionContext'
import { useLanguage } from '../../contexts/LanguageContext'
import Button from '../../components/Common/Button'
import { Package, MapPin, Building2, User, Eye, Edit } from 'lucide-react'
import { toast } from 'react-hot-toast'

export default function AssetListNew() {
  const navigate = useNavigate()
  const { hasRole } = usePermission()
  const { t } = useLanguage()
  const [assets, setAssets] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [companies, setCompanies] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedCompany, setSelectedCompany] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchAssets()
    fetchCategories()
    if (hasRole('super_admin') || hasRole('admin')) {
      fetchCompanies()
    }
  }, [])

  useEffect(() => {
    fetchAssets()
  }, [selectedCompany, selectedStatus, selectedCategory, searchTerm])

  const fetchCompanies = async () => {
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

  const fetchCategories = async () => {
    try {
      const response = await categoryService.getAll()
      const normalize = (res) => {
        if (Array.isArray(res)) return res
        if (res && Array.isArray(res.data)) return res.data
        if (res && Array.isArray(res.data?.data)) return res.data.data
        return []
      }
      const categoryList = normalize(response)
      setCategories(categoryList)
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const normalize = (res) => {
    if (Array.isArray(res)) return res
    if (res && Array.isArray(res.data)) return res.data
    if (res && Array.isArray(res.data?.data)) return res.data.data
    return []
  }

  const fetchAssets = async () => {
    try {
      setIsLoading(true)
      const params = {}
      if (selectedCompany) params.company_id = selectedCompany
      if (selectedStatus) params.status = selectedStatus
      if (selectedCategory) params.category_id = selectedCategory
      if (searchTerm) params.search = searchTerm
      
      const res = await assetService.getAll(params)
      const data = normalize(res)
      setAssets(data)
    } catch (err) {
      console.error(err)
      toast.error(t('error_loading_assets'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleResetFilters = () => {
    setSelectedCompany('')
    setSelectedStatus('')
    setSelectedCategory('')
    setSearchTerm('')
  }

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'available':
        return 'bg-green-100 text-green-800';
      case 'in_use':
        return 'bg-primary-100 text-primary-800';
      case 'maintenance':
        return 'bg-yellow-100 text-yellow-800';
      case 'retired':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'available':
        return t('available');
      case 'in_use':
        return t('in_use');
      case 'maintenance':
        return t('in_maintenance');
      case 'retired':
        return t('retired');
      default:
        return status;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 lg:p-8">
      <div className="w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">{t('assets')}</h1>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Button onClick={() => navigate('/assets/create')} className="w-full sm:w-auto">
              {t('new_asset')}
            </Button>
            <Button variant="outline" onClick={fetchAssets} className="w-full sm:w-auto">
              {t('refresh')}
            </Button>
          </div>
        </div>

        {/* Filtres */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Filtre Entreprise (super_admin/admin uniquement) */}
            {(hasRole('super_admin') || hasRole('admin')) && companies.length > 0 && (
              <div>
                <label htmlFor="company-filter" className="block text-sm font-medium text-gray-700 mb-2">
                  {t('company')}
                </label>
                <select
                  id="company-filter"
                  value={selectedCompany}
                  onChange={(e) => setSelectedCompany(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">{t('all_feminine')}</option>
                  {companies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Filtre Statut */}
            <div>
              <label htmlFor="status-filter" className="block text-sm font-medium text-gray-700 mb-2">
                {t('status')}
              </label>
                <select
                id="status-filter"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">{t('all_masculine')}</option>
                <option value="available">{t('available')}</option>
                <option value="in_use">{t('in_use')}</option>
                <option value="maintenance">{t('in_maintenance')}</option>
                <option value="retired">{t('retired')}</option>
              </select>
            </div>

            {/* Filtre Catégorie */}
            <div>
              <label htmlFor="category-filter" className="block text-sm font-medium text-gray-700 mb-2">
                {t('column_category')}
              </label>
                <select
                id="category-filter"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">{t('all_feminine')}</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Recherche */}
            <div>
              <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-2">
                {t('search')}
              </label>
              <input
                type="text"
                id="search"
                placeholder={t('search_placeholder_assets')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          {/* Bouton Réinitialiser */}
          {(selectedCompany || selectedStatus || selectedCategory || searchTerm) && (
            <div className="mt-4 flex justify-end">
              <Button variant="outline" onClick={handleResetFilters} className="text-sm">
                {t('reset_filters')}
              </Button>
            </div>
          )}
        </div>

        {/* Tableau des actifs */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('column_asset')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('column_serial_number')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('column_category')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('column_location')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('column_company')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('column_responsible')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('column_status')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('column_purchase_price')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('column_actions')}
                  </th>
                </tr>
              </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan="9" className="px-6 py-4 text-center text-gray-500">
                    <div className="flex justify-center items-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                      <span className="ml-2">{t('loading')}</span>
                    </div>
                  </td>
                </tr>
              ) : assets.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-4 text-center text-gray-500">
                    {t('no_assets_found')}
                  </td>
                </tr>
              ) : (
                assets.map((asset) => (
                  <tr 
                    key={asset.id} 
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                            <Package className="h-5 w-5 text-primary-600" />
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-base font-semibold text-gray-900">
                            {asset.name}
                          </div>
                          {asset.asset_tag && (
                            <div className="text-sm text-gray-500 mt-0.5">
                              Tag: {asset.asset_tag}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-base text-gray-700">{asset.serial_number || <span className="text-gray-400 italic">{t('not_provided')}</span>}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-base text-gray-700">
                        <Package className="h-4 w-4 text-gray-400 mr-2" />
                        {asset.category?.name || <span className="text-gray-400 italic">{t('not_assigned')}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-base text-gray-900">
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 text-gray-400 mr-2 flex-shrink-0" />
                          <div>
                            {asset.location ? (
                              <>
                                <div className="font-medium">{asset.location.name}</div>
                                {(asset.location.city || asset.location.country) && (
                                  <div className="text-sm text-gray-500">
                                    {asset.location.city && <span>{asset.location.city}</span>}
                                    {asset.location.city && asset.location.country && <span>, </span>}
                                    {asset.location.country && <span>{asset.location.country}</span>}
                                  </div>
                                )}
                              </>
                            ) : (
                              <span className="text-gray-400 italic">{t('not_assigned')}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-base text-gray-700">
                        <Building2 className="h-4 w-4 text-gray-400 mr-2" />
                        {asset.company?.name || <span className="text-gray-400 italic">{t('not_assigned')}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-base text-gray-700">
                        <User className="h-4 w-4 text-gray-400 mr-2" />
                        {asset.assigned_user?.name || asset.assignedUser?.name || <span className="text-gray-400 italic">{t('not_assigned')}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-sm leading-5 font-semibold rounded-full ${getStatusBadgeColor(asset.status)}`}>
                        {getStatusLabel(asset.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-base font-medium text-gray-900">
                        {asset.purchase_price ? `${parseFloat(asset.purchase_price).toFixed(2)} €` : <span className="text-gray-400 italic">{t('not_provided')}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/assets/${asset.id}`);
                          }}
                          className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded-md transition-colors"
                          title={t('view_details')}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          {t('view')}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/assets/${asset.id}/edit`);
                          }}
                          className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-green-600 hover:text-green-900 hover:bg-green-50 rounded-md transition-colors"
                          title={t('edit_asset')}
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          {t('edit')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </div>
  )
}
