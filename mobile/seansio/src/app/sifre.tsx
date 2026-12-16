import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, ScrollView } from 'react-native'
import { Alan, Metin, ModalBasligi, YaziDugme } from '@arayuz/ui'
import { api } from '@/cekirdek/api'
import { BOSLUK } from '@arayuz/tema'

export default function Sifre() {
  const [eski, setEski] = useState('')
  const [yeni, setYeni] = useState('')
  const [tekrar, setTekrar] = useState('')
  const [bekle, setBekle] = useState(false)
  const uygun = eski && yeni.length >= 6 && yeni === tekrar
  async function gonder() {
    setBekle(true)
    try { await api('sifre', { method: 'POST', body: { eski, yeni } }); Alert.alert('Şifre değişti'); router.back() }
    catch (e) { Alert.alert('Değiştirilemedi', e instanceof Error ? e.message : '') } finally { setBekle(false) }
  }
  return (
    <>
      <ModalBasligi baslik="Şifreyi Değiştir" sol={<YaziDugme etiket="Vazgeç" onPress={() => router.back()} />} sag={<YaziDugme etiket="Kaydet" kalin pasif={!uygun || bekle} onPress={gonder} />} />
      <ScrollView contentContainerStyle={{ padding: BOSLUK.l, gap: BOSLUK.l }} keyboardShouldPersistTaps="handled">
        <Alan etiket="Mevcut Şifre" value={eski} onChangeText={setEski} secureTextEntry autoFocus textContentType="password" />
        <Alan etiket="Yeni Şifre" value={yeni} onChangeText={setYeni} secureTextEntry textContentType="newPassword" />
        <Alan etiket="Yeni Şifre Tekrar" value={tekrar} onChangeText={setTekrar} secureTextEntry textContentType="newPassword" />
        <Metin tur="kucuk" style={{ paddingHorizontal: BOSLUK.xs }}>En az 6 karakter. Diğer telefonlardaki oturumlar açık kalır.</Metin>
      </ScrollView>
    </>
  )
}
