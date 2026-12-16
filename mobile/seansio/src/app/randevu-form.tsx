// RANDEVU FORMU: kişi (rehberden seç ya da yaz), hizmet (işletmenin kendi listesi), tarih, saat, süre, ücret, not.
import DateTimePicker from '@react-native-community/datetimepicker'
import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Alan, Cip, Grup, Metin, ModalBasligi, Satir, SecimSatiri, YaziDugme } from '@arayuz/ui'
import { ist, sureYaz, tarihUzun } from '@/cekirdek/bicim'
import { useDepo } from '@/cekirdek/depo'
import { BOSLUK, useTema } from '@arayuz/tema'

const tarihNesne = (t: string, s: string) => new Date(`${t}T${s}:00+03:00`)
function nesnedenTarih(d: Date) { const x = ist(d.getTime()); return x }

export default function RandevuForm() {
  const p = useLocalSearchParams<{ id?: string, tarih?: string, kisiId?: string }>()
  const { renk } = useTema()
  const { veri, kaydet } = useDepo()
  const ic = useSafeAreaInsets()
  const a = veri!.isletme.ayarlar
  const eski = p.id ? veri!.randevular.find((x) => x.id === p.id) : undefined
  const kisi0 = p.kisiId ? veri!.kisiler.find((k) => k.id === p.kisiId) : undefined
  const simdi = ist()
  const [f, setF] = useState({
    ad: eski?.ad || kisi0?.ad || '', tel: eski?.tel || kisi0?.tel || '', kisiId: eski?.kisiId || kisi0?.id || '',
    tarih: eski?.tarih || p.tarih || simdi.tarih, saat: eski?.saat || (p.tarih && p.tarih !== simdi.tarih ? a.acilis : `${String(Math.min(23, Number(simdi.saat.slice(0, 2)) + 1)).padStart(2, '0')}:00`),
    sure: eski?.sure || a.varsayilanSure, hizmet: eski?.hizmet || '', ucret: eski?.ucret != null ? String(eski.ucret) : '', not: eski?.not || ''
  })
  const [secici, setSecici] = useState<'' | 'tarih' | 'saat'>('')
  const [bekle, setBekle] = useState(false)
  const oneriler = useMemo(() => {
    const q = f.ad.trim().toLocaleLowerCase('tr')
    if (!q || f.kisiId) return []
    return veri!.kisiler.filter((k) => k.ad.toLocaleLowerCase('tr').includes(q)).slice(0, 4)
  }, [f.ad, f.kisiId, veri])
  const yaz = (p2: Partial<typeof f>) => setF((x) => ({ ...x, ...p2 }))

  async function kaydetVeKapat() {
    if (!f.ad.trim()) return
    setBekle(true)
    try {
      await kaydet('randevu', { ...(eski || {}), ...f, id: eski?.id, ucret: f.ucret.trim() === '' ? null : f.ucret, durum: eski?.durum || 'bekliyor' })
      router.back()
    } catch (e) { Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : '') } finally { setBekle(false) }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ModalBasligi baslik={eski ? 'Randevuyu Düzenle' : 'Yeni Randevu'} sol={<YaziDugme etiket="Vazgeç" onPress={() => router.back()} />}
        sag={<YaziDugme etiket="Kaydet" kalin pasif={!f.ad.trim() || bekle} onPress={kaydetVeKapat} />} />
      <ScrollView contentContainerStyle={{ padding: BOSLUK.l, gap: BOSLUK.l, paddingBottom: ic.bottom + BOSLUK.xxxl }} keyboardShouldPersistTaps="handled">
        <Alan etiket="Müşteri" value={f.ad} onChangeText={(v) => yaz({ ad: v, kisiId: '' })} placeholder="Ad Soyad" autoCapitalize="words" />
        {oneriler.length ? (
          <Grup>{oneriler.map((k) => <Satir key={k.id} baslik={k.ad} alt={k.tel} onPress={() => yaz({ ad: k.ad, tel: k.tel, kisiId: k.id })} />)}</Grup>
        ) : null}
        <Alan etiket="Telefon" value={f.tel} onChangeText={(v) => yaz({ tel: v })} placeholder="05xx xxx xx xx" keyboardType="phone-pad" />

        <Grup baslik="Zaman">
          <Satir baslik="Tarih" deger={tarihUzun(f.tarih)} onPress={() => setSecici(secici === 'tarih' ? '' : 'tarih')} />
          <Satir baslik="Saat" deger={f.saat} onPress={() => setSecici(secici === 'saat' ? '' : 'saat')} />
          <SecimSatiri baslik="Süre" deger={f.sure} degis={(d) => yaz({ sure: d })}
            secenekler={[...new Set([15, 30, 45, 60, 90, 120, 180, 240, f.sure])].sort((x, y) => x - y).map((d) => ({ deger: d, etiket: sureYaz(d) }))} />
        </Grup>
        {secici ? (
          <View style={{ backgroundColor: renk.yuzey, borderRadius: 20, overflow: 'hidden', alignItems: 'center' }}>
            <DateTimePicker
              value={tarihNesne(f.tarih, f.saat)}
              mode={secici === 'tarih' ? 'date' : 'time'}
              display={Platform.OS === 'ios' ? (secici === 'tarih' ? 'inline' : 'spinner') : 'default'}
              minuteInterval={5}
              locale="tr-TR"
              timeZoneName="Europe/Istanbul"
              accentColor={renk.vurgu}
              onChange={(e, d) => {
                if (Platform.OS === 'android') setSecici('')
                if (e.type === 'dismissed' || !d) return
                const x = nesnedenTarih(d)
                yaz(secici === 'tarih' ? { tarih: x.tarih } : { saat: x.saat })
              }}
            />
          </View>
        ) : null}

        <View style={{ gap: BOSLUK.s }}>
          <Metin tur="etiket" style={{ paddingHorizontal: BOSLUK.xs }}>Hizmet</Metin>
          {a.hizmetler.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: BOSLUK.s }}>
              {a.hizmetler.map((h) => (
                <Cip key={h.ad} etiket={h.ad} secili={f.hizmet === h.ad}
                  onPress={() => yaz(f.hizmet === h.ad ? { hizmet: '' } : { hizmet: h.ad, sure: h.sure, ...(h.ucret != null ? { ucret: String(h.ucret) } : {}) })} />
              ))}
            </View>
          ) : (
            <Pressable onPress={() => router.push('/hizmetler')}>
              <Metin tur="ikincil" renk={renk.vurgu} style={{ paddingHorizontal: BOSLUK.xs, textAlign: 'center' }}>Henüz hizmet eklemediniz. Hizmet eklemek için dokunun.</Metin>
            </Pressable>
          )}
        </View>
        <Alan etiket="Ücret (₺)" value={f.ucret} onChangeText={(v) => yaz({ ucret: v.replace(/[^\d.,]/g, '') })} placeholder="Boş bırakılabilir" keyboardType="decimal-pad" />
        <Alan etiket="Not" value={f.not} onChangeText={(v) => yaz({ not: v })} placeholder="İsteğe bağlı" multiline style={{ minHeight: 96 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
