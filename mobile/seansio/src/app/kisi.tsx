// KİŞİ KARTI: iletişim, toplam ödeme, randevu geçmişi; yeni randevu, düzenle, sil.
import { router, useLocalSearchParams } from 'expo-router'
import { Alert, Linking, ScrollView, View } from 'react-native'
import { EkranAyari } from '@arayuz/baslik'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { RandevuSatiri } from '@/bilesen/RandevuSatiri'
import { Avatar, Bos, Dugme, Grup, Kart, Metin, YaziDugme } from '@arayuz/ui'
import { para, telRakam, telYaz } from '@/cekirdek/bicim'
import { useDepo } from '@/cekirdek/depo'
import { BOSLUK, useTema } from '@arayuz/tema'

export default function KisiKarti() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { renk } = useTema()
  const { veri, sil } = useDepo()
  const ic = useSafeAreaInsets()
  const k = veri!.kisiler.find((x) => x.id === id)
  if (!k) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: renk.zemin }}><Bos sf="person.crop.circle.badge.questionmark" md="person_off" baslik="Kişi bulunamadı" metin="Bu kişi silinmiş olabilir." /></View>
  const randevular = veri!.randevular.filter((r) => r.kisiId === k.id).sort((a, b) => b.tarih.localeCompare(a.tarih) || b.saat.localeCompare(a.saat))
  const odeme = veri!.hareketler.filter((h) => h.tur === 'gelir' && h.kisiId === k.id).reduce((t, h) => t + h.tutar, 0)
  const tel = telRakam(k.tel)

  function silOnay() {
    Alert.alert(`${k!.ad} silinsin mi?`, 'Geçmiş randevular ve gelir kayıtları kalır.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: async () => { try { await sil('kisi', k!.id); router.back() } catch (e) { Alert.alert('Silinemedi', e instanceof Error ? e.message : '') } } }
    ])
  }

  return (
    <View style={{ flex: 1, backgroundColor: renk.zemin }}>
      <EkranAyari options={{ title: '', headerRight: () => <YaziDugme etiket="Düzenle" kalin onPress={() => router.push({ pathname: '/kisi-form', params: { id: k.id } })} /> }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: BOSLUK.l, gap: BOSLUK.l, paddingBottom: ic.bottom + BOSLUK.xxl }}>
        <View style={{ alignItems: 'center', gap: BOSLUK.s, paddingVertical: BOSLUK.l }}>
          <Avatar ad={k.ad} boyut={76} />
          <Metin tur="buyuk">{k.ad}</Metin>
          {k.tel ? <Metin tur="ikincil">{telYaz(k.tel)}</Metin> : null}
        </View>
        {tel ? (
          <View style={{ flexDirection: 'row', gap: BOSLUK.m }}>
            <Dugme etiket="Ara" tur="ikincil" sf="phone.fill" md="call" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:+${tel}`)} />
            <Dugme etiket="WhatsApp" tur="ikincil" sf="message.fill" md="chat" style={{ flex: 1 }} onPress={() => Linking.openURL(`https://wa.me/${tel}`)} />
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: BOSLUK.m }}>
          <Kart style={{ flex: 1, gap: 2, padding: BOSLUK.m }}><Metin tur="kucuk">Randevu</Metin><Metin tur="baslik">{randevular.filter((r) => r.durum !== 'iptal').length}</Metin></Kart>
          <Kart style={{ flex: 1, gap: 2, padding: BOSLUK.m }}><Metin tur="kucuk">Toplam Ödeme</Metin><Metin tur="baslik" renk={renk.basari}>{para(odeme)}</Metin></Kart>
        </View>
        {k.not ? <Grup baslik="Not"><View style={{ padding: BOSLUK.l }}><Metin>{k.not}</Metin></View></Grup> : null}
        <Dugme etiket="Randevu Ekle" sf="plus" md="add" onPress={() => router.push({ pathname: '/randevu-form', params: { kisiId: k.id } })} />
        {randevular.length ? <Grup baslik="Geçmiş">{randevular.map((r) => <RandevuSatiri key={r.id} r={r} />)}</Grup> : null}
        <Dugme etiket="Kişiyi Sil" tur="sade" onPress={silOnay} />
      </ScrollView>
    </View>
  )
}
