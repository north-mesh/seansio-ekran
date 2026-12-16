// GÖRÜNÜM İÇERİĞİ (ortak): Sistem / Açık / Koyu kartları ve vurgu rengi paleti. Uygulama kendi ekranına koyar,
// rengin nereye kaydedileceğini (sunucu, cihaz) kendisi verir. Kip bu cihaza özeldir (TemaSaglayici saklar).
import * as Haptics from 'expo-haptics'
import { Pressable, View } from 'react-native'
import Animated, { ZoomIn } from 'react-native-reanimated'
import { BOSLUK, KOSE, useTema, type TemaKipi } from './tema'
import { Grup, Metin, Satir, Simge } from './ui'

const KIPLER: Array<{ kip: TemaKipi, ad: string, sf: string, md: string }> = [
  { kip: 'sistem', ad: 'Sistem', sf: 'circle.lefthalf.filled', md: 'contrast' },
  { kip: 'acik', ad: 'Açık', sf: 'sun.max.fill', md: 'light_mode' },
  { kip: 'koyu', ad: 'Koyu', sf: 'moon.fill', md: 'dark_mode' }
]
export const KIP_ADI: Record<TemaKipi, string> = { sistem: 'Sistem', acik: 'Açık', koyu: 'Koyu' }

export function GorunumIcerigi({ renkler, secili, renkSec, varsayilan, aciklama }: {
  renkler: string[], secili: string, renkSec: (r: string) => void, varsayilan: string, aciklama?: string
}) {
  const { renk, kip, kipDegis, koyu } = useTema()
  const sec = (r: string) => { Haptics.selectionAsync().catch(() => {}); renkSec(r) }
  return (
    <>
      <View style={{ flexDirection: 'row', gap: BOSLUK.m }}>
        {KIPLER.map((k) => {
          const etkin = kip === k.kip
          return (
            <Pressable key={k.kip} onPress={() => { Haptics.selectionAsync().catch(() => {}); kipDegis(k.kip) }} accessibilityRole="radio" accessibilityState={{ selected: etkin }}
              style={({ pressed }) => ({
                flex: 1, alignItems: 'center', gap: BOSLUK.s, paddingVertical: BOSLUK.l, borderRadius: KOSE.l,
                backgroundColor: pressed ? renk.basili : renk.yuzey, borderWidth: 2, borderColor: etkin ? renk.vurgu : 'transparent'
              })}>
              <Simge sf={k.sf} md={k.md} boyut={26} renk={etkin ? renk.vurgu : renk.metin2} />
              <Metin renk={etkin ? renk.vurgu : undefined}>{k.ad}</Metin>
            </Pressable>
          )
        })}
      </View>
      <Grup baslik="Vurgu Rengi" alt={aciklama}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', gap: BOSLUK.m, padding: BOSLUK.l }}>
          {renkler.map((r) => {
            const etkin = secili.toLowerCase() === r.toLowerCase()
            return (
              <Pressable key={r} onPress={() => sec(r)} hitSlop={4} accessibilityRole="radio" accessibilityState={{ selected: etkin }} accessibilityLabel={r}
                style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: etkin ? r : 'transparent' }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: r, alignItems: 'center', justifyContent: 'center', borderWidth: koyu && r === '#111827' ? 1 : 0, borderColor: renk.kenar }}>
                  {etkin ? <Animated.View entering={ZoomIn.duration(200)}><Simge sf="checkmark" md="check" boyut={18} agirlik="semibold" renk="#FFFFFF" /></Animated.View> : null}
                </View>
              </Pressable>
            )
          })}
        </View>
      </Grup>
      <Grup girinti={false}>
        <Satir baslik="Varsayılan renge dön" vurgu ok={false} pasif={secili.toLowerCase() === varsayilan} onPress={() => sec(varsayilan)} />
      </Grup>
    </>
  )
}
