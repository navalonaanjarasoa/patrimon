import { useLanguage } from '../../contexts/LanguageContext'

export default function TcoOverview() {
  const { t } = useLanguage()

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">{t('tco_title')}</h1>
      <div className="card">
        <p className="text-gray-600">{t('tco_analysis_placeholder')}</p>
      </div>
    </div>
  )
}
