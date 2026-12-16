// YERLİ BAŞLIK (ortak; Mailora'daki düzen): itilen sayfalar ve modallar sistemin başlığını kullanır ama iOS 26'nın cam
// kapsülü KAPALI (patron: "modallarda glass görünümü yok, Mailora gibi"). Düğmeler düz yazı/simge.
// - yiginBasligi: küçük başlık, içerikle aynı DOLU zemin, çizgi ve kenar efekti yok, minimal geri, her yerden kaydırarak geri.
// - EkranAyari: Stack.Screen yerine; headerLeft/headerRight iOS öğe listesine çevrilir ve paylaşılan cam zemin kapatılır.
import { Stack } from 'expo-router'
import type { ComponentProps, ReactElement, ReactNode } from 'react'
import { YAZI, type Renk } from './tema'

export function yiginBasligi(renk: Renk) {
  return {
    headerShown: true,
    animation: 'slide_from_right' as const,
    gestureEnabled: true,
    fullScreenSwipeEnabled: true,
    headerTintColor: renk.vurgu,
    headerTitleStyle: { fontFamily: YAZI.kalin, color: renk.metin },
    headerBackButtonDisplayMode: 'minimal' as const,
    headerLargeTitleEnabled: false,
    headerTitleAlign: 'center' as const,
    headerTransparent: false,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: renk.zemin },
    scrollEdgeEffects: { top: 'hidden' as const },
    contentStyle: { backgroundColor: renk.zemin }
  }
}

type Secenekler = Exclude<ComponentProps<typeof Stack.Screen>['options'], ((...a: never[]) => unknown) | undefined>
type Uretici = ((p: never) => ReactNode) | undefined
function ogeler(f: Uretici) {
  if (!f) return undefined
  return () => {
    const oge = (f as () => ReactNode)()
    return oge ? [{ type: 'custom' as const, element: oge as ReactElement, hidesSharedBackground: true }] : []
  }
}
export function EkranAyari({ options }: { options: Secenekler }) {
  return <Stack.Screen options={{ ...options, unstable_headerLeftItems: ogeler(options.headerLeft as Uretici), unstable_headerRightItems: ogeler(options.headerRight as Uretici) }} />
}
