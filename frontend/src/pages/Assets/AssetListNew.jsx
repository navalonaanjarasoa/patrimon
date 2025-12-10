import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { assetService, companyService, categoryService } from '../../services'
import { usePermission } from '../../contexts/PermissionContext'
import { useLanguage } from '../../contexts/LanguageContext'
import Button from '../../components/Common/Button'
import { Package, MapPin, Building2, User, Edit } from 'lucide-react'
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header moderne */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-1">{t('assets')}</h1>
              <p className="text-sm text-gray-500">
                {assets.length} {assets.length > 1 ? 'actifs' : 'actif'} {isLoading && '· Chargement...'}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={fetchAssets}
                className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 shadow-sm"
              >
                {t('refresh')}
              </button>
              <button
                onClick={() => navigate('/assets/create')}
                className="px-5 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-purple-700 rounded-lg hover:from-purple-700 hover:to-purple-800 transition-all duration-200 shadow-md hover:shadow-lg"
              >
                + {t('new_asset')}
              </button>
            </div>
          </div>
        </div>

        {/* Filtres modernes en cartes */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Filtre Entreprise */}
            {(hasRole('super_admin') || hasRole('admin')) && companies.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                  {t('company')}
                </label>
                <select
                  value={selectedCompany}
                  onChange={(e) => setSelectedCompany(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-gray-50 hover:bg-white transition-colors"
                >
                  <option value="">Toutes</option>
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
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                {t('status')}
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-gray-50 hover:bg-white transition-colors"
              >
                <option value="">Tous</option>
                <option value="available">Disponible</option>
                <option value="in_use">En utilisation</option>
                <option value="maintenance">En maintenance</option>
                <option value="retired">Retiré</option>
              </select>
            </div>

            {/* Filtre Catégorie */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                {t('column_category')}
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-gray-50 hover:bg-white transition-colors"
              >
                <option value="">Toutes</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Recherche */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                {t('search')}
              </label>
              <input
                type="text"
                placeholder="Nom ou numéro de série..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-gray-50 hover:bg-white transition-colors"
              />
            </div>
          </div>

          {/* Bouton Reset */}
          {(selectedCompany || selectedStatus || selectedCategory || searchTerm) && (
            <div className="mt-4 flex justify-end">
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 text-xs font-medium text-gray-600 hover:text-gray-800 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Réinitialiser les filtres
              </button>
            </div>
          )}
        </div>

        {/* Liste des actifs en cartes */}
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
          </div>
        ) : assets.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun actif trouvé</h3>
            <p className="text-sm text-gray-500 mb-6">Commencez par créer votre premier actif</p>
            <button
              onClick={() => navigate('/assets/create')}
              className="px-5 py-2.5 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors"
            >
              + Nouvel actif
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {assets.map((asset) => (
              <div
                key={asset.id}
                onClick={() => navigate(`/assets/${asset.id}`)}
                className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-gray-300 transition-all duration-200 cursor-pointer overflow-hidden group"
              >
                <div className="p-4">
                  {/* En-tête de la carte - Plus compact */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center flex-1 min-w-0">
                      <div className="flex-shrink-0 h-10 w-10 rounded-lg bg-gradient-to-br from-purple-100 to-purple-200 flex items-center justify-center">
                        <Package className="h-4 w-4 text-purple-600" />
                      </div>
                      <div className="ml-2.5 flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-gray-900 group-hover:text-purple-600 transition-colors truncate">
                          {asset.name}
                        </h3>
                        <p className="text-xs text-gray-500 truncate">
                          {asset.serial_number || asset.asset_tag || 'N/A'}
                        </p>
                      </div>
                    </div>
                    <span className={`ml-2 px-2 py-0.5 text-xs font-medium rounded-full whitespace-nowrap ${getStatusBadgeColor(asset.status)}`}>
                      {getStatusLabel(asset.status)}
                    </span>
                  </div>

                  {/* Informations en colonnes - Plus compact */}
                  <div className="space-y-2 mb-3">
                    {/* Ligne 1: Catégorie et Emplacement */}
                    <div className="grid grid-cols-2 gap-2">
                      {/* Catégorie */}
                      <div className="flex items-center min-w-0">
                        <div className="flex-shrink-0 h-6 w-6 rounded-md bg-gray-50 flex items-center justify-center mr-1.5">
                          <Package className="h-3 w-3 text-gray-500" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500 leading-tight">Catégorie</p>
                          <p className="text-xs font-medium text-gray-900 truncate">{asset.category?.name || 'N/A'}</p>
                        </div>
                      </div>

                      {/* Emplacement */}
                      <div className="flex items-center min-w-0">
                        <div className="flex-shrink-0 h-6 w-6 rounded-md bg-gray-50 flex items-center justify-center mr-1.5">
                          <MapPin className="h-3 w-3 text-gray-500" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500 leading-tight">Emplacement</p>
                          <p className="text-xs font-medium text-gray-900 truncate">{asset.location?.name || 'N/A'}</p>
                        </div>
                      </div>
                    </div>

                    {/* Ligne 2: Entreprise et Responsable */}
                    <div className="grid grid-cols-2 gap-2">
                      {/* Entreprise */}
                      <div className="flex items-center min-w-0">
                        <div className="flex-shrink-0 h-6 w-6 rounded-md bg-gray-50 flex items-center justify-center mr-1.5">
                          <Building2 className="h-3 w-3 text-gray-500" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500 leading-tight">Entreprise</p>
                          <p className="text-xs font-medium text-gray-900 truncate">{asset.company?.name || 'N/A'}</p>
                        </div>
                      </div>

                      {/* Responsable */}
                      <div className="flex items-center min-w-0">
                        <div className="flex-shrink-0 h-6 w-6 rounded-md bg-gray-50 flex items-center justify-center mr-1.5">
                          <User className="h-3 w-3 text-gray-500" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500 leading-tight">Responsable</p>
                          <p className="text-xs font-medium text-gray-900 truncate">
                            {asset.assigned_user?.name || asset.assignedUser?.name || 'Non défini'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Footer avec prix et action - Plus compact */}
                  <div className="flex items-center justify-between pt-2.5 border-t border-gray-100">
                    <div>
                      <p className="text-xs text-gray-500">Prix d'achat</p>
                      <p className="text-sm font-bold text-gray-900">
                        {asset.purchase_price ? `${parseFloat(asset.purchase_price).toFixed(2)} €` : 'N/A'}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (asset.status === 'maintenance') {
                          toast.error('Impossible de modifier un actif en maintenance');
                          return;
                        }
                        navigate(`/assets/${asset.id}/edit`);
                      }}
                      disabled={asset.status === 'maintenance'}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 flex items-center gap-1 ${
                        asset.status === 'maintenance'
                          ? 'text-gray-400 bg-gray-100 cursor-not-allowed'
                          : 'text-white bg-purple-600 hover:bg-purple-700'
                      }`}
                    >
                      <Edit className="h-3 w-3" />
                      Modifier
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
