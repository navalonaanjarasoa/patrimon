import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { assetService } from '../../services';
import Button from '../../components/Common/Button';
import { toast } from 'react-hot-toast';
import { useLanguage } from '../../contexts/LanguageContext';

export default function AssetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [asset, setAsset] = useState(null);
  const [depreciation, setDepreciation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAssetDetails();
  }, [id]);

  const fetchAssetDetails = async () => {
    try {
      setIsLoading(true);
      const [assetResponse, depreciationResponse] = await Promise.all([
        assetService.getById(id),
        assetService.getDepreciation(id).catch(() => null),
      ]);
      // assetService.getById now returns the asset object (normalized)
      setAsset(assetResponse);

      // Normalize depreciation payloads from the API. The backend may return
      // either { current: {...}, schedule: [...] } or a flat object with
      // keys like total_depreciation and schedule. We normalize to an object
      // that contains schedule and total_depreciation/other fields at top-level.
      if (depreciationResponse) {
        if (depreciationResponse.current) {
          setDepreciation({ ...depreciationResponse.current, schedule: depreciationResponse.schedule });
        } else {
          setDepreciation(depreciationResponse);
        }
      }
    } catch (error) {
      toast.error(t('error_loading_asset'));
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(t('delete_confirm'))) {
      try {
        await assetService.delete(id);
        toast.success(t('asset_deleted'));
        navigate('/assets');
      } catch (error) {
        toast.error(t('delete_error'));
        console.error(error);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">{t('asset_not_found')}</p>
        <Button onClick={() => navigate('/assets')} className="mt-4">
          {t('back_to_list')}
        </Button>
      </div>
    );
  }

  const formatCurrency = (value) => {
    const n = Number(value);
    if (Number.isFinite(n)) return n.toLocaleString(language === 'en' ? 'en-US' : 'fr-FR', { style: 'currency', currency: 'EUR' });
    return '-';
  };

  const formatDate = (value) => {
    if (!value) return '-';
    const d = new Date(value);
    if (isNaN(d.getTime())) return 'Invalid Date';
    return d.toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR');
  };

  const calcAgeYears = (purchaseDate) => {
    if (!purchaseDate) return '-';
    const d = new Date(purchaseDate);
    if (isNaN(d.getTime())) return '-';
    const years = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24 * 365));
    return Number.isFinite(years) ? years : '-';
  };

  const formatPercent = (num, denom) => {
    const n = Number(num || 0);
    const d = Number(denom || 0);
    if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return '-';
    return ((n / d) * 100).toFixed(1) + '%';
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      available: { bg: 'bg-green-100', text: 'text-green-800', label: t('available') },
      in_use: { bg: 'bg-blue-100', text: 'text-blue-800', label: t('in_use') },
      maintenance: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: t('in_maintenance') },
      retired: { bg: 'bg-gray-100', text: 'text-gray-800', label: t('retired') },
      // Fallback for old values if any
      active: { bg: 'bg-green-100', text: 'text-green-800', label: t('available') },
      disposed: { bg: 'bg-red-100', text: 'text-red-800', label: t('retired') },
    };
    const config = statusConfig[status] || statusConfig.available;
    return (
      <span className={`px-3 py-1 text-sm font-medium rounded-full ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
            <div className="w-full md:w-auto">
              <Button variant="secondary" onClick={() => navigate('/assets')} className="mb-4">
                ← {t('back')}
              </Button>
              <h1 className="text-2xl md:text-4xl font-bold text-gray-900">{asset.name}</h1>
              <p className="mt-1 text-sm text-gray-600">Tag: {asset.asset_tag}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              {getStatusBadge(asset.status)}
              <Button variant="outline" onClick={() => navigate(`/assets/${id}/edit`)} className="w-full sm:w-auto">
                {t('edit')}
              </Button>
              <Button variant="danger" onClick={handleDelete} className="w-full sm:w-auto">
                {t('delete')}
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* General Information */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-4">{t('general_info')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">{t('company')}</p>
                  <p className="font-medium">{asset.company?.name || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t('assigned_to_label')}</p>
                  <p className="font-medium">{asset.assigned_user?.name || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t('category_label')}</p>
                  <p className="font-medium">{asset.category?.name || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t('location_label')}</p>
                  {asset.location ? (
                    <>
                      <p className="font-medium">{asset.location.name}</p>
                      {(asset.location.city || asset.location.country) && (
                        <p className="text-sm text-gray-600">
                          {asset.location.city && <span>{asset.location.city}</span>}
                          {asset.location.city && asset.location.country && <span>, </span>}
                          {asset.location.country && <span>{asset.location.country}</span>}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="font-medium">-</p>
                  )}
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t('serial_number_label')}</p>
                  <p className="font-medium">{asset.serial_number || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t('model_label')}</p>
                  <p className="font-medium">{asset.model || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t('manufacturer_label')}</p>
                  <p className="font-medium">{asset.manufacturer || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t('supplier_label')}</p>
                  <p className="font-medium">{asset.supplier || '-'}</p>
                </div>
              </div>
              {asset.description && (
                <div className="mt-4">
                  <p className="text-sm text-gray-500">{t('description_label')}</p>
                  <p className="mt-1">{asset.description}</p>
                </div>
              )}
            </div>

            {/* Financial Information */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-4">{t('financial_info')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">{t('purchase_cost_label')}</p>
                <p className="font-medium text-lg">{formatCurrency(asset.purchase_price)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">{t('current_value_label')}</p>
                <p className="font-medium text-lg text-green-600">
                  {formatCurrency(asset.current_value ?? asset.purchase_price)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">{t('purchase_date_label')}</p>
                <p className="font-medium">{formatDate(asset.purchase_date)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">{t('depreciation_method_label')}</p>
                <p className="font-medium capitalize">{(asset.depreciation_method && asset.depreciation_method.replace('_', ' ')) || t('none')}</p>
              </div>
              {asset.useful_life_years && (
                <div>
                  <p className="text-sm text-gray-500">{t('useful_life_label')}</p>
                  <p className="font-medium">{asset.useful_life_years} {t('years')}</p>
                </div>
              )}
              {asset.salvage_value && (
                <div>
                  <p className="text-sm text-gray-500">{t('salvage_value_label')}</p>
                  <p className="font-medium">{formatCurrency(asset.salvage_value)}</p>
                </div>
              )}
            </div>
          </div>

          {/* Depreciation Schedule */}
          {depreciation && depreciation.schedule && (
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-4">{t('depreciation_schedule')}</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('year')}</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">{t('depreciation_expense')}</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">{t('book_value_end')}</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {depreciation.schedule.map((item, index) => (
                      <tr key={index}>
                        <td className="px-4 py-2 text-sm">{item.year}</td>
                        <td className="px-4 py-2 text-sm text-right">{formatCurrency(item.depreciation)}</td>
                        <td className="px-4 py-2 text-sm text-right font-medium">{formatCurrency(item.book_value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">{t('statistics')}</h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">{t('asset_age')}</p>
                <p className="font-medium">{(() => {
                  const age = calcAgeYears(asset.purchase_date);
                  return typeof age === 'number' ? `${age} ${t('years')}` : age;
                })()}</p>
              </div>
              {depreciation && (
                <>
                  <div>
                    <p className="text-sm text-gray-500">{t('total_depreciation')}</p>
                    <p className="font-medium text-red-600">{formatCurrency(depreciation.total_depreciation || 0)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">{t('depreciated_percentage')}</p>
                    <p className="font-medium">{formatPercent(depreciation.total_depreciation, asset.purchase_price)}</p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Warranty */}
          {asset.warranty_expiration && (
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-4">Garantie</h2>
              <div>
                <p className="text-sm text-gray-500">Expire le</p>
                <p className="font-medium">{formatDate(asset.warranty_expiration)}</p>
                {(() => {
                  const d = new Date(asset.warranty_expiration);
                  const valid = !isNaN(d.getTime());
                  if (!valid) return <p className="mt-2 text-sm text-red-600">Date invalide</p>;
                  const active = d > new Date();
                  return (
                    <p className={`mt-2 text-sm ${active ? 'text-green-600' : 'text-red-600'}`}>
                      {active ? '✓ Garantie active' : '✗ Garantie expirée'}
                    </p>
                  );
                })()}
              </div>
            </div>
          )}

          {/* QR Code */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">QR Code</h2>
            <div className="bg-gray-100 h-48 flex items-center justify-center rounded">
              <p className="text-gray-400">QR Code à générer</p>
            </div>
            <Button variant="secondary" className="w-full mt-4">
              Télécharger QR Code
            </Button>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

