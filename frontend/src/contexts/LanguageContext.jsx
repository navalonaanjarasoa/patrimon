import { createContext, useState, useContext, useEffect } from 'react';
import translationService from '../services/translationService';
import { translations as frTranslations } from '../translations/fr';
import { translations as enTranslations } from '../translations/en';

const LanguageContext = createContext();

// Traductions de base (statiques) - importées depuis les fichiers de traduction
const baseTranslations = {
  fr: frTranslations,
  en: enTranslations
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('language') || 'fr';
  });

  // Stocker les traductions dynamiques chargées depuis l'API
  const [dynamicTranslations, setDynamicTranslations] = useState(() => {
    const saved = localStorage.getItem('dynamicTranslations');
    return saved ? JSON.parse(saved) : {};
  });

  const [isLoadingTranslations, setIsLoadingTranslations] = useState(false);

  const supportedLanguages = translationService.getSupportedLanguages();

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  // Sauvegarder les traductions dynamiques pour ne pas les recharger à chaque fois
  useEffect(() => {
    localStorage.setItem('dynamicTranslations', JSON.stringify(dynamicTranslations));
  }, [dynamicTranslations]);

  // Charger les traductions si la langue courante n'est pas disponible au démarrage
  useEffect(() => {
    if (!baseTranslations[language] && !dynamicTranslations[language]) {
      loadTranslationsFor(language);
    }
  }, []);

  const loadTranslationsFor = async (targetLang) => {
    if (baseTranslations[targetLang] || dynamicTranslations[targetLang]) {
      return;
    }

    setIsLoadingTranslations(true);
    try {
      // Préparer les textes à traduire (basé sur l'anglais)
      const keys = Object.keys(baseTranslations.en);
      const textsToTranslate = Object.values(baseTranslations.en);

      // Appel API
      const result = await translationService.translateBulk(textsToTranslate, targetLang, 'en');
      
      // Reconstruire l'objet de traduction
      const newTranslations = {};
      result.translations.forEach((item, index) => {
        newTranslations[keys[index]] = item.text;
      });

      setDynamicTranslations(prev => ({
        ...prev,
        [targetLang]: newTranslations
      }));
    } catch (error) {
      console.error(`Failed to load translations for ${targetLang}`, error);
    } finally {
      setIsLoadingTranslations(false);
    }
  };

  const changeLanguage = async (lang) => {
    // Si c'est une langue statique ou déjà chargée, on change direct
    if (baseTranslations[lang] || dynamicTranslations[lang]) {
      setLanguage(lang);
    } else {
      // Sinon on charge d'abord
      await loadTranslationsFor(lang);
      setLanguage(lang);
    }
  };

  const t = (key) => {
    // 1. Chercher dans les traductions dynamiques
    if (dynamicTranslations[language] && dynamicTranslations[language][key]) {
      return dynamicTranslations[language][key];
    }
    // 2. Chercher dans les traductions de base (FR/EN)
    if (baseTranslations[language] && baseTranslations[language][key]) {
      return baseTranslations[language][key];
    }
    // 3. Fallback sur l'anglais
    return baseTranslations.en[key] || key;
  };

  // Expose translation service methods
  const translate = async (text, targetLang = language) => {
    return translationService.translate(text, targetLang);
  };

  return (
    <LanguageContext.Provider value={{ 
      language, 
      changeLanguage, 
      t, 
      supportedLanguages,
      translate,
      isLoadingTranslations
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
