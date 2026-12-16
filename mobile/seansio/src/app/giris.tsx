// GİRİŞ: e-posta + şifre ile giriş, kayıt ol (işletme kendi hesabını açar), şifremi unuttum (e-postaya 6 haneli kod).
// Eski işletme kodlarıyla giriş de çalışır (e-posta alanına kod yazılabilir).
import { useEffect, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { Alan, Dugme, Metin, Segment, YaziDugme, type AlanRef } from '@arayuz/ui'
import { api } from '@/cekirdek/api'
import { useDepo } from '@/cekirdek/depo'
import { EKRAN } from '@/cekirdek/ekranKipi'
import { BOSLUK, KOSE, YAZI, useTema } from '@arayuz/tema'

type Kip = 'giris' | 'kayit' | 'unuttum' | 'sifirla'

export default function Giris() {
  const { renk } = useTema()
  const { giris } = useDepo()
  // Mağaza görüntüsü derlemesinde (EKRAN dolu) örnek işletmeye kendiliğinden girer.
  useEffect(() => {
    if (!EKRAN.kod) return
    let iptal = false
    ;(async () => {
      for (let n = 1; n <= 5 && !iptal; n++) {
        await new Promise((r) => setTimeout(r, 2500))
        try { await giris('giris', { kod: EKRAN.kod, sifre: EKRAN.sifre }); return } catch (e) { setHata(`Ekran kipi giriş ${n}: ${e instanceof Error ? e.message : String(e)}`) }
      }
    })()
    return () => { iptal = true }
  }, [giris])
  const ic = useSafeAreaInsets()
  const [kip, setKip] = useState<Kip>('giris')
  const [ad, setAd] = useState('')
  const [eposta, setEposta] = useState('')
  const [sifre, setSifre] = useState('')
  const [kod, setKod] = useState('')
  const [hata, setHata] = useState('')
  const [bilgi, setBilgi] = useState('')
  const [bekle, setBekle] = useState(false)
  const [olcu, setOlcu] = useState({ w: 0, h: 0 })
  const sifreAlani = useRef<AlanRef>(null)
  const epostaAlani = useRef<AlanRef>(null)

  const e = eposta.trim()
  const hazir = kip === 'giris' ? !!e && !!sifre
    : kip === 'kayit' ? !!ad.trim() && !!e && sifre.length >= 6
    : kip === 'unuttum' ? e.includes('@')
    : kod.trim().length === 6 && sifre.length >= 6

  function gec(k: Kip) { setKip(k); setHata(''); setBilgi(''); setSifre(''); setKod('') }

  async function gonder() {
    if (!hazir || bekle) return
    setBekle(true); setHata(''); setBilgi('')
    try {
      if (kip === 'giris') await giris('giris', { kod: e, sifre })
      else if (kip === 'kayit') await giris('kayit-ol', { ad: ad.trim(), eposta: e, sifre })
      else if (kip === 'unuttum') {
        await api('sifre-unuttum', { method: 'POST', body: { eposta: e } })
        setKip('sifirla'); setBilgi(`${e} adresine 6 haneli bir kod gönderdik. Gelen kutunuzu ve gereksiz klasörünü kontrol edin.`)
      } else await giris('sifre-sifirla', { eposta: e, kod: kod.trim(), sifre })
    } catch (x) { setHata(x instanceof Error ? x.message : 'İşlem yapılamadı.') } finally { setBekle(false) }
  }

  const baslik = kip === 'kayit' ? 'Hesap oluşturun' : kip === 'unuttum' ? 'Şifrenizi sıfırlayın' : kip === 'sifirla' ? 'Yeni şifre belirleyin' : 'Tekrar hoş geldiniz'
  const aciklama = kip === 'kayit' ? 'İşletmeniz için ücretsiz hesap açın; hizmetlerinizi ve çalışma saatlerinizi sonra ekleyin.'
    : kip === 'unuttum' ? 'Hesabınızın e-posta adresini yazın, size bir sıfırlama kodu gönderelim.'
    : kip === 'sifirla' ? 'E-postanıza gelen kodu ve yeni şifrenizi yazın.'
    : 'Randevularınız, müşterileriniz ve kasanız tek yerde.'
  const dugme = kip === 'kayit' ? 'Hesap Oluştur' : kip === 'unuttum' ? 'Kod Gönder' : kip === 'sifirla' ? 'Şifreyi Değiştir' : 'Giriş Yap'

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: renk.zemin }}>
      <ScrollView keyboardShouldPersistTaps="handled" bounces={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; if (w !== olcu.w || h !== olcu.h) setOlcu({ w, h }) }}
          style={{ paddingTop: ic.top + BOSLUK.xxl, paddingBottom: 56, paddingHorizontal: BOSLUK.xxl, overflow: 'hidden', backgroundColor: '#5b35e8' }}>
          {/* Zemin ölçülen boyutla çizilir; yüzde ölçü iOS'ta ilk boyda kalıp alanın bir kısmını boş bırakıyordu. */}
          {olcu.w ? <Svg style={{ position: 'absolute', top: 0, left: 0 }} width={olcu.w} height={olcu.h}>
            <Defs>
              <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#8b6cff" /><Stop offset="1" stopColor="#4a22e0" /></LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={olcu.w} height={olcu.h} fill="url(#g)" />
            <Circle cx={olcu.w * 0.92} cy={olcu.h * 0.08} r={140} fill="#ffffff" opacity={0.07} />
            <Circle cx={olcu.w * 0.02} cy={olcu.h} r={110} fill="#ffffff" opacity={0.05} />
          </Svg> : null}
          <View style={{ width: 52, height: 52, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
              <Rect x="3" y="4.5" width="18" height="16" rx="4" stroke="#fff" strokeWidth={1.8} />
              <Path d="M3 9.5h18M8 2.8v3.4M16 2.8v3.4" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" />
              <Path d="M8.6 14.6l2.3 2.2 4.6-4.6" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </View>
          <Metin style={{ fontFamily: YAZI.tam, fontSize: 15, color: 'rgba(255,255,255,0.85)', marginTop: BOSLUK.l, letterSpacing: 0.3 }}>Seansio</Metin>
          <Animated.View key={kip} entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} style={{ gap: 6, marginTop: 6 }}>
            <Metin style={{ fontFamily: YAZI.tam, fontSize: 28, lineHeight: 34, color: '#fff', letterSpacing: -0.4 }}>{baslik}</Metin>
            <Metin style={{ fontFamily: YAZI.normal, fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.78)' }}>{aciklama}</Metin>
          </Animated.View>
        </View>
        <View style={{ flex: 1, marginTop: -28, backgroundColor: renk.zemin, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: BOSLUK.xl, paddingTop: BOSLUK.xl, paddingBottom: ic.bottom + BOSLUK.xl, gap: BOSLUK.xl }}>
        {kip === 'giris' || kip === 'kayit' ? (
          <Segment secenekler={[{ deger: 'giris', etiket: 'Giriş Yap' }, { deger: 'kayit', etiket: 'Kayıt Ol' }]} deger={kip} degis={(v) => gec(v)} />
        ) : null}

        <View style={{ gap: BOSLUK.m }}>
          {kip === 'kayit' ? (
            <Alan etiket="İşletme Adı" value={ad} onChangeText={setAd} placeholder="Örn. Işıl Güzellik Salonu" autoCapitalize="words"
              returnKeyType="next" onSubmitEditing={() => epostaAlani.current?.focus()} textContentType="organizationName" />
          ) : null}
          {kip !== 'sifirla' ? (
            <Alan ref={epostaAlani} etiket="E-posta" value={eposta} onChangeText={setEposta} autoCapitalize="none" autoCorrect={false}
              keyboardType="email-address" placeholder="ornek@isletme.com" textContentType={kip === 'kayit' ? 'emailAddress' : 'username'}
              returnKeyType={kip === 'unuttum' ? 'go' : 'next'} onSubmitEditing={() => kip === 'unuttum' ? gonder() : sifreAlani.current?.focus()} />
          ) : (
            <Alan etiket="Doğrulama Kodu" value={kod} onChangeText={(v) => setKod(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad"
              placeholder="123456" textContentType="oneTimeCode" returnKeyType="next" onSubmitEditing={() => sifreAlani.current?.focus()} />
          )}
          {kip !== 'unuttum' ? (
            <Alan ref={sifreAlani} etiket={kip === 'sifirla' ? 'Yeni Şifre' : 'Şifre'} value={sifre} onChangeText={setSifre} secureTextEntry
              placeholder={kip === 'giris' ? '••••••' : 'En az 6 karakter'} returnKeyType="go" onSubmitEditing={gonder}
              textContentType={kip === 'giris' ? 'password' : 'newPassword'} />
          ) : null}
          {kip === 'giris' ? (
            <View style={{ alignItems: 'flex-end' }}><YaziDugme etiket="Şifremi unuttum" onPress={() => gec('unuttum')} /></View>
          ) : null}
          {bilgi ? (
            <View style={{ backgroundColor: renk.vurguYumusak, borderRadius: KOSE.m, padding: BOSLUK.m }}>
              <Metin tur="ikincil" renk={renk.vurgu} style={{ textAlign: 'center' }}>{bilgi}</Metin>
            </View>
          ) : null}
          {hata ? (
            <View style={{ backgroundColor: renk.tehlikeYumusak, borderRadius: KOSE.m, padding: BOSLUK.m }}>
              <Metin tur="ikincil" renk={renk.tehlike} style={{ textAlign: 'center' }}>{hata}</Metin>
            </View>
          ) : null}
          <Dugme etiket={dugme} onPress={gonder} yukleniyor={bekle} pasif={!hazir} style={{ marginTop: BOSLUK.s }} />
          {kip === 'unuttum' || kip === 'sifirla' ? (
            <View style={{ alignItems: 'center', gap: BOSLUK.m, marginTop: BOSLUK.s }}>
              {kip === 'sifirla' ? <YaziDugme etiket="Kodu yeniden gönder" onPress={() => gec('unuttum')} /> : null}
              <YaziDugme etiket="Girişe dön" onPress={() => gec('giris')} />
            </View>
          ) : null}
        </View>
        {kip === 'kayit' ? (
          <Metin tur="kucuk" renk={renk.metin3} style={{ textAlign: 'center' }}>Hesap oluşturarak hizmet koşullarını kabul etmiş olursunuz.</Metin>
        ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
