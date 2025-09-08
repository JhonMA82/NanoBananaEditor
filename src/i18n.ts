import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import es from './locales/es.json'

// Configuración inicial de i18next
i18n.use(initReactI18next).init({
  lng: 'es', // Idioma por defecto: español
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false, // React ya escapa
  },
  resources: {
    en: {
      translation: en,
    },
    es: {
      translation: es,
    },
  },
})

export default i18n
