// Sunucuyla ortak tipler (Saas shared/wisual/seansio.ts ile aynı; orası değişirse burası da).
export type Durum = 'bekliyor' | 'tamam' | 'iptal'
export type Randevu = {
  id: string, tarih: string, saat: string, sure: number, ad: string, tel: string, hizmet: string,
  ucret: number | null, not: string, kisiId: string, durum: Durum, hareketId?: string, olusturma: number
}
export type Kisi = { id: string, ad: string, tel: string, not: string, olusturma: number }
export type Hareket = { id: string, tur: 'gelir' | 'gider', tutar: number, aciklama: string, kategori: string, tarih: string, kisiId?: string, randevuId?: string, olusturma: number }
export type Hizmet = { ad: string, sure: number, ucret: number | null }
export type Ayarlar = {
  renk: string, sektor: string, hizmetler: Hizmet[], giderTurleri: string[], acilis: string, kapanis: string,
  varsayilanSure: number, komisyon: number, komisyonAcik: boolean, bildirim: { acik: boolean, onceDk: number, aksam: boolean, sabah: boolean }
}
export type Veri = { randevular: Randevu[], kisiler: Kisi[], hareketler: Hareket[], isletme: { kod: string, ad: string, eposta: string, logo: string, ayarlar: Ayarlar } }
