import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { assetService } from '../../services';
import Button from '../../components/Common/Button';
import { toast } from 'react-hot-toast';

export default function AssetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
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
      setAsset(assetResponse);
      if (depreciationResponse) {
        setDepreciation(depreciationResponse);
      }
    } catch (error) {
      toast.error('Erreur lors du chargement de l\'actif');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet actif ?')) {
      try {
        await assetService.delete(id);
        toast.success('Actif supprimé avec succès');
        navigate('/assets');
      } catch (error) {
        toast.error('Erreur lors de la suppression');
        console.error(error);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Actif non trouvé</p>
        <Button onClick={() => navigate('/assets')} className="mt-4">
          Retour à la liste
        </Button>
      </div>
    );
  }

  const formatCurrency = (value) => {
    const n = Number(value);
    if (Number.isFinite(n)) return n.toFixed(2) + ' €';
    return '-';
  };

  const formatDate = (value) => {
    if (!value) return '-';
    const d = new Date(value);
    if (isNaN(d.getTime())) return 'Invalid Date';
    return d.toLocaleDateString('fr-FR');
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
      active: { bg: 'bg-green-100', text: 'text-green-800', label: 'Actif' },
      maintenance: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'En maintenance' },
      retired: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Retiré' },
      disposed: { bg: 'bg-red-100', text: 'text-red-800', label: 'Cédé' },
    };
    const config = statusConfig[status] || statusConfig.active;
    return (
      <span className={`px-3 py-1 text-sm font-medium rounded-full ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-start">
          <div>
            <Button variant="secondary" onClick={() => navigate('/assets')} className="mb-4">
              ← Retour
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">{asset.name}</h1>
            <p className="mt-1 text-sm text-gray-600">Tag: {asset.asset_tag}</p>
          </div>
          <div className="flex space-x-3">
            {getStatusBadge(asset.status)}
            <Button variant="outline" onClick={() => navigate(`/assets/${id}/edit`)}>
              Modifier
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Supprimer
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* General Information */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">Informations Générales</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Catégorie</p>
                <p className="font-medium">{asset.category?.name || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Localisation</p>
                <p className="font-medium">{asset.location?.name || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Numéro de série</p>
                <p className="font-medium">{asset.serial_number || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Modèle</p>
                <p className="font-medium">{asset.model || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Fabricant</p>
                <p className="font-medium">{asset.manufacturer || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Fournisseur</p>
                <p className="font-medium">{asset.supplier || '-'}</p>
              </div>
            </div>
            {asset.description && (
              <div className="mt-4">
                <p className="text-sm text-gray-500">Description</p>
                <p className="mt-1">{asset.description}</p>
              </div>
            )}
          </div>

          {/* Financial Information */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">Informations Financières</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Prix d'achat</p>
                <p className="font-medium text-lg">{formatCurrency(asset.purchase_price)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Valeur actuelle</p>
                <p className="font-medium text-lg text-green-600">
                  {formatCurrency(asset.current_value ?? asset.purchase_price)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Date d'achat</p>
                <p className="font-medium">{formatDate(asset.purchase_date)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Méthode d'amortissement</p>
                <p className="font-medium capitalize">{(asset.depreciation_method && asset.depreciation_method.replace('_', ' ')) || 'Aucune'}</p>
              </div>
              {asset.useful_life_years && (
                <div>
                  <p className="text-sm text-gray-500">Durée de vie utile</p>
                  <p className="font-medium">{asset.useful_life_years} ans</p>
                </div>
              )}
              {asset.salvage_value && (
                <div>
                  <p className="text-sm text-gray-500">Valeur résiduelle</p>
                  <p className="font-medium">{parseFloat(asset.salvage_value).toFixed(2)} €</p>
                </div>
              )}
            </div>
          </div>

          {/* Depreciation Schedule */}
          {depreciation && depreciation.schedule && (
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-4">Calendrier d'Amortissement</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Année</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Amortissement</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Valeur</th>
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
            <h2 className="text-lg font-semibold mb-4">Statistiques</h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">Âge de l'actif</p>
                <p className="font-medium">{(() => {
                  const age = calcAgeYears(asset.purchase_date);
                  return typeof age === 'number' ? `${age} ans` : age;
                })()}</p>
              </div>
              {depreciation && (
                <>
                  <div>
                    <p className="text-sm text-gray-500">Dépréciation totale</p>
                    <p className="font-medium text-red-600">{formatCurrency(depreciation.total_depreciation || 0)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">% Déprécié</p>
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
  );
}

