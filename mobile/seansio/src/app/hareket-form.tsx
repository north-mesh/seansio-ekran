// GELİR / GİDER: yerel başlıklı sistem sayfası. Üstte renkli tutar kartı, altında tür, kategori, tarih ve açıklama grupları.
import { router, useLocalSearchParams } from 'expo-router'
import { EkranAyari } from '@arayuz/baslik'
import { useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native'
import { Cip, Dugme, Grup, Kart, Metin, Segment, SecimSatiri, Simge, YaziDugme } from '@arayuz/ui'
import { gunEkle, ist, tarihUzun } from '@/cekirdek/bicim'
import { useDepo } from '@/cekirdek/depo'
import { BOSLUK, YAZI, useTema } from '@arayuz/tema'

export default function HareketForm() {
  const p = useLocalSearchParams<{ tur?: 'gelir' | 'gider', id?: string }>()
  const { renk } = useTema()
  const { veri, kaydet, sil } = useDepo()
  const h = p.id ? veri!.hareketler.find((x) => x.id === p.id) : undefined
  const a = veri!.isletme.ayarlar
  const bugun = ist().tarih
  const [tur, setTur] = useState<'gelir' | 'gider'>(h?.tur || p.tur || 'gelir')
  const [tutar, setTutar] = useState(h ? String(h.tutar) : '')
  const [kategori, setKategori] = useState(h?.kategori || '')
  const [aciklama, setAciklama] = useState(h?.aciklama || '')
  const [tarih, setTarih] = useState(h?.tarih || bugun)
  const [bekle, setBekle] = useState(false)
  const kategoriler = tur === 'gelir' ? [...a.hizmetler.map((x) => x.ad), 'Diğer'] : a.giderTurleri
  const gelir = tur === 'gelir'
  const renkTur = gelir ? renk.basari : renk.tehlike
  const zeminTur = gelir ? renk.basariYumusak : renk.tehlikeYumusak
  const gecerli = Number(tutar.replace(',', '.')) > 0
  // Son 30 gün sistemin kendi menüsünden seçilir.
  const gunler = Array.from({ length: 30 }, (_, i) => gunEkle(bugun, -i))
  if (!gunler.includes(tarih)) gunler.push(tarih)

  async function gonder() {
    setBekle(true)
    try { await kaydet('hareket', { id: h?.id, tur, tutar, kategori, aciklama, tarih, kisiId: h?.kisiId }); router.back() }
    catch (e) { Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : '') } finally { setBekle(false) }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: renk.zemin }}>
      <EkranAyari options={{
        title: h ? 'Hareketi Düzenle' : gelir ? 'Gelir Ekle' : 'Gider Ekle',
        headerLeft: () => <YaziDugme etiket="Vazgeç" onPress={() => router.back()} />,
        headerRight: () => <YaziDugme etiket="Kaydet" kalin pasif={!gecerli || bekle} onPress={gonder} />
      }} />
      <ScrollView contentContainerStyle={{ padding: BOSLUK.l, gap: BOSLUK.l, paddingBottom: BOSLUK.xxxl }} keyboardShouldPersistTaps="handled">
        {!h?.randevuId ? <Segment secenekler={[{ deger: 'gelir', etiket: 'Gelir' }, { deger: 'gider', etiket: 'Gider' }]} deger={tur} degis={(v) => { setTur(v); setKategori('') }} /> : null}
        <Kart style={{ alignItems: 'center', gap: BOSLUK.s, paddingVertical: BOSLUK.xl }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: zeminTur, alignItems: 'center', justifyContent: 'center' }}>
            <Simge sf={gelir ? 'arrow.down.left' : 'arrow.up.right'} md={gelir ? 'south_west' : 'north_east'} boyut={20} renk={renkTur} agirlik="semibold" />
          </View>
          <Metin tur="etiket" style={{ textAlign: 'center' }}>{gelir ? 'Gelir Tutarı' : 'Gider Tutarı'}</Metin>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' }}>
            <TextInput value={tutar} onChangeText={(v) => setTutar(v.replace(/[^\d.,]/g, ''))} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={renk.metin3} autoFocus={!h}
              style={{ fontFamily: YAZI.tam, fontSize: 44, color: renkTur, minWidth: 48, maxWidth: '80%', textAlign: 'center', fontVariant: ['tabular-nums'], padding: 0 }} />
            <Metin style={{ fontFamily: YAZI.kalin, fontSize: 30, color: renkTur, marginLeft: 4 }}>₺</Metin>
          </View>
          {h?.randevuId ? <Metin tur="kucuk" style={{ textAlign: 'center' }}>Bu gelir bir randevudan geldi; randevu değişince güncellenir.</Metin> : null}
        </Kart>
        <Grup baslik="Kategori" girinti={false}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: BOSLUK.s, padding: BOSLUK.m }}>
            {kategoriler.map((k) => <Cip key={k} etiket={k} secili={kategori === k} onPress={() => setKategori(kategori === k ? '' : k)} />)}
          </View>
        </Grup>
        <Grup baslik="Ayrıntı" girinti={false}>
          <SecimSatiri sf="calendar" md="event" simgeRenk="#e5484d" baslik="Tarih" deger={tarih}
            secenekler={gunler.map((t) => ({ deger: t, etiket: t === bugun ? 'Bugün' : t === gunEkle(bugun, -1) ? 'Dün' : tarihUzun(t) }))} degis={setTarih} />
          <TextInput value={aciklama} onChangeText={setAciklama} placeholder="Açıklama (isteğe bağlı)" placeholderTextColor={renk.metin3} multiline
            style={{ minHeight: 52, paddingHorizontal: BOSLUK.l, paddingVertical: BOSLUK.m, fontFamily: YAZI.normal, fontSize: 17, color: renk.metin }} />
        </Grup>
        {h ? <Dugme etiket="Hareketi Sil" tur="tehlike" onPress={() => Alert.alert('Silinsin mi?', undefined, [
          { text: 'Vazgeç', style: 'cancel' }, { text: 'Sil', style: 'destructive', onPress: async () => { await sil('hareket', h.id).catch(() => {}); router.back() } }
        ])} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
