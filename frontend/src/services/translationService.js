import api from './api'

/**
 * Service de traduction utilisant DeepL via le backend
 */
class TranslationService {
  /**
   * Traduire un texte unique ou plusieurs textes
   * @param {string|string[]} text - Texte(s) à traduire
   * @param {string} targetLang - Langue cible (code 2 lettres: 'FR', 'EN', 'ES', etc.)
   * @param {string|null} sourceLang - Langue source (optionnel, auto-détectée si null)
   * @returns {Promise<Object>} - Résultat de la traduction
   */
  async translate(text, targetLang, sourceLang = null) {
    try {
      const response = await api.post('/translate', {
        text,
        target_lang: targetLang.toLowerCase(),
        source_lang: sourceLang ? sourceLang.toLowerCase() : null
      })
      return response.data
    } catch (error) {
      console.error('Erreur de traduction:', error)
      throw error
    }
  }

  /**
   * Traduire plusieurs textes en une seule requête (optimisé)
   * @param {string[]} texts - Tableau de textes à traduire
   * @param {string} targetLang - Langue cible
   * @param {string|null} sourceLang - Langue source (optionnel)
   * @returns {Promise<Object>} - Résultat des traductions
   */
  async translateBulk(texts, targetLang, sourceLang = null) {
    try {
      const response = await api.post('/translate/bulk', {
        texts,
        target_lang: targetLang.toLowerCase(),
        source_lang: sourceLang ? sourceLang.toLowerCase() : null
      })
      return response.data
    } catch (error) {
      console.error('Erreur de traduction en masse:', error)
      throw error
    }
  }

  /**
   * Langues supportées par DeepL avec traductions automatiques
   * Note: FR et EN ont des traductions complètes pré-chargées
   * Les autres langues seront traduites automatiquement via l'API DeepL
   */
  getSupportedLanguages() {
    return [
      { code: 'bg', name: 'Bulgarian', flag: '🇧🇬' },
      { code: 'cs', name: 'Czech', flag: '🇨🇿' },
      { code: 'da', name: 'Danish', flag: '🇩🇰' },
      { code: 'de', name: 'German', flag: '🇩🇪' },
      { code: 'el', name: 'Greek', flag: '🇬🇷' },
      { code: 'en', name: 'English', flag: '🇬🇧' },
      { code: 'es', name: 'Spanish', flag: '🇪🇸' },
      { code: 'et', name: 'Estonian', flag: '🇪🇪' },
      { code: 'fi', name: 'Finnish', flag: '🇫🇮' },
      { code: 'fr', name: 'Français', flag: '🇫🇷' },
      { code: 'hu', name: 'Hungarian', flag: '🇭🇺' },
      { code: 'id', name: 'Indonesian', flag: '🇮🇩' },
      { code: 'it', name: 'Italian', flag: '🇮🇹' },
      { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
      { code: 'ko', name: 'Korean', flag: '🇰🇷' },
      { code: 'lt', name: 'Lithuanian', flag: '🇱🇹' },
      { code: 'lv', name: 'Latvian', flag: '🇱🇻' },
      { code: 'nb', name: 'Norwegian', flag: '🇳🇴' },
      { code: 'nl', name: 'Dutch', flag: '🇳🇱' },
      { code: 'pl', name: 'Polish', flag: '🇵🇱' },
      { code: 'pt', name: 'Portuguese', flag: '🇵🇹' },
      { code: 'ro', name: 'Romanian', flag: '🇷🇴' },
      { code: 'ru', name: 'Russian', flag: '🇷🇺' },
      { code: 'sk', name: 'Slovak', flag: '🇸🇰' },
      { code: 'sl', name: 'Slovenian', flag: '🇸🇮' },
      { code: 'sv', name: 'Swedish', flag: '🇸🇪' },
      { code: 'tr', name: 'Turkish', flag: '🇹🇷' },
      { code: 'uk', name: 'Ukrainian', flag: '🇺🇦' },
      { code: 'zh', name: 'Chinese', flag: '🇨🇳' }
    ]
  }
}

export default new TranslationService()
