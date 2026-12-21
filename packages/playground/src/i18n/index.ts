import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import { ecris, lis } from '../ui/stockage'
import { DEFAULT_LANGUE, isLangue, resolveInitialLangue, tagOf, type Langue } from './langues'
import en from './locales/en'
import fr from './locales/fr'
import zh from './locales/zh'

export { LANGUES, type Langue } from './langues'

const resources = {
  zh: { translation: zh },
  en: { translation: en },
  fr: { translation: fr }
} as const

function syncDocumentMeta(langue: Langue) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = tagOf(langue)
  document.title = i18next.t('app.title')
}

const initialLangue = resolveInitialLangue(lis('langue'))

void i18next.use(initReactI18next).init({
  resources,
  lng: initialLangue,
  fallbackLng: DEFAULT_LANGUE,
  interpolation: { escapeValue: false }
})

syncDocumentMeta(initialLangue)

i18next.on('languageChanged', (lng) => {
  if (!isLangue(lng)) return
  syncDocumentMeta(lng)
})

export function changeLangue(langue: Langue) {
  if (!isLangue(langue)) return
  ecris('langue', langue)
  void i18next.changeLanguage(langue)
}

export default i18next
