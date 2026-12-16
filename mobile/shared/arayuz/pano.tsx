// PANO KARTLARI (ortak): ana sayfa / özet ekranlarının parçaları. Degrade özet kartı, ilerleme çubuğu, hızlı işlem kutuları,
// istatistik kartı ve çubuk grafik. Hepsi açılışta hareketle gelir (sayarak rakam, dolan çubuk, yükselen sütun).
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { BOSLUK, KOSE, useTema } from './tema'
import { Basili, GECIS, Metin, Simge } from './ui'

/** Rengi koyulaştır/açıklaştır (degrade ikinci durağı için). */
function ton(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)))
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('')}`
}

/** Vurgu renginden degrade zeminli kart; köşede iki yumuşak daire. İçerik beyaz yazıyla. */
// Zemin ölçülen gerçek boyutla çizilir (yüzde ölçü iOS'ta ilk boyda kalıp kartın yarısını boş bırakıyordu, 16 Aralık);
// altında düz koyu ton var, çizim gecikse de kart hiçbir an yarım görünmez.
export function GradyanKart({ children, style, renk: ozel }: { children: ReactNode, style?: StyleProp<ViewStyle>, renk?: string }) {
  const { renk } = useTema()
  const r = ozel || renk.vurgu
  const [olcu, setOlcu] = useState({ w: 0, h: 0 })
  return (
    <View onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; if (w !== olcu.w || h !== olcu.h) setOlcu({ w, h }) }}
      style={[{ borderRadius: KOSE.l + 4, overflow: 'hidden', padding: BOSLUK.xl, gap: BOSLUK.l, backgroundColor: ton(r, -0.12) }, style]}>
      {olcu.w ? <Svg style={{ position: 'absolute', top: 0, left: 0 }} width={olcu.w} height={olcu.h}>
        <Defs>
          <LinearGradient id="gk" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={ton(r, 0.12)} /><Stop offset="1" stopColor={ton(r, -0.28)} /></LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={olcu.w} height={olcu.h} fill="url(#gk)" />
        <Circle cx={olcu.w * 0.95} cy={0} r={120} fill="#fff" opacity={0.08} />
        <Circle cx={olcu.w * 0.1} cy={olcu.h * 1.1} r={90} fill="#fff" opacity={0.06} />
      </Svg> : null}
      {children}
    </View>
  )
}

/** Dolan ilerleme çubuğu (0–1). */
export function IlerlemeCubugu({ oran, renk: dolgu, zemin, yukseklik = 8 }: { oran: number, renk: string, zemin: string, yukseklik?: number }) {
  const g = useSharedValue(0)
  useEffect(() => { g.value = withTiming(Math.max(0, Math.min(1, oran)), { duration: 800, easing: GECIS }) }, [oran, g])
  const s = useAnimatedStyle(() => ({ width: `${g.value * 100}%` }))
  return (
    <View style={{ height: yukseklik, borderRadius: yukseklik / 2, backgroundColor: zemin, overflow: 'hidden' }}>
      <Animated.View style={[{ height: '100%', borderRadius: yukseklik / 2, backgroundColor: dolgu }, s]} />
    </View>
  )
}

/** Hızlı işlem kutusu: renkli simge dairesi + etiket. Satırda eşit genişlikte dizilir. */
export function HizliEylem({ sf, md, etiket, renk: r, onPress }: { sf: string, md?: string, etiket: string, renk: string, onPress: () => void }) {
  const { renk } = useTema()
  return (
    <Basili titres olcek={0.94} onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: BOSLUK.s, paddingVertical: BOSLUK.m, borderRadius: KOSE.l, backgroundColor: renk.yuzey }}>
      <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: r + '1f', alignItems: 'center', justifyContent: 'center' }}>
        <Simge sf={sf} md={md} boyut={19} renk={r} agirlik="semibold" />
      </View>
      <Metin tur="kucuk" renk={renk.metin} numberOfLines={1}>{etiket}</Metin>
    </Basili>
  )
}

/** İstatistik kartı: üstte simge + etiket, altta büyük değer, isterse alt satır. */
/** Yan yana dizilecekse `yan` ver (satırda eşit genişlik); vermezsen tam genişlik kart olur. flex: 1 dikey dizide kartı ezer. */
export function IstatistikKarti({ sf, md, etiket, deger, alt, renk: r, yan }: { sf: string, md?: string, etiket: string, deger: string, alt?: string, renk: string, yan?: boolean }) {
  const { renk } = useTema()
  return (
    <View style={{ ...(yan ? { flex: 1, minWidth: 0 } : null), backgroundColor: renk.yuzey, borderRadius: KOSE.l, padding: BOSLUK.l, gap: BOSLUK.s }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: BOSLUK.s }}>
        <View style={{ width: 26, height: 26, borderRadius: 8, backgroundColor: r + '1f', alignItems: 'center', justifyContent: 'center' }}>
          <Simge sf={sf} md={md} boyut={14} renk={r} agirlik="semibold" />
        </View>
        <Metin tur="kucuk" numberOfLines={1}>{etiket}</Metin>
      </View>
      <Metin tur="buyuk" numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }}>{deger}</Metin>
      {alt ? <Metin tur="kucuk" renk={renk.metin3} numberOfLines={1}>{alt}</Metin> : null}
    </View>
  )
}

/** Sütun grafik: sütunlar sırayla yükselir; vurgulanan sütun dolu renkte, diğerleri açık tonda. */
export function CubukGrafik({ degerler, etiketler, vurgula, yukseklik = 96 }: { degerler: number[], etiketler: string[], vurgula?: number, yukseklik?: number }) {
  const { renk } = useTema()
  const en = Math.max(1, ...degerler)
  return (
    <View style={{ gap: BOSLUK.s }}>
      <View style={{ height: yukseklik, flexDirection: 'row', alignItems: 'flex-end', gap: BOSLUK.s }}>
        {degerler.map((v, i) => <Sutun key={i} oran={v / en} sira={i} yukseklik={yukseklik} renk={i === vurgula ? renk.vurgu : renk.vurguYumusak} />)}
      </View>
      <View style={{ flexDirection: 'row', gap: BOSLUK.s }}>
        {etiketler.map((e, i) => <Metin key={i} tur="kucuk" renk={i === vurgula ? renk.vurgu : renk.metin3} style={{ flex: 1, textAlign: 'center', fontSize: 11 }}>{e}</Metin>)}
      </View>
    </View>
  )
}
function Sutun({ oran, sira, yukseklik, renk }: { oran: number, sira: number, yukseklik: number, renk: string }) {
  const h = useSharedValue(0)
  useEffect(() => { h.value = withDelay(sira * 40, withTiming(Math.max(0.04, oran) * yukseklik, { duration: 600, easing: GECIS })) }, [oran, sira, yukseklik, h])
  const s = useAnimatedStyle(() => ({ height: h.value }))
  return <Animated.View style={[{ flex: 1, borderRadius: 6, backgroundColor: renk }, s]} />
}
