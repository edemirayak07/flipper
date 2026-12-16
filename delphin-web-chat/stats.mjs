// First-party chat statistics for the admin dashboard (/admin): conversion funnel and where
// visitors come from. One JSON line per event in data/events.jsonl. The visitor's IP address
// is only used to look up country / region / city and is never written to disk.

import { readFile, appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

export const EVENTS = new Set(["chat_start", "dates_selected", "guests_selected", "price_shown", "booking_click", "hotel_card_click", "message", "handoff_click"]);
const STEPS = [
  ["chat_start", "Sohbet başladı"],
  ["dates_selected", "Tarih verdi"],
  ["price_shown", "Fiyat gördü"],
  ["booking_click", "Rezervasyon / ödeme tıkladı"],
];
const TZ = "Europe/Istanbul";

export function device(ua = "") {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return "Tablet";
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return "Mobil";
  return "Masaüstü";
}
export function os(ua = "") {
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Android/i.test(ua)) return "Android";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Mac OS X|Macintosh/i.test(ua)) return "macOS";
  if (/Linux|CrOS/i.test(ua)) return "Linux";
  return "Diğer";
}

export async function recordEvent(file, entry) {
  await mkdir(dirname(file), { recursive: true });
  await appendFile(file, JSON.stringify(entry) + "\n");
}

async function readLines(file) {
  const raw = await readFile(file, "utf8").catch(() => "");
  const out = [];
  for (const line of raw.split("\n")) if (line.trim()) try { out.push(JSON.parse(line)); } catch {}
  return out;
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const day = (iso) => new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(new Date(iso));   // YYYY-MM-DD
const LANGS = { tr: "Türkçe", en: "İngilizce", de: "Almanca", ru: "Rusça", pl: "Lehçe", ro: "Romence", ar: "Arapça" };

export async function dashboardHtml({ eventsFile, feedbackFile, days, geoInfo }) {
  const since = days ? Date.now() - days * 86400e3 : 0;
  const events = (await readLines(eventsFile)).filter((e) => Date.parse(e.at) >= since);

  // One record per conversation; visitor attributes come from its chat_start event.
  const chats = new Map();
  const get = (id) => chats.get(id) || chats.set(id, { steps: {}, messages: 0 }).get(id);
  const cardClicks = new Map();
  const handoffs = new Map(), handoffChats = new Set();
  for (const e of events) {
    const c = get(e.chatId);
    if (e.event === "message") { c.messages++; continue; }
    if (e.event === "hotel_card_click") {
      const k = e.hotel || "?"; const v = cardClicks.get(k) || { price: 0, details: 0 };
      v[e.action === "details" ? "details" : "price"]++; cardClicks.set(k, v); continue;
    }
    if (e.event === "handoff_click") {
      const k = e.channel || "?"; const v = handoffs.get(k) || { n: 0, triggers: {} };
      v.n++; v.triggers[e.trigger || "?"] = (v.triggers[e.trigger || "?"] || 0) + 1; handoffs.set(k, v);
      handoffChats.add(e.chatId); continue;
    }
    if (e.event === "guests_selected") { c.adults = e.adults; c.children = e.children; continue; }
    if (!c.steps[e.event]) c.steps[e.event] = e;
    if (e.event === "chat_start") c.start = e;
    if (e.event === "dates_selected" && e.stay_nights) { c.nights = e.stay_nights; c.lead = e.days_until_checkin; }
  }
  const started = [...chats.values()].filter((c) => c.start);
  const n = started.length;
  const reached = (key) => started.filter((c) => c.steps[key]).length;
  const counts = STEPS.map(([k]) => reached(k));

  // Funnel
  const funnel = STEPS.map(([k, label], i) => {
    const v = counts[i], prev = i ? counts[i - 1] : v;
    return `<div class="step"><div class="lbl"><b>${i + 1}. ${label}</b><span>${v} sohbet · ${pct(v, n)}%${i ? ` · önceki adımdan ${pct(v, prev)}%` : ""}</span></div>
      <div class="bar"><i style="width:${pct(v, n)}%"></i></div></div>`;
  }).join("");

  // Breakdown by a visitor attribute
  const breakdown = (title, keyOf, limit = 12) => {
    const groups = new Map();
    for (const c of started) { const k = keyOf(c.start) || "Bilinmiyor"; (groups.get(k) || groups.set(k, []).get(k)).push(c); }
    const rows = [...groups.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, limit).map(([k, cs]) => {
      const r = (key) => cs.filter((c) => c.steps[key]).length;
      return `<tr><td>${esc(k)}</td><td class="n">${cs.length}</td><td class="n">${pct(cs.length, n)}%</td>
        <td class="n">${pct(r("dates_selected"), cs.length)}%</td><td class="n">${pct(r("price_shown"), cs.length)}%</td>
        <td class="n"><b>${pct(r("booking_click"), cs.length)}%</b> <small>(${r("booking_click")})</small></td></tr>`;
    }).join("");
    return `<section><h2>${title}</h2><table><tr><th></th><th class="n">Sohbet</th><th class="n">Pay</th><th class="n">Tarih</th><th class="n">Fiyat</th><th class="n">Rezervasyon</th></tr>
      ${rows || '<tr><td colspan="6">Veri yok</td></tr>'}</table></section>`;
  };

  // Daily chats and booking clicks
  const byDay = new Map();
  for (const c of started) {
    const d = day(c.start.at); const v = byDay.get(d) || { chats: 0, bookings: 0 };
    v.chats++; if (c.steps.booking_click) v.bookings++; byDay.set(d, v);
  }
  const dayRows = [...byDay.entries()].sort().slice(-60);
  const maxDay = Math.max(1, ...dayRows.map(([, v]) => v.chats));
  const chart = dayRows.map(([d, v]) => `<div class="col" title="${d}: ${v.chats} sohbet, ${v.bookings} rezervasyon tıklaması">
    <i style="height:${(v.chats / maxDay) * 100}%"><u style="height:${v.chats ? (v.bookings / v.chats) * 100 : 0}%"></u></i><span>${d.slice(8)}</span></div>`).join("");

  // Stay details from the date / guest pickers
  const withNights = started.filter((c) => c.nights);
  const avg = (arr, f) => (arr.length ? Math.round((arr.reduce((s, x) => s + f(x), 0) / arr.length) * 10) / 10 : "–");
  const withGuests = started.filter((c) => c.adults);
  const messages = [...chats.values()].reduce((s, c) => s + c.messages, 0);

  // Feedback summary
  const fb = new Map();
  for (const f of await readLines(feedbackFile)) if (Date.parse(f.at) >= since) fb.set(`${f.chatId}|${f.messageId}`, f.rating);
  const up = [...fb.values()].filter((r) => r === "up").length, down = fb.size - up;

  const CH = { whatsapp: "WhatsApp", callback: "Sizi arayalım formu", phone: "Telefon" };
  const TR = { header: "üst menü", asked: "misafir istedi", bot_redirect: "asistan yönlendirdi", handoff: "asistan devretti", error: "hata", limit: "mesaj sınırı", feedback: "👎 sonrası" };
  const handoffRows = [...handoffs.entries()].sort((a, b) => b[1].n - a[1].n).map(([k, v]) =>
    `<tr><td>${esc(CH[k] || k)}</td><td class="n">${v.n}</td><td>${esc(Object.entries(v.triggers).sort((a, b) => b[1] - a[1]).map(([t, c]) => `${TR[t] || t} ${c}`).join(", "))}</td></tr>`).join("");
  const hotelRows = [...cardClicks.entries()].sort((a, b) => b[1].price + b[1].details - a[1].price - a[1].details)
    .map(([h, v]) => `<tr><td>${esc(h)}</td><td class="n">${v.price}</td><td class="n">${v.details}</td></tr>`).join("");

  const range = (d, label) => `<a class="${days === d ? "on" : ""}" href="?days=${d}">${label}</a>`;
  const kpi = (label, value, sub = "") => `<div class="kpi"><span>${label}</span><b>${value}</b><small>${sub}</small></div>`;

  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Flipper paneli</title>
<style>
  body{font:14px system-ui,sans-serif;margin:0;color:#0b2239;background:#f4f8fb}
  header{background:#0b2a4a;color:#fff;padding:14px 24px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
  header h1{font-size:18px;margin:0;flex:1}header a{color:#bfe8ff}
  main{padding:20px 24px;max-width:1200px;margin:auto}
  .ranges a{padding:5px 10px;border-radius:8px;background:#fff;border:1px solid #d5e3ee;color:#0b2239;text-decoration:none;margin-right:4px}
  .ranges a.on{background:#1e9be0;color:#fff;border-color:#1e9be0}
  .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:18px 0}
  .kpi,section{background:#fff;border:1px solid #d5e3ee;border-radius:14px;padding:14px 16px}
  .kpi span{display:block;color:#567;font-size:12.5px}.kpi b{font-size:24px}.kpi small{display:block;color:#567}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px;margin-top:16px}
  h2{font-size:15px;margin:0 0 10px}
  .step{margin-bottom:12px}.lbl{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.lbl span{color:#567}
  .bar{height:14px;background:#e6f2fa;border-radius:7px;overflow:hidden;margin-top:4px}.bar i{display:block;height:100%;background:linear-gradient(90deg,#46c3ff,#0d6fb8)}
  table{border-collapse:collapse;width:100%}td,th{padding:6px 8px;border-bottom:1px solid #edf3f8;text-align:left}th{color:#567;font-weight:600;font-size:12.5px}
  .n{text-align:right;white-space:nowrap}small{color:#789}
  .chart{display:flex;align-items:flex-end;gap:3px;height:160px;padding-top:6px;overflow-x:auto}
  .chart .col{flex:1 0 14px;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}
  .chart i{display:flex;flex-direction:column;justify-content:flex-end;width:100%;background:#9fd8f7;border-radius:4px 4px 0 0;min-height:2px}
  .chart u{display:block;background:#0d6fb8;border-radius:4px 4px 0 0}.chart span{font-size:10px;color:#789;margin-top:2px}
  .legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 4px 0 10px}
  .note{color:#678;font-size:12.5px;margin-top:20px}
</style>
<header><h1>🐬 Flipper paneli</h1><a href="/admin/topics">Misafirler ne soruyor?</a><a href="/admin/feedback">Geri bildirimler (👍 ${up} · 👎 ${down})</a></header>
<main>
  <div class="ranges">${range(7, "Son 7 gün")}${range(30, "Son 30 gün")}${range(90, "Son 90 gün")}${range(0, "Tümü")}</div>
  <div class="kpis">
    ${kpi("Sohbet", n)}
    ${kpi("Mesaj", messages, n ? `sohbet başına ${Math.round((messages / n) * 10) / 10}` : "")}
    ${kpi("Fiyat görme oranı", pct(counts[2], n) + "%", `${counts[2]} sohbet`)}
    ${kpi("Rezervasyon tıklama oranı", pct(counts[3], n) + "%", `${counts[3]} sohbet`)}
    ${kpi("Ort. konaklama", avg(withNights, (c) => c.nights) + " gece", `girişe ort. ${avg(withNights, (c) => c.lead)} gün`)}
    ${kpi("Memnuniyet", fb.size ? pct(up, fb.size) + "%" : "–", `${fb.size} oy`)}
  </div>
  <div class="grid">
    <section><h2>Dönüşüm hunisi</h2>${funnel}</section>
    <section><h2>Günlük sohbetler</h2><div class="legend"><i style="background:#9fd8f7"></i>Sohbet<i style="background:#0d6fb8"></i>Rezervasyon tıklaması</div>
      <div class="chart">${chart || "<p>Veri yok</p>"}</div></section>
    ${breakdown("Ülke", (s) => s.countryName || s.country)}
    ${breakdown("Şehir", (s) => (s.city ? `${s.city}${s.countryName ? ", " + s.countryName : ""}` : ""))}
    ${breakdown("Sohbet dili", (s) => LANGS[s.lang] || s.lang)}
    ${breakdown("Kaynak", (s) => s.source)}
    ${breakdown("Cihaz", (s) => s.device)}
    ${breakdown("İşletim sistemi", (s) => s.os)}
    <section><h2>Otel kartları</h2><table><tr><th>Otel</th><th class="n">Fiyat sor</th><th class="n">İncele</th></tr>${hotelRows || '<tr><td colspan="3">Veri yok</td></tr>'}</table></section>
    <section><h2>Temsilciye geçiş</h2><table><tr><th>Kanal</th><th class="n">Tıklama</th><th>Nereden</th></tr>${handoffRows || '<tr><td colspan="3">Veri yok</td></tr>'}</table>
      <p class="note" style="margin-top:8px">${handoffChats.size} sohbette tıklandı${n ? ` (%${((handoffChats.size / n) * 100).toFixed(1)})` : ""}.</p></section>
    <section><h2>Misafir profili</h2><table>
      <tr><td>Kişi bilgisi veren sohbet</td><td class="n">${withGuests.length}</td></tr>
      <tr><td>Ort. yetişkin</td><td class="n">${avg(withGuests, (c) => c.adults || 0)}</td></tr>
      <tr><td>Çocuklu aile oranı</td><td class="n">${withGuests.length ? pct(withGuests.filter((c) => c.children > 0).length, withGuests.length) + "%" : "–"}</td></tr>
      <tr><td>Tarih veren sohbet</td><td class="n">${withNights.length}</td></tr>
    </table></section>
  </div>
  <p class="note">Konum, ziyaretçinin IP adresinden bulunur; IP adresi kaydedilmez. Yaş ve cinsiyet IP'den çıkarılamaz.
  Tarih ve kişi bilgisi yalnızca seçicilerle verilenlerden hesaplanır. Saat dilimi: ${TZ}.
  ${geoInfo ? `IP konumu: <a href="https://db-ip.com">IP Geolocation by DB-IP</a> (${esc(geoInfo.built)}).` : "<b>IP konum veritabanı yüklü değil</b>; ülke ve şehir boş kalır."}</p>
</main>`;
}
