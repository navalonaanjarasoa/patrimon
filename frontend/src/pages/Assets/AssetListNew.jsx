import React, { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { assetService } from '../../services'
import Table from '../../components/Common/Table'
import Button from '../../components/Common/Button'
import { toast } from 'react-hot-toast'

export default function AssetListNew() {
  const navigate = useNavigate()
  const [assets, setAssets] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    fetchAssets()
  }, [])

  const normalize = (res) => {
    if (Array.isArray(res)) return res
    if (res && Array.isArray(res.data)) return res.data
    if (res && Array.isArray(res.data?.data)) return res.data.data
    return []
  }

  const fetchAssets = async () => {
    try {
      setIsLoading(true)
      const res = await assetService.getAll()
      const data = normalize(res)
      setAssets(data)
    } catch (err) {
      console.error(err)
      toast.error('Erreur lors du chargement des actifs')
    } finally {
      setIsLoading(false)
    }
  }

  const columns = [
    { header: 'Nom', accessor: 'name' },
    { header: 'Numéro de série', accessor: 'serial_number' },
    { header: 'Catégorie', render: row => row.category?.name || '-' },
    { header: 'Localisation', render: row => row.location?.name || '-' },
    { header: 'Statut', accessor: 'status' },
    { header: 'Prix (€)', render: row => (row.purchase_price ? parseFloat(row.purchase_price).toFixed(2) : '-') },
    {
      header: 'Actions',
      render: row => (
        <div className="flex gap-2">
          <Link to={`/assets/${row.id}`} className="text-blue-600 hover:underline">Voir</Link>
          <Link to={`/assets/${row.id}/edit`} className="text-green-600 hover:underline">Modifier</Link>
        </div>
      ),
    },
  ]

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Actifs</h1>
        <div className="flex gap-2">
          <Button onClick={() => navigate('/assets/create')}>+ Nouvel actif</Button>
          <Button variant="outline" onClick={fetchAssets}>Rafraîchir</Button>
        </div>
      </div>

      <Table columns={columns} data={assets} onRowClick={(row) => navigate(`/assets/${row.id}`)} isLoading={isLoading} />
    </div>
  )
}
