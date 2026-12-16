// Bildirim izni ve cihaz jetonu: iPhone'da Apple jetonu (sunucu APNs ile gönderir), Android'de FCM jetonu.
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { api } from './api'

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false })
})

export async function bildirimKaydet() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: 'Randevu hatırlatmaları', importance: Notifications.AndroidImportance.HIGH })
    }
    const izin = await Notifications.getPermissionsAsync()
    const sonuc = izin.granted ? izin : await Notifications.requestPermissionsAsync()
    if (!sonuc.granted) return
    const jeton = await Notifications.getDevicePushTokenAsync()
    await api('jeton', { method: 'POST', body: { platform: Platform.OS, jeton: String(jeton.data) } })
  } catch { /* emülatör ya da izin yok: sessiz */ }
}
