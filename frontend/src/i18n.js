import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import en from './locales/en.json'
import it from './locales/it.json'

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      it: { translation: it },
    },
    fallbackLng: 'en',
    supportedLngs: ['en', 'it'],
    interpolation: { escapeValue: false },
    // Prima scelta salvata (localStorage), altrimenti lingua del browser, poi <html lang>.
    // Coerente con l’aspettativa tipica: preferenza esplicita vince; prima visita segue il dispositivo.
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
      lookupLocalStorage: 'verigreen_lang',
    },
    react: { useSuspense: false },
  })

// Sync html lang attribute with current language
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = (lng || 'en').split('-')[0]
})
document.documentElement.lang = (i18n.language || 'en').split('-')[0]

export default i18n
