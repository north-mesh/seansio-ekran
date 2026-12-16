// HİZMETLER: işletme kendi hizmetlerini ekler, düzenler, siler, sıralar. Sabit liste yok; randevu formu bu listeden seçtirir.
// Ekleme/düzenleme sistemin kendi alt sayfasında açılır (hizmet-form, formSheet); sayfa yerel başlıklı itme ekranıdır.
import { router } from 'expo-router'
import { EkranAyari } from '@arayuz/baslik'
import { Alert, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Basili, Bos, Dugme, Grup, Kart, Satir, Simge, YaziDugme } from '@arayuz/ui'
import { BOSLUK, useTema } from '@arayuz/tema'
import { para, sureYaz } from '@/cekirdek/bicim'
import { useDepo } from '@/cekirdek/depo'

export default function Hizmetler() {
  const { renk } = useTema()
  const ic = useSafeAreaInsets()
  const { veri, ayarKaydet } = useDepo()
  const liste = veri!.isletme.ayarlar.hizmetler
  const ac = (i = -1) => router.push({ pathname: '/hizmet-form', params: { i: String(i) } })
  const tasi = (i: number, y: number) => {
    const l = [...liste]; const [x] = l.splice(i, 1); l.splice(i + y, 0, x!)
    ayarKaydet({ hizmetler: l }).catch((e) => Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : ''))
  }
  return (
    <>
      <EkranAyari options={{ headerRight: () => <YaziDugme etiket="Ekle" kalin onPress={() => ac()} /> }} />
      <ScrollView style={{ flex: 1, backgroundColor: renk.zemin }} contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: BOSLUK.l, gap: BOSLUK.l, paddingBottom: ic.bottom + BOSLUK.xxxl }}>
        {liste.length ? (
          <Grup girinti={false} alt="Randevu eklerken bu sırayla görünür. Sırayı oklarla değiştirin, düzenlemek için dokunun.">
            {liste.map((h, i) => (
              <Satir key={h.ad} baslik={h.ad} alt={[sureYaz(h.sure), h.ucret != null ? para(h.ucret) : 'Ücret yok'].join(' · ')} ok={false} onPress={() => ac(i)}
                sag={
                  <View style={{ flexDirection: 'row', gap: BOSLUK.xs }}>
                    <Basili titres onPress={() => tasi(i, -1)} disabled={i === 0} style={{ padding: 6, opacity: i === 0 ? 0.3 : 1 }}><Simge sf="chevron.up" md="keyboard_arrow_up" boyut={15} renk={renk.metin2} /></Basili>
                    <Basili titres onPress={() => tasi(i, 1)} disabled={i === liste.length - 1} style={{ padding: 6, opacity: i === liste.length - 1 ? 0.3 : 1 }}><Simge sf="chevron.down" md="keyboard_arrow_down" boyut={15} renk={renk.metin2} /></Basili>
                  </View>
                } />
            ))}
          </Grup>
        ) : (
          <Kart><Bos sf="list.bullet.rectangle" md="list_alt" baslik="Henüz hizmet yok" metin="Sunduğunuz hizmetleri süre ve ücretiyle ekleyin; randevu eklerken tek dokunuşla seçilir."
            eylem={<Dugme etiket="İlk Hizmeti Ekle" sf="plus" md="add" onPress={() => ac()} />} /></Kart>
        )}
      </ScrollView>
    </>
  )
}
