import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

export default function TestPage() {
  const { t } = useLanguage();
  console.log('✅ TEST PAGE LOADED');
  
  return (
    <div className="p-8">
      <h1 className="text-4xl font-bold mb-4">{t('test_page_title')}</h1>
      <p className="text-xl">{t('test_page_message')}</p>
      <div className="mt-4 bg-green-100 p-4 rounded">
        <p>✅ {t('react_ok')}</p>
        <p>✅ {t('routing_ok')}</p>
        <p>✅ {t('console_log_message')}</p>
      </div>
    </div>
  );
}
