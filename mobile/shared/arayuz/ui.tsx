// ORTAK MOBİL ARAYÜZ (P:\software\mobile\shared\arayuz, uygulamada @arayuz/ui): bütün yeni mobil uygulamalar ekranlarını
// bu parçalardan kurar; renk, yazı ve boşluk temadan gelir, ekranda elle sayı yazılmaz. Seçim ve sayfalar işletim sisteminin
// kendi bileşenleridir (SecimSatiri = SwiftUI / Material menü); elle yazılmış açılır pencere yoktur.
import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import * as Haptics from 'expo-haptics'
import { Host, Picker } from '@expo/ui'
import { useFocusEffect } from 'expo-router'
import { Children, createContext, forwardRef, useContext, useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import {
  ActivityIndicator, Image, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
  type PressableProps, type ScrollViewProps, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle
} from 'react-native'
import Animated, {
  interpolateColor, Easing, FadeIn, FadeOut, withDelay, LinearTransition, interpolate, Extrapolation, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withTiming
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BOSLUK, BOY, KOSE, YAZI, useTema } from './tema'

const basHarf = (ad: string) => ad.trim().split(/\s+/).slice(0, 2).map((s) => s.charAt(0).toLocaleUpperCase('tr')).join('') || '?'

const SAC = StyleSheet.hairlineWidth

// ── Yazı ──
type MetinTuru = 'dev' | 'buyuk' | 'baslik' | 'govde' | 'ikincil' | 'kucuk' | 'etiket'
const METIN: Record<MetinTuru, TextStyle> = {
  dev: { fontFamily: YAZI.tam, fontSize: BOY.dev, letterSpacing: -0.6 },
  buyuk: { fontFamily: YAZI.kalin, fontSize: BOY.buyuk, letterSpacing: -0.3 },
  baslik: { fontFamily: YAZI.kalin, fontSize: BOY.baslik, letterSpacing: -0.2 },
  govde: { fontFamily: YAZI.normal, fontSize: BOY.govde },
  ikincil: { fontFamily: YAZI.normal, fontSize: BOY.normal },
  kucuk: { fontFamily: YAZI.normal, fontSize: BOY.kucuk },
  etiket: { fontFamily: YAZI.kalin, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase' }
}
export function Metin({ tur = 'govde', renk, style, children, ...p }: { tur?: MetinTuru, renk?: string, style?: StyleProp<TextStyle>, children: ReactNode, numberOfLines?: number }) {
  const { renk: r } = useTema()
  const varsayilan = tur === 'ikincil' || tur === 'kucuk' ? r.metin2 : tur === 'etiket' ? r.metin3 : r.metin
  return <Text {...p} style={[METIN[tur], { color: renk || varsayilan }, style]}>{children}</Text>
}

// ── Simge ──
type SfAdi = Extract<SymbolViewProps['name'], string>
export function Simge({ sf, md, boyut = 20, renk, agirlik = 'medium' }: { sf: string, md?: string, boyut?: number, renk: string, agirlik?: 'regular' | 'medium' | 'semibold' }) {
  return <SymbolView name={{ ios: sf as SfAdi, android: (md || 'circle') as never }} size={boyut} tintColor={renk} weight={agirlik} style={{ width: boyut, height: boyut }} />
}

// ── Basılabilir: kısa ölçek tepkisi (abartısız) ──
export const Basili = forwardRef<ComponentRef<typeof View>, PressableProps & { style?: StyleProp<ViewStyle>, olcek?: number, titres?: boolean }>(
  function Basili({ style, olcek = 0.97, titres, onPress, children, ...p }, ref) {
    const s = useSharedValue(1)
    const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }))
    // Yerleşim (flex, genişlik, kenar boşluğu, hizalama) dıştaki dokunma alanına gider; yoksa satırda flex: 1 verilen düğme
    // içten genişler ama dışı daralır, düğmeler sola toplanır (16 Aralık hiza hatası).
    const duz = (StyleSheet.flatten(style) || {}) as ViewStyle
    const dis: ViewStyle = {}
    for (const k of ['flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'width', 'minWidth', 'maxWidth', 'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical', 'position', 'top', 'left', 'right', 'bottom', 'zIndex'] as const) {
      if (duz[k] !== undefined) { (dis as Record<string, unknown>)[k] = duz[k]; delete (duz as Record<string, unknown>)[k] }
    }
    if (dis.flex !== undefined || dis.width !== undefined || dis.alignSelf === 'stretch') (duz as Record<string, unknown>).width = '100%'
    return (
      <Pressable
        ref={ref}
        style={dis}
        {...p}
        onPressIn={() => { s.value = withTiming(olcek, { duration: 90 }) }}
        onPressOut={() => { s.value = withTiming(1, { duration: 160 }) }}
        onPress={(e) => { if (titres) Haptics.selectionAsync().catch(() => {}); onPress?.(e) }}
      >
        <Animated.View style={[duz, (dis.flex !== undefined) && { flex: 1 }, a]}>{children as ReactNode}</Animated.View>
      </Pressable>
    )
  })

// ── Ekran: büyük başlık kaydırınca küçülüp üst çubuğa geçer; içerik açılışta yumuşakça yukarı süzülür ──
export const GECIS = Easing.bezier(0.22, 0.61, 0.36, 1)
export function Ekran({ baslik, alt, sag, children, kaydir = true, ...p }: { baslik: string, alt?: string, sag?: ReactNode, children: ReactNode, kaydir?: boolean } & ScrollViewProps) {
  const { renk } = useTema()
  const ic = useSafeAreaInsets()
  // Ekran her öne geldiğinde (açılış, sekmeye dönüş) kartlar hızlıca yeniden gelir.
  const [tur, setTur] = useState(0)
  useFocusEffect(useCallback(() => { setTur((t) => t + 1) }, []))
  const y = useSharedValue(0)
  const kaydirma = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y })
  const cizgi = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [40, 64], [0, 1], Extrapolation.CLAMP) }))
  return (
    <View style={{ flex: 1, backgroundColor: renk.zemin }}>
      <View style={{ paddingTop: ic.top, backgroundColor: renk.zemin, zIndex: 2 }}>
        {/* Sol üstte sayfa başlığı: üstte gri alt yazı (ör. "0 kişi"), altında büyük başlık; sağda eylem düğmesi. */}
        <View style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: BOSLUK.m, paddingLeft: BOSLUK.l + BOSLUK.xs, paddingRight: BOSLUK.l, paddingVertical: BOSLUK.xs }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            {alt ? <Metin tur="etiket" numberOfLines={1}>{alt}</Metin> : null}
            <Metin tur="dev" numberOfLines={1}>{baslik}</Metin>
          </View>
          {sag}
        </View>
        <Animated.View style={[{ height: SAC, backgroundColor: renk.ayirici }, cizgi]} />
      </View>
      {kaydir ? (
        <Animated.ScrollView onScroll={kaydirma} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" {...p}
          contentContainerStyle={{ paddingHorizontal: BOSLUK.l, paddingTop: BOSLUK.s, paddingBottom: ic.bottom + 96, gap: BOSLUK.l }}>
          <View style={{ gap: BOSLUK.l }}>{Children.toArray(children).map((c, i) => <KartGirisi key={i} sira={i} tur={tur}>{c}</KartGirisi>)}</View>
        </Animated.ScrollView>
      ) : children}
    </View>
  )
}

/** Kart girişi: hafif aşağıdan belirip yerine oturur; kısa (0,22 sn) ve kartlar arası 35 ms (patron: "boğucu değil, hızlı"). */
function KartGirisi({ sira, tur, children }: { sira: number, tur: number, children: ReactNode }) {
  const o = useSharedValue(0)
  useEffect(() => {
    o.value = 0
    o.value = withDelay(Math.min(sira, 6) * 35, withTiming(1, { duration: 220, easing: GECIS }))
  }, [tur, sira, o])
  const st = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: (1 - o.value) * 14 }, { scale: 0.98 + 0.02 * o.value }] }))
  return <Animated.View style={st}>{children}</Animated.View>
}

// ── Modal başlığı (modal ekranlar kendi çubuğunu çizer) ──
export function ModalBasligi({ baslik, sol, sag }: { baslik: string, sol?: ReactNode, sag?: ReactNode }) {
  const { renk } = useTema()
  const ic = useSafeAreaInsets()
  return (
    <View style={{ paddingTop: Platform.OS === 'ios' ? 0 : ic.top, backgroundColor: renk.zemin, borderBottomWidth: SAC, borderBottomColor: renk.ayirici }}>
      <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: BOSLUK.l }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 96, right: 96, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Metin tur="baslik" numberOfLines={1}>{baslik}</Metin>
        </View>
        <View style={{ minWidth: 80, alignItems: 'flex-start' }}>{sol}</View>
        <View style={{ minWidth: 80, alignItems: 'flex-end' }}>{sag}</View>
      </View>
    </View>
  )
}
export function YaziDugme({ etiket, onPress, kalin, renk, pasif }: { etiket: string, onPress: () => void, kalin?: boolean, renk?: string, pasif?: boolean }) {
  const { renk: r } = useTema()
  return (
    <Pressable onPress={onPress} disabled={pasif} hitSlop={12}>
      <Text style={{ fontFamily: kalin ? YAZI.kalin : YAZI.normal, fontSize: BOY.baslik, color: pasif ? r.metin3 : renk || r.vurgu }}>{etiket}</Text>
    </Pressable>
  )
}

// ── Kart ve gruplu liste ──
export function Kart({ children, style, dolgu = true }: { children: ReactNode, style?: StyleProp<ViewStyle>, dolgu?: boolean }) {
  const { renk } = useTema()
  return <View style={[{ backgroundColor: renk.yuzey, borderRadius: KOSE.l, padding: dolgu ? BOSLUK.l : 0, overflow: 'hidden' }, style]}>{children}</View>
}
/** iOS "inset grouped" liste: başlık (Türkçe büyük harf) + yuvarlak kart + dipnot. Ayırıcı simgeden sonra başlar. */
export function Grup({ baslik, alt, children, girinti = true }: { baslik?: string, alt?: string, children: ReactNode, girinti?: boolean }) {
  const { renk } = useTema()
  const ogeler = (Array.isArray(children) ? children.flat(3) : [children]).filter((c) => c != null && c !== false && c !== '')
  return (
    <Animated.View layout={LinearTransition.duration(240).easing(GECIS)} style={{ gap: BOSLUK.s }}>
      {baslik ? <Metin tur="kucuk" renk={renk.metin2} style={{ fontFamily: YAZI.orta, letterSpacing: 0.4, paddingHorizontal: BOSLUK.l }}>{baslik.toLocaleUpperCase('tr-TR')}</Metin> : null}
      <View style={{ backgroundColor: renk.yuzey, borderRadius: KOSE.l, overflow: 'hidden' }}>
        {ogeler.map((c, i) => (
          <Animated.View key={(c as { key?: string })?.key ?? i} entering={FadeIn.duration(220)} exiting={FadeOut.duration(160)} layout={LinearTransition.duration(240).easing(GECIS)}>
            {i > 0 ? <View style={{ height: SAC, backgroundColor: renk.ayirici, marginLeft: girinti ? BOSLUK.l + 30 + 14 : BOSLUK.l }} /> : null}
            {c as ReactNode}
          </Animated.View>
        ))}
      </View>
      {alt ? <Metin tur="kucuk" renk={renk.metin2} style={{ paddingHorizontal: BOSLUK.l, textAlign: 'center' }}>{alt}</Metin> : null}
    </Animated.View>
  )
}

/** Renkli simge kutusu (iOS Ayarlar dili). */
export function SimgeKutusu({ sf, md, renk }: { sf: string, md?: string, renk: string }) {
  return (
    <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: renk, alignItems: 'center', justifyContent: 'center' }}>
      <Simge sf={sf} md={md} boyut={17} renk="#fff" />
    </View>
  )
}

/** Liste satırı: simge kutusu, başlık/açıklama, sağda değer / anahtar / onay / ok. Basınca zemin yumuşakça koyulaşır. */
export function Satir({ baslik, alt, deger, sf, md, simgeRenk, sag, onPress, ok = !!onPress, tehlike, vurgu, sol, anahtar, secili, pasif }: {
  baslik: string, alt?: string, deger?: string, sf?: string, md?: string, simgeRenk?: string, sag?: ReactNode, onPress?: () => void, ok?: boolean,
  tehlike?: boolean, vurgu?: boolean, sol?: ReactNode, anahtar?: { deger: boolean, degis: (v: boolean) => void }, secili?: boolean, pasif?: boolean
}) {
  const { renk } = useTema()
  const b = useSharedValue(0)
  const zemin = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(b.value, [0, 1], [renk.yuzey, renk.basili]) }))
  const basilir = !!onPress && !pasif
  return (
    <Pressable disabled={!basilir}
      onPressIn={() => { b.value = withTiming(1, { duration: 90 }) }}
      onPressOut={() => { b.value = withTiming(0, { duration: 260 }) }}
      onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress?.() }}>
      <Animated.View style={[{ minHeight: alt ? 60 : 50, flexDirection: 'row', alignItems: 'center', paddingLeft: BOSLUK.l, paddingRight: BOSLUK.m, paddingVertical: BOSLUK.s, gap: 14, opacity: pasif ? 0.45 : 1 }, zemin]}>
        {sol ?? (sf ? <SimgeKutusu sf={sf} md={md} renk={simgeRenk || renk.vurgu} /> : null)}
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Metin renk={tehlike ? renk.tehlike : vurgu ? renk.vurgu : undefined} numberOfLines={1}>{baslik}</Metin>
          {alt ? <Metin tur="kucuk" numberOfLines={3}>{alt}</Metin> : null}
        </View>
        {deger ? <Metin renk={renk.metin2} numberOfLines={1} style={{ maxWidth: '46%', flexShrink: 1 }}>{deger}</Metin> : null}
        {sag}
        {anahtar ? <Anahtar deger={anahtar.deger} degis={anahtar.degis} /> : null}
        {secili ? <Simge sf="checkmark" md="check" boyut={17} renk={renk.vurgu} agirlik="semibold" /> : null}
        {ok ? <Simge sf="chevron.right" md="chevron_right" boyut={13} renk={renk.metin3} agirlik="semibold" /> : null}
      </Animated.View>
    </Pressable>
  )
}
export function Anahtar({ deger, degis }: { deger: boolean, degis: (v: boolean) => void }) {
  const { renk } = useTema()
  // iOS anahtarı satırda ortalansın (alignSelf varsayılanı flex-start)
  return <Switch value={deger} onValueChange={(v) => { Haptics.selectionAsync().catch(() => {}); degis(v) }} trackColor={{ true: renk.basari, false: renk.basili }} thumbColor={Platform.OS === 'android' ? '#fff' : undefined} ios_backgroundColor={renk.basili} style={{ alignSelf: 'center' }} />
}

// ── Düğme ──
export function Dugme({ etiket, onPress, tur = 'ana', sf, md, yukleniyor, pasif, style }: {
  etiket: string, onPress: () => void, tur?: 'ana' | 'ikincil' | 'tehlike' | 'sade', sf?: string, md?: string, yukleniyor?: boolean, pasif?: boolean, style?: StyleProp<ViewStyle>
}) {
  const { renk } = useTema()
  const zemin = tur === 'ana' ? renk.vurgu : tur === 'tehlike' ? renk.tehlikeYumusak : tur === 'ikincil' ? renk.vurguYumusak : 'transparent'
  const yazi = tur === 'ana' ? renk.vurguUstu : tur === 'tehlike' ? renk.tehlike : renk.vurgu
  return (
    <Basili titres onPress={onPress} disabled={pasif || yukleniyor} style={[{
      height: 52, borderRadius: KOSE.m, backgroundColor: zemin, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: BOSLUK.s,
      opacity: pasif ? 0.45 : 1, paddingHorizontal: BOSLUK.l
    }, style]}>
      {yukleniyor ? <ActivityIndicator color={yazi} /> : (
        <>
          {sf ? <Simge sf={sf} md={md} boyut={18} renk={yazi} agirlik="semibold" /> : null}
          <Text style={{ fontFamily: YAZI.kalin, fontSize: BOY.govde, color: yazi }}>{etiket}</Text>
        </>
      )}
    </Basili>
  )
}
export function YuvarlakDugme({ sf, md, onPress, etiket }: { sf: string, md?: string, onPress: () => void, etiket: string }) {
  const { renk } = useTema()
  return (
    <Basili titres onPress={onPress} accessibilityLabel={etiket} olcek={0.92}
      style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' }}>
      <Simge sf={sf} md={md} boyut={18} renk="#fff" agirlik="semibold" />
    </Basili>
  )
}

// ── Giriş alanı (17pt, tam satır) ──
export type AlanRef = ComponentRef<typeof TextInput>
export const Alan = forwardRef<AlanRef, TextInputProps & { etiket?: string }>(function Alan({ etiket, style, ...p }, ref) {
  const { renk } = useTema()
  return (
    <View style={{ gap: BOSLUK.xs + 2 }}>
      {etiket ? <Metin tur="etiket" style={{ paddingHorizontal: BOSLUK.xs }}>{etiket}</Metin> : null}
      <TextInput
        ref={ref}
        placeholderTextColor={renk.metin3}
        selectionColor={renk.vurgu}
        {...p}
        style={[{
          minHeight: 52, borderRadius: KOSE.m, backgroundColor: renk.yuzey, paddingHorizontal: BOSLUK.l, paddingVertical: p.multiline ? BOSLUK.m : 0,
          fontFamily: YAZI.normal, fontSize: BOY.baslik, color: renk.metin, textAlignVertical: p.multiline ? 'top' : 'center'
        }, style]}
      />
    </View>
  )
})

// ── Küçük parçalar ──
/** Yuvarlak avatar: fotoğraf varsa fotoğraf; yoksa `kisiSimgesi` ile kişi simgesi, değilse baş harfler. */
export function Avatar({ ad, boyut = 40, renk: ozel, foto, kisiSimgesi }: { ad: string, boyut?: number, renk?: string, foto?: string, kisiSimgesi?: boolean }) {
  const { renk } = useTema()
  return (
    <View style={{ width: boyut, height: boyut, borderRadius: boyut / 2, backgroundColor: renk.vurguYumusak, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {foto ? <Image source={{ uri: foto }} style={{ width: boyut, height: boyut }} />
        : kisiSimgesi ? <Simge sf="person.fill" md="person" boyut={Math.round(boyut * 0.5)} renk={ozel || renk.vurgu} />
        : <Text style={{ fontFamily: YAZI.kalin, fontSize: Math.round(boyut * 0.36), color: ozel || renk.vurgu }}>{basHarf(ad)}</Text>}
    </View>
  )
}

// ── Üst kimlik: ekranların sol üstünde işletme/hesap adı ve fotoğrafı (uygulama bir kez verir) ──
type Kimlik = { ad: string, alt?: string, foto?: string, onPress?: () => void }
const KimlikBaglami = createContext<Kimlik | null>(null)
export function KimlikSaglayici({ deger, children }: { deger: Kimlik | null, children: ReactNode }) {
  return <KimlikBaglami.Provider value={deger}>{children}</KimlikBaglami.Provider>
}
function UstKimlik() {
  const k = useContext(KimlikBaglami)
  if (!k) return null
  return (
    <Pressable onPress={k.onPress} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: BOSLUK.s }}>
      {/* Avatar sağ üstteki yuvarlak düğmeyle aynı boyda (40); yanında üstte ad (büyük, koyu), altında e-posta (gri). */}
      <Avatar ad={k.ad} foto={k.foto} kisiSimgesi boyut={40} />
      <View style={{ flexShrink: 1, minWidth: 0 }}>
        <Metin numberOfLines={1} style={{ fontFamily: YAZI.kalin, fontSize: 16, lineHeight: 20 }}>{k.ad}</Metin>
        {k.alt ? <Metin tur="kucuk" numberOfLines={1} style={{ fontSize: 12, lineHeight: 16 }}>{k.alt}</Metin> : null}
      </View>
    </Pressable>
  )
}
export function Rozet({ metin, ton = 'vurgu' }: { metin: string, ton?: 'vurgu' | 'basari' | 'tehlike' | 'uyari' | 'notr' }) {
  const { renk } = useTema()
  const [z, y] = ton === 'basari' ? [renk.basariYumusak, renk.basari] : ton === 'tehlike' ? [renk.tehlikeYumusak, renk.tehlike]
    : ton === 'uyari' ? [renk.uyariYumusak, renk.uyari] : ton === 'notr' ? [renk.yuzey2, renk.metin2] : [renk.vurguYumusak, renk.vurgu]
  return (
    <View style={{ backgroundColor: z, borderRadius: KOSE.tam, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ fontFamily: YAZI.kalin, fontSize: 12, color: y }}>{metin}</Text>
    </View>
  )
}
export function Bos({ sf, md, baslik, metin, eylem }: { sf: string, md?: string, baslik: string, metin: string, eylem?: ReactNode }) {
  const { renk } = useTema()
  return (
    <View style={{ alignItems: 'center', paddingVertical: BOSLUK.xxxl, paddingHorizontal: BOSLUK.xxl, gap: BOSLUK.s }}>
      <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: renk.vurguYumusak, alignItems: 'center', justifyContent: 'center', marginBottom: BOSLUK.xs }}>
        <Simge sf={sf} md={md} boyut={26} renk={renk.vurgu} />
      </View>
      <Metin tur="baslik" style={{ textAlign: 'center' }}>{baslik}</Metin>
      <Metin tur="ikincil" style={{ textAlign: 'center' }}>{metin}</Metin>
      {eylem ? <View style={{ marginTop: BOSLUK.m, alignSelf: 'stretch' }}>{eylem}</View> : null}
    </View>
  )
}
export function Segment<T extends string>({ secenekler, deger, degis }: { secenekler: Array<{ deger: T, etiket: string }>, deger: T, degis: (v: T) => void }) {
  const { renk, koyu } = useTema()
  const [en, setEn] = useState(0)
  const sira = Math.max(0, secenekler.findIndex((s) => s.deger === deger))
  const x = useSharedValue(sira)
  useEffect(() => { x.value = withTiming(sira, { duration: 260, easing: GECIS }) }, [sira, x])
  const parca = en / secenekler.length
  const gosterge = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * parca }] }))
  return (
    <View onLayout={(e) => setEn(e.nativeEvent.layout.width - 6)} style={{ flexDirection: 'row', backgroundColor: renk.yuzey2, borderRadius: KOSE.m, padding: 3 }}>
      {en ? (
        <Animated.View style={[{
          position: 'absolute', top: 3, left: 3, bottom: 3, width: parca, borderRadius: KOSE.s, backgroundColor: koyu ? renk.basili : renk.yuzey,
          shadowColor: '#000', shadowOpacity: koyu ? 0 : 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: koyu ? 0 : 2
        }, gosterge]} />
      ) : null}
      {secenekler.map((s) => {
        const secili = s.deger === deger
        return (
          <Pressable key={s.deger} onPress={() => { if (!secili) { Haptics.selectionAsync().catch(() => {}); degis(s.deger) } }}
            style={{ flex: 1, height: 36, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: secili ? YAZI.kalin : YAZI.orta, fontSize: 14, color: secili ? renk.metin : renk.metin2 }}>{s.etiket}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}
export function Cip({ etiket, secili, onPress }: { etiket: string, secili: boolean, onPress: () => void }) {
  const { renk } = useTema()
  return (
    <Basili onPress={onPress} titres style={{
      paddingHorizontal: 14, height: 36, borderRadius: KOSE.tam, justifyContent: 'center',
      backgroundColor: secili ? renk.vurgu : renk.yuzey, borderWidth: secili ? 0 : SAC, borderColor: renk.kenar
    }}>
      <Text style={{ fontFamily: YAZI.orta, fontSize: 14, color: secili ? '#fff' : renk.metin }}>{etiket}</Text>
    </Basili>
  )
}
export const ayiriciStil = (renk: string): ViewStyle => ({ height: SAC, backgroundColor: renk })

// ── Yerel seçim satırı: iOS'ta SwiftUI menüsü, Android'de Material açılır menü (elle yazılmış seçim penceresi YOK) ──
export function SecimSatiri<T extends string | number>({ baslik, sf, md, simgeRenk, deger, secenekler, degis }: {
  baslik: string, sf?: string, md?: string, simgeRenk?: string, deger: T, secenekler: Array<{ deger: T, etiket: string }>, degis: (v: T) => void
}) {
  const { koyu } = useTema()
  return (
    <Satir baslik={baslik} sf={sf} md={md} simgeRenk={simgeRenk} ok={false} sag={
      <Host matchContents colorScheme={koyu ? 'dark' : 'light'}>
        <Picker appearance="menu" selectedValue={deger} onValueChange={(v) => { Haptics.selectionAsync().catch(() => {}); degis(v as T) }}>
          {secenekler.map((o) => <Picker.Item key={String(o.deger)} label={o.etiket} value={o.deger} />)}
        </Picker>
      </Host>
    } />
  )
}

// ── Sayaç: rakam hedefe sayarak gelir (para ve adetler) ──
export function useSayac(hedef: number, sure = 650) {
  const [v, setV] = useState(hedef)
  const onceki = useRef(0)
  useEffect(() => {
    const bas = onceki.current, t0 = Date.now()
    let id = 0
    const adim = () => {
      const k = Math.min(1, (Date.now() - t0) / sure)
      const e = 1 - Math.pow(1 - k, 3)
      setV(bas + (hedef - bas) * e)
      if (k < 1) id = requestAnimationFrame(adim); else onceki.current = hedef
    }
    id = requestAnimationFrame(adim)
    return () => { cancelAnimationFrame(id); onceki.current = hedef }
  }, [hedef, sure])
  return v
}
