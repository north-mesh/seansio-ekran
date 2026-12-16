// SEKME GEÇİŞİ VE KAYDIRMA (ortak; Mailora'daki düzenin genel hâli). Uygulama sekme sırasını bir kez kurar (sekmeSirasiKur),
// sekme düzeni etkin sekme değişince sekmeyeGecildi'yi çağırır. Her sekme ekranı SekmeEkrani ile sarılır:
// - etkin sekme değişince yeni içerik gidilen yönden kayarak gelir (sistem sekme çubuğunun animasyonu yok),
// - kök ekranda sola kaydırınca sonraki, sağa kaydırınca önceki sekmeye geçilir; içerik parmağı izler.
// İçerideki yatay hareketler (satır kaydırma, ay değiştirme) önce çalışır; dikey kaydırmada hareket iptal olur.
import * as Haptics from 'expo-haptics'
import { router, type Href } from 'expo-router'
import type { ReactNode } from 'react'
import { Dimensions, useWindowDimensions, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { Easing, makeMutable, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

type Durum = { x: SharedValue<number>, gorunur: SharedValue<number> }
let SIRA: string[] = []
let YOL: (ad: string) => string = (ad) => `/${ad}`
const durumlar: Record<string, Durum> = {}
const durum = (s: string) => (durumlar[s] ??= { x: makeMutable(0), gorunur: makeMutable(1) })

/** Sekme sırası (alt çubuktaki sırayla aynı) ve sekme adından adrese çevirici. */
export function sekmeSirasiKur(sira: string[], yol?: (ad: string) => string) { SIRA = sira; if (yol) YOL = yol; sira.forEach(durum) }

const gelis = { duration: 320, easing: Easing.bezier(0.22, 0.61, 0.36, 1), reduceMotion: ReduceMotion.Never }
let etkin: string | null = null
let parmakla = false

export function sekmeyeGecildi(yeni: string) {
  if (yeni === etkin || !SIRA.includes(yeni)) return
  const eski = etkin, tamBoy = parmakla
  etkin = yeni; parmakla = false
  for (const s of SIRA) if (s !== yeni) { durum(s).gorunur.value = 0; durum(s).x.value = 0 }
  const d = durum(yeni)
  if (!eski) { d.x.value = 0; d.gorunur.value = 1; return }
  const yon = SIRA.indexOf(yeni) > SIRA.indexOf(eski) ? 1 : -1
  d.x.value = yon * Dimensions.get('window').width * (tamBoy ? 1 : 0.45)
  d.gorunur.value = tamBoy ? 1 : 0
  d.x.value = withTiming(0, gelis)
  d.gorunur.value = withTiming(1, { ...gelis, duration: 220 })
}

export function SekmeEkrani({ sekme, zemin, children }: { sekme: string, zemin: string, children: ReactNode }) {
  const { width } = useWindowDimensions()
  const { x, gorunur } = durum(sekme)
  const baslangic = useSharedValue(0)
  const gidiyor = useSharedValue(false)
  const sira = SIRA.indexOf(sekme)
  const onceki = SIRA[sira - 1], sonraki = SIRA[sira + 1]
  const git = (hedef: string) => { Haptics.selectionAsync().catch(() => {}); parmakla = true; router.navigate(YOL(hedef) as Href) }
  const kaydir = Gesture.Pan()
    .activeOffsetX([-24, 24])
    .failOffsetY([-14, 14])
    .onStart((e) => { baslangic.value = e.translationX; gidiyor.value = false })
    .onUpdate((e) => {
      const d = e.translationX - baslangic.value
      x.value = (d < 0 ? sonraki : onceki) ? d : d * 0.15
    })
    .onEnd((e) => {
      const d = e.translationX - baslangic.value
      const hedef = d < 0 ? sonraki : onceki
      const yeterli = Math.abs(d) > width * 0.3 || (Math.abs(d) > 30 && Math.abs(e.velocityX) > 450 && Math.sign(e.velocityX) === Math.sign(d))
      if (!hedef || !yeterli) return
      gidiyor.value = true
      x.value = withTiming(Math.sign(d) * width, { duration: 170, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }, () => { scheduleOnRN(git, hedef) })
    })
    .onFinalize(() => {
      if (!gidiyor.value && x.value !== 0) x.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.Never })
    })
  const stil = useAnimatedStyle(() => ({ opacity: gorunur.value, transform: [{ translateX: x.value }] }))
  return (
    <View style={{ flex: 1, backgroundColor: zemin, overflow: 'hidden' }} collapsable={false}>
      <GestureDetector gesture={kaydir}>
        <Animated.View style={[{ flex: 1 }, stil]} collapsable={false}>{children}</Animated.View>
      </GestureDetector>
    </View>
  )
}
