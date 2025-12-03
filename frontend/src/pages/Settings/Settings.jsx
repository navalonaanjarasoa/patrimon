import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { categoryService, locationService, companyService } from '../../services';
import Table from '../../components/Common/Table';
import Button from '../../components/Common/Button';
import Modal from '../../components/Common/Modal';
import Input from '../../components/Common/Input';
import Select from '../../components/Common/Select';
import { toast } from 'react-hot-toast';
import { usePermission } from '../../contexts/PermissionContext';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';

export default function Settings() {
  const location = useLocation();
  const { user } = useAuth();
  const { hasRole, isCollaborator } = usePermission();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('categories'); // categories, locations
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});

  // Récupérer l'entreprise du collaborateur
  const userCompanyId = user?.companies?.[0]?.id || user?.company_id;

  useEffect(() => {
    fetchCompanies();
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, location.key]);

  const fetchCompanies = async () => {
    try {
      const response = await companyService.getAll();
      const normalize = (res) => {
        if (Array.isArray(res)) return res;
        if (res && Array.isArray(res.data)) return res.data;
        if (res && Array.isArray(res.data?.data)) return res.data.data;
        if (res && Array.isArray(res.companies)) return res.companies;
        return [];
      };
      const companyList = normalize(response);
      setCompanies(companyList);
    } catch (error) {
      console.error('Error fetching companies:', error);
    }
  };

  const fetchData = async () => {
    try {
      setIsLoading(true);
      switch (activeTab) {
        case 'categories': {
          const catResponse = await categoryService.getAll();
          // Backend returns array directly, not wrapped in {categories: [...]}
          const normalizedCategories = Array.isArray(catResponse) 
            ? catResponse 
            : (catResponse?.categories || catResponse?.data || []);
          setCategories(normalizedCategories);
          break;
        }
        case 'locations': {
          const locResponse = await locationService.getAll();
          // Backend returns array directly, not wrapped in {locations: [...]}
          const normalizedLocations = Array.isArray(locResponse) 
            ? locResponse 
            : (locResponse?.locations || locResponse?.data || []);
          setLocations(normalizedLocations);
          break;
        }
      }
    } catch (error) {
      toast.error(t('data_loading_error'));
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (item = null) => {
    setEditingItem(item);
    if (item) {
      setFormData(item);
    } else {
      const emptyData = getEmptyFormData();
      // Pré-remplir l'entreprise pour les collaborateurs
      if (isCollaborator && userCompanyId) {
        emptyData.company_id = userCompanyId;
      }
      setFormData(emptyData);
    }
    setIsModalOpen(true);
  };

  const getEmptyFormData = () => {
    switch (activeTab) {
      case 'categories':
        return { name: '', description: '', company_id: '' };
      case 'locations':
        return { name: '', address: '', city: '', country: '', building: '', floor: '', room: '', company_id: '' };
      default:
        return {};
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      let service;
      switch (activeTab) {
        case 'categories':
          service = categoryService;
          break;
        case 'locations':
          service = locationService;
          break;
      }

      if (editingItem) {
        await service.update(editingItem.id, formData);
        toast.success(t('item_updated_success'));
      } else {
        await service.create(formData);
        toast.success(t('item_created_success'));
      }

      setIsModalOpen(false);
      setEditingItem(null);
      setFormData({});
      fetchData();
    } catch (error) {
      console.error('Error details:', error);
      
      // Display specific validation errors if available
      if (error.response?.data?.errors) {
        const errors = error.response.data.errors;
        const errorMessages = Object.values(errors).flat();
        errorMessages.forEach(msg => toast.error(msg));
      } else if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error(t('save_error'));
      }
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('delete_item_confirm'))) return;

    try {
      let service;
      switch (activeTab) {
        case 'categories':
          service = categoryService;
          break;
        case 'locations':
          service = locationService;
          break;
      }

      await service.delete(id);
      toast.success(t('item_deleted_success'));
      fetchData();
    } catch (error) {
      toast.error(t('delete_error'));
      console.error(error);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const categoriesColumns = [
    { header: t('name_header'), accessor: 'name' },
    { header: t('description_header'), accessor: 'description' },
    {
      header: t('company_header'),
      render: (row) => {
        const company = companies.find(c => c.id === row.company_id);
        return company ? company.name : '-';
      }
    },
    {
      header: t('depreciation_rate_header'),
      render: (row) => row.depreciation_rate ? `${row.depreciation_rate}%` : '-',
    },
    {
      header: t('actions_header'),
      render: (row) => (
        <div className="flex space-x-2">
          <button
            onClick={() => handleOpenModal(row)}
            className="text-primary-600 hover:text-primary-700 text-sm font-medium"
          >
            {t('edit_button')}
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="text-red-600 hover:text-red-800 text-sm font-medium"
          >
            {t('delete_button')}
          </button>
        </div>
      ),
    },
  ];

  const locationsColumns = [
    { 
      header: t('location_header'), 
      render: (row) => (
        <div className="py-1">
          <div className="font-medium text-gray-900">{row.name}</div>
          {row.address && (
            <div className="text-sm text-gray-500">{row.address}</div>
          )}
          {(row.city || row.country) && (
            <div className="text-sm text-gray-500">
              {row.city && <span>{row.city}</span>}
              {row.city && row.country && <span>, </span>}
              {row.country && <span>{row.country}</span>}
            </div>
          )}
        </div>
      )
    },
    {
      header: t('company_header'),
      render: (row) => {
        const company = companies.find(c => c.id === row.company_id);
        return company ? company.name : '-';
      }
    },
    { 
      header: t('details_header'), 
      render: (row) => (
        <div className="text-sm text-gray-600 space-y-0.5">
          {row.building && (
            <div>
              <span className="text-gray-500">{t('building_label')}:</span> {row.building}
            </div>
          )}
          {row.floor && (
            <div>
              <span className="text-gray-500">{t('floor_label')}:</span> {row.floor}
            </div>
          )}
          {row.room && (
            <div>
              <span className="text-gray-500">{t('room_label')}:</span> {row.room}
            </div>
          )}
          {!row.building && !row.floor && !row.room && (
            <span className="text-gray-400 italic">-</span>
          )}
        </div>
      )
    },
    {
      header: t('actions_header'),
      render: (row) => (
        <div className="flex items-center justify-end space-x-2">
          <button
            onClick={() => handleOpenModal(row)}
            className="text-primary-600 hover:text-primary-700 text-sm font-medium"
          >
            {t('edit_button')}
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="text-red-600 hover:text-red-800 text-sm font-medium"
          >
            {t('delete_button')}
          </button>
        </div>
      ),
    },
  ];

  const renderForm = () => {
    // Récupérer le nom de l'entreprise du collaborateur
    const userCompany = companies.find(c => c.id === userCompanyId);
    
    switch (activeTab) {
      case 'categories':
        return (
          <div className="space-y-4">
            {isCollaborator ? (
              // Collaborateur : afficher le nom de son entreprise (non modifiable)
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('company_header')}
                </label>
                <div className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-700">
                  {userCompany?.name || t('company_undefined')}
                </div>
              </div>
            ) : (
              // Admin/SuperAdmin : sélecteur d'entreprise
              <Select
                label={t('company_header')}
                required
                value={formData.company_id || ''}
                onChange={(e) => handleChange('company_id', e.target.value)}
                options={[
                  { value: '', label: t('select_company_placeholder') },
                  ...companies.map(company => ({ value: company.id, label: company.name }))
                ]}
              />
            )}
            <Input
              label={t('category_name_label')}
              required
              value={formData.name || ''}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder={t('category_name_placeholder')}
            />
            <Input
              label={t('description_header')}
              value={formData.description || ''}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder={t('category_desc_placeholder')}
            />
          </div>
        );

      case 'locations':
        return (
          <div className="space-y-4">
            {isCollaborator ? (
              // Collaborateur : afficher le nom de son entreprise (non modifiable)
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('company_header')}
                </label>
                <div className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-700">
                  {userCompany?.name || t('company_undefined')}
                </div>
              </div>
            ) : (
              // Admin/SuperAdmin : sélecteur d'entreprise
              <Select
                label={t('company_header')}
                required
                value={formData.company_id || ''}
                onChange={(e) => handleChange('company_id', e.target.value)}
                options={[
                  { value: '', label: t('select_company_placeholder') },
                  ...companies.map(company => ({ value: company.id, label: company.name }))
                ]}
              />
            )}
            <Input
              label={t('location_name_label')}
              required
              value={formData.name || ''}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder={t('location_name_placeholder')}
            />
            <Input
              label={t('address_label')}
              value={formData.address || ''}
              onChange={(e) => handleChange('address', e.target.value)}
              placeholder={t('address_placeholder')}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label={t('city_label')}
                value={formData.city || ''}
                onChange={(e) => handleChange('city', e.target.value)}
                placeholder={t('city_placeholder')}
              />
              <Input
                label={t('country_label')}
                value={formData.country || ''}
                onChange={(e) => handleChange('country', e.target.value)}
                placeholder={t('country_placeholder')}
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Input
                label={t('building_label')}
                value={formData.building || ''}
                onChange={(e) => handleChange('building', e.target.value)}
                placeholder={t('building_placeholder')}
              />
              <Input
                label={t('floor_label')}
                value={formData.floor || ''}
                onChange={(e) => handleChange('floor', e.target.value)}
                placeholder={t('floor_placeholder')}
              />
              <Input
                label={t('room_label')}
                value={formData.room || ''}
                onChange={(e) => handleChange('room', e.target.value)}
                placeholder={t('room_placeholder')}
              />
            </div>
          </div>
        );

      case 'company':
        return (
          <div className="space-y-4">
            <Input
              label={t('company_name_label')}
              required
              value={formData.name || ''}
              onChange={(e) => handleChange('name', e.target.value)}
            />
            <Input
              label={t('address_label')}
              value={formData.address || ''}
              onChange={(e) => handleChange('address', e.target.value)}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label={t('city_label')}
                value={formData.city || ''}
                onChange={(e) => handleChange('city', e.target.value)}
              />
              <Input
                label="Code postal"
                value={formData.postal_code || ''}
                onChange={(e) => handleChange('postal_code', e.target.value)}
              />
            </div>
            <Input
              label={t('country_label')}
              value={formData.country || ''}
              onChange={(e) => handleChange('country', e.target.value)}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label={t('phone')}
                value={formData.phone || ''}
                onChange={(e) => handleChange('phone', e.target.value)}
              />
              <Input
                label={t('email')}
                type="email"
                value={formData.email || ''}
                onChange={(e) => handleChange('email', e.target.value)}
              />
            </div>
            <Input
              label={t('website')}
              value={formData.website || ''}
              onChange={(e) => handleChange('website', e.target.value)}
            />
          </div>
        );
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('settings_title')}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {t('settings_desc')}
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('categories')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'categories'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {t('categories_tab')}
            </button>
            <button
              onClick={() => setActiveTab('locations')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'locations'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {t('locations_tab')}
            </button>
          </nav>
        </div>
      </div>

      {/* Content */}
      <>
        <div className="mb-4 flex justify-end">
          <Button onClick={() => handleOpenModal()}>
            + {activeTab === 'categories' ? t('add_category_button') : t('add_location_button')}
          </Button>
        </div>

        <div className="bg-white rounded-lg shadow-sm">
          <Table
            columns={activeTab === 'categories' ? categoriesColumns : locationsColumns}
            data={activeTab === 'categories' ? categories : locations}
            isLoading={isLoading}
          />
        </div>

        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={editingItem ? (activeTab === 'categories' ? t('edit_category_title') : t('edit_location_title')) : (activeTab === 'categories' ? t('new_category_title') : t('new_location_title'))}
          size="md"
        >
          <form onSubmit={handleSubmit}>
            {renderForm()}
            <div className="flex justify-end space-x-3 pt-6">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsModalOpen(false)}
              >
                {t('cancel')}
              </Button>
              <Button type="submit">
                {editingItem ? t('save') : t('create')}
              </Button>
            </div>
          </form>
        </Modal>
      </>
    </div>
  );
}

