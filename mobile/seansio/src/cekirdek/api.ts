// SUNUCU: Wisual (Saas) /api/seansio/*. Belirteç SecureStore'da; 401 gelince oturum düşer.
import * as SecureStore from 'expo-secure-store'

export const SUNUCU = 'https://seansio.wisual.com.tr'
const ANAHTAR = 'seansio.belirtec'
let belirtec: string | null = null
let dusunce: (() => void) | null = null

// Anahtar zinciri yazılamazsa (imzasız simülatör derlemesi: mağaza görüntüsü akışı) oturum yalnız bellekte sürer.
export async function belirtecOku() { belirtec = await SecureStore.getItemAsync(ANAHTAR).catch(() => belirtec); return belirtec }
export async function belirtecYaz(b: string | null) {
  belirtec = b
  try {
    if (b) await SecureStore.setItemAsync(ANAHTAR, b)
    else await SecureStore.deleteItemAsync(ANAHTAR)
  } catch { /* bellekteki belirteç yeter */ }
}
export function oturumDusunce(f: () => void) { dusunce = f }

export class ApiHatasi extends Error { constructor(m: string, public durum: number) { super(m) } }

export async function api<T>(yol: string, secenek: { method?: 'GET' | 'POST' | 'DELETE', body?: unknown } = {}): Promise<T> {
  let r: Response
  try {
    r = await fetch(SUNUCU + '/api/seansio/' + yol, {
      method: secenek.method || 'GET',
      headers: { 'content-type': 'application/json', accept: 'application/json', ...(belirtec ? { authorization: `Bearer ${belirtec}` } : {}) },
      body: secenek.body === undefined ? undefined : JSON.stringify(secenek.body)
    })
  } catch { throw new ApiHatasi('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.', 0) }
  const j = await r.json().catch(() => ({}))
  if (!r.ok) {
    if (r.status === 401 && !['giris', 'kayit-ol', 'sifre-sifirla', 'sifre-unuttum'].includes(yol)) dusunce?.()
    throw new ApiHatasi(j?.message || j?.statusMessage || 'İşlem tamamlanamadı.', r.status)
  }
  return j as T
}
