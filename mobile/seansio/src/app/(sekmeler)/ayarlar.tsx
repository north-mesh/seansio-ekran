// AYARLAR (Mailora düzeni): üstte işletme kartı, sonra gruplar. Seçimler sistemin kendi menüsüyle (SecimSatiri), elle
// açılan pencere yok. Görünüm (tema + renk) ayrı sayfada. Komisyon sistemi açılıp kapanır; kapalıyken Kasa'da hiç görünmez.
import Constants from 'expo-constants'
import * as WebBrowser from 'expo-web-browser'
import { router } from 'expo-router'
import { Alert, Linking, Pressable, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { SekmeEkrani } from '@arayuz/sekme'
import { KIP_ADI } from '@arayuz/gorunum'
import { Avatar, Ekran, Grup, Metin, Satir, SecimSatiri, Simge } from '@arayuz/ui'
import { sureYaz } from '@/cekirdek/bicim'
import { useDepo } from '@/cekirdek/depo'
import { BOSLUK, KOSE, useTema } from '@arayuz/tema'
import type { Ayarlar as A } from '@/cekirdek/tur'

const SAATLER = Array.from({ length: 35 }, (_, i) => `${String(6 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
const SURELER = [15, 20, 30, 45, 60, 75, 90, 120]
const ONCE = [15, 30, 60, 120]
const ORANLAR = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60]
export const RENK_ADI: Record<string, string> = { '#6d4aff': 'Mor', '#2563eb': 'Mavi', '#0ea5a4': 'Turkuaz', '#16a34a': 'Yeşil', '#e11d74': 'Fuşya', '#db2777': 'Pembe', '#f97316': 'Turuncu', '#111827': 'Grafit' }

function Ayarlar() {
  const { renk, kip } = useTema()
  const { veri, ayarKaydet, cikis } = useDepo()
  const isl = veri!.isletme, a = isl.ayarlar
  const kaydet = (p: Partial<A>) => ayarKaydet(p).catch((e) => Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : ''))
  const saat = (alan: 'acilis' | 'kapanis') => SAATLER.map((s) => ({ deger: s, etiket: s })).concat(SAATLER.includes(a[alan]) ? [] : [{ deger: a[alan], etiket: a[alan] }])

  return (
    <Ekran baslik="Ayarlar">
      <Animated.View entering={FadeIn.duration(260)}>
        <Pressable onPress={() => router.push('/isletme')} style={({ pressed }) => ({
          flexDirection: 'row', alignItems: 'center', gap: BOSLUK.l, padding: BOSLUK.l, borderRadius: KOSE.l, backgroundColor: pressed ? renk.basili : renk.yuzey
        })}>
          <Avatar ad={isl.ad} foto={isl.logo || undefined} kisiSimgesi boyut={60} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Metin tur="baslik" numberOfLines={1}>{isl.ad}</Metin>
            <Metin tur="kucuk" numberOfLines={1}>{isl.eposta || `Giriş kodu: ${isl.kod}`}</Metin>
            <Metin tur="kucuk" renk={renk.vurgu} style={{ marginTop: 2 }}>İşletme bilgileri</Metin>
          </View>
          <Simge sf="chevron.right" md="chevron_right" boyut={14} agirlik="semibold" renk={renk.metin3} />
        </Pressable>
      </Animated.View>

      <Grup baslik="İşletme">
        <Satir sf="list.bullet" md="list" simgeRenk="#6d4aff" baslik="Hizmetler" deger={a.hizmetler.length ? String(a.hizmetler.length) : 'Ekleyin'} onPress={() => router.push('/hizmetler')} />
        <SecimSatiri sf="sunrise.fill" md="wb_twilight" simgeRenk="#0ea5a4" baslik="Açılış" deger={a.acilis} secenekler={saat('acilis')} degis={(v) => kaydet({ acilis: v })} />
        <SecimSatiri sf="moon.fill" md="bedtime" simgeRenk="#2563eb" baslik="Kapanış" deger={a.kapanis} secenekler={saat('kapanis')} degis={(v) => kaydet({ kapanis: v })} />
        <SecimSatiri sf="hourglass" md="hourglass_top" simgeRenk="#f97316" baslik="Varsayılan Süre" deger={a.varsayilanSure}
          secenekler={SURELER.map((d) => ({ deger: d, etiket: sureYaz(d) }))} degis={(v) => kaydet({ varsayilanSure: v })} />
      </Grup>

      <Grup baslik="Kazanç" alt={a.komisyonAcik ? `Tamamlanan randevulardan %${a.komisyon} pay düşülür; Kasa'da net kazanç buna göre hesaplanır.` : 'Açarsanız gelirden düşülecek payı seçersiniz (salon, ortak ya da çalışan payı).'}>
        <Satir sf="percent" md="percent" simgeRenk="#e08a0b" baslik="Komisyon Sistemi" anahtar={{ deger: a.komisyonAcik, degis: (v) => kaydet({ komisyonAcik: v, ...(v && !a.komisyon ? { komisyon: 20 } : {}) }) }} />
        {a.komisyonAcik ? (
          <SecimSatiri key="oran" sf="chart.pie.fill" md="pie_chart" simgeRenk="#e08a0b" baslik="Komisyon Oranı" deger={a.komisyon || 20}
            secenekler={ORANLAR.map((o) => ({ deger: o, etiket: `%${o}` }))} degis={(v) => kaydet({ komisyon: v })} />
        ) : null}
      </Grup>

      <Grup baslik="Uygulama">
        <Satir sf="paintbrush.fill" md="palette" simgeRenk="#db2777" baslik="Görünüm" deger={`${KIP_ADI[kip]} · ${RENK_ADI[a.renk] || 'Özel'}`} onPress={() => router.push('/gorunum')} />
        <Satir sf="bell.fill" md="notifications" simgeRenk="#e5484d" baslik="Randevu Hatırlatma" anahtar={{ deger: a.bildirim.acik, degis: (v) => kaydet({ bildirim: { ...a.bildirim, acik: v } }) }} />
        {a.bildirim.acik ? (
          <SecimSatiri key="once" sf="timer" md="timer" simgeRenk="#e5484d" baslik="Ne Kadar Önce" deger={a.bildirim.onceDk}
            secenekler={ONCE.map((d) => ({ deger: d, etiket: `${sureYaz(d)} önce` }))} degis={(v) => kaydet({ bildirim: { ...a.bildirim, onceDk: v } })} />
        ) : null}
        <Satir sf="gearshape.fill" md="settings" simgeRenk="#8e8e93" baslik="Telefon Bildirim Ayarları" onPress={() => Linking.openSettings()} />
      </Grup>

      <Grup>
        <Satir sf="hand.raised.fill" md="privacy_tip" simgeRenk="#2563EB" baslik="Gizlilik Politikası" onPress={() => { WebBrowser.openBrowserAsync('https://wisual.com.tr/projeler/seansio#gizlilik-politikasi').catch(() => {}) }} />
        <Satir sf="questionmark.circle.fill" md="help" simgeRenk="#16A34A" baslik="Destek" onPress={() => { WebBrowser.openBrowserAsync('https://wisual.com.tr/projeler/seansio#destek').catch(() => {}) }} />
      </Grup>

      <Grup baslik="Hesap">
        <Satir sf="key.fill" md="key" simgeRenk="#8e8e93" baslik="Şifreyi Değiştir" onPress={() => router.push('/sifre')} />
        <Satir sf="trash.fill" md="delete" simgeRenk="#e5484d" baslik="Hesabı Sil" onPress={() => router.push('/hesap-sil')} />
      </Grup>
      <Grup girinti={false}>
        <Satir baslik="Çıkış Yap" tehlike ok={false} onPress={() => Alert.alert('Çıkış yapılsın mı?', 'Yeniden girmek için e-posta ve şifreniz gerekir.', [
          { text: 'Vazgeç', style: 'cancel' }, { text: 'Çıkış Yap', style: 'destructive', onPress: () => { void cikis() } }
        ])} />
      </Grup>
      <Metin tur="kucuk" renk={renk.metin3} style={{ textAlign: 'center' }}>Seansio {Constants.expoConfig?.version || ''} · Wisual</Metin>
    </Ekran>
  )
}

/** Kök sekme: sağa/sola kaydırınca komşu sekmeye geçilir, sekme değişince içerik kayarak gelir. */
export default function AyarlarSekmesi() {
  const { renk } = useTema()
  return <SekmeEkrani sekme="ayarlar" zemin={renk.zemin}><Ayarlar /></SekmeEkrani>
}
