import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { categoryService, locationService, userService, companyService } from '../../services';
import { useAuth } from '../../contexts/AuthContext';
import Table from '../../components/Common/Table';
import Button from '../../components/Common/Button';
import Modal from '../../components/Common/Modal';
import Input from '../../components/Common/Input';
import Select from '../../components/Common/Select';
import { toast } from 'react-hot-toast';

export default function Settings() {
  const location = useLocation();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('categories'); // categories, locations, users, company
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [users, setUsers] = useState([]);
  const [company, setCompany] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    fetchData();
  }, [activeTab, location.key]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      switch (activeTab) {
        case 'categories':
          const catResponse = await categoryService.getAll();
          // Backend returns array directly, not wrapped in {categories: [...]}
          const normalizedCategories = Array.isArray(catResponse) 
            ? catResponse 
            : (catResponse?.categories || catResponse?.data || []);
          setCategories(normalizedCategories);
          break;
        case 'locations':
          const locResponse = await locationService.getAll();
          // Backend returns array directly, not wrapped in {locations: [...]}
          const normalizedLocations = Array.isArray(locResponse) 
            ? locResponse 
            : (locResponse?.locations || locResponse?.data || []);
          setLocations(normalizedLocations);
          break;
        case 'users':
          const userResponse = await userService.getAll();
          const normalizedUsers = userResponse?.users || [];
          setUsers(normalizedUsers);
          break;
        case 'company':
          const companyResponse = await companyService.getById(user?.companies?.[0]?.id);
          setCompany(companyResponse.company);
          setFormData(companyResponse.company);
          break;
      }
    } catch (error) {
      toast.error('Erreur lors du chargement des données');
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
      setFormData(getEmptyFormData());
    }
    setIsModalOpen(true);
  };

  const getEmptyFormData = () => {
    switch (activeTab) {
      case 'categories':
        return { name: '', description: '' };
      case 'locations':
        return { name: '', address: '', building: '', floor: '', room: '' };
      case 'users':
        return { name: '', email: '', role: 'collaborator', password: '' };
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
        case 'users':
          service = userService;
          break;
        case 'company':
          const companyId = user?.companies?.[0]?.id;
          if (companyId) {
            await companyService.update(companyId, formData);
            toast.success('Entreprise mise à jour avec succès');
            fetchData();
          }
          return;
      }

      if (editingItem) {
        await service.update(editingItem.id, formData);
        toast.success('Élément modifié avec succès');
      } else {
        await service.create(formData);
        toast.success('Élément créé avec succès');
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
        toast.error('Erreur lors de l\'enregistrement');
      }
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cet élément ?')) return;

    try {
      let service;
      switch (activeTab) {
        case 'categories':
          service = categoryService;
          break;
        case 'locations':
          service = locationService;
          break;
        case 'users':
          service = userService;
          break;
      }

      await service.delete(id);
      toast.success('Élément supprimé avec succès');
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
      console.error(error);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const categoriesColumns = [
    { header: 'Nom', accessor: 'name' },
    { header: 'Description', accessor: 'description' },
    {
      header: 'Taux d\'amortissement',
      render: (row) => row.depreciation_rate ? `${row.depreciation_rate}%` : '-',
    },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex space-x-2">
          <button
            onClick={() => handleOpenModal(row)}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            Modifier
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="text-red-600 hover:text-red-800 text-sm font-medium"
          >
            Supprimer
          </button>
        </div>
      ),
    },
  ];

  const locationsColumns = [
    { header: 'Nom', accessor: 'name' },
    { header: 'Adresse', accessor: 'address' },
    { header: 'Ville', accessor: 'city' },
    { header: 'Pays', accessor: 'country' },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex space-x-2">
          <button
            onClick={() => handleOpenModal(row)}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            Modifier
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="text-red-600 hover:text-red-800 text-sm font-medium"
          >
            Supprimer
          </button>
        </div>
      ),
    },
  ];

  const usersColumns = [
    {
      header: 'Nom',
      render: (row) => (
        <div>
          <div className="font-medium text-gray-900">{row.name}</div>
          <div className="text-sm text-gray-500">{row.email}</div>
        </div>
      ),
    },
    {
      header: 'Rôle',
      render: (row) => (
        <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 capitalize">
          {row.role}
        </span>
      ),
    },
    {
      header: 'Statut',
      render: (row) => (
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
          row.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
        }`}>
          {row.status === 'active' ? 'Actif' : row.status === 'invited' ? 'Invité' : 'Suspendu'}
        </span>
      ),
    },
    {
      header: 'Poste',
      accessor: 'position',
      render: (row) => row.position || '-',
    },
    {
      header: 'Actions',
      render: (row) => (
        user?.role === 'super_admin' ? (
          <div className="flex space-x-2">
            <button
              onClick={() => handleOpenModal(row)}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              Modifier
            </button>
            <button
              onClick={() => handleDelete(row.id)}
              className="text-red-600 hover:text-red-800 text-sm font-medium"
            >
              Supprimer
            </button>
          </div>
        ) : (
          <span className="text-gray-400 text-sm">-</span>
        )
      ),
    },
  ];

  const renderForm = () => {
    switch (activeTab) {
      case 'categories':
        return (
          <div className="space-y-4">
            <Input
              label="Nom de la catégorie"
              required
              value={formData.name || ''}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Ex: Informatique, Mobilier, Véhicules"
            />
            <Input
              label="Description"
              value={formData.description || ''}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Description de la catégorie"
            />
          </div>
        );

      case 'locations':
        return (
          <div className="space-y-4">
            <Input
              label="Nom de la localisation"
              required
              value={formData.name || ''}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Ex: Bureau Paris"
            />
            <Input
              label="Adresse"
              value={formData.address || ''}
              onChange={(e) => handleChange('address', e.target.value)}
              placeholder="123 Rue de la Paix, 75001 Paris"
            />
            <div className="grid grid-cols-3 gap-4">
              <Input
                label="Bâtiment"
                value={formData.building || ''}
                onChange={(e) => handleChange('building', e.target.value)}
                placeholder="Bâtiment A"
              />
              <Input
                label="Étage"
                value={formData.floor || ''}
                onChange={(e) => handleChange('floor', e.target.value)}
                placeholder="2ème étage"
              />
              <Input
                label="Bureau/Salle"
                value={formData.room || ''}
                onChange={(e) => handleChange('room', e.target.value)}
                placeholder="Salle 201"
              />
            </div>
          </div>
        );

      case 'users':
        return (
          <div className="space-y-4">
            <Input
              label="Nom complet"
              required
              value={formData.name || ''}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Jean Dupont"
            />
            <Input
              label="Email"
              type="email"
              required
              value={formData.email || ''}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="jean.dupont@entreprise.fr"
              disabled={editingItem}
            />
            {!editingItem && (
              <Input
                label="Mot de passe"
                type="password"
                required
                minLength={8}
                value={formData.password || ''}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Minimum 8 caractères"
              />
            )}
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Rôle"
                required
                value={formData.role || 'collaborator'}
                onChange={(e) => handleChange('role', e.target.value)}
                options={[
                  { value: 'collaborator', label: 'Collaborateur' },
                  { value: 'admin', label: 'Administrateur' },
                ]}
              />
              <Select
                label="Statut"
                value={formData.status || 'active'}
                onChange={(e) => handleChange('status', e.target.value)}
                options={[
                  { value: 'active', label: 'Actif' },
                  { value: 'invited', label: 'Invité' },
                  { value: 'suspended', label: 'Suspendu' },
                ]}
              />
            </div>
            <Input
              label="Poste"
              value={formData.position || ''}
              onChange={(e) => handleChange('position', e.target.value)}
              placeholder="Gestionnaire d'actifs"
            />
            <Input
              label="Téléphone"
              value={formData.phone || ''}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="+33 6 12 34 56 78"
            />
          </div>
        );

      case 'company':
        return (
          <div className="space-y-4">
            <Input
              label="Nom de l'entreprise"
              required
              value={formData.name || ''}
              onChange={(e) => handleChange('name', e.target.value)}
            />
            <Input
              label="Adresse"
              value={formData.address || ''}
              onChange={(e) => handleChange('address', e.target.value)}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Ville"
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
              label="Pays"
              value={formData.country || ''}
              onChange={(e) => handleChange('country', e.target.value)}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Téléphone"
                value={formData.phone || ''}
                onChange={(e) => handleChange('phone', e.target.value)}
              />
              <Input
                label="Email"
                type="email"
                value={formData.email || ''}
                onChange={(e) => handleChange('email', e.target.value)}
              />
            </div>
            <Input
              label="Site web"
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
        <h1 className="text-2xl font-bold text-gray-900">Paramètres</h1>
        <p className="mt-1 text-sm text-gray-600">
          Gérez les paramètres de votre application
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
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Catégories
            </button>
            <button
              onClick={() => setActiveTab('locations')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'locations'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Localisations
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'users'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Utilisateurs
            </button>
            <button
              onClick={() => setActiveTab('company')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'company'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Entreprise
            </button>
          </nav>
        </div>
      </div>

      {/* Content */}
      {activeTab !== 'company' ? (
        <>
          {(activeTab !== 'users' || user?.role === 'super_admin') && (
            <div className="mb-4 flex justify-end">
              <Button onClick={() => handleOpenModal()}>
                + Ajouter {activeTab === 'categories' ? 'une catégorie' : activeTab === 'locations' ? 'une localisation' : 'un utilisateur'}
              </Button>
            </div>
          )}

          {activeTab === 'users' && user?.role !== 'super_admin' && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">Seul le super administrateur peut ajouter, modifier ou supprimer des utilisateurs.</p>
            </div>
          )}

          <div className="bg-white rounded-lg shadow-sm">
            <Table
              columns={
                activeTab === 'categories' ? categoriesColumns :
                activeTab === 'locations' ? locationsColumns :
                usersColumns
              }
              data={
                activeTab === 'categories' ? categories :
                activeTab === 'locations' ? locations :
                users
              }
              isLoading={isLoading}
            />
          </div>

          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title={editingItem ? `Modifier ${activeTab === 'categories' ? 'la catégorie' : activeTab === 'locations' ? 'la localisation' : 'l\'utilisateur'}` : `Nouvelle ${activeTab === 'categories' ? 'catégorie' : activeTab === 'locations' ? 'localisation' : 'utilisateur'}`}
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
                  Annuler
                </Button>
                <Button type="submit">
                  {editingItem ? 'Enregistrer' : 'Créer'}
                </Button>
              </div>
            </form>
          </Modal>
        </>
      ) : (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <form onSubmit={handleSubmit}>
            {renderForm()}
            <div className="flex justify-end pt-6">
              <Button type="submit">
                Enregistrer les modifications
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

