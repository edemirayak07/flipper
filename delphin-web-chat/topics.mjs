// "What do guests ask most?" for /admin/topics.
//  - Guests' typed questions are kept in data/questions.jsonl with e-mail addresses and phone /
//    card / booking numbers masked, and dropped after QUESTIONS_KEEP_DAYS (default 90).
//  - A keyword report (5 languages) is always available, free and instant.
//  - With ANTHROPIC_API_KEY set, Claude groups the questions into topics and lists what the
//    Pearl's knowledge base and the website are missing. Runs weekly and on demand.

import { readFile, writeFile, appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

export const KEEP_DAYS = Number(process.env.QUESTIONS_KEEP_DAYS || 90);
const MODEL = "claude-opus-5-5";
const MAX_QUESTIONS = 1500;

// --- storage ---
export function maskPII(text) {
  return String(text)
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[e-posta]")
    .replace(/\b[A-Z]{0,4}\d[\dA-Z-]{5,}\b/g, (m) => (/\d{3,}/.test(m) ? "[kod]" : m))   // booking / voucher codes
    // Phone / card numbers; no dots in the pattern so dates like 10.07.2027 stay readable.
    .replace(/\+?\d[\d\s()-]{6,}\d/g, (m) => (m.replace(/\D/g, "").length >= 7 ? "[numara]" : m));
}
export async function recordQuestion(file, q) {
  await mkdir(dirname(file), { recursive: true });
  await appendFile(file, JSON.stringify({ ...q, text: maskPII(q.text).slice(0, 500) }) + "\n");
}
export async function readQuestions(file, days) {
  const since = days ? Date.now() - days * 86400e3 : 0;
  const raw = await readFile(file, "utf8").catch(() => "");
  const out = [];
  for (const line of raw.split("\n")) if (line.trim()) try { const q = JSON.parse(line); if (Date.parse(q.at) >= since) out.push(q); } catch {}
  return out;
}
// Rewrites the file without entries older than KEEP_DAYS.
export async function pruneQuestions(file) {
  const keep = await readQuestions(file, KEEP_DAYS);
  const raw = await readFile(file, "utf8").catch(() => null);
  if (raw === null) return;
  const before = raw.split("\n").filter((l) => l.trim()).length;
  if (keep.length < before) await writeFile(file, keep.map((q) => JSON.stringify(q)).join("\n") + (keep.length ? "\n" : ""));
}

// --- keyword report (no AI) ---
const TOPICS = [
  ["Fiyat ve müsaitlik", /fiyat|ücret|kaç para|müsait|boş oda|price|cost|how much|availab|preis|kostet|verfügbar|frei|цен|стоим|сколько|свобод|cena|cen[yę]|koszt|ile kosztuje|dostępn/i],
  ["Rezervasyon ve ödeme", /rezervasyon yap|ödeme|taksit|kredi kart|book(ing)?\b|reserve|payment|pay\b|buchen|zahl|bezahl|забронир|оплат|zarezerw|płat|zapłac/i],
  ["Mevcut rezervasyon, iptal, değişiklik", /iptal|değiştir|rezervasyonum|voucher|cancel|change my|modify|my booking|my reservation|storn|ändern|meine buchung|отмен|измен|моя брон|anulow|zmieni|moja rezerw/i],
  ["Transfer ve ulaşım", /transfer|havaliman|havaalan|servis|ulaşım|airport|shuttle|taxi|flughafen|трансфер|аэропорт|такси|lotnisk|dojazd/i],
  ["Çocuk ve aile", /çocuk|bebek|yaş|mama sandalye|mini ?kulüp|child|kid|baby|infant|cot|kinder|baby|kind\b|дет|ребен|малыш|dzieck|dzieci|niemowl/i],
  ["Oda tipleri", /\boda|süit|suite|room|zimmer|номер|комнат|pok[oó]j|apartament/i],
  ["Yeme-içme ve konsept", /her şey dahil|ultra|restoran|yemek|kahvaltı|akşam yemeğ|alakart|a la carte|alkol|içki|bar\b|all.?inclusive|restaurant|food|breakfast|dinner|drink|alcohol|essen|frühstück|getränk|питан|ресторан|завтрак|ужин|алкогол|jedzen|śniadan|kolacj|alkohol|napoj/i],
  ["Havuz, plaj ve aquapark", /havuz|plaj|deniz|kaydırak|aqua|şezlong|pool|beach|slide|sea\b|strand|rutsche|meer|бассейн|пляж|горк|мор[ея]|basen|plaż|zjeżdżal|morze/i],
  ["Spa, spor ve eğlence", /spa|hamam|masaj|sauna|fitness|spor|animasyon|aktivite|gösteri|massage|gym|animation|activit|entertainment|show|wellness|unterhaltung|спа|массаж|аниматор|развлеч|masaż|siłowni|animac|rozrywk/i],
  ["Giriş-çıkış saatleri", /check.?in|check.?out|giriş saat|çıkış saat|erken giriş|geç çıkış|early|late check|anreise|abreise|заезд|выезд|zameldowan|wymeldowan/i],
  ["Konum ve mesafe", /nerede|konum|uzak|mesafe|harita|location|where is|distance|how far|wo liegt|lage|entfern|где|расстоян|далеко|gdzie|odległ|daleko/i],
  ["Evcil hayvan", /evcil|köpek|kedi|pet\b|dog|cat\b|hund|katze|haustier|собак|кошк|животн|pies|psa|kot\b|zwierz/i],
  ["İnternet", /wi-?fi|internet|wlan/i],
  ["Engelli erişimi", /engelli|tekerlekli|wheelchair|disab|accessib|barrierefrei|rollstuhl|инвалид|коляск|niepełnospr|wózk/i],
  ["Kampanya ve indirim", /indirim|kampanya|erken rezervasyon|fırsat|discount|offer|deal|promo|early booking|rabatt|angebot|frühbucher|скидк|акци|предложени|zniżk|promoc|ofert/i],
];

export function keywordReport(questions) {
  const n = questions.length;
  const rows = TOPICS.map(([name, re]) => {
    const hits = questions.filter((q) => re.test(q.text));
    return { name, count: hits.length, share: n ? Math.round((hits.length / n) * 1000) / 10 : 0, examples: hits.slice(-3).reverse().map((q) => q.text) };
  }).filter((r) => r.count).sort((a, b) => b.count - a.count);
  const other = questions.filter((q) => !TOPICS.some(([, re]) => re.test(q.text)));
  return { total: n, rows, other: { count: other.length, examples: other.slice(-12).reverse().map((q) => q.text) } };
}

// --- AI report (Claude) ---
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "topics", "gaps"],
  properties: {
    summary: { type: "string" },
    topics: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "count", "examples", "insight"],
        properties: {
          name: { type: "string" },
          count: { type: "integer" },
          examples: { type: "array", items: { type: "string" } },
          insight: { type: "string" },
        },
      },
    },
    gaps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["topic", "problem", "suggestion", "where"],
        properties: {
          topic: { type: "string" },
          problem: { type: "string" },
          suggestion: { type: "string" },
          where: { type: "string", enum: ["asistan", "web sitesi", "ikisi"] },
        },
      },
    },
  },
};

const SYSTEM = `Sen Delphin Hotels (Antalya'da 6 otel) için misafir sorularını analiz eden bir uzmansın.
Sana web sitesindeki sohbet asistanı "Flipper"a yazılmış misafir mesajları verilecek (Türkçe, İngilizce, Almanca, Rusça, Lehçe; kişisel veriler maskelenmiş).
Görevin:
1. Mesajları anlamlı konulara grupla (en fazla 15 konu, Türkçe kısa konu adları). Her mesajı en uygun tek konuya say; selamlaşma, teşekkür ve anlamsız mesajları "Selamlaşma / diğer" altında topla. count değerleri toplamı mesaj sayısına eşit olsun.
2. Her konu için 2-3 gerçek örnek mesaj ver (orijinal dilinde, kısaltabilirsin) ve misafirin aslında neyi merak ettiğini anlatan tek cümlelik bir içgörü yaz.
3. "gaps": Misafirlerin tekrar tekrar sorduğu, büyük ihtimalle web sitesinde kolay bulunamayan ya da asistanın bilgi tabanına eklenmesi gereken konuları listele. Her biri için sorunu ve somut öneriyi yaz; where: "asistan", "web sitesi" veya "ikisi".
4. summary: yönetim için 2-3 cümlelik Türkçe özet.
Sadece verilen mesajlara dayan, sayı uydurma.`;

let running = null;
export function aiAvailable() { return !!process.env.ANTHROPIC_API_KEY; }

export async function readAiReport(file) {
  try { return JSON.parse(await readFile(file, "utf8")); } catch { return null; }
}

export async function runAiReport({ questionsFile, reportFile, days = 7 }) {
  if (!aiAvailable()) throw new Error("ANTHROPIC_API_KEY tanımlı değil");
  if (running) return running;
  running = (async () => {
    const qs = (await readQuestions(questionsFile, days)).slice(-MAX_QUESTIONS);
    if (!qs.length) throw new Error("Bu dönemde soru yok");
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic();
    const list = qs.map((q, i) => `${i + 1}. [${q.lang || "?"}] ${q.text.replace(/\s+/g, " ")}`).join("\n");
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 32000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: "user", content: `Son ${days} günde ${qs.length} misafir mesajı:\n\n${list}` }],
    });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === "refusal") throw new Error("Model isteği reddetti");
    if (msg.stop_reason === "max_tokens") throw new Error("Cevap yarıda kesildi (max_tokens)");
    const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const data = JSON.parse(text);
    const report = { generatedAt: new Date().toISOString(), days, total: qs.length, model: msg.model, ...data };
    await mkdir(dirname(reportFile), { recursive: true });
    await writeFile(reportFile, JSON.stringify(report, null, 2));
    console.log(`AI konu raporu hazır: ${qs.length} soru, ${data.topics.length} konu`);
    return report;
  })().finally(() => { running = null; });
  return running;
}
export const aiRunning = () => !!running;

// --- page ---
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export async function topicsHtml({ questionsFile, reportFile, days, message }) {
  const qs = await readQuestions(questionsFile, days);
  const kw = keywordReport(qs);
  const ai = await readAiReport(reportFile);
  const maxShare = Math.max(1, ...kw.rows.map((r) => r.share));
  const range = (d, label) => `<a class="${days === d ? "on" : ""}" href="?days=${d}">${label}</a>`;

  const aiBlock = !aiAvailable()
    ? `<section><h2>🤖 Yapay zekâ analizi</h2><p>Kapalı. Sunucudaki <code>.env</code> dosyasına <code>ANTHROPIC_API_KEY</code> eklenirse sorular haftada bir
       Claude ile konulara ayrılır ve eksik bilgiler listelenir. Aşağıdaki anahtar kelime raporu her zaman çalışır.</p></section>`
    : `<section><h2>🤖 Yapay zekâ analizi</h2>
       <form method="post" action="/admin/topics/run?days=${days || 7}"><button ${aiRunning() ? "disabled" : ""}>${aiRunning() ? "Analiz sürüyor…" : `Son ${days || 7} gün için şimdi analiz et`}</button>
       <small>${ai ? `Son analiz: ${esc(ai.generatedAt.slice(0, 16).replace("T", " "))} UTC · son ${ai.days} gün · ${ai.total} mesaj` : "Henüz analiz yok."} Analiz yaklaşık 1 dakika sürer; haftada bir kendiliğinden yenilenir.</small></form>
       ${ai ? `<p class="sum">${esc(ai.summary)}</p>
       <table><tr><th>Konu</th><th class="n">Pay</th><th>Misafir aslında ne soruyor</th><th>Örnekler</th></tr>
       ${[...ai.topics].sort((a, b) => b.count - a.count).map((t) => `<tr><td><b>${esc(t.name)}</b></td><td class="n">%${ai.total ? Math.round((t.count / ai.total) * 1000) / 10 : 0}<br><small>${t.count}</small></td>
         <td>${esc(t.insight)}</td><td class="ex">${t.examples.map((e) => `<div>“${esc(e)}”</div>`).join("")}</td></tr>`).join("")}</table>
       ${ai.gaps.length ? `<h3>Eksikler ve öneriler</h3><table><tr><th>Konu</th><th>Sorun</th><th>Öneri</th><th>Nereye</th></tr>
       ${ai.gaps.map((g) => `<tr><td><b>${esc(g.topic)}</b></td><td>${esc(g.problem)}</td><td>${esc(g.suggestion)}</td><td>${esc(g.where)}</td></tr>`).join("")}</table>` : ""}` : ""}
       </section>`;

  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Misafirler ne soruyor?</title>
<style>
  body{font:14px system-ui,sans-serif;margin:0;color:#0b2239;background:#f4f8fb}
  header{background:#0b2a4a;color:#fff;padding:14px 24px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}header h1{font-size:18px;margin:0;flex:1}header a{color:#bfe8ff}
  main{padding:20px 24px;max-width:1200px;margin:auto}section{background:#fff;border:1px solid #d5e3ee;border-radius:14px;padding:14px 16px;margin-top:16px}
  h2{font-size:15px;margin:0 0 10px}h3{font-size:14px;margin:18px 0 8px}
  .ranges a{padding:5px 10px;border-radius:8px;background:#fff;border:1px solid #d5e3ee;color:#0b2239;text-decoration:none;margin-right:4px}.ranges a.on{background:#1e9be0;color:#fff;border-color:#1e9be0}
  table{border-collapse:collapse;width:100%}td,th{padding:7px 8px;border-bottom:1px solid #edf3f8;text-align:left;vertical-align:top}th{color:#567;font-size:12.5px}
  .n{text-align:right;white-space:nowrap}.ex div{color:#456;font-size:13px;margin-bottom:3px}small{color:#789}
  .bar{height:10px;background:#e6f2fa;border-radius:5px;min-width:120px}.bar i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#46c3ff,#0d6fb8)}
  form{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px}button{border:0;border-radius:10px;padding:8px 14px;background:#1e9be0;color:#fff;font-weight:600;cursor:pointer}button:disabled{opacity:.5}
  .sum{background:#eef7fd;border-radius:10px;padding:10px 12px}.msg{background:#fff4d6;border:1px solid #f0d27a;border-radius:10px;padding:10px 12px;margin-top:12px}
</style>
<header><h1>💬 Misafirler ne soruyor?</h1><a href="/admin">← Panel</a><a href="/admin/feedback">Geri bildirimler</a></header>
<main>
  <div class="ranges">${range(7, "Son 7 gün")}${range(30, "Son 30 gün")}${range(90, "Son 90 gün")}</div>
  ${message ? `<div class="msg">${esc(message)}</div>` : ""}
  ${aiBlock}
  <section><h2>Anahtar kelimeye göre konular · ${kw.total} mesaj</h2>
    <table><tr><th>Konu</th><th class="n">Mesaj</th><th class="n">Pay</th><th></th><th>Son örnekler</th></tr>
    ${kw.rows.map((r) => `<tr><td><b>${esc(r.name)}</b></td><td class="n">${r.count}</td><td class="n">%${r.share}</td>
      <td><div class="bar"><i style="width:${(r.share / maxShare) * 100}%"></i></div></td><td class="ex">${r.examples.map((e) => `<div>“${esc(e)}”</div>`).join("")}</td></tr>`).join("") || '<tr><td colspan="5">Henüz mesaj yok.</td></tr>'}
    </table>
    <p><small>Bir mesaj birden fazla konuya girebilir. Hiçbir konuya girmeyen ${kw.other.count} mesaj aşağıda; burada sık geçen bir konu varsa eksik bir bilgi olabilir.</small></p>
    <div class="ex">${kw.other.examples.map((e) => `<div>“${esc(e)}”</div>`).join("")}</div>
  </section>
  <p><small>Mesajlarda e-posta, telefon ve rezervasyon numaraları maskelenir; mesajlar ${KEEP_DAYS} gün sonra silinir. Yalnızca misafirin kendi yazdığı mesajlar sayılır (buton ve seçici mesajları hariç).</small></p>
</main>`;
}
