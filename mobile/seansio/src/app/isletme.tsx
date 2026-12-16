// İŞLETME BİLGİLERİ: ad ve e-posta (girişte ve şifre sıfırlamada kullanılır). Yerel başlıklı itme ekranı.
import { router } from 'expo-router'
import { EkranAyari } from '@arayuz/baslik'
import { useState } from 'react'
import * as ImageManipulator from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native'
import { Alan, Avatar, Grup, Metin, Satir, YaziDugme } from '@arayuz/ui'
import { BOSLUK, useTema } from '@arayuz/tema'
import { useDepo } from '@/cekirdek/depo'

export default function Isletme() {
  const { renk } = useTema()
  const { veri, isletmeKaydet, logoKaydet } = useDepo()
  const [fotoBekle, setFotoBekle] = useState(false)
  const isl = veri!.isletme
  const [ad, setAd] = useState(isl.ad)
  const [eposta, setEposta] = useState(isl.eposta)
  const [bekle, setBekle] = useState(false)
  const degisti = ad.trim() !== isl.ad || eposta.trim().toLowerCase() !== isl.eposta

  async function kaydet() {
    setBekle(true)
    try { await isletmeKaydet({ ad: ad.trim(), eposta: eposta.trim() }); router.back() }
    catch (e) { Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : '') } finally { setBekle(false) }
  }
  // Fotoğraf: galeriden kare kırpılır, 512 px JPEG'e küçültülür, sunucuya gider. Seçenekler sistemin kendi uyarısında.
  async function fotoSec() {
    const izin = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!izin.granted) return Alert.alert('Fotoğraflara izin yok', 'Ayarlar > Seansio > Fotoğraflar bölümünden izin verin.')
    const s = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 })
    if (s.canceled || !s.assets[0]) return
    setFotoBekle(true)
    try {
      const k = await ImageManipulator.manipulateAsync(s.assets[0].uri, [{ resize: { width: 512, height: 512 } }], { compress: 0.75, format: ImageManipulator.SaveFormat.JPEG, base64: true })
      await logoKaydet(k.base64!)
    } catch (e) { Alert.alert('Yüklenemedi', e instanceof Error ? e.message : '') } finally { setFotoBekle(false) }
  }
  function fotoMenu() {
    if (!isl.logo) return void fotoSec()
    Alert.alert('İşletme Fotoğrafı', undefined, [
      { text: 'Yeni Fotoğraf Seç', onPress: () => { void fotoSec() } },
      { text: 'Fotoğrafı Kaldır', style: 'destructive', onPress: () => { setFotoBekle(true); logoKaydet(null).catch((e) => Alert.alert('Kaldırılamadı', e instanceof Error ? e.message : '')).finally(() => setFotoBekle(false)) } },
      { text: 'Vazgeç', style: 'cancel' }
    ])
  }

  return (
    <>
      <EkranAyari options={{ headerRight: () => <YaziDugme etiket="Kaydet" kalin pasif={!degisti || !ad.trim() || bekle} onPress={kaydet} /> }} />
      <ScrollView style={{ flex: 1, backgroundColor: renk.zemin }} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: BOSLUK.l, gap: BOSLUK.xl }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={fotoMenu} style={{ alignItems: 'center', gap: BOSLUK.s }}>
          <View>
            <Avatar ad={ad || isl.ad} foto={isl.logo || undefined} kisiSimgesi boyut={96} />
            {fotoBekle ? <View style={{ position: 'absolute', inset: 0, borderRadius: 48, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#fff" /></View> : null}
          </View>
          <Metin renk={renk.vurgu}>{isl.logo ? 'Fotoğrafı Değiştir' : 'Fotoğraf Ekle'}</Metin>
        </Pressable>
        <Alan etiket="İşletme Adı" value={ad} onChangeText={setAd} autoCapitalize="words" />
        <Alan etiket="E-posta" value={eposta} onChangeText={setEposta} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" placeholder="ornek@isletme.com" />
        <Grup girinti={false} alt="Girişte e-posta ya da bu kodla girebilirsiniz.">
          <Satir baslik="Giriş Kodu" deger={isl.kod} ok={false} />
        </Grup>
        <Metin tur="kucuk" renk={renk.metin3} style={{ textAlign: 'center' }}>Şifre sıfırlama kodu bu e-postaya gönderilir.</Metin>
      </ScrollView>
    </>
  )
}
