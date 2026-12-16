// DEPO: oturum ve işletmenin bütün verisi tek yerde. Her değişiklik sunucuya gider, yanıttaki güncel veri yerine konur.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AppState } from 'react-native'
import * as Device from 'expo-device'
import { api, belirtecOku, belirtecYaz, oturumDusunce } from './api'
import { ist } from './bicim'
import type { Ayarlar, Veri } from './tur'

type KayitTuru = 'randevu' | 'kisi' | 'hareket'
type Depo = {
  hazir: boolean
  veri: Veri | null
  bugun: string
  giris: (yol: 'giris' | 'kayit-ol' | 'sifre-sifirla', govde: Record<string, string>) => Promise<void>
  cikis: () => Promise<void>
  hesapSil: (sifre: string) => Promise<void>
  yenile: () => Promise<void>
  kaydet: (tur: KayitTuru, govde: Record<string, unknown>) => Promise<string>
  sil: (tur: KayitTuru, id: string) => Promise<void>
  ayarKaydet: (a: Partial<Ayarlar>) => Promise<void>
  isletmeKaydet: (b: { ad: string, eposta: string }) => Promise<void>
  logoKaydet: (base64: string | null) => Promise<void>
}
const Baglam = createContext<Depo | null>(null)

export function DepoSaglayici({ children }: { children: ReactNode }) {
  const [hazir, setHazir] = useState(false)
  const [veri, setVeri] = useState<Veri | null>(null)
  const [bugun, setBugun] = useState(ist().tarih)
  const son = useRef(0)

  const dus = useCallback(() => { void belirtecYaz(null); setVeri(null) }, [])
  useEffect(() => { oturumDusunce(dus) }, [dus])

  const yenile = useCallback(async () => {
    const v = await api<Veri>('veri')
    setVeri(v); son.current = Date.now()
  }, [])

  useEffect(() => {
    (async () => {
      try { if (await belirtecOku()) await yenile() } catch { /* çevrimdışı ya da oturum düştü */ }
      setHazir(true)
    })()
  }, [yenile])

  // Öne gelince tazele (30 sn'den eskiyse) ve gün değiştiyse "bugün"ü ilerlet
  useEffect(() => {
    const a = AppState.addEventListener('change', (d) => {
      if (d !== 'active') return
      setBugun(ist().tarih)
      if (Date.now() - son.current > 30e3) yenile().catch(() => {})
    })
    const z = setInterval(() => setBugun(ist().tarih), 60e3)
    return () => { a.remove(); clearInterval(z) }
  }, [yenile])

  const deger = useMemo<Depo>(() => ({
    hazir, veri, bugun, yenile,
    async giris(yol, govde) {
      const r = await api<Veri & { belirtec: string }>(yol, { method: 'POST', body: { ...govde, cihaz: Device.modelName || '' } })
      await belirtecYaz(r.belirtec)
      const { belirtec: _, ...v } = r
      setVeri(v); son.current = Date.now()
    },
    async cikis() {
      await api('cikis', { method: 'POST' }).catch(() => {})
      dus()
    },
    async hesapSil(sifre) {
      await api('hesap-sil', { method: 'POST', body: { sifre } })
      dus()
    },
    async kaydet(tur, govde) {
      const r = await api<Veri & { kayitId: string }>(`kayit/${tur}`, { method: 'POST', body: govde })
      const { kayitId, ...v } = r
      setVeri(v)
      return kayitId
    },
    async sil(tur, id) { setVeri(await api<Veri>(`kayit/${tur}/${encodeURIComponent(id)}`, { method: 'DELETE' })) },
    // Anında uygulanır (seçici, anahtar, renk beklemeden değişir); sunucu reddederse eski hâline döner.
    async ayarKaydet(a) {
      const eski = veri
      setVeri((v) => (v ? { ...v, isletme: { ...v.isletme, ayarlar: { ...v.isletme.ayarlar, ...a } } } : v))
      try { setVeri(await api<Veri>('ayarlar', { method: 'POST', body: a })) } catch (e) { setVeri(eski); throw e }
    },
    async isletmeKaydet(b) { setVeri(await api<Veri>('isletme', { method: 'POST', body: b })) },
    async logoKaydet(b64) { setVeri(await api<Veri>('logo', b64 ? { method: 'POST', body: { veri: b64 } } : { method: 'DELETE' })) },
  }), [hazir, veri, bugun, yenile, dus])

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>
}

export function useDepo() {
  const d = useContext(Baglam)
  if (!d) throw new Error('DepoSaglayici yok')
  return d
}
