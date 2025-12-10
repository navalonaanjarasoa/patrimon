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
import { useLanguage } from '../../contexts/LanguageContext';

export default function MaintenanceList() {
  const { t } = useLanguage();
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
      toast.error(t('maintenance_error_loading'));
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
      toast.error(t('fill_required_fields'));
      return;
    }

    try {
      await maintenanceService.createSchedule(formData);
      toast.success(t('maintenance_scheduled_success'));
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
      toast.error(t('maintenance_error_create'));
      console.error(error);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleMarkAsCompleted = async (schedule) => {
    if (window.confirm(t('mark_as_completed'))) {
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
        
        toast.success(t('maintenance_completed_success'));
        fetchData();
        fetchAssets();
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
          toast.error(t('maintenance_error_update'));
        }
      }
    }
  };

  const handleDeleteHistory = async (id) => {
    if (window.confirm(t('confirm_delete_history') || 'Êtes-vous sûr de vouloir supprimer cet historique de maintenance ?')) {
      try {
        await maintenanceService.deleteHistory(id);
        toast.success(t('history_deleted_success') || 'Historique supprimé avec succès');
        fetchData();
      } catch (error) {
        console.error('Error deleting history:', error);
        toast.error(t('error_deleting_history') || 'Erreur lors de la suppression de l\'historique');
      }
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: t('status_pending') },
      in_progress: { bg: 'bg-primary-100', text: 'text-primary-800', label: t('status_in_progress') },
      completed: { bg: 'bg-green-100', text: 'text-green-800', label: t('status_completed') },
      cancelled: { bg: 'bg-red-100', text: 'text-red-800', label: t('status_cancelled') },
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
      preventive: { bg: 'bg-primary-100', text: 'text-primary-800', label: t('type_preventive') },
      corrective: { bg: 'bg-orange-100', text: 'text-orange-800', label: t('type_corrective') },
      inspection: { bg: 'bg-purple-100', text: 'text-purple-800', label: t('type_inspection') },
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
      header: t('asset_label'),
      render: (row) => (
        <div>
          <div className="font-medium text-gray-900">{row.asset?.name || '-'}</div>
          <div className="text-sm text-gray-500">{row.asset?.serial_number || '-'}</div>
        </div>
      ),
    },
    {
      header: t('type_label'),
      render: (row) => getTypeBadge(row.type),
    },
    {
      header: t('title_label'),
      accessor: 'title',
    },
    {
      header: t('scheduled_date_label'),
      render: (row) => row.next_due_date ? new Date(row.next_due_date).toLocaleDateString('fr-FR') : '-',
    },
    {
      header: t('frequency_label'),
      render: (row) => row.frequency_value ? `${row.frequency_value} ${t('days_suffix')}` : t('unique_frequency'),
    },
    {
      header: t('status_label'),
      render: (row) => getStatusBadge(row.status || 'active'),
    },
    {
      header: t('estimated_cost_label'),
      render: (row) => row.estimated_cost ? `${parseFloat(row.estimated_cost).toFixed(2)} €` : '-',
    },
    {
      header: t('actions_label'),
      render: (row) => (
        <button
          onClick={() => handleMarkAsCompleted(row)}
          className="text-green-600 hover:text-green-800 text-sm font-medium"
        >
          {t('mark_done_action')}
        </button>
      ),
    },
  ];

  const historyColumns = [
    {
      header: t('asset_label'),
      render: (row) => (
        <div>
          <div className="font-medium text-gray-900">{row.asset?.name || '-'}</div>
          <div className="text-sm text-gray-500">{row.asset?.serial_number || '-'}</div>
        </div>
      ),
    },
    {
      header: t('type_label'),
      render: (row) => getTypeBadge(row.maintenance_type || row.type),
    },
    {
      header: t('title_label'),
      accessor: 'title',
    },
    {
      header: t('performed_date_label'),
      render: (row) => row.performed_date ? new Date(row.performed_date).toLocaleDateString('fr-FR') : '-',
    },
    {
      header: t('actual_cost_label'),
      render: (row) => row.actual_cost ? `${parseFloat(row.actual_cost).toFixed(2)} €` : '-',
    },
    {
      header: t('technician_label'),
      render: (row) => row.performed_by || '-',
    },
    {
      header: t('status_label'),
      render: (row) => getStatusBadge(row.status || 'completed'),
    },
    {
      header: t('actions_label'),
      render: (row) => (
        <button
          onClick={() => handleDeleteHistory(row.id)}
          className="text-red-600 hover:text-red-900 text-sm font-medium"
        >
          {t('delete')}
        </button>
      ),
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('maintenance_management')}</h1>
            <p className="mt-1 text-sm text-gray-600">
              {t('maintenance_subtitle')}
            </p>
          </div>
          <Button onClick={() => setIsModalOpen(true)}>
            + {t('new_maintenance')}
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
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {t('schedules_tab')}
            </button>
            <button
              onClick={() => {
                setActiveTab('history');
                setCurrentPage(1);
              }}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'history'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {t('history_tab')}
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
        title={t('new_maintenance')}
        size="lg"
      >
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            {/* Warning message if no assets available */}
            {assets.length === 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-yellow-700">
                      {t('no_assets_available_maintenance') || 'Aucun actif disponible. Tous les actifs sont déjà en maintenance.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <Select
              label={t('asset_label')}
              value={formData.asset_id}
              onChange={(e) => handleChange('asset_id', e.target.value)}
              options={assets.map(asset => ({ 
                value: asset.id, 
                label: asset.status === 'maintenance' 
                  ? ` ${asset.name}${asset.asset_tag ? ' (' + asset.asset_tag + ')' : ''} - EN MAINTENANCE`
                  : `${asset.name}${asset.asset_tag ? ' (' + asset.asset_tag + ')' : ''}` 
              }))}
              disabled={assets.length === 0}
            />

            {/* Warning message when asset in maintenance is selected */}
            {formData.asset_id && assets.find(a => a.id === formData.asset_id)?.status === 'maintenance' && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">
                      Attention : Actif en maintenance
                    </h3>
                    <p className="text-sm text-red-700 mt-1">
                      Cet actif est actuellement en maintenance. Vous ne pouvez pas programmer une nouvelle maintenance tant que la maintenance en cours n&apos;est pas terminée.
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            <Select
              label={t('maintenance_type_label')}
              
              value={formData.maintenance_type}
              onChange={(e) => handleChange('maintenance_type', e.target.value)}
              options={[
                { value: 'preventive', label: t('type_preventive') },
                { value: 'corrective', label: t('type_corrective') },
                { value: 'inspection', label: t('type_inspection') },
              ]}
            />

            <Input
              label={t('title_label')}
             
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder={t('title_placeholder')}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('description_label')}
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder={t('description_placeholder')}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label={t('scheduled_date_label')}
                type="date"
               
                value={formData.scheduled_date}
                onChange={(e) => handleChange('scheduled_date', e.target.value)}
              />

              <Input
                label={t('frequency_days_label')}
                type="number"
                value={formData.frequency_days}
                onChange={(e) => handleChange('frequency_days', e.target.value)}
                placeholder={t('frequency_placeholder')}
              />

              <Input
                label={t('estimated_cost_euro_label')}
                type="number"
                step="0.01"
                value={formData.estimated_cost}
                onChange={(e) => handleChange('estimated_cost', e.target.value)}
                placeholder="0.00"
              />

              <Input
                label={t('assigned_to_label')}
                value={formData.assigned_to}
                onChange={(e) => handleChange('assigned_to', e.target.value)}
                placeholder={t('technician_placeholder')}
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsModalOpen(false)}
              >
                {t('cancel_button')}
              </Button>
              <Button type="submit">
                {t('create_maintenance_button')}
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}

