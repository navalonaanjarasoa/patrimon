import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { usePermission } from '../../contexts/PermissionContext';
import { SuperAdminOnly, AdminOnly } from '../../components/PermissionGuard';
import { useLanguage } from '../../contexts/LanguageContext';

const CompanyList = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { isSuperAdmin, isAdmin } = usePermission();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const response = await api.get('/companies');
      setCompanies(response.data.companies || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching companies:', err);
      setError(err.response?.data?.message || t('error_fetching_companies'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDeleteCompany = async (companyId) => {
    if (!window.confirm(t('delete_company_confirm'))) {
      return;
    }

    try {
      await api.delete(`/companies/${companyId}`);
      setCompanies(companies.filter(c => c.id !== companyId));
    } catch (err) {
      console.error('Error deleting company:', err);
      alert(err.response?.data?.message || t('error_deleting_company'));
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header moderne */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-1">{t('companies_title')}</h1>
              <p className="text-sm text-gray-500">
                {companies.length} {companies.length > 1 ? 'entreprises' : 'entreprise'} {loading && '· Chargement...'}
              </p>
            </div>
            
            {/* Create Button - Only for SuperAdmin and Admin */}
            {(isSuperAdmin || isAdmin) && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-5 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-purple-700 rounded-lg hover:from-purple-700 hover:to-purple-800 transition-all duration-200 shadow-md hover:shadow-lg"
              >
                + {t('create_company_button')}
              </button>
            )}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Admin Notice */}
        <AdminOnly>
          {companies.length > 0 && (
            <div className="bg-purple-50 border border-purple-200 text-purple-800 px-4 py-3 rounded-lg mb-6">
              <strong>Note:</strong> {t('admin_company_limit_notice')}
            </div>
          )}
        </AdminOnly>

        {/* Companies Grid */}
        {companies.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <svg className="mx-auto h-16 w-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">{t('no_companies_title')}</h3>
            <p className="text-sm text-gray-500 mb-6">
              {isSuperAdmin || isAdmin ? t('no_companies_superadmin') : t('no_companies_user')}
            </p>
            {(isSuperAdmin || isAdmin) && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-5 py-2.5 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors"
              >
                + Nouvelle entreprise
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies.map((company) => (
              <div
                key={company.id}
                onClick={() => navigate(`/companies/${company.id}`)}
                className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-gray-300 transition-all duration-200 cursor-pointer overflow-hidden group"
              >
                <div className="p-4">
                  {/* En-tête de la carte - Plus compact */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center flex-1 min-w-0">
                      <div className="flex-shrink-0 h-10 w-10 rounded-lg bg-gradient-to-br from-purple-100 to-purple-200 flex items-center justify-center">
                        <svg className="h-4 w-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                      </div>
                      <div className="ml-2.5 flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-gray-900 group-hover:text-purple-600 transition-colors truncate">
                          {company.name}
                        </h3>
                        <p className="text-xs text-gray-500 truncate">
                          {company.tax_id || 'N/A'}
                        </p>
                      </div>
                    </div>
                    {company.is_active ? (
                      <span className="ml-2 px-2 py-0.5 text-xs font-medium rounded-full whitespace-nowrap bg-green-100 text-green-800">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 mr-1"></span>
                        {t('active_status')}
                      </span>
                    ) : (
                      <span className="ml-2 px-2 py-0.5 text-xs font-medium rounded-full whitespace-nowrap bg-gray-100 text-gray-700">
                        {t('inactive_status')}
                      </span>
                    )}
                  </div>

                  {/* Informations en colonnes - Plus compact */}
                  <div className="space-y-2 mb-3">
                    {/* Description si présente */}
                    {company.description && (
                      <div className="pb-2 border-b border-gray-100">
                        <p className="text-xs text-gray-500 leading-tight mb-0.5">Description</p>
                        <p className="text-xs text-gray-700 line-clamp-2 leading-relaxed">
                          {company.description}
                        </p>
                      </div>
                    )}

                    {/* Ligne: Adresse */}
                    {company.address && (
                      <div className="flex items-center min-w-0">
                        <div className="flex-shrink-0 h-6 w-6 rounded-md bg-gray-50 flex items-center justify-center mr-1.5">
                          <svg className="h-3 w-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500 leading-tight">Adresse</p>
                          <p className="text-xs font-medium text-gray-900 truncate">{company.address}</p>
                        </div>
                      </div>
                    )}

                    {/* Ligne: Utilisateurs */}
                    <div className="flex items-center min-w-0">
                      <div className="flex-shrink-0 h-6 w-6 rounded-md bg-gray-50 flex items-center justify-center mr-1.5">
                        <svg className="h-3 w-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-gray-500 leading-tight">{t('users_count')}</p>
                        <p className="text-xs font-medium text-gray-900">{company.users_count || 0} utilisateurs</p>
                      </div>
                    </div>
                  </div>

                  {/* Footer avec actions - Plus compact */}
                  <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-gray-100">
                    {(isSuperAdmin || isAdmin) && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/companies/${company.id}/edit`);
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 flex items-center gap-1 text-white bg-purple-600 hover:bg-purple-700"
                        title={t('edit_button')}
                      >
                        <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Modifier
                      </button>
                    )}
                    
                    <SuperAdminOnly>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCompany(company.id);
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 flex items-center gap-1 text-white bg-red-600 hover:bg-red-700"
                        title={t('delete_button')}
                      >
                        <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Supprimer
                      </button>
                    </SuperAdminOnly>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Company Modal */}
        {showCreateModal && (
          <CreateCompanyModal
            onClose={() => setShowCreateModal(false)}
            onSuccess={() => {
              setShowCreateModal(false);
              fetchCompanies();
            }}
            userCompaniesCount={companies.length}
          />
        )}
      </div>
    </div>
  );
};

// Create Company Modal Component
const CreateCompanyModal = ({ onClose, onSuccess, userCompaniesCount }) => {
  const { t } = useLanguage();
  const { isAdmin } = usePermission();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    address: '',
    tax_id: '',
    is_active: true
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check if Admin already has a company
    if (isAdmin && userCompaniesCount > 0) {
      alert(t('admin_create_limit_error'));
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      await api.post('/companies', formData);
      onSuccess();
    } catch (err) {
      console.error('Error creating company:', err);
      if (err.response?.data?.errors) {
        setErrors(err.response.data.errors);
      } else {
        alert(err.response?.data?.message || t('create_company_error'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">{t('create_company_modal_title')}</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Warning for Admin */}
          {isAdmin && (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded mb-4">
              <strong>Important:</strong> {t('admin_company_limit_notice')}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Company Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('company_name_label')}
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name[0]}</p>}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('description_label')}
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                rows="3"
              />
              {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description[0]}</p>}
            </div>

            {/* Address */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('address_label')}
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              {errors.address && <p className="text-red-500 text-xs mt-1">{errors.address[0]}</p>}
            </div>

            {/* Tax ID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('tax_id_label')}
              </label>
              <input
                type="text"
                value={formData.tax_id}
                onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              {errors.tax_id && <p className="text-red-500 text-xs mt-1">{errors.tax_id[0]}</p>}
            </div>

            {/* Is Active */}
            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700">
                {t('active_status')}
              </label>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg"
              >
                {t('cancel_button')}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg disabled:opacity-50"
              >
                {loading ? t('creating_button') : t('create_button')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CompanyList;
