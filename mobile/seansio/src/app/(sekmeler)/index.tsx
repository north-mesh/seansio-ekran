// BUGÜN (pano): selam saate göre; degrade özet kartı (alınan / beklenen, ilerleme, randevu sayıları), sıradaki randevu
// (kalan süreyle), hızlı işlemler, son 7 günün geliri, günün listesi ve yaklaşan günler. Kartlar ortak arayüzden (@arayuz/pano).
import { SekmeEkrani } from '@arayuz/sekme'
import { router } from 'expo-router'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { RefreshControl, View } from 'react-native'
import { CubukGrafik, GradyanKart, HizliEylem, IlerlemeCubugu, IstatistikKarti } from '@arayuz/pano'
import { RandevuSatiri } from '@/bilesen/RandevuSatiri'
import { Avatar, Basili, Bos, Dugme, Ekran, Grup, Kart, Metin, Simge, YuvarlakDugme, useSayac } from '@arayuz/ui'
import { GUN_KISA, goreceGun, gunEkle, haftaGunu, ist, para, randevuMs, sureYaz, tarihUzun } from '@/cekirdek/bicim'
import { useDepo } from '@/cekirdek/depo'
import { BOSLUK, KOSE, useTema } from '@arayuz/tema'

/** Saate göre selam: 05–12 Günaydın, 12–18 İyi günler, 18–23 İyi akşamlar, gece İyi geceler. */
function selamVer(saat: string) {
  const s = Number(saat.slice(0, 2))
  return s >= 5 && s < 12 ? 'Günaydın' : s >= 12 && s < 18 ? 'İyi günler' : s >= 18 && s < 23 ? 'İyi akşamlar' : 'İyi geceler'
}

function Bugun() {
  const { renk } = useTema()
  const { veri, bugun, yenile } = useDepo()
  const [tazeleniyor, setTazeleniyor] = useState(false)
  const [simdi, setSimdi] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setSimdi(Date.now()), 30e3); return () => clearInterval(t) }, [])
  const r = veri!.randevular
  const gun = useMemo(() => r.filter((x) => x.tarih === bugun).sort((a, b) => a.saat.localeCompare(b.saat)), [r, bugun])
  const yaklasan = useMemo(() => {
    const son = gunEkle(bugun, 7)
    return r.filter((x) => x.tarih > bugun && x.tarih <= son && x.durum === 'bekliyor').sort((a, b) => randevuMs(a) - randevuMs(b))
  }, [r, bugun])
  const sirada = gun.find((x) => x.durum === 'bekliyor' && randevuMs(x) + x.sure * 60e3 > simdi)
  const gelir = (t: string) => veri!.hareketler.filter((h) => h.tarih === t && h.tur === 'gelir').reduce((s, h) => s + h.tutar, 0)
  const alinan = gelir(bugun)
  const beklenen = gun.filter((x) => x.durum === 'bekliyor').reduce((t, x) => t + (x.ucret || 0), 0)
  const etkin = gun.filter((x) => x.durum !== 'iptal')
  const biten = gun.filter((x) => x.durum === 'tamam').length
  const hafta = Array.from({ length: 7 }, (_, i) => gunEkle(bugun, i - 6))
  const gunler = [...new Set(yaklasan.map((x) => x.tarih))]
  const ayar = veri!.isletme.ayarlar
  const oran = ayar.komisyonAcik ? ayar.komisyon : 0
  const kesinti = Math.round(alinan * oran) / 100
  const ciroSayac = useSayac(alinan - kesinti)
  const alinanSayac = useSayac(alinan)
  const kalanDk = sirada ? Math.round((randevuMs(sirada) - simdi) / 60e3) : 0

  async function tazele() { setTazeleniyor(true); await yenile().catch(() => {}); setTazeleniyor(false) }
  const yeniRandevu = () => router.push({ pathname: '/randevu-form', params: { tarih: bugun } })

  return (
    <EkranSar baslik={selamVer(ist(simdi).saat)} alt={tarihUzun(bugun)} tazeleniyor={tazeleniyor} tazele={tazele}>
      <GradyanKart>
        <View style={{ gap: 2 }}>
          <Metin tur="kucuk" renk="rgba(255,255,255,0.75)">Bugün alınan</Metin>
          <Metin tur="dev" renk="#fff" style={{ fontVariant: ['tabular-nums'] }}>{para(Math.round(alinanSayac))}</Metin>
          <Metin tur="kucuk" renk="rgba(255,255,255,0.75)">{beklenen ? `${para(beklenen)} daha bekleniyor` : etkin.length ? 'Bekleyen ödeme yok' : 'Bugün için randevu yok'}</Metin>
        </View>
        <IlerlemeCubugu oran={alinan + beklenen ? alinan / (alinan + beklenen) : 0} renk="#fff" zemin="rgba(255,255,255,0.22)" />
      </GradyanKart>

      {/* Sayılar ayrı kartlarda, ikişerli: komisyon açıksa Kalan + Günlük Ciro alt satırda yan yana; kapalıysa Kalan tam genişlik. */}
      <View style={{ gap: BOSLUK.s }}>
        <View style={{ flexDirection: 'row', gap: BOSLUK.s }}>
          <Rakam yan sf="calendar" md="event" renk={renk.vurgu} etiket="Randevu" sayi={etkin.length} alt="Bugün toplam" />
          <Rakam yan sf="checkmark.circle.fill" md="check_circle" renk={renk.basari} etiket="Tamamlanan" sayi={biten} alt={etkin.length ? `%${Math.round(biten / etkin.length * 100)} tamamlandı` : 'Henüz yok'} />
        </View>
        <View style={{ flexDirection: 'row', gap: BOSLUK.s }}>
          <Rakam yan={!!oran} sf="hourglass" md="hourglass_top" renk={renk.uyari} etiket="Kalan" sayi={etkin.length - biten} alt="Bekleyen randevu" />
          {oran ? (
            <IstatistikKarti yan sf="banknote.fill" md="payments" renk={renk.basari} etiket="Günlük Ciro"
              deger={para(Math.round(ciroSayac))} alt={`Komisyon %${oran}: ${para(kesinti)}`} />
          ) : null}
        </View>
      </View>

      {sirada ? (
        <Basili olcek={0.98} onPress={() => router.push({ pathname: '/randevu', params: { id: sirada.id } })}
          style={{ backgroundColor: renk.yuzey, borderRadius: KOSE.l, padding: BOSLUK.l, gap: BOSLUK.m }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Metin tur="etiket">Sıradaki Randevu</Metin>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: renk.vurguYumusak, borderRadius: KOSE.tam, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Simge sf="clock.fill" md="schedule" boyut={12} renk={renk.vurgu} />
              <Metin tur="kucuk" renk={renk.vurgu} style={{ fontFamily: 'Inter_600SemiBold' }}>{kalanDk > 0 ? `${sureYaz(kalanDk)} sonra` : 'Şimdi'}</Metin>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: BOSLUK.m }}>
            <Avatar ad={sirada.ad} boyut={48} />
            <View style={{ flex: 1, gap: 2 }}>
              <Metin tur="baslik" numberOfLines={1}>{sirada.ad}</Metin>
              <Metin tur="kucuk" numberOfLines={1}>{sirada.hizmet || 'Hizmet seçilmedi'}</Metin>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Metin tur="baslik" style={{ fontVariant: ['tabular-nums'] }}>{sirada.saat}</Metin>
              {sirada.ucret ? <Metin tur="kucuk">{para(sirada.ucret)}</Metin> : null}
            </View>
          </View>
        </Basili>
      ) : null}

      <View style={{ flexDirection: 'row', gap: BOSLUK.s }}>
        <HizliEylem sf="calendar.badge.plus" md="event" etiket="Randevu" renk={renk.vurgu} onPress={yeniRandevu} />
        <HizliEylem sf="person.badge.plus" md="person_add" etiket="Müşteri" renk="#0ea5a4" onPress={() => router.push('/kisi-form')} />
        <HizliEylem sf="plus.circle.fill" md="add_circle" etiket="Gelir" renk={renk.basari} onPress={() => router.push({ pathname: '/hareket-form', params: { tur: 'gelir' } })} />
        <HizliEylem sf="minus.circle.fill" md="remove_circle" etiket="Gider" renk={renk.tehlike} onPress={() => router.push({ pathname: '/hareket-form', params: { tur: 'gider' } })} />
      </View>

      <Kart style={{ gap: BOSLUK.l }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Metin tur="baslik">Son 7 Gün</Metin>
          <Metin tur="kucuk" style={{ fontVariant: ['tabular-nums'] }}>{para(hafta.reduce((t, g) => t + gelir(g), 0))}</Metin>
        </View>
        <CubukGrafik degerler={hafta.map(gelir)} etiketler={hafta.map((g) => GUN_KISA[(haftaGunu(g) + 6) % 7]!)} vurgula={6} />
      </Kart>

      {gun.length ? (
        <Grup baslik="Bugünün Randevuları">{gun.map((x) => <RandevuSatiri key={x.id} r={x} simdi={x.id === sirada?.id} />)}</Grup>
      ) : (
        <Kart><Bos sf="calendar.badge.plus" md="event_available" baslik="Bugün randevu yok" metin="Yeni randevu ekleyerek gününüzü planlayın."
          eylem={<Dugme etiket="Randevu Ekle" sf="plus" md="add" onPress={yeniRandevu} />} /></Kart>
      )}

      {gunler.map((t) => (
        <Grup key={t} baslik={goreceGun(t, bugun)}>{yaklasan.filter((x) => x.tarih === t).map((x) => <RandevuSatiri key={x.id} r={x} />)}</Grup>
      ))}
    </EkranSar>
  )
}

function Rakam({ etiket, sayi, sf, md, renk, alt }: { etiket: string, sayi: number, sf: string, md: string, renk: string, yan?: boolean, alt: string }) {
  const v = useSayac(sayi)
  // Tam genişlikte (yan değil) satırı doldurması için flex: 1 satır içinde güvenli (satır yatay).
  return <View style={{ flex: 1, minWidth: 0 }}><IstatistikKarti sf={sf} md={md} renk={renk} etiket={etiket} deger={String(Math.round(v))} alt={alt} /></View>
}

function EkranSar({ baslik, alt, children, tazeleniyor, tazele }: { baslik: string, alt: string, children: ReactNode, tazeleniyor: boolean, tazele: () => void }) {
  return (
    <Ekran baslik={baslik} alt={alt}
      sag={<YuvarlakDugme sf="plus" md="add" etiket="Yeni randevu" onPress={() => router.push('/randevu-form')} />}
      refreshControl={<RefreshControl refreshing={tazeleniyor} onRefresh={tazele} />}>
      {children}
    </Ekran>
  )
}

/** Kök sekme: sağa/sola kaydırınca komşu sekmeye geçilir, sekme değişince içerik kayarak gelir. */
export default function BugunSekmesi() {
  const { renk } = useTema()
  return <SekmeEkrani sekme="index" zemin={renk.zemin}><Bugun /></SekmeEkrani>
}
