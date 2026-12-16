# Delphin Guest Assistant – Web Chat

WhatsApp'taki **Delphin Guest Assistant** pearl'ünün masaüstü (web) kopyası için ChatGPT tarzı sohbet arayüzü.
NLPearl'ün **Generic** text kanalını kullanır; harici bağımlılık yok (sadece Node 20+).

```
Tarayıcı ──/api/send──▶ server.mjs ──POST /Message──▶ NLPearl (web pearl)
Tarayıcı ◀──SSE──────── server.mjs ◀──POST /webhook/pearl── NLPearl
```

## Hemen dene (demo)

```bash
npm start
```

`.env` yoksa sunucu **demo modunda** açılır (http://localhost:3000) ve sahte yanıt verir.
(`.env` dosyası yoksa `copy .env.example .env` ile oluşturun.)

## Canlı rezervasyonla yerel önizleme

PowerShell'de `$env:LIVE_BOOKING_PREVIEW = '1'` ayarlayıp `npm start` çalıştırın. `http://127.0.0.1:3000/fırsatlar?lang=tr` sayfası yerel tasarımı açar. Sohbet mevcut Flipper rezervasyon servisine bağlanır ve bu mod yalnızca bu bilgisayardan erişilebilir.

## Gerçek NLPearl'e bağlama

1. **API anahtarı** – platform → Settings → API Access → *Create API Key*. Account ID: Settings → General.
   Bunları `.env` içine `NLPEARL_ACCOUNT_ID` / `NLPEARL_API_KEY` olarak yazın.

2. **Public HTTPS adres** – NLPearl yanıtları sizin sunucunuza POST eder, localhost'a ulaşamaz.
   Geliştirme için Cloudflare tüneli yeterli:
   ```bash
   winget install Cloudflare.cloudflared
   ```
   ```bash
   cloudflared tunnel --url http://localhost:3000
   ```
   Çıkan `https://xxxx.trycloudflare.com` adresini not edin. (Kalıcı kullanım için sunucuyu Render/Railway/VPS'e koyun.)

3. **Generic kanal** – platform → Settings → Text Channels → **Connect Generic**
   - Outbound URL: `https://xxxx.trycloudflare.com/webhook/pearl`
   - Kaydedince açılan **Channel ID** ve **Signing Secret**'ı `.env`'e `GENERIC_CHANNEL_ID` / `GENERIC_SIGNING_SECRET` olarak yazın.

4. **Pearl'ü kopyala**
   ```bash
   npm run clone-pearl -- dump
   ```
   `pearl-source.json` (orijinal) ve `pearl-web.json` (web kopyası) oluşur. Web kopyasında:
   - genel talimatlara "bu bir web sohbeti, WhatsApp'a yönlendirme / buton / şablon yok" bloğu eklenir,
   - WhatsApp tarzı "hâlâ orada mısınız?" takip mesajları kapatılır,
   - kanal Generic olarak değiştirilir.

   WhatsApp'a özel ekstra adımlar (ör. telefon numarası isteme, şablon mesaj, "WhatsApp'tan yazın" düğümü)
   `pearl-web.json` içindeki `pearl.nodes`'ta duruyorsa orada silin/düzenleyin. Sonra:
   ```bash
   npm run clone-pearl -- create
   ```
   Yeni pearl oluşturulur, Generic kanala bağlanır ve çalıştırılır. Orijinal WhatsApp pearl'üne dokunulmaz.

   - **API kimlik bilgisi:** NLPearl, API düğümlerinin kimlik bilgisini (Flowotech Access Token) API ile oluşturulan pearl'e taşımıyor.
     Platformda yeni pearl'ü açıp müsaitlik, ödeme, profil ve rezervasyon sorgusu API düğümlerinde **Credentials → Token**'ı seçin.
     Bu yapılmadan fiyat sorgusu ve rezervasyon çalışmaz; bilgi soruları çalışır.
   - Kopya 1 agent ile başlar (`WEB_TOTAL_AGENTS` ile değiştirilebilir); hesabın boş agent sayısını aşamaz.

5. Sunucuyu yeniden başlatın (`npm start`) – üstteki DEMO etiketi kaybolur, yanıtlar artık Delphin asistanından gelir.

## Canlıya alma (Hetzner)

Sabit adres, sürekli açık; tünel gerekmez. Sunucu: Hetzner Cloud, **Ubuntu 24.04**, en küçük tip yeter.
Hetzner'de Cloud Firewall kullanıyorsanız **22, 80, 443** portları açık olmalı.

1. Projeyi sunucuya kopyalayın (Windows PowerShell'den, `IP` yerine sunucu IP'si):
   ```bash
   scp -r C:\Users\user\Desktop\Flipper\delphin-web-chat root@IP:/opt/
   ```
2. Kurulumu çalıştırın:
   ```bash
   ssh root@IP "bash /opt/delphin-web-chat/deploy/setup.sh"
   ```
   Kendi alan adınız varsa (DNS'te A kaydı sunucu IP'sini göstermeli) sonuna ekleyin: `... setup.sh chat.alanadiniz.com`
3. Script en sonda adresi yazar. NLPearl → Text Channels → Delphin Web Chat → **Outbound URL**'ye
   `https://<adres>/webhook/pearl` girin. Bir daha değişmez.

Güncelleme: klasörün tamamını değil sadece kodu kopyalayın; aksi halde yereldeki `.env` (API anahtarlarıyla) ve
`data/` sunucudakilerin üzerine yazılır:
```bash
cd C:\Users\user\Desktop\Flipper\delphin-web-chat; scp -r server.mjs geoip.mjs stats.mjs topics.mjs seo.mjs winter-offers.mjs package.json package-lock.json public deploy root@IP:/opt/delphin-web-chat/
```
Ardından 2. adımı (setup.sh, varsa alan adıyla) tekrar çalıştırın. Loglar: `ssh root@IP "journalctl -u delphin-web-chat -f"`

**Kesinti takibi:** Sunucu 2 dakikada bir `/healthz` adresini kontrol eder, cevap yoksa uygulamayı yeniden başlatır.
Dışarıdan takip ve e-posta bildirimi için https://uptimerobot.com 'da ücretsiz bir *HTTP(s)* monitörü açıp
`https://<adres>/healthz` girin (5 dk aralık yeterli).

## Notlar

- Sohbet geçmişi tarayıcının `localStorage`'ında tutulur; her sohbetin kendi `chatId`'si vardır (NLPearl'de ayrı konuşma).
- Bir sohbeti silmek NLPearl'de `EndConversation` çağırır.
- Signing secret sadece sunucuda kalır; webhook'lar HMAC imzası + 5 dk zaman penceresiyle doğrulanır.
- Arayüz dilleri: Türkçe, İngilizce, Almanca, Rusça, Lehçe (tarayıcı diline göre, sol menüden değiştirilebilir); açık/koyu tema sistemi takip eder.
- Mesaj sınırı (`server.mjs` → `LIMITS`): IP başına dakikada 8, günde 150 mesaj, günde 30 sohbet; mesaj en fazla 2000 karakter.
- KVKK/GDPR: mesaj kutusunun altındaki "Aydınlatma metni" kısa bir bilgilendirme açar (taslak, hukuk ekibine kontrol ettirin).
  Tam politika sayfası için `public/index.html` başındaki `PRIVACY_URL`'yi doldurun.
- Google Tag Manager (`GTM-5VWSFRCH`) Consent Mode v2 ile yüklenir: analiz/reklam izinleri varsayılan olarak `denied`,
  ziyaretçi çerez penceresinden onay verince `granted` olur (`delphin.consent` localStorage). GTM'deki Google etiketleri bunu
  kendiliğinden uygular; Meta Pixel gibi Google dışı etiketlere *Consent Settings → Require additional consent* (`ad_storage`) ekleyin.
- GTM olayları (`dataLayer`, hepsinde `flipper_language`). Mesaj metni hiçbir zaman gönderilmez:

  | Olay | Parametreler |
  |---|---|
  | `flipper_chat_start` | `message_type` |
  | `flipper_message_sent` | `message_type` (typed/option/dates/guests), `message_index`, `message_length`, seçime göre `option_text`, `stay_nights`, `days_until_checkin`, `checkin_month`, `adults`, `children` |
  | `flipper_reply_received` | `response_time_sec`, `has_options`, `has_link` |
  | `flipper_link_click` | `link_type` (button/inline), `link_domain`, `link_text` |
  | `flipper_handoff`, `flipper_conversation_ended`, `flipper_chat_delete` | – |
  | `flipper_error` | `error_type` (rate_limited/daily_limit/too_long/send_failed) |
  | `flipper_language_change`, `flipper_privacy_open`, `flipper_mascot_click` | – |
  | `flipper_sound_toggle` | `sound_on` |
  | `cookie_consent_update` | `consent_analytics`, `consent_marketing` |

  | `flipper_hotel_card_click` | `hotel`, `action` (price/details) |
  | `flipper_feedback` / `flipper_feedback_reason` | `rating` (up/down), `message_index` / `reason` |

  GTM'de her biri için *Custom Event* tetikleyicisi ve parametreler için *Data Layer Variable* oluşturun.
- **Dönüşüm hunisi** (her adım sohbet başına bir kez, `funnel_step` 1–4):
  `flipper_chat_start` → `flipper_dates_selected` (`date_source`: picker/typed) → `flipper_price_shown` (cevapta fiyat var)
  → `flipper_booking_click` (rezervasyon/ödeme bağlantısı tıklandı). GA4 → Keşfet → *Huni keşfi*'nde bu dört olayı adım
  olarak ekleyin; `flipper_language` ile dile göre kırılım alınabilir.
- **Otel kartları:** Cevap iki veya daha fazla Delphin otelinin adını geçiyorsa fotoğraf, konum, yıldız, "Fiyat sor" ve
  "İncele" butonlu kartlar çıkar. Oteller `public/index.html` başındaki `HOTELS` listesindedir (puan için `rating` eklenebilir).
- **Yönetim paneli** (`https://<adres>/admin`, şifre `ADMIN_PASSWORD`): dönüşüm hunisi, günlük sohbetler, ülke / şehir /
  dil / kaynak (utm_source veya yönlendiren site) / cihaz / işletim sistemine göre dönüşüm, otel kartı tıklamaları,
  ortalama konaklama ve misafir profili. Sayfa, huni adımlarını çerez kullanmadan `/api/event` ile `data/events.jsonl`'a yazar;
  sadece analiz onayı verenleri saymak için `public/index.html`'de `SERVER_STATS_NEED_CONSENT = true` yapın.
  Ülke/şehir IP'den bulunur (DB-IP City Lite, `deploy/geoip-update.sh` ile her ay güncellenir); IP adresi saklanmaz.
  Kampanya linklerine `?utm_source=instagram&utm_campaign=yaz` gibi parametre eklerseniz "Kaynak" tablosunda ayrı görünür.
- **👍/👎 geri bildirim:** Her cevabın altında. 👎'de neden sorulur. Oylar soru ve cevapla birlikte sunucuda
  `data/feedback.jsonl`'a yazılır. İnceleme sayfası: `https://<adres>/admin/feedback` (kullanıcı adı herhangi,
  şifre `.env`'deki `ADMIN_PASSWORD`; tanımlı değilse sayfa kapalıdır).
- Zengin cevaplar: Pearl'ün son madde listesi tıklanabilir butonlara, tek satırdaki bağlantı butona dönüşür; tarih/kişi
  sorulduğunda seçiciler çıkar. Pearl bunun için `npm run clone-pearl -- sync-web <pearlId>` ile güncellenen
  `[Web chat]` talimatını kullanır.
- **Fiyat kartı:** Pearl fiyat gösterirken `[[offer]] … [[/offer]]` bloğu yazar (`hotel`, `room`, `rate`, `board`, `checkin`,
  `checkout`, `nights`, `guests`, `total`, `deposit`, `cancel`, `link`). Sohbet bunu oda tipi, pansiyon, gecelik ve toplam fiyat,
  iptal koşulu ve büyük "Rezervasyon yap" butonlu karta çevirir; ödeme bağlantısı yoksa "Bunu seç" butonu çıkar. Gecelik fiyat
  tarayıcıda toplam ÷ gece ile hesaplanır. Talimat `sync-web` ile pearl'e yüklenir.
- **Temsilciye geçiş:** Üstteki kulaklık ikonu, misafir "temsilci / gerçek kişi" yazınca, asistan çağrı merkezine yönlendirince,
  hata/mesaj sınırında ve 👎 sonrasında bir kart çıkar: WhatsApp'tan devam et (`CALL_CENTER_WA`, mesaj hazır yazılı),
  "Sizi arayalım" formu (`CALLBACK_URL`) ve telefon (`CALL_CENTER_PHONE`). Tıklamalar panelde "Temsilciye geçiş" tablosunda.
- **"Misafirler en çok ne soruyor?"** (`/admin/topics`): Yazılan sorular (buton seçimleri hariç) e-posta, telefon, kart ve
  rezervasyon numaraları maskelenerek `data/questions.jsonl`'a yazılır, 90 gün sonra silinir (`QUESTIONS_KEEP_DAYS`).
  Anahtar kelimeyle konu dağılımı her zaman görünür. Sunucu `.env`'ine `ANTHROPIC_API_KEY` eklenirse Claude haftada bir (son
  7 günde en az 20 soru varsa) konuları, örnek soruları ve "asistanın / sitenin cevaplayamadığı" boşlukları öneriyle özetler;
  sayfadaki butonla elle de çalıştırılabilir.
- **Arayüz:** Mesaj saatleri, geçmişte Bugün / Dün / Bu hafta grupları, yukarı kaydırınca "↓ Son mesajlar" butonu, 1700
  karakterden sonra sayaç, "yazıyor" etiketi.
- **Oda fotoğrafları:** Asistan oda tiplerini liste olarak sunduğunda, sohbetteki otelin delphinhotel.com'daki oda fotoğraflarıyla
  "Bu odayı seç / Odayı incele" kartları çıkar; fiyat kartının üstünde de odanın fotoğrafı görünür. Oda adları ve fotoğraf
  numaraları `public/index.html`'deki `ROOMS` listesindedir (sitedeki *Konaklama* sayfalarından alındı; sitede oda eklenir veya
  fotoğraf değişirse oradan güncellenmeli). Eşleşmeyen oda adlarında kart çıkmaz, normal buton görünür.
- **Fiyat pazarı (ülke):** WhatsApp'ta ülke telefon numarasından çıkarılır; web'de sunucu, sohbetin ilk mesajında ziyaretçinin
  IP'sinden ülkeyi bulur (DB-IP) ve imzalı bir sohbet kimliği verir: `web-DE-<uuid>-<imza>`. Pearl `countryIsoCode`'u bu
  iki harften alır. İmza sayesinde kimlik elle değiştirilip başka ülkenin fiyatı alınamaz (sunucu 409 döner). Eski imzasız
  sohbetler bir sonraki mesajda yeni kimlikle devam eder. Sunucu logunda `new chat … country DE (ip)` satırı görünür;
  `(language)` veya `(default)` görünüyorsa IP veritabanı yüklenmemiştir.
- **Early Booking 2027 açılışı:** Sayfa açılınca (ziyaret başına bir kez, çerez seçiminden sonra) ziyaretçinin IP ülkesine göre
  o gün geçerli olan pazar indirimiyle Flipper renklerinde, gerçek otel fotoğraflı sade bir kart çıkar (sohbette konuşulan otel, yoksa altı otelden biri; fotoğraflar `HOTELS` içindeki `banner`) (gelecek kademeler gösterilmez, tarihi gelince kendiliğinden değişir); üstteki "EB 2027" rozeti ve karşılama ekranındaki kart
  tekrar açar. Ülke→pazar listesi ve oranlar `public/index.html`'de `EB_MARKETS` / `EB_TIERS` (kaynak: Ülke Pazar.xlsx).
  Listede olmayan ülkeler oransız genel duyuruyu görür; 31.01.2027'den sonra duyuru kendiliğinden kalkar.
- **Sesli dikte:** Mesaj kutusundaki mikrofon (Chrome, Edge, Safari; Firefox'ta görünmez). Seçili dilde dinler, metni kutuya
  yazar, misafir kontrol edip gönderir.
- **Misafirin dili:** Sohbet kimliği `web-RO-ro-…` şeklindedir; ikinci kısım tarayıcı dili (veya menüden seçilen dil). Pearl
  ilk mesajdan itibaren o dilde yazar; arayüzde çevirisi olmayan dillerde (ör. Felemenkçe) karşılama ekranında
  "Flipper … da konuşur" notu çıkar. Arayüz dilleri: Türkçe, İngilizce, Almanca, Rusça, Lehçe, Romence, Arapça (sağdan sola).
- **Antalya hava durumu:** Karşılama ekranında sade bir satır (`Lara 15° · Deniz 24°`); tıklanınca Lara/Okurcalar için
  anlık durum, 7 günlük tahmin ve 12 aylık iklim şeridi açılır (deniz için ideal aylar renkli). Seçilen ay için
  "fiyat al" sohbete mesaj gönderir. Hava sorulduğunda öneri çiplerinde de çıkar. Canlı veri sunucudan gelir
  (`/api/weather`, Open-Meteo, 30 dk önbellek; ziyaretçi bilgisi dışarı gitmez). Aylık iklim `public/climate.json`
  dosyasındadır; yılda bir `node scripts/build-climate.mjs` ile yenilenebilir.
- **SEO / AEO (`seo.mjs`):** Sohbet sayfasının başlığı, açıklaması, canonical, 7 dil için hreflang, Open Graph/Twitter
  etiketleri ve JSON-LD (Organization, WebSite, WebApplication, 6 otel) sunucuda sayfanın diline göre yazılır (`?lang=xx`,
  yoksa tarayıcı dili, yoksa İngilizce). `/about?lang=xx` sayfası Flipper'ı, otelleri ve SSS'yi (FAQPage) düz HTML olarak
  verir; kenar çubuğunda "Flipper hakkında" linki var. `/robots.txt` (AI tarayıcılarına açık, `/api` ve `/admin` kapalı),
  `/sitemap.xml` ve `/llms.txt` da buradan gelir. Alan adı `SITE_URL` ile değişir (varsayılan https://flipper.delphinhotel.com).
- **Konaklayan misafir girişi:** Misafir otelde olduğunu belli eden bir şey yazınca (odam, havlu, temizlik, geç çıkış,
  resepsiyon… 7 dilde) ya da Pearl cevabının sonuna `[[verify]]` koyunca sohbette "Konaklayan misafir girişi" butonu
  çıkar; ayrıca üstteki "Misafir girişi" butonu ve karşılama ekranındaki bağlantı her zaman açar. Formda otel (konuşulan
  otel önceden seçili), oda numarası ve doğum tarihi istenir. Doğrulamayı **sunucu** yapar: `POST /api/stay` ilgili otelin
  API'sini (`Ortak/OdadakiCheckInliMusteriler?odaAdi=…`) çağırır, odadaki misafirlerden doğum tarihi eşleşeni bulur ve
  tarayıcıya yalnızca onun adını ve 7 gün geçerli imzalı bir jeton döner (oda listesinin geri kalanı sunucuda kalır).
  Sonraki mesajlarda sunucu sohbetin ilk mesajının başına `[In-house guest: ad, otel, oda N, checked in tarih]` ekler;
  misafir bu satırı kendisi yazarsa etkisiz hale getirilir. Deneme sınırı: IP başına 15 dakikada 6, oda başına saatte 10.
  Hetzner IP'si otel allowlist'inde olmalı (zaman aşımı 12 sn; hata `journalctl`'de `stay otel/oda: …` olarak görünür).
  **Yedek yol (Pearl):** Sunucu oteli bulamazsa (`STAY_VIA=auto`, varsayılan) doğrulamayı Pearl'e bırakır ve o otel
  10 dakika boyunca doğrudan Pearl'e gider. Tarayıcıya 10 dakikalık imzalı bir bilet döner; sohbete "Misafir girişi: otel,
  oda, doğum tarihi" yazılır, sunucu Pearl'e `[Guest sign-in: hotel=…; room=…; birth=YYYY-MM-DD]` gönderir.
  Pearl'de her otelin IP'si sabit yazılı ayrı bir sorgu düğümü var (Pearl adresi kendisi yazmaz); düğüm sorgular, cevabın sonuna `[[stay-ok: Ad]]` / `[[stay-fail]]` koyar; arayüz işaretleri gizler, giriş
  o sohbet için geçerli olur. `STAY_VIA=server` yalnız sunucu, `STAY_VIA=pearl` yalnız Pearl kullanır.
  Botanik Hotel & Resort için API adresi yok.
