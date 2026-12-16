// RANDEVU AYRINTISI: kişi, hizmet, saat, ücret; tamamla / iptal / geri al, ara ve WhatsApp, düzenle, sil.
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, Linking, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Avatar, Dugme, Grup, Kart, Metin, ModalBasligi, Rozet, Satir, YaziDugme } from '@arayuz/ui'
import { DURUM_ADI, bitisSaati, para, sureYaz, tarihUzun, telRakam, telYaz } from '@/cekirdek/bicim'
import { useDepo } from '@/cekirdek/depo'
import { BOSLUK } from '@arayuz/tema'
import type { Durum } from '@/cekirdek/tur'

export default function RandevuAyrinti() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { veri, kaydet, sil } = useDepo()
  const ic = useSafeAreaInsets()
  const [bekle, setBekle] = useState('')
  const r = veri!.randevular.find((x) => x.id === id)
  if (!r) return <View style={{ flex: 1 }}><ModalBasligi baslik="Randevu" sol={<YaziDugme etiket="Kapat" onPress={() => router.back()} />} /></View>

  async function durum(d: Durum) {
    setBekle(d)
    try { await kaydet('randevu', { ...r, durum: d }) } catch (e) { Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : '') } finally { setBekle('') }
  }
  function silOnay() {
    Alert.alert('Randevu silinsin mi?', r!.hareketId ? 'Bağlı gelir kaydı da silinir.' : undefined, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: async () => { await sil('randevu', r!.id).catch(() => {}); router.back() } }
    ])
  }
  const tel = telRakam(r.tel)

  return (
    <View style={{ flex: 1 }}>
      <ModalBasligi baslik="Randevu" sol={<YaziDugme etiket="Kapat" onPress={() => router.back()} />}
        sag={<YaziDugme etiket="Düzenle" kalin onPress={() => router.push({ pathname: '/randevu-form', params: { id: r.id } })} />} />
      <ScrollView contentContainerStyle={{ padding: BOSLUK.l, gap: BOSLUK.l, paddingBottom: ic.bottom + BOSLUK.xxl }}>
        <Kart style={{ alignItems: 'center', gap: BOSLUK.s, paddingVertical: BOSLUK.xxl }}>
          <Avatar ad={r.ad} boyut={64} />
          <Metin tur="buyuk">{r.ad}</Metin>
          <Metin tur="ikincil">{tarihUzun(r.tarih)} · {r.saat}–{bitisSaati(r.saat, r.sure)}</Metin>
          <Rozet metin={DURUM_ADI[r.durum]} ton={r.durum === 'tamam' ? 'basari' : r.durum === 'iptal' ? 'notr' : 'vurgu'} />
        </Kart>
        {tel ? (
          <View style={{ flexDirection: 'row', gap: BOSLUK.m }}>
            <Dugme etiket="Ara" tur="ikincil" sf="phone.fill" md="call" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:+${tel}`)} />
            <Dugme etiket="WhatsApp" tur="ikincil" sf="message.fill" md="chat" style={{ flex: 1 }} onPress={() => Linking.openURL(`https://wa.me/${tel}`)} />
          </View>
        ) : null}
        <Grup>
          <Satir baslik="Hizmet" deger={r.hizmet || '—'} />
          <Satir baslik="Süre" deger={sureYaz(r.sure)} />
          <Satir baslik="Ücret" deger={r.ucret ? para(r.ucret) : '—'} />
          {r.tel ? <Satir baslik="Telefon" deger={telYaz(r.tel)} /> : null}
          <Satir baslik="Müşteri Kartı" onPress={() => router.push({ pathname: '/kisi', params: { id: r.kisiId } })} />
        </Grup>
        {r.not ? <Grup baslik="Not"><View style={{ padding: BOSLUK.l }}><Metin>{r.not}</Metin></View></Grup> : null}
        {r.durum === 'bekliyor' ? (
          <View style={{ gap: BOSLUK.m }}>
            <Dugme etiket={r.ucret ? `Tamamlandı · ${para(r.ucret)} gelir` : 'Tamamlandı'} sf="checkmark" md="check" yukleniyor={bekle === 'tamam'} onPress={() => durum('tamam')} />
            <Dugme etiket="İptal Et" tur="tehlike" yukleniyor={bekle === 'iptal'} onPress={() => durum('iptal')} />
          </View>
        ) : <Dugme etiket="Beklemeye Al" tur="ikincil" yukleniyor={bekle === 'bekliyor'} onPress={() => durum('bekliyor')} />}
        <Dugme etiket="Randevuyu Sil" tur="sade" onPress={silOnay} />
      </ScrollView>
    </View>
  )
}
