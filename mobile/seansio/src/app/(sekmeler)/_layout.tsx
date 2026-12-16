// SEKMELER: iOS'un kendi sekme çubuğu, Android'de Material alt gezinme. Çubuk sabit durur; sekmeler arası parmakla kaydırılır.
import { useSegments } from 'expo-router'
import { NativeTabs } from 'expo-router/native-tabs'
import { useLayoutEffect } from 'react'
import { sekmeSirasiKur, sekmeyeGecildi } from '@arayuz/sekme'
import { Platform } from 'react-native'
import { YAZI, useTema } from '@arayuz/tema'

const SEKMELER = [
  { ad: 'index', baslik: 'Bugün', sf: 'sun.max', dolu: 'sun.max.fill', md: 'today' },
  { ad: 'takvim', baslik: 'Takvim', sf: 'calendar', dolu: 'calendar', md: 'calendar_month' },
  { ad: 'rehber', baslik: 'Rehber', sf: 'person.2', dolu: 'person.2.fill', md: 'group' },
  { ad: 'kasa', baslik: 'Kasa', sf: 'chart.line.uptrend.xyaxis', dolu: 'chart.line.uptrend.xyaxis', md: 'monitoring' },
  { ad: 'ayarlar', baslik: 'Ayarlar', sf: 'gearshape', dolu: 'gearshape.fill', md: 'settings' }
]

sekmeSirasiKur(SEKMELER.map((s) => s.ad), (ad) => (ad === 'index' ? '/' : `/${ad}`))

export default function Sekmeler() {
  const { renk } = useTema()
  // Etkin sekme adresten okunur (Bugün = index adreste görünmez); modal açıkken kök sekme dışıdır, bir şey değişmez.
  const [kok, sekme] = useSegments() as string[]
  useLayoutEffect(() => { if (kok === '(sekmeler)') sekmeyeGecildi(sekme || 'index') }, [kok, sekme])
  return (
    <NativeTabs
      tintColor={renk.vurgu}
      labelStyle={{ fontFamily: YAZI.orta }}
      minimizeBehavior="never"
      {...(Platform.OS === 'android' ? { backgroundColor: renk.yuzey, indicatorColor: renk.vurguYumusak, iconColor: renk.metin3, labelVisibilityMode: 'labeled' as const } : {})}
    >
      {SEKMELER.map((s) => (
        <NativeTabs.Trigger key={s.ad} name={s.ad}>
          <NativeTabs.Trigger.Icon sf={{ default: s.sf as never, selected: s.dolu as never }} md={s.md as never} />
          <NativeTabs.Trigger.Label>{s.baslik}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  )
}
