// ORTAK MOBİL TEMA (@arayuz/tema), Mailora renkleri: sakin nötr yüzeyler, işletmenin vurgu rengi, Inter, 4'lük ızgara. Koyu tema nötr antrasit.
import * as SecureStore from 'expo-secure-store'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Appearance, useColorScheme } from 'react-native'

export const YAZI = { normal: 'Inter_400Regular', orta: 'Inter_500Medium', kalin: 'Inter_600SemiBold', tam: 'Inter_700Bold' }
export const BOSLUK = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, xxxl: 32 }
export const KOSE = { s: 10, m: 14, l: 20, tam: 999 }
export const BOY = { kucuk: 13, normal: 15, govde: 16, baslik: 17, buyuk: 22, dev: 30 }

function karistir(hex: string, alfa: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alfa})`
}

export type Renk = ReturnType<typeof renkler>
function renkler(koyu: boolean, vurgu: string) {
  return {
    zemin: koyu ? '#161618' : '#F2F2F7',
    yuzey: koyu ? '#242426' : '#FFFFFF',
    yuzey2: koyu ? '#2C2C2E' : '#EBEBF0',
    basili: koyu ? '#3A3A3C' : '#E5E5EA',
    metin: koyu ? '#F4F4F5' : '#111114',
    metin2: koyu ? '#A1A1AA' : '#5B5B66',
    metin3: koyu ? '#6B6B75' : '#9A9AA5',
    ayirici: koyu ? 'rgba(255,255,255,0.07)' : 'rgba(17,17,20,0.07)',
    kenar: koyu ? 'rgba(255,255,255,0.10)' : 'rgba(17,17,20,0.10)',
    vurgu,
    vurguYumusak: karistir(vurgu, koyu ? 0.22 : 0.11),
    vurguUstu: '#FFFFFF',
    basari: koyu ? '#34C759' : '#1F9D55',
    basariYumusak: koyu ? 'rgba(52,199,89,0.16)' : 'rgba(31,157,85,0.10)',
    tehlike: koyu ? '#FF5A5F' : '#E5484D',
    tehlikeYumusak: koyu ? 'rgba(255,90,95,0.16)' : 'rgba(229,72,77,0.10)',
    uyari: '#E08A0B',
    uyariYumusak: koyu ? 'rgba(224,138,11,0.18)' : 'rgba(224,138,11,0.11)',
    ortu: 'rgba(0,0,0,0.4)'
  }
}

// TEMA KİPİ: Sistem / Açık / Koyu. Telefonda saklanır; yerel bileşenler (seçici, klavye, sayfa) de aynı kipe geçer.
export type TemaKipi = 'sistem' | 'acik' | 'koyu'
const KIP_ANAHTARI = 'seansio.tema'
type Deger = { renk: Renk, koyu: boolean, kip: TemaKipi, kipDegis: (k: TemaKipi) => void }
const Baglam = createContext<Deger>({ renk: renkler(false, '#6d4aff'), koyu: false, kip: 'sistem', kipDegis: () => {} })
function uygula(k: TemaKipi) {
  Appearance.setColorScheme((k === 'sistem' ? 'unspecified' : k === 'koyu' ? 'dark' : 'light') as never)
}
export function TemaSaglayici({ vurgu, children }: { vurgu: string, children: ReactNode }) {
  const [kip, setKip] = useState<TemaKipi>('sistem')
  useEffect(() => {
    SecureStore.getItemAsync(KIP_ANAHTARI).then((k) => { if (k === 'acik' || k === 'koyu') { setKip(k); uygula(k) } }).catch(() => {})
  }, [])
  const sistem = useColorScheme()
  const koyu = kip === 'sistem' ? sistem === 'dark' : kip === 'koyu'
  const deger = useMemo<Deger>(() => ({
    renk: renkler(koyu, /^#[0-9a-f]{6}$/i.test(vurgu) ? vurgu : '#6d4aff'), koyu, kip,
    kipDegis: (k) => { setKip(k); uygula(k); SecureStore.setItemAsync(KIP_ANAHTARI, k).catch(() => {}) }
  }), [koyu, vurgu, kip])
  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>
}
export const useTema = () => useContext(Baglam)
