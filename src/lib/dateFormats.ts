export function localeCode(locale: string) { return locale === 'en' ? 'en-GB' : 'uk-UA' }
export function formatDate(date: Date, locale: string) {
  return date.toLocaleDateString(localeCode(locale), { day: '2-digit', month: '2-digit', year: 'numeric' })
}
export function formatTime(date: Date, locale: string) {
  return date.toLocaleTimeString(localeCode(locale), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
}
export function weekdays(locale: string) {
  return Array.from({ length: 7 }, (_, index) => new Date(2026, 11, 7 + index).toLocaleDateString(localeCode(locale), { weekday: 'short' }))
}
