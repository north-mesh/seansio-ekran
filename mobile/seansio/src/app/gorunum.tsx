// GÖRÜNÜM: tema kipi (bu cihaz) ve işletmenin vurgu rengi (sunucuda; bütün telefonlarda aynı). İçerik ortak arayüzden.
import { Alert, ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GorunumIcerigi } from '@arayuz/gorunum'
import { BOSLUK, useTema } from '@arayuz/tema'
import { useDepo } from '@/cekirdek/depo'

const RENKLER = ['#6d4aff', '#2563eb', '#0ea5a4', '#16a34a', '#e11d74', '#db2777', '#f97316', '#111827']

export default function Gorunum() {
  const { renk } = useTema()
  const ic = useSafeAreaInsets()
  const { veri, ayarKaydet } = useDepo()
  return (
    <ScrollView style={{ flex: 1, backgroundColor: renk.zemin }} contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: BOSLUK.l, gap: BOSLUK.xl, paddingBottom: ic.bottom + BOSLUK.xxxl }}>
      <GorunumIcerigi renkler={RENKLER} secili={veri!.isletme.ayarlar.renk} varsayilan="#6d4aff"
        aciklama="Düğmeler, takvim ve grafikler bu renkte görünür. Renk işletmenize kaydedilir; giriş yapan bütün telefonlarda aynıdır."
        renkSec={(r) => { ayarKaydet({ renk: r }).catch((e) => Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : '')) }} />
    </ScrollView>
  )
}
