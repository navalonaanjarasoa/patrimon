import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { maintenanceService, assetService } from '../../services';
import Table from '../../components/Common/Table';
import Button from '../../components/Common/Button';
import Modal from '../../components/Common/Modal';
import Input from '../../components/Common/Input';
import Select from '../../components/Common/Select';
import Pagination from '../../components/Common/Pagination';
import { toast } from 'react-hot-toast';

export default function MaintenanceList() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('schedules'); // schedules or history
  const [schedules, setSchedules] = useState([]);
  const [history, setHistory] = useState([]);
  const [assets, setAssets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    asset_id: '',
    maintenance_type: 'preventive',
    title: '',
    description: '',
    scheduled_date: '',
    frequency_days: '',
    estimated_cost: '',
    assigned_to: '',
  });

  useEffect(() => {
    fetchData();
    fetchAssets();
  }, [activeTab, currentPage, location.key]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      if (activeTab === 'schedules') {
        const response = await maintenanceService.getSchedules({ page: currentPage });
        // service returns parsed response data. It may be either a paginated object
        // (with a `data` array) or a plain array. Handle both safely.
        const items = Array.isArray(response)
          ? response
          : (response?.data ?? response?.data?.data ?? []);
        setSchedules(items);
        setTotalPages(response?.last_page ?? response?.data?.last_page ?? 1);
      } else {
        const response = await maintenanceService.getHistory({ page: currentPage });
        const items = Array.isArray(response)
          ? response
          : (response?.data ?? response?.data?.data ?? []);
        setHistory(items);
        setTotalPages(response?.last_page ?? response?.data?.last_page ?? 1);
      }
    } catch (error) {
      toast.error('Erreur lors du chargement des données');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAssets = async () => {
    try {
      const response = await assetService.getAll();
      const items = Array.isArray(response) ? response : (response?.data ?? response?.data?.data ?? []);
      setAssets(items);
    } catch (error) {
      console.error('Error fetching assets:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.asset_id || !formData.title || !formData.scheduled_date) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      await maintenanceService.createSchedule(formData);
      toast.success('Maintenance programmée avec succès');
      setIsModalOpen(false);
      setFormData({
        asset_id: '',
        maintenance_type: 'preventive',
        title: '',
        description: '',
        scheduled_date: '',
        frequency_days: '',
        estimated_cost: '',
        assigned_to: '',
      });
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de la création');
      console.error(error);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleMarkAsCompleted = async (schedule) => {
    if (window.confirm('Marquer cette maintenance comme effectuée ?')) {
      try {
        // Create history entry (backend expects maintenance field names)
        const historyData = {
          asset_id: schedule.asset_id,
          type: schedule.type || schedule.maintenance_type || 'preventive',
          title: schedule.title || schedule.name,
          description: schedule.description || schedule.title || schedule.name,
          maintenance_date: new Date().toISOString().split('T')[0],
          cost: schedule.estimated_cost,
          performed_by: schedule.assigned_to || schedule.notes,
        };
        
        console.log('Creating history with data:', historyData);
        await maintenanceService.createHistory(historyData);
        
        // Update schedule status or delete it
        await maintenanceService.deleteSchedule(schedule.id);
        
        toast.success('Maintenance marquée comme effectuée');
        fetchData();
      } catch (error) {
        console.error('Error marking as completed:', error);
        
        // Display specific validation errors if available
        if (error.response?.data?.errors) {
          const errors = error.response.data.errors;
          const errorMessages = Object.values(errors).flat();
          errorMessages.forEach(msg => toast.error(msg));
        } else if (error.response?.data?.message) {
          toast.error(error.response.data.message);
        } else {
          toast.error('Erreur lors de la mise à jour');
        }
      }
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'En attente' },
      in_progress: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'En cours' },
      completed: { bg: 'bg-green-100', text: 'text-green-800', label: 'Terminé' },
      cancelled: { bg: 'bg-red-100', text: 'text-red-800', label: 'Annulé' },
    };
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  const getTypeBadge = (type) => {
    const typeConfig = {
      preventive: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Préventive' },
      corrective: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Corrective' },
      inspection: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Inspection' },
    };
    const config = typeConfig[type] || typeConfig.preventive;
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  const schedulesColumns = [
    {
      header: 'Actif',
      render: (row) => (
        <div>
          <div className="font-medium text-gray-900">{row.asset?.name || '-'}</div>
          <div className="text-sm text-gray-500">{row.asset?.serial_number || '-'}</div>
        </div>
      ),
    },
    {
      header: 'Type',
      render: (row) => getTypeBadge(row.type),
    },
    {
      header: 'Titre',
      accessor: 'title',
    },
    {
      header: 'Date programmée',
      render: (row) => row.next_due_date ? new Date(row.next_due_date).toLocaleDateString('fr-FR') : '-',
    },
    {
      header: 'Fréquence',
      render: (row) => row.frequency_value ? `${row.frequency_value} jours` : 'Unique',
    },
    {
      header: 'Statut',
      render: (row) => getStatusBadge(row.status || 'active'),
    },
    {
      header: 'Coût estimé',
      render: (row) => row.estimated_cost ? `${parseFloat(row.estimated_cost).toFixed(2)} €` : '-',
    },
    {
      header: 'Actions',
      render: (row) => (
        <button
          onClick={() => handleMarkAsCompleted(row)}
          className="text-green-600 hover:text-green-800 text-sm font-medium"
        >
          ✓ Effectué
        </button>
      ),
    },
  ];

  const historyColumns = [
    {
      header: 'Actif',
      render: (row) => (
        <div>
          <div className="font-medium text-gray-900">{row.asset?.name || '-'}</div>
          <div className="text-sm text-gray-500">{row.asset?.serial_number || '-'}</div>
        </div>
      ),
    },
    {
      header: 'Type',
      render: (row) => getTypeBadge(row.maintenance_type || row.type),
    },
    {
      header: 'Titre',
      accessor: 'title',
    },
    {
      header: 'Date réalisée',
      render: (row) => row.performed_date ? new Date(row.performed_date).toLocaleDateString('fr-FR') : '-',
    },
    {
      header: 'Coût réel',
      render: (row) => row.actual_cost ? `${parseFloat(row.actual_cost).toFixed(2)} €` : '-',
    },
    {
      header: 'Technicien',
      render: (row) => row.performed_by || '-',
    },
    {
      header: 'Statut',
      render: (row) => getStatusBadge(row.status || 'completed'),
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Gestion de la Maintenance</h1>
            <p className="mt-1 text-sm text-gray-600">
              Planifiez et suivez les maintenances de vos actifs
            </p>
          </div>
          <Button onClick={() => setIsModalOpen(true)}>
            + Nouvelle Maintenance
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => {
                setActiveTab('schedules');
                setCurrentPage(1);
              }}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'schedules'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Plannings
            </button>
            <button
              onClick={() => {
                setActiveTab('history');
                setCurrentPage(1);
              }}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'history'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Historique
            </button>
          </nav>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm">
        <Table
          columns={activeTab === 'schedules' ? schedulesColumns : historyColumns}
          data={activeTab === 'schedules' ? schedules : history}
          isLoading={isLoading}
        />
        
        {!isLoading && (activeTab === 'schedules' ? schedules : history).length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Nouvelle Maintenance"
        size="lg"
      >
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <Select
              label="Actif"
              required
              value={formData.asset_id}
              onChange={(e) => handleChange('asset_id', e.target.value)}
              options={assets.map(asset => ({ 
                value: asset.id, 
                label: `${asset.name} (${asset.asset_tag})` 
              }))}
            />
            
            <Select
              label="Type de maintenance"
              required
              value={formData.maintenance_type}
              onChange={(e) => handleChange('maintenance_type', e.target.value)}
              options={[
                { value: 'preventive', label: 'Préventive' },
                { value: 'corrective', label: 'Corrective' },
                { value: 'inspection', label: 'Inspection' },
              ]}
            />

            <Input
              label="Titre"
              required
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="Ex: Révision annuelle"
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Description détaillée..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Date programmée"
                type="date"
                required
                value={formData.scheduled_date}
                onChange={(e) => handleChange('scheduled_date', e.target.value)}
              />

              <Input
                label="Fréquence (jours)"
                type="number"
                value={formData.frequency_days}
                onChange={(e) => handleChange('frequency_days', e.target.value)}
                placeholder="Laisser vide pour une maintenance unique"
              />

              <Input
                label="Coût estimé (€)"
                type="number"
                step="0.01"
                value={formData.estimated_cost}
                onChange={(e) => handleChange('estimated_cost', e.target.value)}
                placeholder="0.00"
              />

              <Input
                label="Assigné à"
                value={formData.assigned_to}
                onChange={(e) => handleChange('assigned_to', e.target.value)}
                placeholder="Nom du technicien"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsModalOpen(false)}
              >
                Annuler
              </Button>
              <Button type="submit">
                Créer la maintenance
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}

