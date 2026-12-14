import { useI18n } from 'vue-i18n'

// Numbers, money and dates in the admin's language (Arabic digits in Arabic).
// These only DISPLAY values the server sends; the app never calculates fees itself.
export function useFormat() {
  const { t, locale } = useI18n()
  const tag = () => (locale.value === 'ar' ? 'ar-EG' : 'en-GB')

  function number(value: number) {
    return new Intl.NumberFormat(tag()).format(value)
  }

  function money(value: number) {
    return new Intl.NumberFormat(tag(), { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(value)
  }

  function date(iso: string) {
    return new Intl.DateTimeFormat(tag(), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso))
  }

  function dateTime(iso: string) {
    return new Intl.DateTimeFormat(tag(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
  }

  function timeAgo(iso: string) {
    const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
    if (minutes < 60) return t('dashboard.ago.minutes', { n: minutes })
    const hours = Math.round(minutes / 60)
    if (hours < 24) return t('dashboard.ago.hours', { n: hours })
    return t('dashboard.ago.days', { n: Math.round(hours / 24) })
  }

  // "in 40 min" / "40 min late" for deadlines
  function timeLeft(iso: string) {
    const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000)
    if (minutes <= 0) return t('common.overdue')
    if (minutes < 60) return t('common.inMinutes', { n: minutes })
    return t('common.inHours', { n: Math.round(minutes / 60) })
  }

  // Clock time only, e.g. 10:04
  function time(iso: string) {
    return new Intl.DateTimeFormat(tag(), { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
  }

  // "Dokki, Mohandessin and Giza" in the admin's language
  function list(items: string[]) {
    return new Intl.ListFormat(tag(), { style: 'long', type: 'conjunction' }).format(items)
  }

  return { number, money, date, dateTime, time, timeAgo, timeLeft, list }
}
