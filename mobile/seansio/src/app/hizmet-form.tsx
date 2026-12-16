// HİZMET FORMU: sistemin kendi alt sayfası (iOS sayfa, Android Material alt sayfa); ad, süre (yerel menü), ücret.
import { router, useLocalSearchParams } from 'expo-router'
import { EkranAyari } from '@arayuz/baslik'
import { useState } from 'react'
import { Alert, ScrollView } from 'react-native'
import { Alan, Dugme, Grup, SecimSatiri, YaziDugme } from '@arayuz/ui'
import { BOSLUK, useTema } from '@arayuz/tema'
import { sureYaz } from '@/cekirdek/bicim'
import { useDepo } from '@/cekirdek/depo'
import type { Hizmet } from '@/cekirdek/tur'

const SURELER = [10, 15, 20, 30, 45, 60, 75, 90, 120, 150, 180, 240]

export default function HizmetFormu() {
  const { renk } = useTema()
  const { veri, ayarKaydet } = useDepo()
  const liste = veri!.isletme.ayarlar.hizmetler
  const i = Number(useLocalSearchParams<{ i?: string }>().i ?? -1)
  const eski = liste[i]
  const [ad, setAd] = useState(eski?.ad || '')
  const [sure, setSure] = useState(eski?.sure || veri!.isletme.ayarlar.varsayilanSure)
  const [ucret, setUcret] = useState(eski?.ucret != null ? String(eski.ucret) : '')
  const [bekle, setBekle] = useState(false)

  async function yaz(yeni: Hizmet[]) {
    setBekle(true)
    try { await ayarKaydet({ hizmetler: yeni }); router.back() } catch (e) { Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : '') } finally { setBekle(false) }
  }
  function kaydet() {
    const h: Hizmet = { ad: ad.trim(), sure, ucret: ucret.trim() ? Number(ucret.replace(',', '.')) || 0 : null }
    if (!h.ad) return
    if (liste.some((x, j) => j !== i && x.ad.toLocaleLowerCase('tr') === h.ad.toLocaleLowerCase('tr'))) return Alert.alert('Bu hizmet zaten var')
    void yaz(eski ? liste.map((x, j) => (j === i ? h : x)) : [...liste, h])
  }
  const sil = () => Alert.alert(`${eski!.ad} silinsin mi?`, 'Eski randevulardaki hizmet adı değişmez.', [
    { text: 'Vazgeç', style: 'cancel' }, { text: 'Sil', style: 'destructive', onPress: () => { void yaz(liste.filter((_, j) => j !== i)) } }
  ])
  const sureler = SURELER.includes(sure) ? SURELER : [...SURELER, sure].sort((a, b) => a - b)

  return (
    <>
      <EkranAyari options={{
        title: eski ? 'Hizmeti Düzenle' : 'Yeni Hizmet',
        headerLeft: () => <YaziDugme etiket="Vazgeç" onPress={() => router.back()} />,
        headerRight: () => <YaziDugme etiket="Kaydet" kalin pasif={!ad.trim() || bekle} onPress={kaydet} />
      }} />
      <ScrollView style={{ flex: 1, backgroundColor: renk.zemin }} contentContainerStyle={{ padding: BOSLUK.l, gap: BOSLUK.l }} keyboardShouldPersistTaps="handled">
        <Alan etiket="Hizmet Adı" value={ad} onChangeText={setAd} placeholder="ör. Saç Kesimi" autoFocus={!eski} autoCapitalize="sentences" />
        <Grup girinti={false}>
          <SecimSatiri baslik="Süre" deger={sure} secenekler={sureler.map((d) => ({ deger: d, etiket: sureYaz(d) }))} degis={setSure} />
        </Grup>
        <Alan etiket="Ücret (₺)" value={ucret} onChangeText={(v) => setUcret(v.replace(/[^\d.,]/g, ''))} keyboardType="decimal-pad" placeholder="Boş bırakılabilir" />
        {eski ? <Dugme etiket="Hizmeti Sil" tur="tehlike" onPress={sil} /> : null}
      </ScrollView>
    </>
  )
}
