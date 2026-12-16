// TAKVİM: ay ızgarası (randevulu günde nokta), seçilen günün randevuları. Ay okla değişir; "Bugün" seçimi geri getirir.
import { SekmeEkrani } from '@arayuz/sekme'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import Animated, { SlideInLeft, SlideInRight } from 'react-native-reanimated'
import { Pressable, Text, View } from 'react-native'
import { RandevuSatiri } from '@/bilesen/RandevuSatiri'
import { Basili, Bos, Dugme, Ekran, Grup, Kart, Metin, Simge, YuvarlakDugme } from '@arayuz/ui'
import { AYLAR, GUN_KISA, ayEkle, gunEkle, haftaGunu, tarihUzun } from '@/cekirdek/bicim'
import { useDepo } from '@/cekirdek/depo'
import { BOSLUK, YAZI, useTema } from '@arayuz/tema'

function Takvim() {
  const { renk } = useTema()
  const { veri, bugun } = useDepo()
  const [ay, setAy] = useState(bugun.slice(0, 7) + '-01')
  const [secili, setSecili] = useState(bugun)
  const [yon, setYon] = useState(1)
  const ayaGit = (yeni: string) => { setYon(yeni >= ay ? 1 : -1); setAy(yeni) }

  const sayim = useMemo(() => {
    const m = new Map<string, number>()
    for (const r of veri!.randevular) if (r.durum !== 'iptal') m.set(r.tarih, (m.get(r.tarih) || 0) + 1)
    return m
  }, [veri])
  const hucreler = useMemo(() => {
    const bas = gunEkle(ay, -((haftaGunu(ay) + 6) % 7))
    return Array.from({ length: 42 }, (_, i) => gunEkle(bas, i))
  }, [ay])
  const gunun = veri!.randevular.filter((r) => r.tarih === secili).sort((a, b) => a.saat.localeCompare(b.saat))
  const [y, a] = ay.split('-').map(Number)

  return (
    <Ekran baslik="Takvim" alt={`${AYLAR[a! - 1]} ${y}`} sag={<YuvarlakDugme sf="plus" md="add" etiket="Yeni randevu" onPress={() => router.push({ pathname: '/randevu-form', params: { tarih: secili } })} />}>
      <Kart style={{ paddingHorizontal: BOSLUK.s, gap: BOSLUK.s }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: BOSLUK.s }}>
          <Metin tur="baslik" style={{ flex: 1 }}>{AYLAR[a! - 1]} {y}</Metin>
          <Basili onPress={() => { ayaGit(bugun.slice(0, 7) + '-01'); setSecili(bugun) }} style={{ paddingHorizontal: BOSLUK.m, height: 32, justifyContent: 'center' }}>
            <Metin tur="ikincil" renk={renk.vurgu}>Bugün</Metin>
          </Basili>
          <Basili titres onPress={() => ayaGit(ayEkle(ay, -1))} style={{ width: 36, height: 32, alignItems: 'center', justifyContent: 'center' }}><Simge sf="chevron.left" md="chevron_left" boyut={16} renk={renk.vurgu} agirlik="semibold" /></Basili>
          <Basili titres onPress={() => ayaGit(ayEkle(ay, 1))} style={{ width: 36, height: 32, alignItems: 'center', justifyContent: 'center' }}><Simge sf="chevron.right" md="chevron_right" boyut={16} renk={renk.vurgu} agirlik="semibold" /></Basili>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {GUN_KISA.map((g) => <Text key={g} style={{ flex: 1, textAlign: 'center', fontFamily: YAZI.orta, fontSize: 12, color: renk.metin3 }}>{g}</Text>)}
        </View>
        <View style={{ overflow: 'hidden' }}>
        <Animated.View key={ay} entering={(yon > 0 ? SlideInRight : SlideInLeft).duration(240)} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {hucreler.map((t) => {
            const buAy = t.slice(0, 7) === ay.slice(0, 7), sec = t === secili, bu = t === bugun, n = sayim.get(t) || 0
            return (
              <Pressable key={t} onPress={() => setSecili(t)} style={{ width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: sec ? renk.vurgu : bu ? renk.vurguYumusak : 'transparent' }}>
                  <Text style={{ fontFamily: sec || bu ? YAZI.kalin : YAZI.normal, fontSize: 16, color: sec ? '#fff' : bu ? renk.vurgu : buAy ? renk.metin : renk.metin3, fontVariant: ['tabular-nums'] }}>{Number(t.slice(8))}</Text>
                  {n ? <View style={{ position: 'absolute', bottom: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: sec ? '#fff' : renk.vurgu }} /> : null}
                </View>
              </Pressable>
            )
          })}
        </Animated.View>
        </View>
      </Kart>
      {gunun.length
        ? <Grup baslik={tarihUzun(secili)}>{gunun.map((r) => <RandevuSatiri key={r.id} r={r} />)}</Grup>
        : <Kart><Bos sf="calendar" md="calendar_month" baslik={tarihUzun(secili)} metin="Bu gün için randevu yok."
            eylem={<Dugme etiket="Bu Güne Randevu Ekle" tur="ikincil" sf="plus" md="add" onPress={() => router.push({ pathname: '/randevu-form', params: { tarih: secili } })} />} /></Kart>}
    </Ekran>
  )
}

/** Kök sekme: sağa/sola kaydırınca komşu sekmeye geçilir, sekme değişince içerik kayarak gelir. */
export default function TakvimSekmesi() {
  const { renk } = useTema()
  return <SekmeEkrani sekme="takvim" zemin={renk.zemin}><Takvim /></SekmeEkrani>
}
