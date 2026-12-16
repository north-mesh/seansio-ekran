// KASA: seçilen ayın geliri, gideri, komisyon ve net kazancı; günlük çizgi grafik; hareket listesi. Gelir ve gider buradan eklenir.
import { SekmeEkrani } from '@arayuz/sekme'
import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Basili, Bos, Dugme, Ekran, GECIS, Grup, Kart, Metin, Satir, Simge, useSayac } from '@arayuz/ui'
import { AYLAR, ayEkle, para, tarihYaz } from '@/cekirdek/bicim'
import { useDepo } from '@/cekirdek/depo'
import { BOSLUK, useTema } from '@arayuz/tema'

function Kasa() {
  const { renk } = useTema()
  const { veri, bugun } = useDepo()
  const [ay, setAy] = useState(bugun.slice(0, 7))
  const ay0 = veri!.isletme.ayarlar
  const komisyon = ay0.komisyonAcik ? ay0.komisyon : 0
  const h = useMemo(() => veri!.hareketler.filter((x) => x.tarih.startsWith(ay)).sort((a, b) => b.tarih.localeCompare(a.tarih) || b.olusturma - a.olusturma), [veri, ay])
  const gelir = h.filter((x) => x.tur === 'gelir').reduce((t, x) => t + x.tutar, 0)
  const gider = h.filter((x) => x.tur === 'gider').reduce((t, x) => t + x.tutar, 0)
  const kesinti = Math.round(gelir * komisyon) / 100
  const net = gelir - kesinti - gider
  const [y, a] = ay.split('-').map(Number)
  const gunSayisi = new Date(Date.UTC(y!, a!, 0)).getUTCDate()
  const gunluk = Array.from({ length: gunSayisi }, (_, i) => h.filter((x) => x.tur === 'gelir' && Number(x.tarih.slice(8)) === i + 1).reduce((t, x) => t + x.tutar, 0))
  const netSayac = useSayac(net)
  const kisi = (id?: string) => veri!.kisiler.find((k) => k.id === id)?.ad

  return (
    <Ekran baslik="Kasa" alt={`${AYLAR[a! - 1]} ${y}`}>
      <View style={{ flexDirection: 'row', gap: BOSLUK.m }}>
        <Dugme etiket="Gelir Ekle" tur="ikincil" sf="plus" md="add" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/hareket-form', params: { tur: 'gelir' } })} />
        <Dugme etiket="Gider Ekle" tur="tehlike" sf="minus" md="remove" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/hareket-form', params: { tur: 'gider' } })} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: BOSLUK.s }}>
        <Basili titres onPress={() => setAy(ayEkle(ay + '-01', -1).slice(0, 7))} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center' }}>
          <Simge sf="chevron.left" md="chevron_left" boyut={15} renk={renk.metin} agirlik="semibold" />
        </Basili>
        <Metin tur="baslik" style={{ flex: 1, textAlign: 'center' }}>{AYLAR[a! - 1]} {y}</Metin>
        <Basili titres onPress={() => setAy(ayEkle(ay + '-01', 1).slice(0, 7))} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center' }}>
          <Simge sf="chevron.right" md="chevron_right" boyut={15} renk={renk.metin} agirlik="semibold" />
        </Basili>
      </View>

      <Animated.View key={ay} entering={FadeIn.duration(260)}><Kart style={{ gap: BOSLUK.m }}>
        <Metin tur="kucuk">Net Kazanç</Metin>
        <Metin tur="dev" renk={net < 0 ? renk.tehlike : renk.metin} style={{ fontVariant: ['tabular-nums'] }}>{para(Math.round(netSayac * 100) / 100)}</Metin>
        <Grafik key={ay} degerler={gunluk} renk={renk.vurgu} />
        <View style={{ flexDirection: 'row', gap: BOSLUK.m }}>
          <Ozet etiket="Gelir" deger={gelir} renk={renk.basari} />
          <Ozet etiket="Gider" deger={gider} renk={renk.tehlike} />
          {komisyon ? <Ozet etiket={`Komisyon %${komisyon}`} deger={kesinti} renk={renk.uyari} /> : null}
        </View>
      </Kart></Animated.View>

      {h.length ? (
        <Grup baslik="Hareketler">
          {h.map((x) => (
            <Satir key={x.id} baslik={x.aciklama || x.kategori || (x.tur === 'gelir' ? 'Gelir' : 'Gider')}
              alt={[tarihYaz(x.tarih), x.kategori, kisi(x.kisiId)].filter(Boolean).join(' · ')}
              sag={<Metin renk={x.tur === 'gelir' ? renk.basari : renk.tehlike} style={{ fontVariant: ['tabular-nums'] }}>{x.tur === 'gelir' ? '+' : '−'}{para(x.tutar)}</Metin>}
              onPress={() => router.push({ pathname: '/hareket-form', params: { tur: x.tur, id: x.id } })} ok={false} />
          ))}
        </Grup>
      ) : <Kart><Bos sf="banknote" md="payments" baslik="Bu ay hareket yok" metin="Tamamlanan randevuların ücreti gelir olarak kendiliğinden işlenir." /></Kart>}
    </Ekran>
  )
}

function Ozet({ etiket, deger, renk }: { etiket: string, deger: number, renk: string }) {
  const v = useSayac(deger)
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: renk }} />
        <Metin tur="kucuk" numberOfLines={1}>{etiket}</Metin>
      </View>
      <Metin tur="ikincil" numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }}>{para(Math.round(v * 100) / 100)}</Metin>
    </View>
  )
}

/** Günlük gelir çizgisi (yumuşatılmış), altı vurgu renginin açık tonuyla dolu. */
function Grafik({ degerler, renk }: { degerler: number[], renk: string }) {
  const [genislik, setGenislik] = useState(0)
  const G = 320, Y = 96
  const en = Math.max(1, ...degerler)
  const n = degerler.length
  const nk = degerler.map((v, i) => [(i / Math.max(1, n - 1)) * G, Y - 6 - (v / en) * (Y - 12)] as const)
  let d = `M ${nk[0]![0]} ${nk[0]![1]}`
  for (let i = 1; i < n; i++) {
    const [x0, y0] = nk[i - 1]!, [x1, y1] = nk[i]!
    const cx = (x0 + x1) / 2
    d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`
  }
  // Ay değişince çizgi soldan sağa çizilerek gelir.
  const g = useSharedValue(0)
  useEffect(() => { g.value = withTiming(1, { duration: 700, easing: GECIS }) }, [g])
  const ac = useAnimatedStyle(() => ({ width: `${g.value * 100}%` }))
  return (
    <View onLayout={(e) => setGenislik(e.nativeEvent.layout.width)} style={{ height: Y }}>
    <Animated.View style={[{ height: Y, overflow: 'hidden' }, ac]}><View style={{ width: genislik || 1, height: Y }}>
    <Svg width="100%" height={Y} viewBox={`0 0 ${G} ${Y}`} preserveAspectRatio="none">
      <Path d={`${d} L ${G} ${Y} L 0 ${Y} Z`} fill={renk} fillOpacity={0.1} />
      <Path d={d} stroke={renk} strokeWidth={2.2} fill="none" strokeLinecap="round" />
    </Svg>
    </View></Animated.View>
    </View>
  )
}

/** Kök sekme: sağa/sola kaydırınca komşu sekmeye geçilir, sekme değişince içerik kayarak gelir. */
export default function KasaSekmesi() {
  const { renk } = useTema()
  return <SekmeEkrani sekme="kasa" zemin={renk.zemin}><Kasa /></SekmeEkrani>
}
