// KÖK: yazı tipleri ve oturum yüklenene dek açılış ekranı kalır. Oturum yoksa yalnız giriş ekranı; varsa sekmeler ve modallar.
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter'
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useMemo } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { bildirimKaydet } from '@/cekirdek/bildirim'
import { EKRAN } from '@/cekirdek/ekranKipi'
import { DepoSaglayici, useDepo } from '@/cekirdek/depo'
import { yiginBasligi } from '@arayuz/baslik'
import { KimlikSaglayici } from '@arayuz/ui'
import { router } from 'expo-router'
import { TemaSaglayici, useTema } from '@arayuz/tema'

SplashScreen.preventAutoHideAsync().catch(() => {})
SplashScreen.setOptions({ duration: 250, fade: true })

function Gezinti() {
  const { hazir, veri } = useDepo()
  const { renk, koyu } = useTema()
  const girdi = !!veri
  useEffect(() => { if (hazir) SplashScreen.hideAsync().catch(() => {}) }, [hazir])
  useEffect(() => { if (girdi && !EKRAN.kod) void bildirimKaydet() }, [girdi])
  // Mağaza görüntüsü kipi: girişten sonra sayfalar 8 sn arayla sırayla açılır (akış aynı aralıkla çeker).
  useEffect(() => {
    if (!girdi || !EKRAN.yollar.length) return
    const z = EKRAN.yollar.map((y, i) => setTimeout(() => router.navigate(y as never), 4000 + i * 8000))
    return () => z.forEach(clearTimeout)
  }, [girdi])
  const tema = useMemo(() => {
    const t = koyu ? DarkTheme : DefaultTheme
    return { ...t, colors: { ...t.colors, primary: renk.vurgu, background: renk.zemin, card: renk.zemin, text: renk.metin, border: renk.ayirici } }
  }, [koyu, renk])
  // İtilen sayfalar ve modallar Mailora başlığıyla: düz yazı düğme, cam kapsül yok (@arayuz/baslik).
  const yerelBaslik = yiginBasligi(renk)
  if (!hazir) return null
  return (
    <ThemeProvider value={tema}>
      <StatusBar style={koyu ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: renk.zemin }, animation: 'slide_from_right' }}>
        <Stack.Protected guard={!girdi}>
          <Stack.Screen name="giris" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={girdi}>
          <Stack.Screen name="(sekmeler)" options={{ animation: 'fade' }} />
          <Stack.Screen name="randevu" options={{ presentation: 'modal' }} />
          <Stack.Screen name="randevu-form" options={{ presentation: 'modal', gestureEnabled: true }} />
          <Stack.Screen name="kisi" options={{ ...yerelBaslik, title: '' }} />
          <Stack.Screen name="kisi-form" options={{ presentation: 'modal', gestureEnabled: true }} />
          <Stack.Screen name="hareket-form" options={{ ...yerelBaslik, presentation: 'modal', gestureEnabled: true, animation: 'default' }} />
          <Stack.Screen name="hesap-sil" options={{ ...yerelBaslik, presentation: 'modal', gestureEnabled: true, animation: 'default' }} />
          <Stack.Screen name="hizmetler" options={{ ...yerelBaslik, title: 'Hizmetler' }} />
          <Stack.Screen name="gorunum" options={{ ...yerelBaslik, title: 'Görünüm' }} />
          <Stack.Screen name="isletme" options={{ ...yerelBaslik, title: 'İşletme' }} />
          <Stack.Screen name="hizmet-form" options={{ ...yerelBaslik, presentation: 'modal', gestureEnabled: true, animation: 'default' }} />
          <Stack.Screen name="sifre" options={{ presentation: 'modal' }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  )
}

function Temali() {
  const { veri } = useDepo()
  // Ekranların sol üstünde işletme adı ve fotoğrafı; dokununca işletme bilgileri.
  const kimlik = veri ? { ad: veri.isletme.ad, alt: veri.isletme.eposta || veri.isletme.kod, foto: veri.isletme.logo || undefined, onPress: () => router.push('/isletme') } : null
  return <TemaSaglayici vurgu={veri?.isletme.ayarlar.renk || '#6d4aff'}><KimlikSaglayici deger={kimlik}><Gezinti /></KimlikSaglayici></TemaSaglayici>
}

export default function Kok() {
  const [yuklendi] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold })
  if (!yuklendi) return null
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <DepoSaglayici><Temali /></DepoSaglayici>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
