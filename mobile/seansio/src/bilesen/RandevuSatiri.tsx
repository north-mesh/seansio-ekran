// Randevu satırı: solda saat sütunu ve süre çizgisi, ortada kişi ve hizmet, sağda ücret ve durum.
import { router } from 'expo-router'
import { View } from 'react-native'
import { bitisSaati, para } from '@/cekirdek/bicim'
import { BOSLUK, useTema } from '@arayuz/tema'
import type { Randevu } from '@/cekirdek/tur'
import { Basili, Metin, Rozet } from '@arayuz/ui'

export function RandevuSatiri({ r, simdi }: { r: Randevu, simdi?: boolean }) {
  const { renk } = useTema()
  const cizgi = r.durum === 'iptal' ? renk.metin3 : r.durum === 'tamam' ? renk.basari : renk.vurgu
  return (
    <Basili onPress={() => router.push({ pathname: '/randevu', params: { id: r.id } })} olcek={0.98}
      style={{ flexDirection: 'row', alignItems: 'center', gap: BOSLUK.m, paddingVertical: BOSLUK.m, paddingHorizontal: BOSLUK.l, backgroundColor: simdi ? renk.vurguYumusak : 'transparent' }}>
      <View style={{ width: 50 }}>
        <Metin tur="baslik" style={{ fontVariant: ['tabular-nums'] }}>{r.saat}</Metin>
        <Metin tur="kucuk" renk={renk.metin3} style={{ fontVariant: ['tabular-nums'] }}>{bitisSaati(r.saat, r.sure)}</Metin>
      </View>
      <View style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: cizgi }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Metin numberOfLines={1} style={r.durum === 'iptal' ? { textDecorationLine: 'line-through', color: renk.metin3 } : undefined}>{r.ad}</Metin>
        <Metin tur="kucuk" numberOfLines={1}>{r.hizmet || 'Hizmet seçilmedi'}</Metin>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        {r.ucret ? <Metin tur="ikincil" renk={renk.metin} style={{ fontVariant: ['tabular-nums'] }}>{para(r.ucret)}</Metin> : null}
        {r.durum === 'tamam' ? <Rozet metin="Tamam" ton="basari" /> : r.durum === 'iptal' ? <Rozet metin="İptal" ton="notr" /> : null}
      </View>
    </Basili>
  )
}
