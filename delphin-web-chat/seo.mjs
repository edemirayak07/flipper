// SEO / AEO: per-language page head, structured data, the /about page (FAQ), robots.txt,
// sitemap.xml and llms.txt. Everything here is plain facts about Flipper; keep it true.
export const SITE = (process.env.SITE_URL || "https://flipper.delphinhotel.com").replace(/\/$/, "");
export const LANGS = ["tr", "en", "de", "ru", "pl", "ro", "ar"];
const LOCALE = { tr: "tr_TR", en: "en_GB", de: "de_DE", ru: "ru_RU", pl: "pl_PL", ro: "ro_RO", ar: "ar_AR" };

export const HOTELS = [
  { name: "Delphin Imperial", slug: "delphin-imperial", area: "Lara", city: "Antalya" },
  { name: "Delphin Be Grand Resort", slug: "delphin-be-grand-resort", area: "Lara", city: "Antalya" },
  { name: "Delphin Palace", slug: "delphin-palace", area: "Lara", city: "Antalya" },
  { name: "Delphin Diva", slug: "delphin-diva", area: "Lara", city: "Antalya" },
  { name: "Delphin Botanik Hotel & Resort", slug: "botanik-hotel-resort", area: "Okurcalar", city: "Alanya" },
  { name: "Delphin Botanik Platinum", slug: "botanik-platinum", area: "Okurcalar", city: "Alanya" },
];
const hotelUrl = (h, lang) => `https://www.delphinhotel.com/${lang === "tr" ? "tr" : "en"}/${h.slug}`;

const T = {
  tr: {
    title: "Flipper · Delphin Hotels yapay zekâ misafir asistanı",
    description: "Flipper, Delphin Hotels'in 7/24 yapay zekâ misafir asistanı. Antalya Lara ve Alanya'daki 5 yıldızlı Delphin otelleri hakkında sorun, müsaitlik ve fiyatlara bakın, rezervasyon yapın.",
    h1: "Flipper, Delphin Hotels misafir asistanı",
    about: "Flipper hakkında", start: "Flipper ile sohbete başla", hotelsTitle: "Oteller", faqTitle: "Sık sorulan sorular",
    intro: "Flipper, Delphin Hotels'in web sitesindeki yapay zekâ misafir asistanıdır. Otellerimiz, odalar, olanaklar, müsaitlik ve fiyatlar hakkındaki sorularınızı günün her saatinde ve hangi dilde yazarsanız o dilde yanıtlar.",
    faq: [
      ["Flipper nedir?", "Flipper, Delphin Hotels'in yapay zekâ misafir asistanıdır. Web sitesindeki sohbet penceresinden otellerimizle ilgili sorularınızı 7/24 yanıtlar, müsaitlik ve fiyatları gösterir, rezervasyonunuzu hazırlar."],
      ["Flipper hangi oteller hakkında bilgi verir?", "Antalya Lara'daki Delphin Imperial, Delphin Be Grand Resort, Delphin Palace ve Delphin Diva ile Alanya Okurcalar'daki Delphin Botanik Hotel & Resort ve Delphin Botanik Platinum. Tüm otellerimiz 5 yıldızlıdır."],
      ["Flipper ile rezervasyon yapabilir miyim?", "Evet. Otel, tarih ve kişi sayısını söylediğinizde Flipper müsait odaları ve fiyat seçeneklerini gösterir; seçtiğiniz oda için rezervasyonu hazırlayıp güvenli ödeme linkini paylaşır."],
      ["Mevcut rezervasyonumu sorgulayabilir miyim?", "Evet. Rezervasyonunuzun durumunu öğrenebilir, ödeme linkini yeniden isteyebilirsiniz. Değişiklik ve iptal için Flipper sizi ekibimize yönlendirir."],
      ["Flipper hangi dilleri konuşur?", "Flipper'a hangi dilde yazarsanız o dilde yanıt verir; yazılı dil kısıtı yoktur. Sohbet ekranı Türkçe, İngilizce, Almanca, Rusça, Lehçe, Rumence ve Arapça olarak kullanılabilir."],
      ["Oteldeyim, Flipper bana nasıl yardımcı olur?", "Konaklayan misafir girişiyle (otel, oda numarası ve doğum tarihi) giriş yaparsanız Flipper sizi tanır ve otelin olanakları, programı ve hizmetleri hakkında size özel yardımcı olur."],
      ["Bir temsilciyle görüşebilir miyim?", "Evet. Sohbetteki \"Temsilciyle görüş\" butonundan WhatsApp'tan devam edebilir ya da sizi aramamızı isteyebilirsiniz."],
    ],
  },
  en: {
    title: "Flipper · Delphin Hotels AI guest assistant",
    description: "Flipper is the 24/7 AI guest assistant of Delphin Hotels. Ask about the 5-star Delphin hotels in Lara, Antalya and Alanya, check availability and prices, and book your stay.",
    h1: "Flipper, the Delphin Hotels guest assistant",
    about: "About Flipper", start: "Start a chat with Flipper", hotelsTitle: "Hotels", faqTitle: "Frequently asked questions",
    intro: "Flipper is the AI guest assistant on the Delphin Hotels website. It answers questions about our hotels, rooms, facilities, availability and prices around the clock, in whatever language you write in.",
    faq: [
      ["What is Flipper?", "Flipper is the AI guest assistant of Delphin Hotels. In the chat on the website it answers questions about our hotels 24/7, shows availability and prices, and prepares your booking."],
      ["Which hotels does Flipper know about?", "Delphin Imperial, Delphin Be Grand Resort, Delphin Palace and Delphin Diva in Lara, Antalya, and Delphin Botanik Hotel & Resort and Delphin Botanik Platinum in Okurcalar, Alanya. All our hotels are 5-star."],
      ["Can I book with Flipper?", "Yes. Tell Flipper the hotel, dates and number of guests; it shows the available rooms and rate options, prepares the booking for the room you choose and shares a secure payment link."],
      ["Can I check an existing booking?", "Yes. You can ask for the status of your booking or for the payment link again. For changes and cancellations Flipper puts you in touch with our team."],
      ["Which languages does Flipper speak?", "Flipper replies in whatever language you write in; there is no limit on written languages. The chat screen itself is available in Turkish, English, German, Russian, Polish, Romanian and Arabic."],
      ["I'm staying at the hotel. How can Flipper help?", "Sign in as a staying guest (hotel, room number and date of birth) and Flipper knows who you are and helps with the hotel's facilities, programme and services."],
      ["Can I talk to a person?", "Yes. Use \"Talk to a person\" in the chat to continue on WhatsApp or ask us to call you back."],
    ],
  },
  de: {
    title: "Flipper · KI-Gästeassistent von Delphin Hotels",
    description: "Flipper ist der KI-Gästeassistent von Delphin Hotels, rund um die Uhr. Fragen Sie zu den 5-Sterne-Hotels in Lara (Antalya) und Alanya, prüfen Sie Verfügbarkeit und Preise und buchen Sie.",
    h1: "Flipper, der Gästeassistent von Delphin Hotels",
    about: "Über Flipper", start: "Chat mit Flipper starten", hotelsTitle: "Hotels", faqTitle: "Häufige Fragen",
    intro: "Flipper ist der KI-Gästeassistent auf der Website von Delphin Hotels. Er beantwortet Fragen zu unseren Hotels, Zimmern, Einrichtungen, Verfügbarkeit und Preisen rund um die Uhr – in jeder Sprache, in der Sie schreiben.",
    faq: [
      ["Was ist Flipper?", "Flipper ist der KI-Gästeassistent von Delphin Hotels. Im Chat auf der Website beantwortet er rund um die Uhr Fragen zu unseren Hotels, zeigt Verfügbarkeit und Preise und bereitet Ihre Buchung vor."],
      ["Über welche Hotels weiß Flipper Bescheid?", "Delphin Imperial, Delphin Be Grand Resort, Delphin Palace und Delphin Diva in Lara (Antalya) sowie Delphin Botanik Hotel & Resort und Delphin Botanik Platinum in Okurcalar (Alanya). Alle unsere Hotels haben 5 Sterne."],
      ["Kann ich mit Flipper buchen?", "Ja. Nennen Sie Hotel, Reisedaten und Personenzahl; Flipper zeigt freie Zimmer und Tarife, bereitet die Buchung für das gewählte Zimmer vor und teilt einen sicheren Zahlungslink."],
      ["Kann ich eine bestehende Buchung abfragen?", "Ja. Sie können den Status Ihrer Buchung erfragen oder den Zahlungslink erneut anfordern. Für Änderungen und Stornierungen verbindet Flipper Sie mit unserem Team."],
      ["Welche Sprachen spricht Flipper?", "Flipper antwortet in der Sprache, in der Sie schreiben; es gibt keine Einschränkung bei geschriebenen Sprachen. Die Chat-Oberfläche gibt es auf Türkisch, Englisch, Deutsch, Russisch, Polnisch, Rumänisch und Arabisch."],
      ["Ich wohne gerade im Hotel. Wie hilft mir Flipper?", "Melden Sie sich als Hotelgast an (Hotel, Zimmernummer und Geburtsdatum); dann kennt Flipper Sie und hilft persönlich zu Einrichtungen, Programm und Services des Hotels."],
      ["Kann ich mit einem Mitarbeiter sprechen?", "Ja. Über „Mit Mitarbeiter sprechen“ im Chat können Sie per WhatsApp weitermachen oder einen Rückruf anfordern."],
    ],
  },
  ru: {
    title: "Flipper · ИИ-ассистент для гостей Delphin Hotels",
    description: "Flipper — круглосуточный ИИ-ассистент Delphin Hotels. Спросите о 5-звёздочных отелях Delphin в Ларе (Анталья) и Аланье, проверьте наличие мест и цены и забронируйте отдых.",
    h1: "Flipper — ассистент для гостей Delphin Hotels",
    about: "О Flipper", start: "Начать чат с Flipper", hotelsTitle: "Отели", faqTitle: "Частые вопросы",
    intro: "Flipper — ИИ-ассистент для гостей на сайте Delphin Hotels. Он круглосуточно отвечает на вопросы об отелях, номерах, услугах, наличии мест и ценах на любом языке, на котором вы пишете.",
    faq: [
      ["Что такое Flipper?", "Flipper — ИИ-ассистент для гостей Delphin Hotels. В чате на сайте он круглосуточно отвечает на вопросы об отелях, показывает наличие мест и цены и готовит бронирование."],
      ["О каких отелях знает Flipper?", "Delphin Imperial, Delphin Be Grand Resort, Delphin Palace и Delphin Diva в Ларе (Анталья), а также Delphin Botanik Hotel & Resort и Delphin Botanik Platinum в Окурджаларе (Аланья). Все наши отели — 5 звёзд."],
      ["Можно ли забронировать через Flipper?", "Да. Укажите отель, даты и число гостей — Flipper покажет свободные номера и тарифы, подготовит бронирование выбранного номера и пришлёт защищённую ссылку на оплату."],
      ["Можно ли проверить существующее бронирование?", "Да. Можно узнать статус бронирования или снова запросить ссылку на оплату. Для изменений и отмены Flipper свяжет вас с нашей командой."],
      ["На каких языках говорит Flipper?", "Flipper отвечает на том языке, на котором вы пишете; ограничений по языку нет. Сам интерфейс чата доступен на турецком, английском, немецком, русском, польском, румынском и арабском."],
      ["Я живу в отеле. Чем поможет Flipper?", "Войдите как гость отеля (отель, номер комнаты и дата рождения) — Flipper узнает вас и поможет с услугами, программой и сервисами отеля."],
      ["Можно ли поговорить с сотрудником?", "Да. Кнопка «Связаться с сотрудником» в чате позволяет продолжить в WhatsApp или заказать обратный звонок."],
    ],
  },
  pl: {
    title: "Flipper · asystent AI dla gości Delphin Hotels",
    description: "Flipper to całodobowy asystent AI Delphin Hotels. Zapytaj o 5-gwiazdkowe hotele Delphin w Larze (Antalya) i Alanyi, sprawdź dostępność i ceny oraz zarezerwuj pobyt.",
    h1: "Flipper, asystent gości Delphin Hotels",
    about: "O Flipperze", start: "Rozpocznij czat z Flipperem", hotelsTitle: "Hotele", faqTitle: "Najczęstsze pytania",
    intro: "Flipper to asystent AI dla gości na stronie Delphin Hotels. Przez całą dobę, w każdym języku, w którym piszesz, odpowiada na pytania o hotele, pokoje, udogodnienia, dostępność i ceny.",
    faq: [
      ["Czym jest Flipper?", "Flipper to asystent AI dla gości Delphin Hotels. W czacie na stronie całą dobę odpowiada na pytania o nasze hotele, pokazuje dostępność i ceny oraz przygotowuje rezerwację."],
      ["O jakich hotelach wie Flipper?", "Delphin Imperial, Delphin Be Grand Resort, Delphin Palace i Delphin Diva w Larze (Antalya) oraz Delphin Botanik Hotel & Resort i Delphin Botanik Platinum w Okurcalar (Alanya). Wszystkie nasze hotele mają 5 gwiazdek."],
      ["Czy mogę zarezerwować przez Flippera?", "Tak. Podaj hotel, daty i liczbę osób — Flipper pokaże wolne pokoje i taryfy, przygotuje rezerwację wybranego pokoju i udostępni bezpieczny link do płatności."],
      ["Czy mogę sprawdzić istniejącą rezerwację?", "Tak. Możesz zapytać o status rezerwacji lub ponownie poprosić o link do płatności. W sprawie zmian i anulowania Flipper skontaktuje Cię z naszym zespołem."],
      ["W jakich językach mówi Flipper?", "Flipper odpowiada w języku, w którym piszesz; nie ma ograniczeń co do języka. Sam ekran czatu jest dostępny po turecku, angielsku, niemiecku, rosyjsku, polsku, rumuńsku i arabsku."],
      ["Mieszkam w hotelu. Jak pomoże mi Flipper?", "Zaloguj się jako gość hotelu (hotel, numer pokoju i data urodzenia), a Flipper rozpozna Cię i pomoże w sprawie udogodnień, programu i usług hotelu."],
      ["Czy mogę porozmawiać z konsultantem?", "Tak. Przyciskiem „Porozmawiaj z konsultantem” w czacie możesz kontynuować na WhatsAppie lub poprosić o oddzwonienie."],
    ],
  },
  ro: {
    title: "Flipper · asistentul AI pentru oaspeții Delphin Hotels",
    description: "Flipper este asistentul AI non-stop al Delphin Hotels. Întrebați despre hotelurile Delphin de 5 stele din Lara (Antalya) și Alanya, verificați disponibilitatea și prețurile și rezervați.",
    h1: "Flipper, asistentul oaspeților Delphin Hotels",
    about: "Despre Flipper", start: "Începeți o conversație cu Flipper", hotelsTitle: "Hoteluri", faqTitle: "Întrebări frecvente",
    intro: "Flipper este asistentul AI pentru oaspeți de pe site-ul Delphin Hotels. Răspunde non-stop, în orice limbă scrieți, la întrebări despre hoteluri, camere, facilități, disponibilitate și prețuri.",
    faq: [
      ["Ce este Flipper?", "Flipper este asistentul AI pentru oaspeții Delphin Hotels. În chatul de pe site răspunde non-stop la întrebări despre hotelurile noastre, arată disponibilitatea și prețurile și pregătește rezervarea."],
      ["Despre ce hoteluri știe Flipper?", "Delphin Imperial, Delphin Be Grand Resort, Delphin Palace și Delphin Diva în Lara (Antalya), plus Delphin Botanik Hotel & Resort și Delphin Botanik Platinum în Okurcalar (Alanya). Toate hotelurile noastre sunt de 5 stele."],
      ["Pot rezerva prin Flipper?", "Da. Spuneți-i hotelul, datele și numărul de persoane; Flipper arată camerele și tarifele disponibile, pregătește rezervarea pentru camera aleasă și trimite un link de plată securizat."],
      ["Pot verifica o rezervare existentă?", "Da. Puteți afla starea rezervării sau cere din nou linkul de plată. Pentru modificări și anulări, Flipper vă pune în legătură cu echipa noastră."],
      ["Ce limbi vorbește Flipper?", "Flipper răspunde în limba în care scrieți; nu există nicio restricție de limbă. Ecranul de chat este disponibil în turcă, engleză, germană, rusă, poloneză, română și arabă."],
      ["Sunt cazat la hotel. Cum mă ajută Flipper?", "Autentificați-vă ca oaspete cazat (hotel, numărul camerei și data nașterii), iar Flipper vă recunoaște și vă ajută cu facilitățile, programul și serviciile hotelului."],
      ["Pot vorbi cu o persoană?", "Da. Din butonul „Vorbiți cu o persoană” din chat puteți continua pe WhatsApp sau cere să vă sunăm."],
    ],
  },
  ar: {
    title: "Flipper · المساعد الذكي لضيوف Delphin Hotels",
    description: "Flipper هو المساعد الذكي لضيوف Delphin Hotels على مدار الساعة. اسأل عن فنادق دلفين ذات الخمس نجوم في لارا (أنطاليا) وألانيا، وتحقق من التوفر والأسعار واحجز إقامتك.",
    h1: "Flipper، مساعد ضيوف Delphin Hotels",
    about: "عن Flipper", start: "ابدأ المحادثة مع Flipper", hotelsTitle: "الفنادق", faqTitle: "الأسئلة الشائعة",
    intro: "Flipper هو المساعد الذكي للضيوف على موقع Delphin Hotels. يجيب على مدار الساعة وبأي لغة تكتب بها عن الفنادق والغرف والمرافق والتوفر والأسعار.",
    faq: [
      ["ما هو Flipper؟", "Flipper هو المساعد الذكي لضيوف Delphin Hotels. يجيب في نافذة المحادثة على الموقع على مدار الساعة عن أسئلتك حول فنادقنا، ويعرض التوفر والأسعار ويجهّز حجزك."],
      ["عن أي فنادق يعرف Flipper؟", "Delphin Imperial وDelphin Be Grand Resort وDelphin Palace وDelphin Diva في لارا (أنطاليا)، وDelphin Botanik Hotel & Resort وDelphin Botanik Platinum في أوكورجالار (ألانيا). جميع فنادقنا من فئة الخمس نجوم."],
      ["هل يمكنني الحجز عبر Flipper؟", "نعم. أخبر Flipper بالفندق والتواريخ وعدد الضيوف، فيعرض الغرف والأسعار المتاحة ويجهّز حجز الغرفة التي تختارها ويرسل رابط دفع آمن."],
      ["هل يمكنني الاستعلام عن حجز قائم؟", "نعم. يمكنك معرفة حالة حجزك أو طلب رابط الدفع مرة أخرى. للتعديل أو الإلغاء يوصلك Flipper بفريقنا."],
      ["ما اللغات التي يتحدثها Flipper؟", "يرد Flipper باللغة التي تكتب بها، ولا يوجد أي قيد على اللغة. واجهة المحادثة نفسها متاحة بالتركية والإنجليزية والألمانية والروسية والبولندية والرومانية والعربية."],
      ["أنا مقيم في الفندق. كيف يساعدني Flipper؟", "سجّل الدخول كضيف مقيم (الفندق ورقم الغرفة وتاريخ الميلاد)، فيتعرّف عليك Flipper ويساعدك في مرافق الفندق وبرنامجه وخدماته."],
      ["هل يمكنني التحدث مع موظف؟", "نعم. من زر «تحدث مع شخص» في المحادثة يمكنك المتابعة عبر واتساب أو طلب أن نتصل بك."],
    ],
  },
};
export const ABOUT_LABEL = Object.fromEntries(LANGS.map((l) => [l, T[l].about]));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

// Language for a page: ?lang= wins, then the browser's Accept-Language, then English.
export function pickLang(url, req) {
  const q = url.searchParams.get("lang");
  if (LANGS.includes(q)) return { lang: q, explicit: true };
  const accept = String(req.headers["accept-language"] || "").toLowerCase().split(",").map((s) => s.trim().slice(0, 2));
  return { lang: accept.find((l) => LANGS.includes(l)) || "en", explicit: false };
}

const ORG = { "@type": "Organization", "@id": `${SITE}/#org`, name: "Delphin Hotels", url: "https://www.delphinhotel.com/" };
const hotelLd = (lang) => HOTELS.map((h) => ({
  "@type": "Resort", name: h.name, url: hotelUrl(h, lang), starRating: { "@type": "Rating", ratingValue: 5 },
  address: { "@type": "PostalAddress", addressLocality: `${h.area}, ${h.city}`, addressRegion: "Antalya", addressCountry: "TR" },
  brand: { "@id": `${SITE}/#org` },
}));

function alternates(path) {
  return LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${path}?lang=${l}" />`).join("\n")
    + `\n<link rel="alternate" hreflang="x-default" href="${SITE}${path}" />`;
}
function socialTags(t, lang, pageUrl) {
  return `<meta name="description" content="${esc(t.description)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Flipper · Delphin Hotels" />
<meta property="og:title" content="${esc(t.title)}" />
<meta property="og:description" content="${esc(t.description)}" />
<meta property="og:url" content="${pageUrl}" />
<meta property="og:image" content="${SITE}/flipper-full.png" />
<meta property="og:locale" content="${LOCALE[lang]}" />
${LANGS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${LOCALE[l]}" />`).join("\n")}
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(t.title)}" />
<meta name="twitter:description" content="${esc(t.description)}" />
<meta name="twitter:image" content="${SITE}/flipper-full.png" />`;
}

// The chat page: head, structured data and a crawlable heading in the page's language.
export function renderIndex(html, url, req) {
  const { lang, explicit } = pickLang(url, req);
  const t = T[lang];
  const pageUrl = explicit ? `${SITE}/?lang=${lang}` : `${SITE}/`;
  const head = `<title>${esc(t.title)}</title>
<link rel="canonical" href="${pageUrl}" />
${alternates("/")}
${socialTags(t, lang, pageUrl)}
<link rel="apple-touch-icon" href="flipper-icon.png" />
${ld({
    "@context": "https://schema.org",
    "@graph": [
      ORG,
      { "@type": "WebSite", "@id": `${SITE}/#site`, url: `${SITE}/`, name: "Flipper · Delphin Hotels", inLanguage: LANGS, publisher: { "@id": `${SITE}/#org` } },
      { "@type": "WebApplication", name: "Flipper", url: pageUrl, description: t.description, applicationCategory: "TravelApplication",
        operatingSystem: "Any", browserRequirements: "Requires JavaScript", inLanguage: LANGS, provider: { "@id": `${SITE}/#org` },
        image: `${SITE}/flipper-full.png`, about: hotelLd(lang) },
    ],
  })}`;
  return html
    .replace('<html lang="tr">', `<html lang="${lang}"${lang === "ar" ? ' dir="rtl"' : ""}>`)
    .replace("<title>Flipper · Delphin Hotels</title>", head)
    .replace('<h1 data-i18n="welcomeTitle"></h1>', `<h1 data-i18n="welcomeTitle">${esc(t.h1)}</h1>`)
    .replace('<p data-i18n="welcomeSub"></p>', `<p data-i18n="welcomeSub">${esc(t.intro)}</p>`)
    .replace('<a id="aboutLink" href="/about"></a>', `<a id="aboutLink" href="/about?lang=${lang}">${esc(t.about)}</a>`);
}

// /about: what Flipper is, the hotels and the FAQ, as plain HTML for search engines and AI answers.
export function renderAbout(url, req) {
  const { lang, explicit } = pickLang(url, req);
  const t = T[lang];
  const pageUrl = explicit ? `${SITE}/about?lang=${lang}` : `${SITE}/about`;
  return `<!doctype html>
<html lang="${lang}"${lang === "ar" ? ' dir="rtl"' : ""}>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="theme-color" content="#0b2a4a" />
<title>${esc(t.about)} · ${esc(t.title)}</title>
<link rel="canonical" href="${pageUrl}" />
${alternates("/about")}
${socialTags(t, lang, pageUrl)}
<link rel="icon" type="image/png" href="/flipper-icon.png" />
${ld({
    "@context": "https://schema.org",
    "@graph": [
      ORG,
      { "@type": "FAQPage", url: pageUrl, inLanguage: lang,
        mainEntity: t.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      { "@type": "ItemList", name: t.hotelsTitle, itemListElement: hotelLd(lang).map((h, i) => ({ "@type": "ListItem", position: i + 1, item: h })) },
    ],
  })}
<style>
  :root { --bg:#f3f9fd; --panel:#fff; --text:#10273d; --muted:#5d7489; --accent:#0d6fb8; --border:#d5e6f2; }
  @media (prefers-color-scheme: dark) { :root { --bg:#071a2e; --panel:#0d2640; --text:#e4f1fb; --muted:#8aa9c2; --accent:#5cc4ff; --border:#183a5a; } }
  body { margin:0; background:var(--bg); color:var(--text); font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }
  main { max-width:760px; margin:0 auto; padding:32px 16px 64px; }
  header { display:flex; align-items:center; gap:14px; }
  header img { width:64px; height:64px; }
  h1 { font-size:1.7rem; line-height:1.25; margin:0; }
  h2 { font-size:1.2rem; margin:36px 0 12px; }
  p.lead { color:var(--muted); font-size:1.05rem; }
  .cta { display:inline-block; margin:8px 0 4px; padding:12px 22px; border-radius:999px; background:var(--accent); color:#fff; text-decoration:none; font-weight:600; }
  ul.hotels { list-style:none; padding:0; display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:10px; }
  ul.hotels li { background:var(--panel); border:1px solid var(--border); border-radius:12px; padding:12px 14px; }
  ul.hotels a { color:var(--text); font-weight:600; text-decoration:none; }
  ul.hotels span { display:block; color:var(--muted); font-size:.9rem; }
  details { background:var(--panel); border:1px solid var(--border); border-radius:12px; padding:12px 16px; margin:8px 0; }
  summary { cursor:pointer; font-weight:600; }
  nav.langs { margin-top:40px; display:flex; flex-wrap:wrap; gap:10px; font-size:.9rem; }
  nav.langs a { color:var(--accent); }
</style>
</head>
<body>
<main>
  <header><img src="/flipper-icon.png" alt="Flipper" width="64" height="64" /><h1>${esc(t.h1)}</h1></header>
  <p class="lead">${esc(t.intro)}</p>
  <a class="cta" href="/?lang=${lang}">${esc(t.start)}</a>
  <h2>${esc(t.hotelsTitle)}</h2>
  <ul class="hotels">${HOTELS.map((h) => `<li><a href="${hotelUrl(h, lang)}" rel="noopener">${esc(h.name)}</a><span>${esc(h.area)}, ${esc(h.city)} · 5★</span></li>`).join("")}</ul>
  <h2>${esc(t.faqTitle)}</h2>
  ${t.faq.map(([q, a], i) => `<details${i === 0 ? " open" : ""}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n  ")}
  <nav class="langs" aria-label="Language">${LANGS.map((l) => `<a href="/about?lang=${l}" hreflang="${l}" lang="${l}">${esc(T[l].about)}</a>`).join("")}</nav>
</main>
</body>
</html>`;
}

export function robotsTxt() {
  return `# Flipper · Delphin Hotels
User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin

# AI answer engines are welcome to read the public pages.
User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: PerplexityBot
User-agent: Google-Extended
Allow: /
Disallow: /api/
Disallow: /admin

Sitemap: ${SITE}/sitemap.xml
`;
}

export function sitemapXml() {
  const day = new Date().toISOString().slice(0, 10);
  const entry = (path) => LANGS.map((l) => `  <url>
    <loc>${SITE}${path}?lang=${l}</loc>
    <lastmod>${day}</lastmod>
${LANGS.map((a) => `    <xhtml:link rel="alternate" hreflang="${a}" href="${SITE}${path}?lang=${a}" />`).join("\n")}
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${path}" />
  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url><loc>${SITE}/</loc><lastmod>${day}</lastmod></url>
  <url><loc>${SITE}/about</loc><lastmod>${day}</lastmod></url>
${entry("/")}
${entry("/about")}
</urlset>
`;
}

// llms.txt (https://llmstxt.org): a short, plain summary for AI assistants.
export function llmsTxt() {
  const t = T.en;
  return `# Flipper · Delphin Hotels

> ${t.intro}

Flipper is a chat on ${SITE}/. It is run by Delphin Hotels (https://www.delphinhotel.com/).

## Hotels
${HOTELS.map((h) => `- [${h.name}](${hotelUrl(h, "en")}): 5-star, ${h.area}, ${h.city}, Turkey`).join("\n")}

## What Flipper does
${t.faq.map(([q, a]) => `- **${q}** ${a}`).join("\n")}

## Pages
- [Chat with Flipper](${SITE}/): the assistant (needs JavaScript)
${LANGS.map((l) => `- [${T[l].about}](${SITE}/about?lang=${l}): FAQ in ${l}`).join("\n")}
`;
}
