const ntd = new Intl.NumberFormat('zh-TW', {
  style: 'currency',
  currency: 'TWD',
  maximumFractionDigits: 0,
})

export const formatNTD = (n) => ntd.format(n)
export const todayISO = () => new Date().toLocaleDateString('sv-SE')
export const formatDateTime = (date, locale) =>
  date.toLocaleString(locale === 'zh' ? 'zh-TW' : 'en-US')
