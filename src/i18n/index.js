import { createI18n } from 'vue-i18n'
import zh from './locales/zh.json'

// The app is Traditional Chinese only. Strings still live in locales/zh.json rather than in templates.
export default createI18n({
  legacy: false,
  locale: 'zh',
  fallbackLocale: 'zh',
  messages: { zh },
})
