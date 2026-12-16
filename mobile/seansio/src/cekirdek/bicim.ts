// Tarih (İstanbul), para, telefon biçimleri.
export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
export const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']
export const GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

export function ist(ms = Date.now()) { const s = new Date(ms + 3 * 3600e3).toISOString(); return { tarih: s.slice(0, 10), saat: s.slice(11, 16) } }
export const randevuMs = (r: { tarih: string, saat: string }) => Date.parse(`${r.tarih}T${r.saat}:00+03:00`)
export function gunEkle(t: string, n: number) { const d = new Date(t + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
export function ayEkle(t: string, n: number) { const d = new Date(t.slice(0, 7) + '-01T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10) }
export const haftaGunu = (t: string) => new Date(t + 'T12:00:00Z').getUTCDay()
export const gunFarki = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5)
export function tarihYaz(t: string, yil = false) { const [y, a, g] = t.split('-').map(Number); return `${g} ${AYLAR[a! - 1]}${yil ? ' ' + y : ''}` }
export const tarihUzun = (t: string) => `${tarihYaz(t)} ${GUNLER[haftaGunu(t)]}`
export function goreceGun(t: string, bugun: string) {
  const f = gunFarki(bugun, t)
  if (f === 0) return 'Bugün'
  if (f === 1) return 'Yarın'
  if (f === -1) return 'Dün'
  if (f > 1 && f < 7) return GUNLER[haftaGunu(t)]!
  return tarihYaz(t, t.slice(0, 4) !== bugun.slice(0, 4))
}
const tl = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 })
export const para = (n: number) => `${tl.format(Math.round((n || 0) * 100) / 100)} ₺`
export function telRakam(t: string) {
  let d = (t || '').replace(/\D/g, '')
  if (d.startsWith('0')) d = d.slice(1)
  if (d.length === 10 && d.startsWith('5')) d = '90' + d
  return d
}
export function telYaz(t: string) {
  const d = telRakam(t)
  if (d.length === 12 && d.startsWith('90')) return `0${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`
  return t
}
export const basHarf = (ad: string) => ad.trim().split(/\s+/).slice(0, 2).map((s) => s.charAt(0).toLocaleUpperCase('tr')).join('') || '?'
export function sureYaz(dk: number) { if (dk < 60) return `${dk} dk`; const s = Math.floor(dk / 60), d = dk % 60; return d ? `${s} sa ${d} dk` : `${s} saat` }
export const bitisSaati = (saat: string, sure: number) => { const [h, m] = saat.split(':').map(Number); const t = h! * 60 + m! + sure; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
export const DURUM_ADI = { bekliyor: 'Bekliyor', tamam: 'Tamamlandı', iptal: 'İptal' } as const
