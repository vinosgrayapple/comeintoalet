import { watch } from 'vue'
import { createI18n } from 'vue-i18n'
import uk from './locales/uk.json'
import en from './locales/en.json'

let savedLocale = 'uk'
try { if (localStorage.getItem('rhythm-locale') === 'en') savedLocale = 'en' } catch { /* Language remains usable without storage. */ }
export const i18n = createI18n({ legacy: false, locale: savedLocale, fallbackLocale: 'uk', messages: { uk, en } })
watch(i18n.global.locale, locale => {
  document.documentElement.lang = locale
  document.title = locale === 'en' ? 'Rhythm — family diary' : 'Ритм — сімейний щоденник'
  try { localStorage.setItem('rhythm-locale', locale) } catch { /* The current session still uses the selected language. */ }
}, { immediate: true })
