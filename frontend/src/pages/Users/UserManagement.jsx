import { useState, useEffect } from 'react';
import { usePermission } from '../../contexts/PermissionContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { HasRole, SuperAdminOnly } from '../../components/PermissionGuard';
import { userService, companyService } from '../../services';
import toast from 'react-hot-toast';
import { Eye, EyeOff, User, Mail, Shield, Building2, Lock, Check } from 'lucide-react';

export default function UserManagement() {
  const { isSuperAdmin, isAdmin, roles } = usePermission();
  const { t } = useLanguage();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [rolesAndPermissions, setRolesAndPermissions] = useState({ roles: [], permissions: [] });

  // Debug: Log current user permissions
  console.log('🔍 UserManagement - Current permissions:', {
    isSuperAdmin,
    isAdmin,
    roles,
    canCreateUsers: isSuperAdmin || isAdmin
  });

  useEffect(() => {
    loadUsers();
    // Charger les rôles/permissions seulement pour SuperAdmin et Admin
    if (isSuperAdmin || isAdmin) {
      loadRolesAndPermissions();
    }
  }, [isSuperAdmin, isAdmin]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await userService.getAll();
      console.log('=== DEBUG LOAD USERS ===');
      console.log('Réponse complète du backend:', data);
      console.log('Utilisateurs chargés:', data.users);
      console.log('Nombre d\'utilisateurs:', data.users?.length || 0);
      
      // Trier les utilisateurs par rôle : super_admin > admin > collaborator
      const sortedUsers = (data.users || []).sort((a, b) => {
        const roleOrder = { 'super_admin': 1, 'admin': 2, 'collaborator': 3 };
        const roleA = a.roles?.[0]?.name || 'collaborator';
        const roleB = b.roles?.[0]?.name || 'collaborator';
        return (roleOrder[roleA] || 99) - (roleOrder[roleB] || 99);
      });
      
      console.log('Utilisateurs triés:', sortedUsers);
      setUsers(sortedUsers);
    } catch (error) {
      toast.error(t('users_loading_error'));
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadRolesAndPermissions = async () => {
    try {
      const data = await userService.getRolesAndPermissions();
      setRolesAndPermissions(data);
    } catch (error) {
      console.error(t('roles_loading_error'), error);
    }
  };

  const handleCreateUser = async (formData) => {
    try {
      console.log('Envoi des données au backend:', formData);
      const response = await userService.create(formData);
      console.log('Utilisateur créé:', response);
      toast.success(t('user_created_success'));
      await loadUsers(); // Attendre le rechargement
      setShowCreateModal(false);
    } catch (error) {
      console.error('Erreur complète:', error);
      console.error('Réponse du serveur:', error.response?.data);
      
      // Afficher les erreurs de validation détaillées
      if (error.response?.data?.errors) {
        const errors = error.response.data.errors;
        Object.keys(errors).forEach(field => {
          errors[field].forEach(message => {
            toast.error(`${field}: ${message}`);
          });
        });
      } else {
        toast.error(error.response?.data?.message || t('user_create_error'));
      }
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm(t('delete_user_confirm'))) {
      return;
    }

    try {
      await userService.delete(userId);
      toast.success(t('user_deleted_success'));
      loadUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || t('delete_user_error'));
    }
  };

  const handleResendInvite = async (userId) => {
    try {
      await userService.resendInvite(userId);
      toast.success(t('invite_resent_success'));
    } catch (error) {
      toast.error(t('invite_resend_error'));
    }
  };

  const getRoleBadgeColor = (roleName) => {
    switch (roleName) {
      case 'super_admin':
        return 'bg-primary-100 text-primary-800';
      case 'admin':
        return 'bg-primary-100 text-primary-800';
      case 'collaborator':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleLabel = (roleName) => {
    switch (roleName) {
      case 'super_admin':
        return 'SuperAdmin';
      case 'admin':
        return 'Admin';
      case 'collaborator':
        return 'Collaborateur';
      default:
        return roleName;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">{t('loading')}</div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Permission Warning */}
      {!isSuperAdmin && !isAdmin && (
        <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-400 rounded">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm text-red-700">
                <strong>Accès refusé :</strong> Vous n&apos;avez pas les permissions nécessaires pour créer des utilisateurs. 
                Seuls les SuperAdmin et Admin peuvent effectuer cette action.
              </p>
              <p className="text-sm text-red-600 mt-2">
                Si vous venez de recevoir les permissions, veuillez rafraîchir la page ou vous reconnecter.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="mt-3 px-4 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700"
              >
                Rafraîchir la page
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('users_management_title')}</h1>
          <p className="text-gray-600 mt-1">
            {isSuperAdmin 
              ? t('users_management_desc_superadmin')
              : isAdmin
              ? t('users_management_desc_admin')
              : t('users_management_desc_user')}
          </p>
        </div>
        
          <HasRole roles={['super_admin', 'admin']}>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
          >
            {t('add_user_btn')}
          </button>
        </HasRole>
      </div>

      

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('name_column')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('email_column')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('company_column')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('role_column')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('status_column')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('position_column')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('phone_column')}
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('actions_column')}
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user) => {
              const userRole = user.roles?.[0]?.name;
              const isSuperAdminUser = userRole === 'super_admin';
              
              // Admins ne peuvent pas voir/modifier les SuperAdmins
              if (!isSuperAdmin && isSuperAdminUser) {
                return null;
              }

              return (
                <tr key={user.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                          <span className="text-gray-600 font-medium">
                            {user.name?.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {user.name}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{user.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-900">
                      <Building2 className="h-4 w-4 text-gray-400 mr-2" />
                      {user.company?.name || user.companies?.[0]?.name || <span className="text-gray-400 italic">{t('unassigned')}</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadgeColor(userRole)}`}>
                      {getRoleLabel(userRole)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      user.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : user.status === 'invited'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {user.status === 'active' ? t('active_status') : user.status === 'invited' ? t('invited_status') : t('suspended_status')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {user.position || <span className="text-gray-400 italic">{t('undefined_val')}</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {user.phone || <span className="text-gray-400 italic">{t('undefined_val')}</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                    <div className="flex justify-center space-x-2 min-w-0">
                        {user.status === 'invited' && (
                        <button
                          onClick={() => handleResendInvite(user.id)}
                          className="text-primary-600 hover:text-primary-700 whitespace-nowrap"
                        >
                          {t('resend_button')}
                        </button>
                      )}
                      
                      <HasRole roles={['super_admin', 'admin']}>
                        <button
                          onClick={() => setSelectedUser(user)}
                          className="text-primary-600 hover:text-primary-700 whitespace-nowrap"
                          disabled={!isSuperAdmin && isSuperAdminUser}
                        >
                          {t('edit_button')}
                        </button>
                      </HasRole>

                      <SuperAdminOnly>
                        <button
                          onClick={() => handleDeleteUser(user.id)}
                          className="text-red-600 hover:text-red-900 whitespace-nowrap"
                        >
                          {t('delete_button')}
                        </button>
                      </SuperAdminOnly>

                      {/* Admins peuvent supprimer uniquement les Collaborators */}
                      {isAdmin && userRole === 'collaborator' && (
                        <button
                          onClick={() => handleDeleteUser(user.id)}
                          className="text-red-600 hover:text-red-900 whitespace-nowrap"
                        >
                          {t('delete_button')}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </div>

      {/* Affichage des restrictions pour les Admins */}
      {isAdmin && !isSuperAdmin && (
        <div className="mt-4 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                <strong>Restrictions Admin :</strong> Vous ne pouvez pas voir ni modifier les SuperAdmins. 
                Vous pouvez uniquement créer des Collaborateurs.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Modal de création - À implémenter */}
      {showCreateModal && (
        <CreateUserModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateUser}
          availableRoles={rolesAndPermissions.roles}
          isAdmin={isAdmin}
          isSuperAdmin={isSuperAdmin}
        />
      )}

      {/* Modal d'édition - À implémenter */}
      {selectedUser && (
        <EditUserModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onUpdate={loadUsers}
          availableRoles={rolesAndPermissions.roles}
          availablePermissions={rolesAndPermissions.permissions}
          isSuperAdmin={isSuperAdmin}
        />
      )}
    </div>
  );
}

// Composant Modal de création (squelette)
function CreateUserModal({ onClose, onCreate, availableRoles, isAdmin }) {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'collaborator', // Valeur par défaut pour éviter l'erreur 422
    password: '',
    is_active: true,
    company_id: '',
    position: '',
    phone: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);

  // Rôles par défaut si l'API ne retourne rien
  const defaultRoles = [
    { id: 1, name: 'admin', display_name: 'Admin' },
    { id: 2, name: 'collaborator', display_name: 'Collaborateur' }
  ];

  // Utiliser availableRoles ou les rôles par défaut
  const roles = availableRoles && availableRoles.length > 0 ? availableRoles : defaultRoles;

  // Filtrer les rôles : Admin peut créer seulement Collaborateur, SuperAdmin peut créer Admin et Collaborateur
  const filteredRoles = isAdmin 
    ? roles.filter(role => role.name === 'collaborator')
    : roles.filter(role => role.name === 'admin' || role.name === 'collaborator');

  console.log('CreateUserModal - availableRoles:', availableRoles);
  console.log('CreateUserModal - roles utilisés:', roles);
  console.log('CreateUserModal - filteredRoles:', filteredRoles);
  console.log('CreateUserModal - isAdmin:', isAdmin);

  // Charger les entreprises lors du montage du composant
  useEffect(() => {
    const loadCompanies = async () => {
      try {
        setLoadingCompanies(true);
        const data = await companyService.getAll();
        setCompanies(data.companies || []);
      } catch (error) {
        console.error('Erreur lors du chargement des entreprises:', error);
        toast.error(t('error_loading_companies'));
      } finally {
        setLoadingCompanies(false);
      }
    };

    loadCompanies();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validation côté client
    if (!formData.name || !formData.email || !formData.role || !formData.password || !formData.company_id) {
      toast.error(t('fill_required_fields'));
      return;
    }
    
    if (formData.password.length < 8) {
      toast.error(t('password_min_length_error'));
      return;
    }
    
    console.log('Données envoyées:', formData);
    onCreate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
      <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-lg">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold text-gray-900">{t('create_user_title')}</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          {isAdmin && (
            <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-md p-3">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> {t('admin_create_user_note')}
              </p>
            </div>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 py-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Nom complet */}
            <div className="md:col-span-2">
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <User className="w-4 h-4 mr-2 text-gray-500" />
                {t('full_name')}
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                placeholder={t('example_name')}
                
              />
            </div>

            {/* Email */}
            <div className="md:col-span-2">
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Mail className="w-4 h-4 mr-2 text-gray-500" />
                {t('email_label')}
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                placeholder={t('example_email')}
                
              />
            </div>

            {/* Poste */}
            <div>
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <User className="w-4 h-4 mr-2 text-gray-500" />
                {t('position_label')}
              </label>
              <input
                type="text"
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                placeholder={t('example_position')}
              />
            </div>

            {/* Téléphone */}
            <div>
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Mail className="w-4 h-4 mr-2 text-gray-500" />
                {t('phone_label')}
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                placeholder={t('example_phone')}
              />
            </div>

            {/* Rôle */}
            <div>
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Shield className="w-4 h-4 mr-2 text-gray-500" />
                {t('role')}
              </label>
              <div className="relative">
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors appearance-none bg-white cursor-pointer"
                 
                >
                  {filteredRoles.map(role => (
                    <option key={role.id} value={role.name}>
                      {role.name === 'super_admin' ? t('super_admin') : 
                       role.name === 'admin' ? t('admin') : t('collaborator')}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Check className="w-4 h-4 mr-2 text-gray-500" />
                {t('status')}
              </label>
              <div className="relative">
                <select
                  value={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'true' })}
                  className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors appearance-none bg-white cursor-pointer"
            
                >
                  <option value="true">{t('active')}</option>
                  <option value="false">{t('inactive')}</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Entreprise */}
            <div className="md:col-span-2">
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Building2 className="w-4 h-4 mr-2 text-gray-500" />
                {t('managed_company')}
              </label>
              <div className="relative">
                <select
                  value={formData.company_id}
                  onChange={(e) => setFormData({ ...formData, company_id: e.target.value })}
                  className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors appearance-none bg-white cursor-pointer"
               
                  disabled={loadingCompanies}
                >
                  <option value="">
                    {loadingCompanies ? t('loading') : t('select_company')}
                  </option>
                  {companies.map(company => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
              {companies.length === 0 && !loadingCompanies && (
                <p className="mt-2 text-sm text-amber-600 flex items-center">
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  Aucune entreprise disponible. Veuillez créer une entreprise d&apos;abord.
                </p>
              )}
            </div>

            {/* Mot de passe */}
            <div className="md:col-span-2">
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Lock className="w-4 h-4 mr-2 text-gray-500" />
                Mot de passe
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2.5 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                  placeholder="Minimum 8 caractères"
                  
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 hover:text-gray-700 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              <p className="mt-1 text-xs text-gray-500">
                Le mot de passe doit contenir au moins 8 caractères
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end space-x-3 mt-8 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium shadow-sm"
            >
              Créer utilisateur
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Composant Modal d'édition (squelette)
function EditUserModal({ user, onClose, onUpdate, availableRoles, isSuperAdmin }) {
  const [formData, setFormData] = useState({
    name: user.name || '',
    email: user.email || '',
    role: user.roles?.[0]?.name || 'collaborator',
    is_active: user.status === 'active',
    company_id: user.companies?.[0]?.id || '',
    password: '', // Optionnel pour l'édition
    position: user.position || '',
    phone: user.phone || '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Rôles par défaut si l'API ne retourne rien
  const defaultRoles = [
    { id: 1, name: 'admin', display_name: 'Admin' },
    { id: 2, name: 'collaborator', display_name: 'Collaborateur' }
  ];

  // Utiliser availableRoles ou les rôles par défaut
  const roles = availableRoles && availableRoles.length > 0 ? availableRoles : defaultRoles;

  // Filtrer les rôles
  const filteredRoles = isSuperAdmin 
    ? roles.filter(role => role.name === 'admin' || role.name === 'collaborator')
    : roles.filter(role => role.name === 'collaborator');

  // Charger les entreprises
  useEffect(() => {
    const loadCompanies = async () => {
      try {
        setLoadingCompanies(true);
        const data = await companyService.getAll();
        setCompanies(data.companies || []);
      } catch (error) {
        console.error('Erreur lors du chargement des entreprises:', error);
        toast.error('Impossible de charger les entreprises');
      } finally {
        setLoadingCompanies(false);
      }
    };

    loadCompanies();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.name || !formData.email || !formData.role || !formData.company_id) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return;
    }
    
    // Si un mot de passe est fourni, vérifier sa longueur
    if (formData.password && formData.password.length < 8) {
      toast.error('Le mot de passe doit contenir au moins 8 caractères');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Préparer les données (ne pas envoyer le mot de passe s'il est vide)
      const updateData = {
        name: formData.name,
        email: formData.email,
        role: formData.role,
        is_active: formData.is_active,
        phone: formData.phone || null,
        position: formData.position || null,
      };
      
      // N'envoyer company_id que si l'entreprise a changé
      const currentCompanyId = user.companies?.[0]?.id;
      if (formData.company_id && formData.company_id !== currentCompanyId) {
        updateData.company_id = formData.company_id;
      }
      
      // Ajouter le mot de passe seulement s'il est renseigné
      if (formData.password) {
        updateData.password = formData.password;
      }
      
      console.log('Mise à jour de utilisateur:', updateData);
      const response = await userService.update(user.id, updateData);
      console.log('Réponse de mise à jour:', response);
      toast.success('Utilisateur modifié avec succès');
      await onUpdate(); // Recharger la liste (attendre la fin)
      onClose();
    } catch (error) {
      console.error('Erreur complète:', error);
      console.error('Réponse du serveur:', error.response?.data);
      
      if (error.response?.data?.errors) {
        const errors = error.response.data.errors;
        Object.keys(errors).forEach(field => {
          errors[field].forEach(message => {
            toast.error(`${field}: ${message}`);
          });
        });
      } else {
        toast.error(error.response?.data?.message || 'Erreur lors de la modification');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
      <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-lg">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold text-gray-900">Modifier utilisateur</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Nom */}
            <div className="md:col-span-2">
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <User className="w-4 h-4 mr-2 text-gray-500" />
                Nom complet
                <span className="text-red-500 ml-1">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                placeholder="Ex: Jean Dupont"
                
              />
            </div>

            {/* Email */}
            <div className="md:col-span-2">
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Mail className="w-4 h-4 mr-2 text-gray-500" />
                Adresse email
                <span className="text-red-500 ml-1">*</span>
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                placeholder="jean.dupont@entreprise.fr"
            
              />
            </div>

            {/* Poste */}
            <div>
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <User className="w-4 h-4 mr-2 text-gray-500" />
                Poste
              </label>
              <input
                type="text"
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                placeholder="Ex: Gestionnaire d'actifs"
              />
            </div>

            {/* Téléphone */}
            <div>
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Mail className="w-4 h-4 mr-2 text-gray-500" />
                Téléphone
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                placeholder="+33 6 12 34 56 78"
              />
            </div>

            {/* Rôle */}
            <div>
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Shield className="w-4 h-4 mr-2 text-gray-500" />
                Rôle
                <span className="text-red-500 ml-1">*</span>
              </label>
              <div className="relative">
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors appearance-none bg-white cursor-pointer"
                  
                >
                  {filteredRoles.map(role => (
                    <option key={role.id} value={role.name}>
                      {role.name === 'super_admin' ? 'SuperAdmin' : 
                       role.name === 'admin' ? 'Admin' : 'Collaborateur'}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Check className="w-4 h-4 mr-2 text-gray-500" />
                Statut
                <span className="text-red-500 ml-1">*</span>
              </label>
              <div className="relative">
                <select
                  value={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'true' })}
                  className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors appearance-none bg-white cursor-pointer"
                  
                >
                  <option value="true">Actif</option>
                  <option value="false">Inactif</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Entreprise */}
            <div className="md:col-span-2">
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Building2 className="w-4 h-4 mr-2 text-gray-500" />
                Entreprise
                <span className="text-red-500 ml-1">*</span>
              </label>
              <div className="relative">
                <select
                  value={formData.company_id}
                  onChange={(e) => setFormData({ ...formData, company_id: e.target.value })}
                  className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors appearance-none bg-white cursor-pointer"
                  
                  disabled={loadingCompanies}
                >
                  <option value="">
                    {loadingCompanies ? 'Chargement...' : 'Sélectionner une entreprise'}
                  </option>
                  {companies.map(company => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Mot de passe (optionnel) */}
            <div className="md:col-span-2">
              <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                <Lock className="w-4 h-4 mr-2 text-gray-500" />
                Nouveau mot de passe
                <span className="text-gray-500 ml-1 text-xs">(laisser vide pour ne pas changer)</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2.5 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                  placeholder="Minimum 8 caractères (optionnel)"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex justify-end space-x-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              disabled={isSubmitting}
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Modification...' : 'Modifier utilisateur'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
