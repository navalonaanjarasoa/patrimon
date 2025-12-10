import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { assetService, categoryService, locationService, companyService, userService } from '../../services';
import Button from '../../components/Common/Button';
import Input from '../../components/Common/Input';
import Select from '../../components/Common/Select';
import Modal from '../../components/Common/Modal';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { usePermission } from '../../contexts/PermissionContext';
import { useLanguage } from '../../contexts/LanguageContext';

export default function AssetCreate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;
  const { user } = useAuth();
  const { hasRole } = usePermission();
  const { t } = useLanguage();
  
  const [formData, setFormData] = useState({
    name: '',
    serial_number: '',
    model: '',
    manufacturer: '',
    supplier: '',
    category_id: '',
    location_id: '',
    company_id: '', // Nouvelle propriété
    assigned_to: '', // Nouvelle propriété pour l'utilisateur responsable
    purchase_date: '',
    purchase_price: '',
    status: 'available',
    condition: 'good',
    depreciation_method: 'linear',
    useful_life_years: '',
    salvage_value: '',
    warranty_expiration: '',
    description: '',
  });

  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]); // Nouvelle liste
  const [users, setUsers] = useState([]); // Nouvelle liste des utilisateurs
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Modal states for adding category/location
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');
  const [newLocationData, setNewLocationData] = useState({
    name: '',
    address: '',
    city: '',
    country: '',
    building: '',
    floor: '',
    room: ''
  });

  useEffect(() => {
    fetchDropdownData();
    if (isEditMode) {
      fetchAsset();
    }
  }, [id]);

  // Effet séparé pour pré-remplir les données du collaborateur
  useEffect(() => {
    // Ne s'exécute que pour un nouveau actif (pas en mode édition)
    if (!isEditMode && user && hasRole('collaborator')) {
      const collaboratorCompanyId = user?.companies?.[0]?.id || user?.company_id;
      
      if (collaboratorCompanyId) {
        setFormData(prev => ({
          ...prev,
          company_id: collaboratorCompanyId,
          assigned_to: user.id || ''
        }));
      }
    }
  }, [user, hasRole, isEditMode]);

  // Charger les utilisateurs, catégories et locations quand l'entreprise change
  useEffect(() => {
    if (formData.company_id) {
      fetchCompanyUsers(formData.company_id);
      fetchCompanyCategories(formData.company_id);
      fetchCompanyLocations(formData.company_id);
    } else {
      setUsers([]);
      setCategories([]);
      setLocations([]);
      setFormData(prev => ({ ...prev, assigned_to: '', category_id: '', location_id: '' }));
    }
  }, [formData.company_id]);

  const fetchDropdownData = async () => {
    try {
      const [categoriesRes, locationsRes, companiesRes] = await Promise.all([
        categoryService.getAll(),
        locationService.getAll(),
        companyService.getAll(),
      ]);
      // Normalize to array: handle paginated object, array, or undefined
      const normalize = (res) => {
        if (Array.isArray(res)) return res;
        if (res && Array.isArray(res.data)) return res.data;
        if (res && Array.isArray(res.data?.data)) return res.data.data;
        if (res && Array.isArray(res.companies)) return res.companies;
        return [];
      };
      const normalizedCategories = normalize(categoriesRes);
      const normalizedLocations = normalize(locationsRes);
      const normalizedCompanies = normalize(companiesRes);
      
      console.log('Categories loaded:', normalizedCategories);
      console.log('Locations loaded:', normalizedLocations);
      console.log('Companies loaded:', normalizedCompanies);
      
      setCategories(normalizedCategories);
      setLocations(normalizedLocations);
      setCompanies(normalizedCompanies);
    } catch (error) {
      toast.error(t('error_loading_data'));
      console.error(error);
    }
  };

  const fetchCompanyUsers = async (companyId) => {
    if (!companyId) {
      setUsers([]);
      return;
    }
    
    try {
      const response = await companyService.getUsers(companyId);
      const normalizedUsers = response.users || response || [];
      console.log('Users loaded for company:', normalizedUsers);
      setUsers(normalizedUsers);
    } catch (error) {
      console.error('Erreur lors du chargement des utilisateurs:', error);
      toast.error(t('error_loading_data'));
      setUsers([]);
    }
  };

  const fetchCompanyCategories = async (companyId) => {
    if (!companyId) {
      setCategories([]);
      return;
    }
    
    try {
      const response = await companyService.getCategories(companyId);
      const normalizedCategories = response.categories || response || [];
      console.log('Categories loaded for company:', normalizedCategories);
      setCategories(normalizedCategories);
    } catch (error) {
      console.error('Erreur lors du chargement des catégories:', error);
      toast.error(t('error_loading_data'));
      setCategories([]);
    }
  };

  const fetchCompanyLocations = async (companyId) => {
    if (!companyId) {
      setLocations([]);
      return;
    }
    
    try {
      const response = await companyService.getLocations(companyId);
      const normalizedLocations = response.locations || response || [];
      console.log('Locations loaded for company:', normalizedLocations);
      setLocations(normalizedLocations);
    } catch (error) {
      console.error('Erreur lors du chargement des locations:', error);
      toast.error(t('error_loading_data'));
      setLocations([]);
    }
  };

  const fetchAsset = async () => {
    try {
      setIsLoading(true);
      // assetService.getById returns response.data which may be {asset: {...}} or direct object
      const response = await assetService.getById(id);
      const asset = response.asset || response; // Handle both formats
      
      // Bloquer l'édition si l'actif est en maintenance
      if (asset.status === 'maintenance') {
        toast.error(t('cannot_edit_asset_in_maintenance') || 'Impossible de modifier un actif en maintenance');
        navigate(`/assets/${id}`);
        return;
      }
      
      setFormData({
        name: asset.name || '',
        serial_number: asset.serial_number || '',
        model: asset.model || '',
        manufacturer: asset.manufacturer || '',
        supplier: asset.supplier || '',
        category_id: asset.category_id || '',
        location_id: asset.location_id || '',
        company_id: asset.company_id || '',
        assigned_to: asset.assigned_to || '',
        purchase_date: asset.purchase_date ? asset.purchase_date.split('T')[0] : '',
        purchase_price: asset.purchase_price || '',
        status: asset.status || 'available',
        condition: asset.condition || 'good',
        depreciation_method: asset.depreciation_method || 'linear',
        useful_life_years: asset.useful_life_years || '',
        salvage_value: asset.salvage_value || '',
        warranty_expiration: asset.warranty_expiration ? asset.warranty_expiration.split('T')[0] : '',
        description: asset.description || '',
      });
    } catch (error) {
      toast.error(t('error_loading_data'));
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error(t('name_required') || 'Name is required');
      return;
    }
    
    // Vérifier qu'une entreprise est sélectionnée
    if (!formData.company_id) {
      toast.error(t('selectCompany'));
      return;
    }
    
    try {
      await categoryService.create({ 
        name: newCategoryName, 
        description: newCategoryDescription,
        company_id: formData.company_id
      });
      toast.success(t('saved_successfully') || 'Saved successfully');
      setNewCategoryName('');
      setNewCategoryDescription('');
      setIsCategoryModalOpen(false);
      // Recharger les catégories de l'entreprise
      fetchCompanyCategories(formData.company_id);
    } catch (error) {
      toast.error(t('error_saving') || 'Error saving');
      console.error(error);
    }
  };

  const handleCreateLocation = async () => {
    if (!newLocationData.name.trim()) {
      toast.error(t('name_required') || 'Name is required');
      return;
    }
    
    // Vérifier qu'une entreprise est sélectionnée
    if (!formData.company_id) {
      toast.error(t('selectCompany'));
      return;
    }
    
    try {
      await locationService.create({ 
        ...newLocationData,
        company_id: formData.company_id
      });
      toast.success(t('saved_successfully') || 'Saved successfully');
      setNewLocationData({
        name: '',
        address: '',
        city: '',
        country: '',
        building: '',
        floor: '',
        room: ''
      });
      setIsLocationModalOpen(false);
      // Recharger les locations de l'entreprise
      fetchCompanyLocations(formData.company_id);
    } catch (error) {
      toast.error(t('error_saving') || 'Error saving');
      console.error(error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Validation
    if (!formData.name || !formData.purchase_price || !formData.purchase_date) {
      toast.error(t('fill_required_fields') || 'Please fill all required fields');
      return;
    }

    // Prepare payload: remove asset_tag, convert empty strings to null for nullable fields
    const {
      name, serial_number, model, manufacturer, supplier, category_id, location_id,
      company_id, assigned_to,
      purchase_date, purchase_price, status, condition, depreciation_method,
      useful_life_years, salvage_value, warranty_expiration, description
    } = formData;
    const payload = {
      name,
      serial_number,
      model: model || null,
      manufacturer: manufacturer || null,
      supplier: supplier || null,
      category_id: category_id || null,
      location_id: location_id || null,
      company_id: company_id || null,
      assigned_to: assigned_to || null,
      purchase_date: purchase_date || null,
      purchase_price: purchase_price || null,
      status,
      condition,
      depreciation_method,
      useful_life_years: useful_life_years || null,
      salvage_value: salvage_value || null,
      warranty_expiration: warranty_expiration || null,
      description: description || null,
    };

    try {
      setIsSaving(true);
      console.log('Payload envoyé:', payload);
      if (isEditMode) {
        await assetService.update(id, payload);
        toast.success(t('asset_updated'));
      } else {
        await assetService.create(payload);
        toast.success(t('asset_saved'));
      }
      navigate('/assets');
    } catch (error) {
      console.error('Erreur complète:', error);
      console.error('Erreur de validation:', error.response?.data);
      const errorMsg = error.response?.data?.errors 
        ? Object.values(error.response.data.errors).flat().join(', ')
        : (isEditMode ? t('error_saving') : t('error_saving'));
      toast.error(errorMsg);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <Button variant="secondary" onClick={() => navigate('/assets')} className="mb-4">
          ← {t('back_to_list')}
        </Button>
        <h1 className="text-3xl font-bold text-gray-900">
          {isEditMode ? t('edit_asset_title') : t('create_asset_title')}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          {isEditMode ? t('edit_asset_subtitle') || 'Edit asset information' : t('create_asset_subtitle') || 'Create a new asset in your inventory'}
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="space-y-6">
          {/* General Information */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">{t('general_info')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Entreprise propriétaire - EN PREMIER - masqué pour les collaborateurs */}
              {!hasRole('collaborator') && (
                <div className="md:col-span-2">
                  <Select
                    label={t('company')}
                    
                    value={formData.company_id}
                    onChange={(e) => handleChange('company_id', e.target.value)}
                    options={[
                      
                      ...companies.map(company => ({ value: company.id, label: company.name }))
                    ]}
                  />
                  {!formData.company_id && (
                    <p className="mt-1 text-sm text-amber-600">
                      ⚠️ {t('Please select a company first') || 'Please select a company first'}
                    </p>
                  )}
                </div>
              )}
              
              {/* Utilisateur responsable - masqué pour les collaborateurs (ils sont auto-assignés) */}
              {!hasRole('collaborator') && (
                <div className="md:col-span-2">
                  <Select
                    label={t('assigned_to_label')}
                    value={formData.assigned_to}
                    onChange={(e) => handleChange('assigned_to', e.target.value)}
                    options={[
                     
                      ...users.map(user => ({ value: user.id, label: user.name }))
                    ]}
                    disabled={!formData.company_id}
                  />
                </div>
              )}

              <Input
                label={t('name_label')}
                
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Ex: MacBook Pro 2023"
              />
              {/* Removed asset_tag field, not used by backend */}
              <Select
                label={t('condition_label')}
                
                value={formData.condition}
                onChange={(e) => handleChange('condition', e.target.value)}
                options={[
                  { value: 'excellent', label: 'Excellent' },
                  { value: 'good', label: t('good') },
                  { value: 'fair', label: t('fair') },
                  { value: 'poor', label: t('poor') },
                ]}
              />
              <Input
                label={t('serial_number_label')}
                value={formData.serial_number}
                onChange={(e) => handleChange('serial_number', e.target.value)}
                placeholder="Ex: SN123456789"
              />
              <Input
                label={t('model_label')}
                value={formData.model}
                onChange={(e) => handleChange('model', e.target.value)}
                placeholder="Ex: MacBook Pro 14 pouces"
              />
              <Input
                label={t('manufacturer_label')}
                value={formData.manufacturer}
                onChange={(e) => handleChange('manufacturer', e.target.value)}
                placeholder="Ex: Apple"
              />
              <Input
                label={t('supplier_label')}
                value={formData.supplier}
                onChange={(e) => handleChange('supplier', e.target.value)}
                placeholder="Ex: FNAC"
              />
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Select
                    label={t('category_label')}
                    value={formData.category_id}
                    onChange={(e) => handleChange('category_id', e.target.value)}
                    options={[
                      
                      ...categories.map(cat => ({ value: cat.id, label: cat.name }))
                    ]}
                    disabled={!formData.company_id}
                  />
                </div>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsCategoryModalOpen(true)} 
                  title={!formData.company_id ? t('select_company_first') : t('add_category')}
                  disabled={!formData.company_id}
                >
                  + {t('new')}
                </Button>
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Select
                    label={t('location_label')}
                    value={formData.location_id}
                    onChange={(e) => handleChange('location_id', e.target.value)}
                    options={[
                     
                      ...locations.map(loc => ({ value: loc.id, label: loc.name }))
                    ]}
                    disabled={!formData.company_id}
                  />
                </div>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsLocationModalOpen(true)} 
                  title={!formData.company_id ? t('select_company_first') : t('add_location')}
                  disabled={!formData.company_id}
                >
                  + {t('new')}
                </Button>
              </div>
              <Select
                label={t('status')}
                
                value={formData.status}
                onChange={(e) => handleChange('status', e.target.value)}
                options={[
                  { value: 'available', label: t('available') },
                  { value: 'in_use', label: t('in_use') },
                  { value: 'retired', label: t('retired') },
                ]}
              />
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('description_label')}</label>
              <textarea
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder={t('description_placeholder')}
              />
            </div>
          </div>

          {/* Financial Information */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">{t('financial_info')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label={t('purchase_date_label')}
                type="date"
                
                value={formData.purchase_date}
                onChange={(e) => handleChange('purchase_date', e.target.value)}
              />
              <Input
                label={`${t('purchase_price_label')} (€)`}
                type="number"
                step="0.01"
              
                value={formData.purchase_price}
                onChange={(e) => handleChange('purchase_price', e.target.value)}
                placeholder="0.00"
              />
              <Select
                label={t('depreciation_method_label')}
                value={formData.depreciation_method}
                onChange={(e) => handleChange('depreciation_method', e.target.value)}
                options={[
                  { value: 'none', label: t('none') },
                  { value: 'linear', label: t('linear') },
                  { value: 'declining_balance', label: t('declining_balance') },
                  { value: 'units_of_production', label: t('units_of_production') },
                ]}
              />
              <Input
                label={t('useful_life_label')}
                type="number"
                value={formData.useful_life_years}
                onChange={(e) => handleChange('useful_life_years', e.target.value)}
                placeholder={t('example_years')}
              />
              <Input
                label={`${t('salvage_value_label')} (€)`}
                type="number"
                step="0.01"
                value={formData.salvage_value}
                onChange={(e) => handleChange('salvage_value', e.target.value)}
                placeholder="0.00"
              />
              <Input
                label={t('warranty_expiration_label')}
                type="date"
                value={formData.warranty_expiration}
                onChange={(e) => handleChange('warranty_expiration', e.target.value)}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/assets')}
            >
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              isLoading={isSaving}
              disabled={isSaving}
            >
              {isEditMode ? t('save') : t('create')}
            </Button>
          </div>
        </div>
      </form>

      {/* Modal for adding new category */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title={t('add_category')}
      >
        <div className="space-y-4">
          <Input
            label={t('name_label')}
            required
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder={t('example_category')}
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('description_label')}</label>
            <textarea
              value={newCategoryDescription}
              onChange={(e) => setNewCategoryDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder={t('description_placeholder')}
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsCategoryModalOpen(false)}
            >
              {t('cancel')}
            </Button>
            <Button onClick={handleCreateCategory}>
              {t('create')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal for adding new location */}
      <Modal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        title={t('add_location') || 'Ajouter un emplacement'}
      >
        <div className="space-y-4">
          <Input
            label={t('name_label') || 'Nom'}
            required
            value={newLocationData.name}
            onChange={(e) => setNewLocationData({...newLocationData, name: e.target.value})}
            placeholder="Ex: Bureau Paris"
          />
          <Input
            label={t('address') || 'Adresse'}
            value={newLocationData.address}
            onChange={(e) => setNewLocationData({...newLocationData, address: e.target.value})}
            placeholder="Ex: 123 rue de Rivoli, Paris"
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label={t('city') || 'Ville'}
              value={newLocationData.city}
              onChange={(e) => setNewLocationData({...newLocationData, city: e.target.value})}
              placeholder="Paris"
            />
            <Input
              label={t('country') || 'Pays'}
              value={newLocationData.country}
              onChange={(e) => setNewLocationData({...newLocationData, country: e.target.value})}
              placeholder="France"
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Input
              label={t('building') || 'Bâtiment'}
              value={newLocationData.building}
              onChange={(e) => setNewLocationData({...newLocationData, building: e.target.value})}
              placeholder="Bâtiment A"
            />
            <Input
              label={t('floor') || 'Étage'}
              value={newLocationData.floor}
              onChange={(e) => setNewLocationData({...newLocationData, floor: e.target.value})}
              placeholder="2ème étage"
            />
            <Input
              label={t('room') || 'Salle'}
              value={newLocationData.room}
              onChange={(e) => setNewLocationData({...newLocationData, room: e.target.value})}
              placeholder="Salle 201"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsLocationModalOpen(false)}
            >
              {t('cancel') || 'Annuler'}
            </Button>
            <Button onClick={handleCreateLocation}>
              {t('create') || 'Créer'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

