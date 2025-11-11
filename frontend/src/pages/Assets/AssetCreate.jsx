import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { assetService, categoryService, locationService } from '../../services';
import Button from '../../components/Common/Button';
import Input from '../../components/Common/Input';
import Select from '../../components/Common/Select';
import Modal from '../../components/Common/Modal';
import { toast } from 'react-hot-toast';

export default function AssetCreate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;
  
  const [formData, setFormData] = useState({
    name: '',
    serial_number: '',
    model: '',
    manufacturer: '',
    supplier: '',
    category_id: '',
    location_id: '',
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
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Modal states for adding category/location
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');
  const [newLocationName, setNewLocationName] = useState('');
  const [newLocationAddress, setNewLocationAddress] = useState('');

  useEffect(() => {
    fetchDropdownData();
    if (isEditMode) {
      fetchAsset();
    }
  }, [id]);

  const fetchDropdownData = async () => {
    try {
      const [categoriesRes, locationsRes] = await Promise.all([
        categoryService.getAll(),
        locationService.getAll(),
      ]);
      // Normalize to array: handle paginated object, array, or undefined
      const normalize = (res) => {
        if (Array.isArray(res)) return res;
        if (res && Array.isArray(res.data)) return res.data;
        if (res && Array.isArray(res.data?.data)) return res.data.data;
        return [];
      };
      const normalizedCategories = normalize(categoriesRes);
      const normalizedLocations = normalize(locationsRes);
      
      console.log('Categories loaded:', normalizedCategories);
      console.log('Locations loaded:', normalizedLocations);
      
      setCategories(normalizedCategories);
      setLocations(normalizedLocations);
    } catch (error) {
      toast.error('Erreur lors du chargement des données');
      console.error(error);
    }
  };

  const fetchAsset = async () => {
    try {
      setIsLoading(true);
      // assetService.getById returns response.data which may be {asset: {...}} or direct object
      const response = await assetService.getById(id);
      const asset = response.asset || response; // Handle both formats
      
      setFormData({
        name: asset.name || '',
        serial_number: asset.serial_number || '',
        model: asset.model || '',
        manufacturer: asset.manufacturer || '',
        supplier: asset.supplier || '',
        category_id: asset.category_id || '',
        location_id: asset.location_id || '',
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
      toast.error('Erreur lors du chargement de l\'actif');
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
      toast.error('Le nom de la catégorie est requis');
      return;
    }
    try {
      await categoryService.create({ 
        name: newCategoryName, 
        description: newCategoryDescription 
      });
      toast.success('Catégorie créée avec succès');
      setNewCategoryName('');
      setNewCategoryDescription('');
      setIsCategoryModalOpen(false);
      fetchDropdownData(); // Reload categories
    } catch (error) {
      toast.error('Erreur lors de la création de la catégorie');
      console.error(error);
    }
  };

  const handleCreateLocation = async () => {
    if (!newLocationName.trim()) {
      toast.error('Le nom de la localisation est requis');
      return;
    }
    try {
      await locationService.create({ 
        name: newLocationName, 
        address: newLocationAddress 
      });
      toast.success('Localisation créée avec succès');
      setNewLocationName('');
      setNewLocationAddress('');
      setIsLocationModalOpen(false);
      fetchDropdownData(); // Reload locations
    } catch (error) {
      toast.error('Erreur lors de la création de la localisation');
      console.error(error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Validation
    if (!formData.name || !formData.purchase_price || !formData.purchase_date) {
      toast.error('Veuillez remplir tous les champs obligatoires (nom, prix d\'achat, date d\'achat)');
      return;
    }

    // Prepare payload: remove asset_tag, convert empty strings to null for nullable fields
    const {
      name, serial_number, model, manufacturer, supplier, category_id, location_id,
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
        toast.success('Actif modifié avec succès');
      } else {
        await assetService.create(payload);
        toast.success('Actif créé avec succès');
      }
      navigate('/assets');
    } catch (error) {
      console.error('Erreur complète:', error);
      console.error('Erreur de validation:', error.response?.data);
      const errorMsg = error.response?.data?.errors 
        ? Object.values(error.response.data.errors).flat().join(', ')
        : (isEditMode ? 'Erreur lors de la modification' : 'Erreur lors de la création');
      toast.error(errorMsg);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <Button variant="secondary" onClick={() => navigate('/assets')} className="mb-4">
          ← Retour
        </Button>
        <h1 className="text-3xl font-bold text-gray-900">
          {isEditMode ? 'Modifier l\'Actif' : 'Nouvel Actif'}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          {isEditMode ? 'Modifiez les informations de l\'actif' : 'Créez un nouvel actif dans votre inventaire'}
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="space-y-6">
          {/* General Information */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">Informations Générales</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Nom de l'actif"
                required
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Ex: MacBook Pro 2023"
              />
              {/* Removed asset_tag field, not used by backend */}
              <Select
                label="Condition"
                required
                value={formData.condition}
                onChange={(e) => handleChange('condition', e.target.value)}
                options={[
                  { value: 'excellent', label: 'Excellent' },
                  { value: 'good', label: 'Bon' },
                  { value: 'fair', label: 'Moyen' },
                  { value: 'poor', label: 'Mauvais' },
                ]}
              />
              <Input
                label="Numéro de série"
                value={formData.serial_number}
                onChange={(e) => handleChange('serial_number', e.target.value)}
                placeholder="Ex: SN123456789"
              />
              <Input
                label="Modèle"
                value={formData.model}
                onChange={(e) => handleChange('model', e.target.value)}
                placeholder="Ex: MacBook Pro 14 pouces"
              />
              <Input
                label="Fabricant"
                value={formData.manufacturer}
                onChange={(e) => handleChange('manufacturer', e.target.value)}
                placeholder="Ex: Apple"
              />
              <Input
                label="Fournisseur"
                value={formData.supplier}
                onChange={(e) => handleChange('supplier', e.target.value)}
                placeholder="Ex: FNAC"
              />
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Select
                    label="Catégorie"
                    value={formData.category_id}
                    onChange={(e) => handleChange('category_id', e.target.value)}
                    options={categories.map(cat => ({ value: cat.id, label: cat.name }))}
                  />
                </div>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsCategoryModalOpen(true)} 
                  title="Ajouter une nouvelle catégorie"
                >
                  + Nouveau
                </Button>
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Select
                    label="Localisation"
                    value={formData.location_id}
                    onChange={(e) => handleChange('location_id', e.target.value)}
                    options={locations.map(loc => ({ value: loc.id, label: loc.name }))}
                  />
                </div>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsLocationModalOpen(true)} 
                  title="Ajouter une nouvelle localisation"
                >
                  + Nouveau
                </Button>
              </div>
              <Select
                label="Statut"
                required
                value={formData.status}
                onChange={(e) => handleChange('status', e.target.value)}
                options={[
                  { value: 'available', label: 'Disponible' },
                  { value: 'in_use', label: 'En service' },
                  { value: 'maintenance', label: 'En maintenance' },
                  { value: 'retired', label: 'Retiré' },
                ]}
              />
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Description détaillée de l'actif..."
              />
            </div>
          </div>

          {/* Financial Information */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">Informations Financières</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Date d'achat"
                type="date"
                required
                value={formData.purchase_date}
                onChange={(e) => handleChange('purchase_date', e.target.value)}
              />
              <Input
                label="Prix d'achat (€)"
                type="number"
                step="0.01"
                required
                value={formData.purchase_price}
                onChange={(e) => handleChange('purchase_price', e.target.value)}
                placeholder="0.00"
              />
              <Select
                label="Méthode d'amortissement"
                value={formData.depreciation_method}
                onChange={(e) => handleChange('depreciation_method', e.target.value)}
                options={[
                  { value: 'none', label: 'Aucune' },
                  { value: 'linear', label: 'Linéaire' },
                  { value: 'declining_balance', label: 'Dégressif' },
                  { value: 'units_of_production', label: 'Unités de production' },
                ]}
              />
              <Input
                label="Durée de vie utile (années)"
                type="number"
                value={formData.useful_life_years}
                onChange={(e) => handleChange('useful_life_years', e.target.value)}
                placeholder="Ex: 5"
              />
              <Input
                label="Valeur résiduelle (€)"
                type="number"
                step="0.01"
                value={formData.salvage_value}
                onChange={(e) => handleChange('salvage_value', e.target.value)}
                placeholder="0.00"
              />
              <Input
                label="Expiration de garantie"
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
              Annuler
            </Button>
            <Button
              type="submit"
              isLoading={isSaving}
              disabled={isSaving}
            >
              {isEditMode ? 'Enregistrer les modifications' : 'Créer l\'actif'}
            </Button>
          </div>
        </div>
      </form>

      {/* Modal for adding new category */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title="Nouvelle Catégorie"
      >
        <div className="space-y-4">
          <Input
            label="Nom de la catégorie"
            required
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Ex: Informatique"
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={newCategoryDescription}
              onChange={(e) => setNewCategoryDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Description de la catégorie..."
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsCategoryModalOpen(false)}
            >
              Annuler
            </Button>
            <Button onClick={handleCreateCategory}>
              Créer la catégorie
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal for adding new location */}
      <Modal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        title="Nouvelle Localisation"
      >
        <div className="space-y-4">
          <Input
            label="Nom de la localisation"
            required
            value={newLocationName}
            onChange={(e) => setNewLocationName(e.target.value)}
            placeholder="Ex: Bureau Paris"
          />
          <Input
            label="Adresse"
            value={newLocationAddress}
            onChange={(e) => setNewLocationAddress(e.target.value)}
            placeholder="Ex: 123 rue de Rivoli, Paris"
          />
          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsLocationModalOpen(false)}
            >
              Annuler
            </Button>
            <Button onClick={handleCreateLocation}>
              Créer la localisation
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

