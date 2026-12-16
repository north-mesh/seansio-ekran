// SEANSİO SUNUCUSU (15 Aralık 2026, patron: "canlıya bir klasör koy, mobil uygulamanın verileri orada olsun").
// Bağımsız küçük servis: Saas'a bağlı değil, paket kurmaz (yalnız Node). Canlıda /opt/wisual/uygulamalar/seansio, veri oradaki veri/,
// adres https://seansio.wisual.com.tr (Caddy → 127.0.0.1:3410). iOS ve Android aynı uçları kullanır.
//
// VERİ: her işletme veri/isletmeler/<kod>.json (bilgi + ayarlar + randevular + rehber + kasa), oturumlar veri/oturumlar.json.
// Yazmalar sıraya girer, geçici dosya + rename ile atomik. Yönetim: `node yonet.mjs` (işletme aç, şifre ver, kapat, aktar).
import { createServer } from 'node:http'
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { promises as fs, readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { connect } from 'node:http2'
import { createSign } from 'node:crypto'
import { connect as tlsBaglan } from 'node:tls'

const KOK = dirname(fileURLToPath(import.meta.url))
export const VERI = process.env.SEANSIO_VERI || join(KOK, 'veri')
const PORT = Number(process.env.PORT || 3410)

// ── Depo ──
const bellek = new Map()
let zincir = Promise.resolve()
export async function oku(ad, varsayilan) {
  if (bellek.has(ad)) return bellek.get(ad)
  let v
  try { v = JSON.parse(await fs.readFile(join(VERI, ad + '.json'), 'utf8')) } catch { v = varsayilan() }
  if (!bellek.has(ad)) bellek.set(ad, v)
  return bellek.get(ad)
}
export function yaz(ad, v) {
  bellek.set(ad, v)
  const metin = JSON.stringify(v)
  zincir = zincir.then(async () => {
    const yol = join(VERI, ad + '.json')
    await fs.mkdir(dirname(yol), { recursive: true })
    const gecici = `${yol}.${process.pid}.tmp`
    await fs.writeFile(gecici, metin)
    await fs.rename(gecici, yol)
  }).catch((e) => console.error('[veri]', ad, e))
  return zincir
}

// ── Yardımcılar ──
export const sifreOzetle = (d) => { const t = randomBytes(16).toString('hex'); return `${t}:${scryptSync(d, t, 32).toString('hex')}` }
function sifreDogru(d, h) {
  const [t, o] = String(h || '').split(':')
  if (!t || !o) return false
  const a = scryptSync(d, t, 32), b = Buffer.from(o, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}
const ozet = (v) => createHash('sha256').update(v).digest('hex')
export const kodSadele = (v) => String(v ?? '').trim().toLocaleLowerCase('tr-TR').replace(/[^a-z0-9-]/g, '').slice(0, 40)
const yeniId = () => Date.now().toString(36) + randomBytes(4).toString('hex')
const ist = (ms = Date.now()) => { const s = new Date(ms + 3 * 3600e3).toISOString(); return { tarih: s.slice(0, 10), saat: s.slice(11, 16) } }
const randevuMs = (r) => Date.parse(`${r.tarih}T${r.saat}:00+03:00`)
const metin = (v, en = 200) => String(v ?? '').trim().slice(0, en)
const sayi = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0 }
const tarihMi = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const saatMi = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
function telAnahtar(t) { let d = (t || '').replace(/\D/g, ''); if (d.startsWith('0')) d = d.slice(1); if (d.length === 10 && d.startsWith('5')) d = '90' + d; return d }
class Hata extends Error { constructor(durum, m) { super(m); this.durum = durum } }

// ── Ayarlar: sabit hizmet listesi yok, her işletme kendisi ekler ──
export function varsayilanAyarlar() {
  return {
    renk: '#6d4aff', sektor: 'diger', hizmetler: [], giderTurleri: ['Malzeme', 'Kira', 'Fatura', 'Personel', 'Ulaşım', 'Diğer'],
    acilis: '09:00', kapanis: '20:00', varsayilanSure: 60, komisyon: 0, komisyonAcik: false, bildirim: { acik: true, onceDk: 60, aksam: true, sabah: true }
  }
}
export function ayarBirlestir(eski, g) {
  const a = JSON.parse(JSON.stringify({ ...varsayilanAyarlar(), ...eski }))
  // Komisyon aç/kapa (15 Aralık): eski kayıtta oran varsa sistem açık sayılır.
  if (typeof eski?.komisyonAcik !== 'boolean') a.komisyonAcik = (eski?.komisyon || 0) > 0
  if (typeof g.komisyonAcik === 'boolean') a.komisyonAcik = g.komisyonAcik
  if (typeof g.renk === 'string' && /^#[0-9a-fA-F]{6}$/.test(g.renk)) a.renk = g.renk.toLowerCase()
  if (Array.isArray(g.hizmetler)) {
    a.hizmetler = g.hizmetler.slice(0, 60).map((h) => ({
      ad: metin(h?.ad, 60), sure: Math.min(600, Math.max(5, Math.round(sayi(h?.sure) || 60))),
      ucret: h?.ucret === null || h?.ucret === '' || h?.ucret === undefined ? null : Math.max(0, sayi(h.ucret))
    })).filter((h) => h.ad)
  }
  if (Array.isArray(g.giderTurleri)) a.giderTurleri = g.giderTurleri.map((x) => metin(x, 40)).filter(Boolean).slice(0, 30)
  if (saatMi(g.acilis)) a.acilis = g.acilis
  if (saatMi(g.kapanis)) a.kapanis = g.kapanis
  if (g.varsayilanSure !== undefined) a.varsayilanSure = Math.min(600, Math.max(5, Math.round(sayi(g.varsayilanSure) || 60)))
  if (g.komisyon !== undefined) a.komisyon = Math.min(100, Math.max(0, sayi(g.komisyon)))
  const b = g.bildirim
  if (b && typeof b === 'object') {
    if (typeof b.acik === 'boolean') a.bildirim.acik = b.acik
    if ([15, 30, 60, 120].includes(Number(b.onceDk))) a.bildirim.onceDk = Number(b.onceDk)
  }
  return a
}

// ── İşletme kaydı ──
export const isletmeAl = (kod) => oku(`isletmeler/${kod}`, () => null)
export const isletmeYaz = (i) => yaz(`isletmeler/${i.kod}`, i)
const yanit = (i) => ({ randevular: i.randevular, kisiler: i.kisiler, hareketler: i.hareketler, isletme: { kod: i.kod, ad: i.ad, eposta: i.eposta || '', logo: i.logo ? `https://${process.env.ALAN || 'seansio.wisual.com.tr'}/api/seansio/logo/${i.kod}.jpg?v=${i.logo}` : '', ayarlar: i.ayarlar } })
export async function isletmeKodlari() {
  try { return (await fs.readdir(join(VERI, 'isletmeler'))).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) } catch { return [] }
}

// ── Oturum (Authorization: Bearer) ──
const oturumlar = () => oku('oturumlar', () => [])
async function oturumZorunlu(istek) {
  const b = String(istek.headers.authorization || '').replace(/^Bearer\s+/i, '').trim()
  if (!b) throw new Hata(401, 'Oturum yok.')
  const liste = await oturumlar()
  const o = liste.find((x) => x.id === ozet(b))
  const i = o && await isletmeAl(o.kod)
  if (!o || !i || !i.aktif || Date.now() - o.son > 90 * 864e5) {
    if (o) yaz('oturumlar', liste.filter((x) => x !== o))
    throw new Hata(401, 'Oturum kapandı, yeniden giriş yapın.')
  }
  if (Date.now() - o.son > 5 * 60e3) { o.son = Date.now(); yaz('oturumlar', liste) }
  return { o, i }
}
const denemeler = new Map()
function sinirla(ip) {
  const l = (denemeler.get('k:' + ip) || []).filter((x) => Date.now() - x < 60 * 60e3)
  if (l.length >= 10) throw new Hata(429, 'Çok fazla istek. Bir saat sonra yeniden deneyin.')
  l.push(Date.now()); denemeler.set('k:' + ip, l)
}
async function giris(g, ip) {
  const simdi = Date.now()
  const l = (denemeler.get(ip) || []).filter((x) => simdi - x < 15 * 60e3)
  denemeler.set(ip, l)
  if (l.length >= 10) throw new Hata(429, 'Çok fazla deneme. 15 dakika sonra yeniden deneyin.')
  const k = String(g.kod ?? '').trim().toLowerCase()
  const i = k.includes('@') ? await epostaIleBul(k) : await isletmeAl(kodSadele(k))
  if (!i || !sifreDogru(String(g.sifre ?? '').slice(0, 200), i.sifre)) { l.push(simdi); throw new Hata(401, 'E-posta ya da şifre hatalı.') }
  if (!i.aktif) throw new Hata(403, 'Bu işletmenin hesabı kapalı. Wisual ile iletişime geçin.')
  const belirtec = randomBytes(32).toString('base64url')
  const liste = await oturumlar()
  liste.push({ id: ozet(belirtec), kod: i.kod, cihaz: metin(g.cihaz, 120), platform: '', jeton: '', son: simdi, olusturma: simdi })
  await yaz('oturumlar', liste)
  return { belirtec, ...yanit(i) }
}


// ── E-posta: bütün Wisual uygulamalarının ortak gönderim hesabı accounts@wisual.com.tr (şifre yalnız servis.env'de) ──
const epostaMi = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
async function epostaIleBul(e) {
  for (const k of await isletmeKodlari()) { const i = await isletmeAl(k); if (i?.eposta === e) return i }
  return null
}
export function epostaGonder(alici, konu, metinGovde) {
  const { SMTP_SUNUCU = 'nova.smtp.northmesh.com.tr', SMTP_KULLANICI, SMTP_SIFRE } = process.env
  if (!SMTP_KULLANICI || !SMTP_SIFRE) return Promise.reject(new Error('SMTP ayarı yok'))
  const b64 = (v) => Buffer.from(v, 'utf8').toString('base64')
  const ileti = [`From: =?UTF-8?B?${b64('Seansio')}?= <${SMTP_KULLANICI}>`, `To: <${alici}>`, `Subject: =?UTF-8?B?${b64(konu)}?=`,
    `Date: ${new Date().toUTCString()}`, `Message-ID: <${randomBytes(12).toString('hex')}@wisual.com.tr>`, 'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64(metinGovde).replace(/.{76}/g, '// ── Kayıt kuralları\r\n')].join('\r\n')
  const adimlar = ['EHLO seansio.wisual.com.tr', 'AUTH LOGIN', b64(SMTP_KULLANICI), b64(SMTP_SIFRE), `MAIL FROM:<${SMTP_KULLANICI}>`, `RCPT TO:<${alici}>`, 'DATA', ileti + '\r\n.', 'QUIT']
  return new Promise((coz, red) => {
    const s = tlsBaglan(465, SMTP_SUNUCU, { servername: SMTP_SUNUCU })
    let tampon = '', n = 0
    s.setTimeout(20e3, () => { s.destroy(); red(new Error('SMTP zaman aşımı')) })
    s.on('error', red)
    s.on('data', (d) => {
      tampon += d.toString()
      const satirlar = tampon.split('\r\n'); const son = satirlar[satirlar.length - 2]
      if (!son || son[3] === '-') return
      tampon = ''
      if (!/^[23]/.test(son)) { s.destroy(); return red(new Error('SMTP: ' + son)) }
      if (n >= adimlar.length) { s.end(); return coz() }
      s.write(adimlar[n++] + '\r\n')
    })
  })
}

// ── Kayıt ol: işletme kendi hesabını açar (e-posta + şifre) ──
async function kayitOl(g, ip) {
  const e = metin(g.eposta, 120).toLowerCase(), ad = metin(g.ad, 80), sifre = String(g.sifre ?? '')
  if (!ad) throw new Hata(400, 'İşletme adını yazın.')
  if (!epostaMi(e)) throw new Hata(400, 'Geçerli bir e-posta yazın.')
  if (sifre.length < 6) throw new Hata(400, 'Şifre en az 6 karakter olmalı.')
  if (await epostaIleBul(e)) throw new Hata(409, 'Bu e-posta ile hesap var. Giriş yapın ya da şifrenizi sıfırlayın.')
  const kok = kodSadele(e.split('@')[0]) || 'isletme'
  let kod = kok, n = 1
  while (await isletmeAl(kod)) kod = kok + ++n
  const i = { kod, ad, eposta: e, sifre: sifreOzetle(sifre), aktif: true, ayarlar: varsayilanAyarlar(), randevular: [], kisiler: [], hareketler: [], olusturma: Date.now() }
  await isletmeYaz(i)
  return giris({ kod, sifre, cihaz: g.cihaz }, ip)
}

// ── Şifremi unuttum: 6 haneli kod e-postaya, 15 dk geçerli, 5 deneme ──
async function sifreUnuttum(g) {
  const i = await epostaIleBul(metin(g.eposta, 120).toLowerCase())
  if (i) {
    if (i.sifirlama && Date.now() - i.sifirlama.olusturma < 60e3) throw new Hata(429, 'Kod az önce gönderildi, bir dakika bekleyin.')
    const kod = String(randomBytes(4).readUInt32BE() % 1e6).padStart(6, '0')
    i.sifirlama = { ozet: ozet(kod), bitis: Date.now() + 15 * 60e3, deneme: 0, olusturma: Date.now() }
    await isletmeYaz(i)
    await epostaGonder(i.eposta, 'Seansio şifre sıfırlama kodu', `Merhaba,\n\n${i.ad} hesabınız için şifre sıfırlama kodunuz: ${kod}\n\nKod 15 dakika geçerlidir. Bu isteği siz yapmadıysanız bu e-postayı yok sayın.\n\nSeansio`)
      .catch((e) => { console.error('[eposta]', e.message); throw new Hata(502, 'E-posta gönderilemedi, biraz sonra yeniden deneyin.') })
  }
  return { ok: true }
}
async function sifreSifirla(g, ip) {
  const i = await epostaIleBul(metin(g.eposta, 120).toLowerCase())
  const s = i?.sifirlama
  if (!s || Date.now() > s.bitis || s.deneme >= 5) throw new Hata(400, 'Kodun süresi doldu, yeniden kod isteyin.')
  if (ozet(String(g.kod ?? '').trim()) !== s.ozet) { s.deneme++; await isletmeYaz(i); throw new Hata(400, 'Kod hatalı.') }
  const sifre = String(g.sifre ?? '')
  if (sifre.length < 6) throw new Hata(400, 'Şifre en az 6 karakter olmalı.')
  i.sifre = sifreOzetle(sifre); delete i.sifirlama
  await isletmeYaz(i)
  await yaz('oturumlar', (await oturumlar()).filter((x) => x.kod !== i.kod))
  return giris({ kod: i.kod, sifre, cihaz: g.cihaz }, ip)
}

// ── Kayıt kuralları (Cansu Beauty uygulamasıyla aynı) ──
function kayitYaz(i, tur, b) {
  const simdi = Date.now()
  if (tur === 'kisi') {
    const ad = metin(b.ad, 80)
    if (!ad) throw new Hata(400, 'Ad gerekli.')
    let k = b.id ? i.kisiler.find((x) => x.id === b.id) : undefined
    if (!k) { k = { id: yeniId(), ad, tel: '', not: '', olusturma: simdi }; i.kisiler.push(k) }
    k.ad = ad; k.tel = metin(b.tel, 30); k.not = metin(b.not, 1000)
    return k.id
  }
  if (tur === 'hareket') {
    const tutar = sayi(b.tutar)
    if (!(tutar > 0)) throw new Hata(400, 'Tutar gerekli.')
    if (b.tur !== 'gelir' && b.tur !== 'gider') throw new Hata(400, 'Tür gerekli.')
    let h = b.id ? i.hareketler.find((x) => x.id === b.id) : undefined
    if (!h) { h = { id: yeniId(), tur: b.tur, tutar, aciklama: '', kategori: '', tarih: ist().tarih, olusturma: simdi }; i.hareketler.push(h) }
    h.tur = b.tur; h.tutar = tutar; h.aciklama = metin(b.aciklama, 200); h.kategori = metin(b.kategori, 60)
    h.tarih = tarihMi(b.tarih) ? b.tarih : h.tarih
    h.kisiId = metin(b.kisiId, 40) || undefined
    return h.id
  }
  if (tur === 'randevu') {
    const ad = metin(b.ad, 80)
    if (!ad || !tarihMi(b.tarih) || !saatMi(b.saat)) throw new Hata(400, 'Ad, tarih ve saat gerekli.')
    const tel = metin(b.tel, 30)
    let k = b.kisiId ? i.kisiler.find((x) => x.id === b.kisiId) : undefined
    const anahtar = telAnahtar(tel)
    if (!k && anahtar) k = i.kisiler.find((x) => telAnahtar(x.tel) === anahtar)
    if (!k && !anahtar) k = i.kisiler.find((x) => x.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'))
    if (!k) { k = { id: yeniId(), ad, tel, not: '', olusturma: simdi }; i.kisiler.push(k) } else if (tel && !k.tel) k.tel = tel
    let r = b.id ? i.randevular.find((x) => x.id === b.id) : undefined
    if (!r) {
      r = { id: yeniId(), tarih: b.tarih, saat: b.saat, sure: i.ayarlar.varsayilanSure, ad, tel, hizmet: '', ucret: null, not: '', kisiId: k.id, durum: 'bekliyor', olusturma: simdi }
      i.randevular.push(r)
    }
    if (r.tarih !== b.tarih || r.saat !== b.saat) r.bildirildi = false
    r.tarih = b.tarih; r.saat = b.saat; r.ad = ad; r.tel = tel; r.kisiId = k.id
    r.sure = Math.min(600, Math.max(5, Math.round(sayi(b.sure) || i.ayarlar.varsayilanSure)))
    r.hizmet = metin(b.hizmet, 60); r.not = metin(b.not, 1000)
    r.ucret = b.ucret === null || b.ucret === '' || b.ucret === undefined ? null : sayi(b.ucret)
    if (['bekliyor', 'tamam', 'iptal'].includes(b.durum)) r.durum = b.durum
    const bagli = r.hareketId ? i.hareketler.find((x) => x.id === r.hareketId) : undefined
    if (r.durum === 'tamam' && r.ucret && r.ucret > 0) {
      const h = bagli || { id: yeniId(), tur: 'gelir', tutar: 0, aciklama: '', kategori: '', tarih: r.tarih, olusturma: simdi }
      if (!bagli) i.hareketler.push(h)
      h.tutar = r.ucret; h.aciklama = r.ad; h.kategori = r.hizmet || 'Randevu'; h.tarih = r.tarih; h.kisiId = k.id; h.randevuId = r.id; r.hareketId = h.id
    } else if (bagli) { i.hareketler.splice(i.hareketler.indexOf(bagli), 1); r.hareketId = undefined }
    return r.id
  }
  throw new Hata(404, 'Bulunamadı.')
}
function kayitSil(i, tur, id) {
  if (tur === 'randevu') {
    const r = i.randevular.find((x) => x.id === id)
    if (r?.hareketId) i.hareketler = i.hareketler.filter((h) => h.id !== r.hareketId)
    i.randevular = i.randevular.filter((x) => x.id !== id)
  } else if (tur === 'kisi') {
    if (i.randevular.some((r) => r.kisiId === id && r.durum === 'bekliyor')) throw new Hata(409, 'Bu kişinin bekleyen randevusu var; önce randevuyu silin.')
    i.kisiler = i.kisiler.filter((x) => x.id !== id)
  } else if (tur === 'hareket') {
    const h = i.hareketler.find((x) => x.id === id)
    if (h?.randevuId) { const r = i.randevular.find((x) => x.id === h.randevuId); if (r) r.hareketId = undefined }
    i.hareketler = i.hareketler.filter((x) => x.id !== id)
  } else throw new Hata(404, 'Bulunamadı.')
}

// ── Yönlendirme ──
async function govde(istek) {
  const parca = []; let boy = 0
  for await (const p of istek) { boy += p.length; if (boy > 2e6) throw new Hata(413, 'İstek çok büyük.'); parca.push(p) }
  try { return parca.length ? JSON.parse(Buffer.concat(parca).toString('utf8')) : {} } catch { throw new Hata(400, 'Geçersiz istek.') }
}
async function isle(istek) {
  const yol = new URL(istek.url, 'http://x').pathname.replace(/^\/api\/seansio/, '').replace(/\/+$/, '') || '/'
  const y = istek.method
  if (y === 'GET' && yol === '/') return { ad: 'Seansio', durum: 'çalışıyor' }
  const ip = String(istek.headers['x-forwarded-for'] || istek.socket.remoteAddress || '?').split(',')[0].trim()
  if (y === 'POST' && yol === '/giris') return giris(await govde(istek), ip)
  if (y === 'POST' && yol === '/kayit-ol') { sinirla(ip); return kayitOl(await govde(istek), ip) }
  if (y === 'POST' && yol === '/sifre-unuttum') { sinirla(ip); return sifreUnuttum(await govde(istek)) }
  if (y === 'POST' && yol === '/sifre-sifirla') return sifreSifirla(await govde(istek), ip)
  const { o, i } = await oturumZorunlu(istek)
  if (y === 'GET' && yol === '/veri') return yanit(i)
  if (y === 'POST' && yol === '/cikis') { yaz('oturumlar', (await oturumlar()).filter((x) => x.id !== o.id)); return { ok: true } }
  if (y === 'POST' && yol === '/jeton') {
    const b = await govde(istek)
    o.platform = b.platform === 'ios' || b.platform === 'android' ? b.platform : ''
    o.jeton = metin(b.jeton, 400)
    await yaz('oturumlar', await oturumlar())
    return { ok: true }
  }
  if (y === 'POST' && yol === '/ayarlar') { i.ayarlar = ayarBirlestir(i.ayarlar, await govde(istek)); await isletmeYaz(i); return yanit(i) }
  // İşletme fotoğrafı: uygulama 512 px JPEG'i base64 gönderir; veri/logolar/<kod>.jpg. Adres sürümlü (v=), önbellek kalıcı.
  if (y === 'POST' && yol === '/logo') {
    const b = await govde(istek)
    const ham = Buffer.from(String(b.veri || ''), 'base64')
    if (ham.length < 100 || ham[0] !== 0xff || ham[1] !== 0xd8) throw new Hata(400, 'Fotoğraf okunamadı.')
    if (ham.length > 1.5e6) throw new Hata(413, 'Fotoğraf çok büyük.')
    await fs.mkdir(join(VERI, 'logolar'), { recursive: true })
    await fs.writeFile(join(VERI, 'logolar', i.kod + '.jpg'), ham)
    i.logo = Date.now(); await isletmeYaz(i); return yanit(i)
  }
  if (y === 'DELETE' && yol === '/logo') {
    await fs.rm(join(VERI, 'logolar', i.kod + '.jpg'), { force: true })
    i.logo = 0; await isletmeYaz(i); return yanit(i)
  }
  if (y === 'POST' && yol === '/isletme') {
    const b = await govde(istek)
    const ad = metin(b.ad, 80), e = metin(b.eposta, 120).toLowerCase()
    if (!ad) throw new Hata(400, 'İşletme adını yazın.')
    if (e && !epostaMi(e)) throw new Hata(400, 'Geçerli bir e-posta yazın.')
    if (e && e !== i.eposta) { const v = await epostaIleBul(e); if (v && v.kod !== i.kod) throw new Hata(409, 'Bu e-posta başka bir hesapta kayıtlı.') }
    i.ad = ad; if (e) i.eposta = e
    await isletmeYaz(i); return yanit(i)
  }
  if (y === 'POST' && yol === '/sifre') {
    const b = await govde(istek)
    if (!sifreDogru(String(b.eski ?? ''), i.sifre)) throw new Hata(400, 'Mevcut şifre hatalı.')
    if (String(b.yeni ?? '').length < 6) throw new Hata(400, 'Yeni şifre en az 6 karakter olmalı.')
    i.sifre = sifreOzetle(String(b.yeni)); await isletmeYaz(i); return { ok: true }
  }
  // Hesabı silme (App Store 5.1.1(v), 16 Aralık): şifreyle doğrulanır; işletme dosyası, fotoğraf ve bütün oturumları (bildirim jetonları dahil) kalıcı silinir.
  if (y === 'POST' && yol === '/hesap-sil') {
    const b = await govde(istek)
    if (!sifreDogru(String(b.sifre ?? '').slice(0, 200), i.sifre)) throw new Hata(400, 'Şifre hatalı.')
    await yaz('oturumlar', (await oturumlar()).filter((x) => x.kod !== i.kod))
    await fs.rm(join(VERI, 'logolar', i.kod + '.jpg'), { force: true })
    bellek.delete(`isletmeler/${i.kod}`)
    await zincir
    await fs.rm(join(VERI, 'isletmeler', i.kod + '.json'), { force: true })
    return { ok: true }
  }
  let m = yol.match(/^\/kayit\/(randevu|kisi|hareket)$/)
  if (y === 'POST' && m) { const kayitId = kayitYaz(i, m[1], await govde(istek)); await isletmeYaz(i); return { ...yanit(i), kayitId } }
  m = yol.match(/^\/kayit\/(randevu|kisi|hareket)\/([\w-]+)$/)
  if (y === 'DELETE' && m) { kayitSil(i, m[1], m[2]); await isletmeYaz(i); return yanit(i) }
  throw new Hata(404, 'Bulunamadı.')
}

// ── Hatırlatıcı: yaklaşan randevuyu işletmenin telefonlarına bildirir (iPhone APNs; Android FCM anahtarı varsa) ──
let apnsJwt = null, apnsOturum = null
function apnsKimlik() {
  const p = join(KOK, 'apns.json')
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null // { key (.p8), keyId, teamId }
}
async function apnsGonder(jeton, baslik, govdeMetni) {
  const k = apnsKimlik()
  if (!k) return { ok: false, gecersiz: false }
  if (!apnsJwt || Date.now() > apnsJwt.bitis) {
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
    const girdi = `${b64({ alg: 'ES256', kid: k.keyId })}.${b64({ iss: k.teamId, iat: Math.floor(Date.now() / 1000) })}`
    const imza = createSign('SHA256').update(girdi).sign({ key: k.key, dsaEncoding: 'ieee-p1363' }).toString('base64url')
    apnsJwt = { deger: `${girdi}.${imza}`, bitis: Date.now() + 50 * 60e3 }
  }
  if (!apnsOturum || apnsOturum.closed || apnsOturum.destroyed) apnsOturum = connect('https://api.push.apple.com')
  return new Promise((coz) => {
    const r = apnsOturum.request({ ':method': 'POST', ':path': `/3/device/${jeton}`, authorization: `bearer ${apnsJwt.deger}`, 'apns-topic': 'com.northmesh.seansio', 'apns-push-type': 'alert', 'apns-priority': '10' })
    let durum = 0
    r.on('response', (h) => { durum = Number(h[':status']) })
    r.on('data', () => {})
    r.on('end', () => coz({ ok: durum === 200, gecersiz: durum === 410 || durum === 400 }))
    r.on('error', () => coz({ ok: false, gecersiz: false }))
    r.end(JSON.stringify({ aps: { alert: { title: baslik, body: govdeMetni }, sound: 'default' } }))
  })
}
async function hatirlat() {
  const simdi = Date.now()
  const liste = await oturumlar()
  let degisti = false
  for (const kod of await isletmeKodlari()) {
    const i = await isletmeAl(kod)
    if (!i?.aktif || !i.ayarlar.bildirim.acik) continue
    const yaklasan = i.randevular.filter((r) => r.durum === 'bekliyor' && !r.bildirildi && randevuMs(r) > simdi && randevuMs(r) - simdi <= i.ayarlar.bildirim.onceDk * 60e3)
    if (!yaklasan.length) continue
    for (const r of yaklasan) {
      r.bildirildi = true
      for (const o of liste.filter((x) => x.kod === kod && x.jeton && x.platform === 'ios')) {
        const s = await apnsGonder(o.jeton, `${r.saat} · ${r.ad}`, r.hizmet ? `${r.hizmet} randevusu yaklaşıyor.` : 'Randevu yaklaşıyor.')
        if (s.gecersiz) { o.jeton = ''; degisti = true }
      }
    }
    await isletmeYaz(i)
  }
  if (degisti) await yaz('oturumlar', liste)
}

// ── Başlat ──
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  createServer(async (istek, cevap) => {
    const lm = istek.method === 'GET' && new URL(istek.url, 'http://x').pathname.match(/^\/api\/seansio\/logo\/([\w-]+)\.jpg$/)
    if (lm) {
      try {
        const b = await fs.readFile(join(VERI, 'logolar', lm[1] + '.jpg'))
        cevap.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' }); return cevap.end(b)
      } catch { cevap.writeHead(404); return cevap.end() }
    }
    try {
      const v = await isle(istek)
      cevap.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
      cevap.end(JSON.stringify(v))
    } catch (e) {
      const durum = e instanceof Hata ? e.durum : 500
      if (durum === 500) console.error(e)
      cevap.writeHead(durum, { 'content-type': 'application/json; charset=utf-8' })
      cevap.end(JSON.stringify({ message: e instanceof Hata ? e.message : 'Sunucu hatası.' }))
    }
  }).listen(PORT, '127.0.0.1', () => console.log(`Seansio ${PORT} portunda, veri ${VERI}`))
  setInterval(() => { hatirlat().catch((e) => console.error('[hatirlat]', e)) }, 60e3)
}
