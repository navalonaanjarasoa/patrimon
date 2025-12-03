import React from 'react'
import { useLanguage } from '../../contexts/LanguageContext'

export default function InventoryList() {
  const { t } = useLanguage()
  
  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">{t('inventory_title')}</h1>
      <div className="card">
        <p className="text-gray-600">{t('inventory_placeholder')}</p>
      </div>
    </div>
  )
}
