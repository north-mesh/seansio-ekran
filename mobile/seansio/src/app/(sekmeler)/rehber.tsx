// REHBER: müşteriler; arama, son randevu ve toplam ödeme. Randevu eklenince kişi kendiliğinden buraya düşer.
import { useTema as useSekmeTemasi } from '@arayuz/tema'
import { SekmeEkrani } from '@arayuz/sekme'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { Alan, Avatar, Bos, Dugme, Ekran, Grup, Kart, Satir, YuvarlakDugme } from '@arayuz/ui'
import { para, telYaz } from '@/cekirdek/bicim'
import { useDepo } from '@/cekirdek/depo'

function Rehber() {
  const { veri } = useDepo()
  const [ara, setAra] = useState('')
  const liste = useMemo(() => {
    const q = ara.trim().toLocaleLowerCase('tr')
    const odeme = new Map<string, number>()
    for (const h of veri!.hareketler) if (h.tur === 'gelir' && h.kisiId) odeme.set(h.kisiId, (odeme.get(h.kisiId) || 0) + h.tutar)
    return veri!.kisiler
      .filter((k) => !q || k.ad.toLocaleLowerCase('tr').includes(q) || k.tel.replace(/\D/g, '').includes(q.replace(/\D/g, '') || '#'))
      .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
      .map((k) => ({ k, odeme: odeme.get(k.id) || 0 }))
  }, [veri, ara])

  return (
    <Ekran baslik="Rehber" alt={`${veri!.kisiler.length} kişi`} sag={<YuvarlakDugme sf="person.badge.plus" md="person_add" etiket="Yeni kişi" onPress={() => router.push('/kisi-form')} />}>
      <Alan value={ara} onChangeText={setAra} placeholder="Ad ya da telefon ara" clearButtonMode="while-editing" autoCorrect={false} />
      {liste.length ? (
        <Grup>
          {liste.map(({ k, odeme }) => (
            <Satir key={k.id} baslik={k.ad} alt={k.tel ? telYaz(k.tel) : 'Telefon yok'} deger={odeme ? para(odeme) : undefined}
              sol={<Avatar ad={k.ad} boyut={38} />} onPress={() => router.push({ pathname: '/kisi', params: { id: k.id } })} />
          ))}
        </Grup>
      ) : (
        <Kart><Bos sf="person.2" md="group" baslik={ara ? 'Sonuç yok' : 'Rehber boş'} metin={ara ? 'Aramayı değiştirin.' : 'Randevu ekledikçe müşterileriniz burada birikir.'}
          eylem={ara ? undefined : <Dugme etiket="Kişi Ekle" tur="ikincil" sf="plus" md="add" onPress={() => router.push('/kisi-form')} />} /></Kart>
      )}
      <View />
    </Ekran>
  )
}

/** Kök sekme: sağa/sola kaydırınca komşu sekmeye geçilir, sekme değişince içerik kayarak gelir. */
export default function RehberSekmesi() {
  const { renk } = useSekmeTemasi()
  return <SekmeEkrani sekme="rehber" zemin={renk.zemin}><Rehber /></SekmeEkrani>
}
