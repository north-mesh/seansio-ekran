// HESABI SİL (App Store 5.1.1(v)): şifreyle onaylanır; işletme, müşteriler, randevular, kasa kayıtları ve fotoğraf kalıcı silinir.
import { router } from 'expo-router'
import { EkranAyari } from '@arayuz/baslik'
import { useState } from 'react'
import { Alert, ScrollView } from 'react-native'
import { Alan, Dugme, Kart, Metin, YaziDugme } from '@arayuz/ui'
import { BOSLUK, useTema } from '@arayuz/tema'
import { useDepo } from '@/cekirdek/depo'

export default function HesapSil() {
  const { renk } = useTema()
  const { veri, hesapSil } = useDepo()
  const [sifre, setSifre] = useState('')
  const [bekle, setBekle] = useState(false)

  const sil = () => Alert.alert('Hesap kalıcı olarak silinsin mi?', 'Bu işlem geri alınamaz.', [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Hesabı Sil', style: 'destructive', onPress: async () => {
      setBekle(true)
      try { await hesapSil(sifre) } catch (e) { Alert.alert('Silinemedi', e instanceof Error ? e.message : '') } finally { setBekle(false) }
    } }
  ])

  return (
    <>
      <EkranAyari options={{ title: 'Hesabı Sil', headerLeft: () => <YaziDugme etiket="Vazgeç" onPress={() => router.back()} /> }} />
      <ScrollView style={{ flex: 1, backgroundColor: renk.zemin }} contentContainerStyle={{ padding: BOSLUK.l, gap: BOSLUK.l }} keyboardShouldPersistTaps="handled">
        <Kart style={{ gap: BOSLUK.s }}>
          <Metin tur="baslik" style={{ textAlign: 'center' }}>{veri?.isletme.ad}</Metin>
          <Metin tur="ikincil" style={{ textAlign: 'center' }}>İşletme hesabı, bütün müşteriler, randevular, gelir ve gider kayıtları ile işletme fotoğrafı kalıcı olarak silinir. Bu işlem geri alınamaz.</Metin>
        </Kart>
        <Alan etiket="Şifre" value={sifre} onChangeText={setSifre} secureTextEntry placeholder="Onay için şifreniz" autoCapitalize="none" />
        <Dugme etiket="Hesabı Kalıcı Olarak Sil" tur="tehlike" pasif={sifre.length < 1 || bekle} onPress={sil} />
      </ScrollView>
    </>
  )
}
