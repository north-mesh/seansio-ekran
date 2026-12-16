// SEANSİO YÖNETİM (sunucuda): node yonet.mjs <komut>
//   liste
//   ac <kod> <şifre> "<İşletme Adı>"
//   sifre <kod> <yeni şifre>      (açık oturumlar kapanır)
//   kapat <kod> | ac-tekrar <kod>
//   demo <kod> <şifre>             (App Store incelemesi ve ekran görüntüleri için örnek işletme; bugüne göre yeniden kurar)
//   aktar <kod> <klasör>           (Cansu Beauty uygulamasının randevular/kisiler/hareketler.json dosyaları)
// Çalışan servis belleğinde tutar: değişiklikten sonra `systemctl restart seansio`.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { isletmeAl, isletmeKodlari, isletmeYaz, kodSadele, oku, sifreOzetle, varsayilanAyarlar, yaz } from './sunucu.mjs'

const [komut, a, b, c] = process.argv.slice(2)
const kod = kodSadele(a)
async function zorunlu() { const i = await isletmeAl(kod); if (!i) throw new Error(`İşletme yok: ${kod}`); return i }

if (komut === 'liste') {
  for (const k of await isletmeKodlari()) {
    const i = await isletmeAl(k)
    console.log(`${k}\t${i.ad}\t${i.aktif ? 'aktif' : 'kapalı'}\trandevu ${i.randevular.length}\tkişi ${i.kisiler.length}`)
  }
} else if (komut === 'ac') {
  if (kod.length < 3 || !b || b.length < 6 || !c) throw new Error('Kullanım: ac <kod> <şifre (6+)> "<ad>"')
  if (await isletmeAl(kod)) throw new Error('Bu kod kullanılıyor.')
  await isletmeYaz({ kod, ad: c, sifre: sifreOzetle(b), aktif: true, ayarlar: varsayilanAyarlar(), randevular: [], kisiler: [], hareketler: [], olusturma: Date.now() })
  console.log(`açıldı: ${kod}`)
} else if (komut === 'sifre') {
  const i = await zorunlu(); i.sifre = sifreOzetle(b); await isletmeYaz(i)
  await yaz('oturumlar', (await oku('oturumlar', () => [])).filter((o) => o.kod !== kod))
  console.log('şifre değişti')
} else if (komut === 'kapat' || komut === 'ac-tekrar') {
  const i = await zorunlu(); i.aktif = komut === 'ac-tekrar'; await isletmeYaz(i); console.log(i.aktif ? 'açık' : 'kapalı')
} else if (komut === 'aktar') {
  const i = await zorunlu()
  const dosya = (ad) => { const p = join(b, ad + '.json'); return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : [] }
  i.randevular = dosya('randevular'); i.kisiler = dosya('kisiler'); i.hareketler = dosya('hareketler')
  await isletmeYaz(i)
  console.log(`aktarıldı: ${i.randevular.length} randevu, ${i.kisiler.length} kişi, ${i.hareketler.length} hareket`)
} else if (komut === 'demo') {
  if (kod.length < 3 || !b || b.length < 6) throw new Error('Kullanım: demo <kod> <şifre (6+)>')
  const gun = (n) => new Date(Date.now() + 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
  const id = () => Math.random().toString(36).slice(2, 10)
  const hizmetler = [
    { ad: 'Saç Kesimi', sure: 45, ucret: 450 }, { ad: 'Fön', sure: 30, ucret: 250 }, { ad: 'Saç Boyama', sure: 120, ucret: 1600 },
    { ad: 'Manikür', sure: 45, ucret: 400 }, { ad: 'Cilt Bakımı', sure: 60, ucret: 950 }, { ad: 'Kaş Tasarımı', sure: 20, ucret: 200 }
  ]
  const adlar = [['Elif Yıldız', '0532 418 27 90'], ['Zeynep Kaya', '0541 902 33 18'], ['Selin Aydın', '0555 274 61 05'], ['Merve Demir', '0533 615 48 72'],
    ['Ayşe Çelik', '0544 380 19 26'], ['Deniz Arslan', '0507 731 92 40'], ['Buse Koç', '0536 248 07 53'], ['Ceren Şahin', '0552 916 34 81'],
    ['İrem Öztürk', '0538 503 76 12'], ['Gizem Kurt', '0546 187 25 69'], ['Ece Polat', '0531 642 58 03'], ['Nazlı Erdem', '0549 375 81 46']]
  const kisiler = adlar.map(([ad, tel]) => ({ id: id(), ad, tel, not: '', olusturma: Date.now() }))
  const randevular = [], hareketler = []
  const ekle = (n, saat, ki, hi, durum) => {
    const k = kisiler[ki], h = hizmetler[hi], r = { id: id(), tarih: gun(n), saat, sure: h.sure, ad: k.ad, tel: k.tel, hizmet: h.ad, ucret: h.ucret, not: '', kisiId: k.id, durum, olusturma: Date.now() }
    if (durum === 'tamam') { const hr = { id: id(), tur: 'gelir', tutar: h.ucret, aciklama: k.ad, kategori: h.ad, tarih: r.tarih, kisiId: k.id, randevuId: r.id, olusturma: Date.now() }; r.hareketId = hr.id; hareketler.push(hr) }
    randevular.push(r)
  }
  ekle(0, '09:30', 0, 0, 'tamam'); ekle(0, '10:30', 1, 3, 'tamam'); ekle(0, '11:30', 2, 4, 'tamam'); ekle(0, '14:00', 3, 2, 'bekliyor')
  ekle(0, '16:30', 4, 1, 'bekliyor'); ekle(0, '17:30', 5, 5, 'bekliyor')
  for (let n = 1; n <= 6; n++) for (let j = 0; j < 2 + (n % 3); j++) ekle(-n, ['10:00', '12:00', '15:00', '17:00'][j], (n * 3 + j) % 12, (n + j) % 6, 'tamam')
  for (let n = 1; n <= 12; n++) for (let j = 0; j < 1 + (n % 3); j++) ekle(n, ['10:00', '13:30', '16:00'][j], (n * 5 + j) % 12, (n * 2 + j) % 6, 'bekliyor')
  hareketler.push({ id: id(), tur: 'gider', tutar: 1850, aciklama: 'Boya ve oksidan', kategori: 'Malzeme', tarih: gun(-2), olusturma: Date.now() })
  hareketler.push({ id: id(), tur: 'gider', tutar: 620, aciklama: 'Elektrik', kategori: 'Fatura', tarih: gun(-4), olusturma: Date.now() })
  const ayarlar = { ...varsayilanAyarlar(), renk: '#7c5cff', sektor: 'guzellik', hizmetler, komisyon: 20, komisyonAcik: true }
  const eski = await isletmeAl(kod)
  await isletmeYaz({ kod, ad: 'Lavin Güzellik Stüdyosu', eposta: eski?.eposta || '', sifre: sifreOzetle(b), aktif: true, ayarlar, randevular, kisiler, hareketler, olusturma: eski?.olusturma || Date.now() })
  console.log(`demo kuruldu: ${kod} (${randevular.length} randevu, ${kisiler.length} kişi, ${hareketler.length} hareket)`)
} else {
  console.log('Komutlar: liste | ac <kod> <şifre> "<ad>" | sifre <kod> <şifre> | kapat <kod> | ac-tekrar <kod> | aktar <kod> <klasör>')
}
