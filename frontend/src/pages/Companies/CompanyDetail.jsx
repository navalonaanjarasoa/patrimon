import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../../services/api';
import { usePermission } from '../../contexts/PermissionContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { SuperAdminOnly, HasRole } from '../../components/PermissionGuard';
import { toast } from 'react-hot-toast';
import { userService } from '../../services';

const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000';

const CompanyDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isSuperAdmin } = usePermission();
  const { t } = useLanguage();
  const [company, setCompany] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    description: '',
    address: '',
    tax_id: '',
    is_active: true
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  useEffect(() => {
    fetchCompanyDetails();
    fetchCompanyUsers();
    // Check if URL contains 'edit' to activate edit mode
    if (location.pathname.includes('/edit')) {
      setIsEditMode(true);
    }
  }, [id, location.pathname]);

  const fetchCompanyDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/companies/${id}`);
      setCompany(response.data.company);
      // Populate edit form with current data
      setEditFormData({
        name: response.data.company.name || '',
        description: response.data.company.description || '',
        address: response.data.company.address || '',
        tax_id: response.data.company.tax_id || '',
        is_active: response.data.company.is_active ?? true
      });
      setError(null);
    } catch (err) {
      console.error('Error fetching company:', err);
      setError(err.response?.data?.message || t('error_loading_company'));
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanyUsers = async () => {
    try {
      console.log('Fetching users for company ID:', id);
      const response = await api.get(`/companies/${id}/users`);
      console.log('Company users response:', response.data);
      setUsers(response.data.users || []);
    } catch (err) {
      console.error('Error fetching company users:', err);
      console.error('Error response:', err.response);
      console.error('Error status:', err.response?.status);
      console.error('Error message:', err.response?.data?.message);
      
      // Ne pas bloquer l'affichage de la page pour cette erreur
      setUsers([]);
    }
  };

  const handleRemoveUser = async (userId) => {
    if (!window.confirm(t('remove_user_confirm'))) {
      return;
    }

    try {
      await api.delete(`/companies/${id}/remove-admin`, {
        data: { user_id: userId }
      });
      fetchCompanyUsers();
    } catch (err) {
      console.error('Error removing user:', err);
      alert(err.response?.data?.message || t('remove_user_error'));
    }
  };

  const handleDeleteCompany = async () => {
    if (!window.confirm(t('delete_confirm'))) {
      return;
    }

    try {
      setLoading(true);
      await api.delete(`/companies/${id}`);
      toast.success(t('delete_company_success'));
      navigate('/companies');
    } catch (err) {
      console.error('Error deleting company:', err);
      toast.error(err.response?.data?.message || t('delete_error'));
    } finally {
      setLoading(false);
    }
  };

  const handleEditChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error(t('select_image_error'));
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        toast.error(t('file_too_large_error'));
        return;
      }

      setLogoFile(file);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      
      // Créer un FormData pour envoyer le fichier
      const submitData = new FormData();
      submitData.append('name', editFormData.name);
      submitData.append('description', editFormData.description);
      submitData.append('address', editFormData.address);
      submitData.append('tax_id', editFormData.tax_id);
      submitData.append('is_active', editFormData.is_active ? '1' : '0');
      
      if (logoFile) {
        submitData.append('logo', logoFile);
      }

      await api.post(`/companies/${id}?_method=PUT`, submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      toast.success(t('update_company_success'));
      setIsEditMode(false);
      setLogoFile(null);
      setLogoPreview(null);
      navigate(`/companies/${id}`);
      fetchCompanyDetails();
    } catch (err) {
      console.error('Error updating company:', err);
      toast.error(err.response?.data?.message || t('update_company_error'));
    } finally {
      setLoading(false);
    }
  };

  const toggleEditMode = () => {
    if (isEditMode) {
      navigate(`/companies/${id}`);
      setIsEditMode(false);
      // Reset form data to current company data
      if (company) {
        setEditFormData({
          name: company.name || '',
          description: company.description || '',
          address: company.address || '',
          tax_id: company.tax_id || '',
          is_active: company.is_active ?? true
        });
      }
    } else {
      navigate(`/companies/${id}/edit`);
      setIsEditMode(true);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error || t('company_not_found')}
        </div>
        <button
          onClick={() => navigate('/companies')}
          className="mt-4 text-primary-600 hover:underline"
        >
          ← {t('back_to_companies')}
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/companies')}
          className="text-primary-600 hover:underline mb-4 flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          {t('back_to_companies')}
        </button>
        
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              {isEditMode ? t('edit_company_title') : company.name}
            </h1>
            {!isEditMode && (company.is_active ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 mt-2">
                {t('active')}
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800 mt-2">
                {t('inactive')}
              </span>
            ))}
          </div>

          {company.logo_url && (
            <img
              src={(() => {
                const url = company.logo_url.startsWith('http') 
                  ? company.logo_url 
                  : `${API_BASE_URL}${company.logo_url}`;
                return url;
              })()}
              alt={`${company.name} logo`}
              className="w-16 h-16 object-cover rounded-lg"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          )}
        </div>
      </div>

      {isEditMode ? (
        /* Edit Form */
        <form onSubmit={handleEditSubmit} className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">{t('company_info_title')}</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('company_name')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={editFormData.name}
                onChange={handleEditChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('tax_id')}
              </label>
              <input
                type="text"
                name="tax_id"
                value={editFormData.tax_id}
                onChange={handleEditChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('address')}
              </label>
              <input
                type="text"
                name="address"
                value={editFormData.address}
                onChange={handleEditChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('description')}
              </label>
              <textarea
                name="description"
                value={editFormData.description}
                onChange={handleEditChange}
                rows="4"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('logo_label')}
              </label>
              <div className="mt-1 flex items-center gap-4">
                {(logoPreview || company?.logo_url) && (
                  <div className="flex-shrink-0">
                    <img 
                      src={(() => {
                        if (logoPreview) return logoPreview;
                        const url = company?.logo_url?.startsWith('http') 
                          ? company.logo_url 
                          : `${API_BASE_URL}${company.logo_url}`;
                        return url;
                      })()} 
                      alt="Logo" 
                      className="h-20 w-20 object-cover rounded-lg"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="block w-full text-sm text-gray-500
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-md file:border-0
                      file:text-sm file:font-semibold
                      file:bg-primary-50 file:text-primary-700
                    hover:file:bg-primary-100
                      cursor-pointer"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {t('logo_help_text') || 'PNG, JPG, GIF up to 5MB'}
                  </p>
                </div>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={editFormData.is_active}
                  onChange={handleEditChange}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <span className="ml-2 text-sm text-gray-700">{t('company_active_label')}</span>
              </label>
            </div>
          </div>

          {/* Boutons en bas du formulaire */}
          {isSuperAdmin && (
            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={toggleEditMode}
                className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2.5 rounded-lg transition-colors flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Annuler
              </button>
              <button
                type="submit"
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-lg transition-colors flex items-center gap-2"
                disabled={loading}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                {loading ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          )}
        </form>
      ) : (
        /* View Mode */
        <>
      {/* Company Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Main Info Card */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">{t('company_info_title')}</h2>
          
          <div className="space-y-4">
            {company.description && (
              <div>
                <label className="text-sm font-medium text-gray-500">{t('description')}</label>
                <p className="text-gray-800 mt-1">{company.description}</p>
              </div>
            )}

            {company.address && (
              <div>
                <label className="text-sm font-medium text-gray-500">{t('address')}</label>
                <p className="text-gray-800 mt-1 flex items-start gap-2">
                  <svg className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {company.address}
                </p>
              </div>
            )}

            {company.tax_id && (
              <div>
                <label className="text-sm font-medium text-gray-500">{t('tax_id')}</label>
                <p className="text-gray-800 mt-1">{company.tax_id}</p>
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-gray-500">{t('created_label')}</label>
              <p className="text-gray-800 mt-1">
                {new Date(company.created_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>
          </div>
        </div>

        {/* Stats Card */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">{t('statistics_title')}</h2>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-primary-50 rounded">
              <div className="flex items-center gap-3">
                <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span className="font-medium text-gray-700">{t('users')}</span>
              </div>
              <span className="text-2xl font-bold text-primary-600">{users.length}</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
              <div className="flex items-center gap-3">
                <svg className="w-8 h-8 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                </svg>
                <span className="font-medium text-gray-700">{t('assets')}</span>
              </div>
              <span className="text-2xl font-bold text-slate-700">
                {company.assets?.length || 0}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
              <div className="flex items-center gap-3">
                <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
                <span className="font-medium text-gray-700">{t('categories_count')}</span>
              </div>
              <span className="text-2xl font-bold text-gray-700">
                {company.categories?.length || 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Users Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-800">{t('company_users_title')}</h2>
          <div className="flex gap-2">
            <HasRole roles={['super_admin', 'admin']}>
              <button
                onClick={() => setShowCreateUserModal(true)}
                className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                {t('add_user_button')}
              </button>
            </HasRole>
            <SuperAdminOnly>
              <button
                onClick={() => setShowAssignModal(true)}
                className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm"
              >
                {t('assign_admin_button')}
              </button>
            </SuperAdminOnly>
          </div>
        </div>

        {users.length === 0 ? (
          <p className="text-gray-500 text-center py-8">{t('no_users_assigned')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('user_column')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('email_column')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('role_column')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('status_column')}
                  </th>
                  <SuperAdminOnly>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('actions')}
                    </th>
                  </SuperAdminOnly>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-primary-500 flex items-center justify-center text-white font-semibold">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{user.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{user.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {user.roles && user.roles.length > 0 ? (
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-primary-100 text-primary-800">
                          {user.roles[0].name}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">{t('no_role')}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {user.pivot?.is_primary ? (
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                          {t('primary_status')}
                        </span>
                      ) : (
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                          {t('member_status')}
                        </span>
                      )}
                    </td>
                    <SuperAdminOnly>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleRemoveUser(user.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          {t('remove_button')}
                        </button>
                      </td>
                    </SuperAdminOnly>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Boutons d'action en bas - Mode Visualisation */}
      {isSuperAdmin && (
        <div className="bg-white rounded-lg shadow p-6 mt-6">
          <div className="flex justify-end gap-3">
            <button
              onClick={toggleEditMode}
              className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2.5 rounded-lg transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Modifier
            </button>
            <button
              onClick={handleDeleteCompany}
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-lg transition-colors flex items-center gap-2"
              disabled={loading}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Supprimer
            </button>
          </div>
        </div>
      )}

      {/* Assign Admin Modal */}
      {showAssignModal && (
        <AssignAdminModal
          companyId={id}
          onClose={() => setShowAssignModal(false)}
          onSuccess={() => {
            setShowAssignModal(false);
            fetchCompanyUsers();
          }}
        />
      )}

      {/* Create User Modal */}
      {showCreateUserModal && (
        <CreateUserModal
          companyId={id}
          onClose={() => setShowCreateUserModal(false)}
          onSuccess={fetchCompanyUsers}
        />
      )}
        </>
      )}
    </div>
  );
};

// Assign Admin Modal Component (SuperAdmin only)
const AssignAdminModal = ({ companyId, onClose, onSuccess }) => {
  const { t } = useLanguage();
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      // Filter only admins
      const adminUsers = response.data.users.filter(user =>
        user.roles && user.roles.some(role => role.name === 'admin')
      );
      setAllUsers(adminUsers);
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;

    setLoading(true);
    try {
      await api.post(`/companies/${companyId}/assign-admin`, {
        user_id: selectedUserId,
        is_primary: isPrimary
      });
      onSuccess();
    } catch (err) {
      console.error('Error assigning admin:', err);
      alert(err.response?.data?.message || t('assign_admin_error') || 'Failed to assign admin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-800">{t('assign_admin_title')}</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('select_admin_label')}
              </label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                required
              >
                <option value="">{t('select_user_placeholder')}</option>
                {allUsers.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_primary"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label htmlFor="is_primary" className="ml-2 block text-sm text-gray-700">
                {t('set_primary_admin')}
              </label>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={loading || !selectedUserId}
                className="flex-1 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md disabled:opacity-50"
              >
                {loading ? t('assigning_button') : t('assign_button')}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                {t('cancel')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// Create User Modal Component
const CreateUserModal = ({ companyId, onClose, onSuccess }) => {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'collaborator',
    is_active: true,
    company_id: companyId
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await userService.create(formData);
      toast.success(t('user_created_success'));
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating user:', error);
      toast.error(error.response?.data?.message || t('user_create_error'));
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">{t('create_user_title')}</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('full_name')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="John Doe"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('email')} <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="john@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('password')} <span className="text-red-500">*</span>
            </label>
            <input
              type="password"
              name="password"
              required
              value={formData.password}
              onChange={handleChange}
              minLength="8"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder={t('password_min_length')}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('role')} <span className="text-red-500">*</span>
            </label>
            <select
              name="role"
              required
              value={formData.role}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="collaborator">{t('collaborator_role')}</option>
              <option value="admin">{t('admin_role')}</option>
            </select>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="is_active"
              name="is_active"
              checked={formData.is_active}
              onChange={handleChange}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700">
              {t('active_account')}
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md disabled:opacity-50"
            >
              {loading ? t('creating_button') : t('create_user_button')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              {t('cancel')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CompanyDetail;
