import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native'
import { Alan, ModalBasligi, YaziDugme } from '@arayuz/ui'
import { useDepo } from '@/cekirdek/depo'
import { BOSLUK } from '@arayuz/tema'

export default function KisiForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { veri, kaydet } = useDepo()
  const k = id ? veri!.kisiler.find((x) => x.id === id) : undefined
  const [f, setF] = useState({ ad: k?.ad || '', tel: k?.tel || '', not: k?.not || '' })
  const [bekle, setBekle] = useState(false)
  async function gonder() {
    setBekle(true)
    try { await kaydet('kisi', { id: k?.id, ...f }); router.back() } catch (e) { Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : '') } finally { setBekle(false) }
  }
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ModalBasligi baslik={k ? 'Kişiyi Düzenle' : 'Yeni Kişi'} sol={<YaziDugme etiket="Vazgeç" onPress={() => router.back()} />}
        sag={<YaziDugme etiket="Kaydet" kalin pasif={!f.ad.trim() || bekle} onPress={gonder} />} />
      <ScrollView contentContainerStyle={{ padding: BOSLUK.l, gap: BOSLUK.l }} keyboardShouldPersistTaps="handled">
        <Alan etiket="Ad Soyad" value={f.ad} onChangeText={(v) => setF({ ...f, ad: v })} autoCapitalize="words" autoFocus={!k} />
        <Alan etiket="Telefon" value={f.tel} onChangeText={(v) => setF({ ...f, tel: v })} keyboardType="phone-pad" placeholder="05xx xxx xx xx" />
        <Alan etiket="Not" value={f.not} onChangeText={(v) => setF({ ...f, not: v })} multiline style={{ minHeight: 110 }} placeholder="Alerji, tercih, hatırlatma…" />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
