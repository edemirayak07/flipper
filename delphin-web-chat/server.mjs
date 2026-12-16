// Bridge between the browser chat UI and an NLPearl Generic text channel.
//
//   browser --POST /api/send--> this server --POST /Message--> NLPearl
//   browser <--SSE /api/events-- this server <--POST /webhook/pearl-- NLPearl
//
// The signing secret never leaves the server. With no GENERIC_CHANNEL_ID set it runs
// in demo mode and answers with canned replies so the UI can be tried offline.

import http from "node:http";
import crypto from "node:crypto";
import { readFile, appendFile, mkdir } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { openGeoDb } from "./geoip.mjs";
import { EVENTS, recordEvent, dashboardHtml, device, os } from "./stats.mjs";
import { pickLang, renderIndex, renderAbout, robotsTxt, sitemapXml, llmsTxt } from "./seo.mjs";
import { OFFERS_PATH, offerChatText, offersForCountry, renderOffers } from "./winter-offers.mjs";
import { recordQuestion, pruneQuestions, readQuestions, topicsHtml, runAiReport, readAiReport, aiAvailable } from "./topics.mjs";

const PORT = Number(process.env.PORT || 3000);
const LIVE_PREVIEW = process.env.LIVE_BOOKING_PREVIEW === "1";
const HOST = LIVE_PREVIEW ? "127.0.0.1" : process.env.HOST;
const CHANNEL_ID = process.env.GENERIC_CHANNEL_ID;
const SECRET = process.env.GENERIC_SIGNING_SECRET;
const DEMO = !CHANNEL_ID || !SECRET;
const INBOUND = `https://text.inbound.platform.nlpearl.ai:8443/Generic/${CHANNEL_ID}`;
const PUBLIC_DIR = fileURLToPath(new URL("./public/", import.meta.url));
const BOOKING_ORIGIN = "https://flipper.delphinhotel.com";
const PREVIEW_ROUTES = new Set(["GET /api/poll", "GET /api/geo", "POST /api/new-chat", "POST /api/send", "POST /api/end"]);

// chatId -> { waiters: Set<fn>, events: [{seq, event}] }. The browser long-polls /api/poll
// with the last seq it saw; SSE was dropped because proxies such as Cloudflare tunnels buffer it.
const chats = new Map();
let seq = 0;
const chat = (id) => {
  if (!chats.has(id)) chats.set(id, { waiters: new Set(), events: [] });
  return chats.get(id);
};

function broadcast(chatId, event) {
  const c = chat(chatId);
  c.touched = Date.now();
  c.events.push({ seq: ++seq, event });
  if (c.events.length > 200) c.events.shift();
  for (const wake of c.waiters) wake();
}

async function pearl(action, body) {
  const res = await fetch(`${INBOUND}/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Pearl-Secret": SECRET },
    body: JSON.stringify(body),
  });
  if (!res.ok && res.status !== 202) throw new Error(`${action} ${res.status}: ${await res.text()}`);
}

function verifySignature(req, rawBody) {
  const ts = req.headers["x-pearl-timestamp"];
  const sig = req.headers["x-pearl-signature"];
  if (!ts || !sig) return false;
  const expected = crypto.createHmac("sha256", SECRET).update(`${ts}.${rawBody}`).digest("hex");
  const a = Buffer.from(String(sig), "hex");
  const b = Buffer.from(expected, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b) && Math.abs(Date.now() / 1000 - Number(ts)) < 300;
}

const readBody = (req, limit = 1 << 20) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      if ((size += c.length) > limit) { reject(new Error("body too large")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });

const json = (res, status, obj) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
};

const validChatId = (id) => typeof id === "string" && /^[\w-]{8,200}$/.test(id);

// --- abuse protection: every message costs NLPearl credits and the page is public ---
const MAX_TEXT = 2000;
const LIMITS = { perMinute: 8, perDay: 150, chatsPerDay: 30 };
const visitors = new Map();   // ip -> { minute: [ts], day, dayStart, chats: Set }

// Behind Caddy (deploy/setup.sh) the socket is loopback and Caddy, which does not trust
// client-sent X-Forwarded-For by default, appends the real client address last.
function clientIp(req) {
  const peer = req.socket.remoteAddress || "";
  const xff = String(req.headers["x-forwarded-for"] || "").split(",").map((s) => s.trim()).filter(Boolean);
  return /^(::1|127\.|::ffff:127\.)/.test(peer) && xff.length ? xff.at(-1) : peer;
}

// Returns seconds to wait, or 0 when the message may go through.
function rateLimit(ip, chatId) {
  const now = Date.now();
  let v = visitors.get(ip);
  if (!v || now - v.dayStart > 86400e3) visitors.set(ip, (v = { minute: [], day: 0, dayStart: now, chats: new Set() }));
  v.minute = v.minute.filter((t) => now - t < 60e3);
  if (v.minute.length >= LIMITS.perMinute) return Math.ceil((60e3 - (now - v.minute[0])) / 1000);
  if (v.day >= LIMITS.perDay || (!v.chats.has(chatId) && v.chats.size >= LIMITS.chatsPerDay))
    return Math.ceil((86400e3 - (now - v.dayStart)) / 1000);
  v.minute.push(now); v.day++; v.chats.add(chatId);
  return 0;
}

// Drop idle chat buffers and day-old visitor counters so a long-running server stays small.
setInterval(() => {
  const now = Date.now();
  for (const [id, c] of chats) if (!c.waiters.size && now - (c.touched || 0) > 6 * 3600e3) chats.delete(id);
  for (const [ip, v] of visitors) if (now - v.dayStart > 86400e3) visitors.delete(ip);
}, 600e3).unref();

// --- 👍/👎 feedback on answers: one JSON line per vote in data/feedback.jsonl, reviewed at
// /admin/feedback (HTTP basic auth with ADMIN_PASSWORD; the page is off when it is not set). ---
const DATA_DIR = process.env.DATA_DIR || fileURLToPath(new URL("./data/", import.meta.url));
const FEEDBACK_FILE = join(DATA_DIR, "feedback.jsonl");
const REASONS = new Set(["wrong_info", "incomplete", "misunderstood", "other"]);
const feedbackVotes = new Map();   // ip -> { day, count }
function feedbackAllowed(ip) {
  const day = new Date().toISOString().slice(0, 10);
  const v = feedbackVotes.get(ip);
  if (!v || v.day !== day) { feedbackVotes.set(ip, { day, count: 1 }); return true; }
  return ++v.count <= 200;
}
const clip = (s, n) => (typeof s === "string" ? s.slice(0, n) : "");

function adminAuthorized(req) {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return null;
  const m = /^Basic (.+)$/.exec(req.headers.authorization || "");
  const given = m ? Buffer.from(m[1], "base64").toString().split(":").slice(1).join(":") : "";
  const a = crypto.createHash("sha256").update(given).digest(), b = crypto.createHash("sha256").update(pass).digest();
  return crypto.timingSafeEqual(a, b);
}
const escHtml = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const REASON_TR = { wrong_info: "Yanlış bilgi", incomplete: "Eksik cevap", misunderstood: "Soruyu anlamadı", other: "Diğer" };

async function feedbackPage(all) {
  const raw = await readFile(FEEDBACK_FILE, "utf8").catch(() => "");
  // Later lines win: a vote can be changed, and the reason arrives as a second line.
  const byMsg = new Map();
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    try { const f = JSON.parse(line); byMsg.set(`${f.chatId}|${f.messageId}`, { ...byMsg.get(`${f.chatId}|${f.messageId}`), ...f }); } catch {}
  }
  const items = [...byMsg.values()].sort((a, b) => (b.at > a.at ? 1 : -1));
  const up = items.filter((f) => f.rating === "up").length, down = items.length - up;
  const rows = items.filter((f) => all || f.rating === "down").map((f) => `
    <tr><td>${escHtml(f.at?.slice(0, 16).replace("T", " "))}</td><td>${f.rating === "up" ? "👍" : "👎"}</td>
    <td>${escHtml(REASON_TR[f.reason] || "")}</td><td>${escHtml(f.lang)}</td>
    <td class="q">${escHtml(f.question)}</td><td class="a">${escHtml(f.answer)}</td><td class="id">${escHtml(f.chatId)}</td></tr>`).join("");
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Flipper geri bildirimleri</title>
<style>body{font:14px system-ui,sans-serif;margin:24px;color:#0b2239;background:#f4f8fb}h1{font-size:20px}table{border-collapse:collapse;width:100%;background:#fff}
td,th{border:1px solid #d5e3ee;padding:8px;vertical-align:top;text-align:left}th{background:#e6f2fa}.q,.a{white-space:pre-wrap;max-width:420px}.id{font-size:11px;color:#678}a{color:#0d6fb8}</style>
<p><a href="/admin">← Panel</a></p><h1>Flipper geri bildirimleri</h1><p>👍 ${up} · 👎 ${down} · ${all ? `<a href="?">Sadece 👎</a>` : `<a href="?all=1">Hepsini göster</a>`} · <a href="?format=jsonl">Ham veri (JSONL)</a></p>
<table><tr><th>Tarih (UTC)</th><th></th><th>Neden</th><th>Dil</th><th>Misafirin sorusu</th><th>Flipper'ın cevabı</th><th>Sohbet</th></tr>${rows || '<tr><td colspan="7">Henüz kayıt yok.</td></tr>'}</table>`;
}

// --- statistics for the /admin dashboard (funnel + where visitors come from) ---
const EVENTS_FILE = join(DATA_DIR, "events.jsonl");
let geo = null;
try { geo = openGeoDb(process.env.GEOIP_DB || join(DATA_DIR, "dbip-city-lite.mmdb")); }
catch (err) { console.warn("IP konum veritabanı açılamadı:", err.message); }
if (geo) console.log(`IP konum veritabanı: ${geo.meta.type} (${geo.meta.built})`);

// Pricing market: country of the visitor's IP (DB-IP), else Cloudflare's header, else the
// browser's language region, else TR.
function ipCountry(req) {
  const g = geo?.lookup(clientIp(req));
  if (/^[A-Z]{2}$/.test(g?.country || "")) return { country: g.country, from: "ip" };
  const cf = String(req.headers["cf-ipcountry"] || "").toUpperCase();
  if (/^[A-Z]{2}$/.test(cf) && cf !== "XX" && cf !== "T1") return { country: cf, from: "cf" };
  const al = String(req.headers["accept-language"] || "").match(/^[a-z]{2,3}-([A-Za-z]{2})/);
  return al ? { country: al[1].toUpperCase(), from: "language" } : { country: "TR", from: "default" };
}
// --- weather for the welcome screen and the "when to go" window ---
const WEATHER_AREAS = { lara: [36.86, 30.85, 36.84, 30.86], alanya: [36.66, 31.7, 36.64, 31.7] };
let weatherCache = { at: 0, data: null, pending: null };
async function weather() {
  if (weatherCache.data && Date.now() - weatherCache.at < 30 * 60e3) return weatherCache.data;
  if (weatherCache.pending) return weatherCache.pending;
  const get = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(r.status); return r.json(); };
  weatherCache.pending = (async () => {
    const out = {};
    for (const [k, [lat, lon, slat, slon]] of Object.entries(WEATHER_AREAS)) {
      const [f, m] = await Promise.all([
        get(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Europe%2FIstanbul&forecast_days=7`),
        get(`https://marine-api.open-meteo.com/v1/marine?latitude=${slat}&longitude=${slon}&current=sea_surface_temperature&timezone=Europe%2FIstanbul`).catch(() => null),
      ]);
      out[k] = {
        now: { t: f.current.temperature_2m, code: f.current.weather_code, day: f.current.is_day },
        sea: m?.current?.sea_surface_temperature ?? null,
        days: f.daily.time.map((d, i) => ({ d, code: f.daily.weather_code[i], hi: f.daily.temperature_2m_max[i], lo: f.daily.temperature_2m_min[i] })),
      };
    }
    weatherCache = { at: Date.now(), data: out, pending: null };
    return out;
  })().catch((err) => { weatherCache.pending = null; if (weatherCache.data) return weatherCache.data; throw err; });
  return weatherCache.pending;
}

// chatIds are signed so a visitor cannot switch to another country's prices by editing the id.
const CHAT_KEY = SECRET || crypto.randomBytes(32).toString("hex");
const chatSig = (base) => crypto.createHmac("sha256", CHAT_KEY).update("chat:" + base).digest("hex").slice(0, 16);
const mintChatId = (cc, lang) => { const base = `web-${cc}-${lang ? lang + "-" : ""}${crypto.randomUUID()}`; return `${base}-${chatSig(base)}`; };
function signedChatId(id) {
  const m = /^(web-[A-Z]{2}-(?:[a-z]{2}-)?[0-9a-f-]{36})-([0-9a-f]{16})$/.exec(id);
  return !!m && crypto.timingSafeEqual(Buffer.from(m[2]), Buffer.from(chatSig(m[1])));
}

// --- Staying guests: when the chat sees a question about a stay in progress it offers a sign-in
// (hotel, room number, birth date), checked against the hotel's front-office API. Only the matching
// guest's name ever reaches the browser; the room's guest list stays on the server.
const STAY_HOTELS = {
  "be-grand": { name: "Delphin Be Grand Resort", api: "http://88.255.40.103:443/api/" },
  diva: { name: "Delphin Diva", api: "http://88.255.212.166:443/api/" },
  palace: { name: "Delphin Palace", api: "http://88.255.212.165:443/api/" },
  imperial: { name: "Delphin Imperial", api: "http://88.255.212.164:443/api/" },
  platinum: { name: "Delphin Botanik Platinum", api: "http://95.0.90.91:443/api/" },
};
// For tests: STAY_API_BASE points every hotel at one (stub) server.
if (process.env.STAY_API_BASE) for (const h of Object.values(STAY_HOTELS)) h.api = process.env.STAY_API_BASE;
const STAY_DAYS = 7;   // how long one verification lasts on that device (any chat on it)
// Who asks the hotel's system: "server" (this server only), "pearl" (the Pearl's API node, its IP is
// on the hotels' allowlist) or "auto" (this server; when a hotel can't be reached, the Pearl, and
// that hotel goes straight to the Pearl for the next 10 minutes).
const STAY_VIA = ["server", "pearl", "auto"].includes(process.env.STAY_VIA) ? process.env.STAY_VIA : "auto";
const stayDown = new Map();   // hotel -> until ts
const stayTries = new Map();   // "ip:<ip>" / "room:<hotel>:<room>" -> [ts]
function stayAllowed(ip, hotel, room) {
  const now = Date.now();
  const hit = (key, max, windowMs) => {
    const list = (stayTries.get(key) || []).filter((ts) => now - ts < windowMs);
    list.push(now); stayTries.set(key, list);
    return list.length <= max;
  };
  // Birth dates are guessable only by brute force; these limits make that impractical.
  return hit(`ip:${ip}`, 6, 15 * 60e3) & hit(`room:${hotel}:${room}`, 10, 60 * 60e3);
}
setInterval(() => { const now = Date.now(); for (const [k, v] of stayTries) if (v.every((ts) => now - ts > 60 * 60e3)) stayTries.delete(k); }, 10 * 60e3).unref();
// Birth dates come as local midnight in UTC ("1974-02-11T22:00:00.000Z" = 12 Feb 1974 in Turkey).
const localDay = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : new Date(d.getTime() + 12 * 3600e3).toISOString().slice(0, 10); };
const titleCase = (s) => String(s).toLocaleLowerCase("tr").replace(/(^|[\s'-])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase("tr"));
async function roomGuests(hotel, room) {
  const r = await fetch(`${STAY_HOTELS[hotel].api}Ortak/OdadakiCheckInliMusteriler?odaAdi=${encodeURIComponent(room)}`, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`hotel api ${r.status}`);
  const j = await r.json();
  if (!j.Result) throw new Error(`hotel api: ${j.Message || "Result false"}`);
  return Array.isArray(j.Data) ? j.Data : [];
}
// Stay token kept by the browser: payload.signature.
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const staySig = (p) => crypto.createHmac("sha256", CHAT_KEY).update("stay:" + p).digest("base64url").slice(0, 22);
const mintStay = (o) => { const p = b64(o); return `${p}.${staySig(p)}`; };
function readStay(token) {
  const [p, s] = String(token || "").split(".");
  if (!p || !s || s.length !== 22 || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(staySig(p)))) return null;
  try { const o = JSON.parse(Buffer.from(p, "base64url").toString()); return o.exp > Date.now() ? o : null; } catch { return null; }
}
function readStayGuest(token) {
  const o = readStay(token);
  return o && !o.t ? o : null;
}

const eventVotes = new Map();   // ip -> { day, count }
function eventAllowed(ip) {
  const day = new Date().toISOString().slice(0, 10);
  const v = eventVotes.get(ip);
  if (!v || v.day !== day) { eventVotes.set(ip, { day, count: 1 }); return true; }
  return ++v.count <= 500;
}
const int = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : undefined);

// Keeps only known fields per event; visitor attributes are added to chat_start only.
function cleanEvent(e, req) {
  const out = { at: new Date().toISOString(), chatId: e.chatId, event: e.event };
  const p = e.params || {};
  if (e.event === "chat_start") {
    const g = geo?.lookup(clientIp(req)) || {};
    Object.assign(out, {
      lang: clip(p.lang, 5), source: clip(p.source, 80) || "direct",
      country: g.country || "", countryName: g.countryName || "", region: g.region || "", city: g.city || "",
      device: device(req.headers["user-agent"]), os: os(req.headers["user-agent"]),
    });
  }
  if (e.event === "dates_selected") Object.assign(out, { date_source: clip(p.date_source, 10), stay_nights: int(p.stay_nights, 0, 365), days_until_checkin: int(p.days_until_checkin, 0, 1000) });
  if (e.event === "guests_selected") Object.assign(out, { adults: int(p.adults, 1, 20), children: int(p.children, 0, 20) });
  if (e.event === "booking_click") out.link_domain = clip(p.link_domain, 100);
  if (e.event === "hotel_card_click") Object.assign(out, { hotel: clip(p.hotel, 60), action: p.action === "details" ? "details" : "price" });
  if (e.event === "handoff_click") Object.assign(out, { channel: ["whatsapp", "callback", "phone"].includes(p.channel) ? p.channel : "other", trigger: clip(p.trigger, 20) });
  return out;
}

// --- "what do guests ask" report (/admin/topics) ---
const QUESTIONS_FILE = join(DATA_DIR, "questions.jsonl");
const AI_REPORT_FILE = join(DATA_DIR, "topics-ai.json");
// Hourly: drop old questions, and refresh the AI report once a week when there is enough to read.
async function topicsHousekeeping() {
  await pruneQuestions(QUESTIONS_FILE).catch((e) => console.error("prune", e));
  if (!aiAvailable()) return;
  const last = await readAiReport(AI_REPORT_FILE);
  if (last && Date.now() - Date.parse(last.generatedAt) < 7 * 86400e3) return;
  if ((await readQuestions(QUESTIONS_FILE, 7)).length < 20) return;
  await runAiReport({ questionsFile: QUESTIONS_FILE, reportFile: AI_REPORT_FILE, days: 7 }).catch((e) => console.error("AI konu raporu:", e.message));
}
setInterval(topicsHousekeeping, 3600e3).unref();
setTimeout(topicsHousekeeping, 60e3).unref();

const startedAt = Date.now();
let lastWebhookAt = 0;

function demoReply(chatId, text) {
  if (text.startsWith("[Guest sign-in:")) text += text.includes("birth=1975-05-13") ? "\n\n[[stay-ok: Demo]]" : "\n\n[[stay-fail]]";
  setTimeout(() => broadcast(chatId, { type: "typing", chatId }), 300);
  setTimeout(
    () =>
      broadcast(chatId, {
        type: "message",
        chatId,
        timestamp: new Date().toISOString(),
        data: {
          messageId: crypto.randomUUID(),
          text: `**Demo modu** – NLPearl bağlı değil.\n\nMesajınız: _${text}_\n\n.env içine \`GENERIC_CHANNEL_ID\` ve \`GENERIC_SIGNING_SECRET\` ekleyince gerçek Delphin asistanı yanıt verecek.`,
        },
      }),
    1400
  );
}

function bookingRequest(req, path, body) {
  const headers = { "Accept-Language": req.headers["accept-language"] || "" };
  if (body) headers["Content-Type"] = "application/json";
  return fetch(BOOKING_ORIGIN + path, {
    method: body ? "POST" : "GET",
    headers,
    body,
    redirect: "error",
    signal: AbortSignal.timeout(35_000),
  });
}

async function offersCountry(req) {
  if (!LIVE_PREVIEW) return ipCountry(req).country;
  try {
    const response = await bookingRequest(req, "/api/geo");
    if (response.ok) {
      const { country } = await response.json();
      if (/^[A-Z]{2}$/.test(country)) return country;
    }
  } catch (error) {
    console.warn("Live preview country:", error.message);
  }
  return ipCountry(req).country;
}

async function forwardBooking(req, res, url) {
  let body;
  if (req.method === "POST") {
    const data = JSON.parse(await readBody(req, 16 << 10));
    if (url.pathname === "/api/send" && data.kind === "winter_offer") {
      const country = typeof data.chatId === "string" && /^web-([A-Z]{2})-/.exec(data.chatId)?.[1];
      const offer = offersForCountry(country).find((item) => item.id === data.offerId);
      if (!offer) return json(res, 410, { error: "offer_unavailable" });
      data.text = offerChatText(offer, data.lang, country);
      data.kind = "option";
      delete data.offerId;
    }
    body = JSON.stringify(data);
  }
  try {
    const upstream = await bookingRequest(req, url.pathname + url.search, body);
    res.writeHead(upstream.status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(await upstream.text());
  } catch (error) {
    console.warn("Live preview booking:", error.message);
    if (!res.headersSent) return json(res, 502, { error: "Rezervasyon servisine ulaşılamadı." });
    res.end();
  }
}

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".webm": "video/webm", ".json": "application/json" };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  try {
    if (LIVE_PREVIEW && PREVIEW_ROUTES.has(`${req.method} ${url.pathname}`)) {
      return await forwardBooking(req, res, url);
    }
    // Also accept the bare tunnel URL and "//webhook/pearl" (base URL pasted with a trailing
    // slash); the HMAC signature is what authenticates the call, not the path.
    // (Read req.url directly: new URL() would parse "//webhook/pearl" as a host.)
    const path = req.url.split("?")[0].replace(/\/{2,}/g, "/").replace(/\/$/, "") || "/";
    if (req.method === "POST" && (path === "/webhook/pearl" || path === "/")) {
      const raw = await readBody(req);
      if (!verifySignature(req, raw)) {
        console.warn("webhook rejected (signature)", req.headers["x-pearl-timestamp"], raw.slice(0, 200));
        return json(res, 401, { error: "bad signature" });
      }
      const event = JSON.parse(raw);
      lastWebhookAt = Date.now();
      const sent = chat(event.chatId).sentAt;
      console.log(`webhook ${event.type} ${event.chatId}${sent ? ` +${((Date.now() - sent) / 1000).toFixed(1)}s` : ""}`);
      if (event.chatId) broadcast(event.chatId, event);
      return json(res, 200, { ok: true });
    }

    if (req.method === "GET" && url.pathname === "/api/poll") {
      const chatId = url.searchParams.get("chatId");
      if (!validChatId(chatId)) return json(res, 400, { error: "chatId" });
      const c = chat(chatId);
      // A position past the global counter means the server restarted: replay from the start.
      let since = Number(url.searchParams.get("since") || 0);
      if (since > seq) since = 0;
      let timer;
      const reply = () => {
        clearTimeout(timer);
        c.waiters.delete(reply);
        const events = c.events.filter((e) => e.seq > since);
        json(res, 200, { demo: DEMO, seq: events.length ? events.at(-1).seq : Math.max(since, 0), events });
      };
      // since=-1 means "just give me the current position" (fresh page, nothing to replay).
      if (since < 0) return json(res, 200, { demo: DEMO, seq: c.events.at(-1)?.seq || 0, events: [] });
      if (c.events.some((e) => e.seq > since)) return reply();
      timer = setTimeout(reply, 25000);
      c.waiters.add(reply);
      req.on("close", () => {
        clearTimeout(timer);
        c.waiters.delete(reply);
      });
      return;
    }

    // The WhatsApp flow derives countryIsoCode (pricing market) from the phone number. On the
    // web the server puts the visitor's IP country into a signed chatId: "web-DE-<uuid>-<sig>".
    // Antalya weather now + 7 days (Open-Meteo, cached; no visitor data leaves the server).
    if (req.method === "GET" && url.pathname === "/api/weather") {
      const w = await weather().catch((err) => { console.warn("weather:", err.message); return null; });
      res.setHeader("Cache-Control", "public, max-age=600");
      return w ? json(res, 200, w) : json(res, 503, { error: "weather" });
    }
    // Country for the Early Booking announcement (market rates); nothing is stored.
    if (req.method === "GET" && url.pathname === "/api/geo") {
      res.setHeader("Cache-Control", "no-store");
      return json(res, 200, { country: ipCountry(req).country });
    }
    if (req.method === "POST" && url.pathname === "/api/new-chat") {
      const { country, from } = ipCountry(req);
      // The guest's language goes into the id too, so the Pearl answers in it from the first message.
      const body = await readBody(req, 1024).then((b) => JSON.parse(b || "{}")).catch(() => ({}));
      const chatId = mintChatId(country, /^[a-z]{2}$/.test(body.lang) ? body.lang : "");
      console.log(`new chat ${chatId.slice(0, 15)}… country ${country} (${from})`);
      return json(res, 200, { chatId, country });
    }

    // Staying-guest sign-in: hotel + room number + birth date -> the guest's name and a stay token.
    if (req.method === "POST" && url.pathname === "/api/stay") {
      const body = await readBody(req, 1024).then((b) => JSON.parse(b || "{}")).catch(() => ({}));
      const hotel = String(body.hotel || ""), room = String(body.room || "").trim(), birth = String(body.birth || "");
      if (!STAY_HOTELS[hotel] || !/^[0-9A-Za-z-]{1,8}$/.test(room) || !/^\d{4}-\d{2}-\d{2}$/.test(birth)) return json(res, 400, { error: "input" });
      const ip = clientIp(req);
      if (!stayAllowed(ip, hotel, room)) { console.warn(`stay rate limited ${ip} ${hotel}/${room}`); return json(res, 429, { error: "rate_limited" }); }
      // Hand the check to the Pearl: a short signed ticket lets /api/send pass the details on once.
      const viaPearl = () => json(res, 202, { via: "pearl", hotel: STAY_HOTELS[hotel].name, room,
        ticket: mintStay({ t: "signin", hotel, room, birth, exp: Date.now() + 10 * 60e3 }) });
      if (STAY_VIA === "pearl" || (STAY_VIA === "auto" && stayDown.get(hotel) > Date.now())) return viaPearl();
      let guests;
      try { guests = await roomGuests(hotel, room); }
      catch (err) {
        console.warn(`stay ${hotel}/${room}: ${STAY_HOTELS[hotel].api} ${err.name} ${err.message}${err.cause ? ` (${err.cause.code || err.cause.message})` : ""}`);
        if (STAY_VIA === "server") return json(res, 502, { error: "hotel_api" });
        stayDown.set(hotel, Date.now() + 10 * 60e3);
        return viaPearl();
      }
      const g = guests.find((x) => localDay(x.DogumGunu) === birth);
      // Same answer for "no such room" and "wrong date": nothing about who stays there leaks.
      if (!g) { console.log(`stay ${hotel}/${room}: no match`); return json(res, 404, { error: "no_match" }); }
      const name = titleCase(g.Adsoyad || "").trim();
      const stay = { hotel, room, name, checkIn: localDay(g.CinTarihi), exp: Date.now() + STAY_DAYS * 864e5 };
      console.log(`stay ${hotel}/${room}: verified`);
      recordEvent(EVENTS_FILE, { at: new Date().toISOString(), event: "stay_verified", hotel }).catch(() => {});
      return json(res, 200, { token: mintStay(stay), hotel: STAY_HOTELS[hotel].name, room, name, exp: stay.exp });
    }

    // For uptime monitors (UptimeRobot etc.) and the server-side watchdog.
    if (req.method === "GET" && url.pathname === "/healthz") {
      return json(res, 200, {
        ok: true, demo: DEMO && !LIVE_PREVIEW, uptimeSec: Math.round((Date.now() - startedAt) / 1000),
        lastWebhook: lastWebhookAt ? new Date(lastWebhookAt).toISOString() : null,
      });
    }

    if (req.method === "POST" && url.pathname === "/api/send") {
      const { chatId, text, senderName, lang, kind, stay: stayToken, ticket, offerId } = JSON.parse(await readBody(req, 16 << 10));
      if (!validChatId(chatId) || !text?.trim()) return json(res, 400, { error: "chatId/text" });
      // Only ids this server issued: the country in them sets the price market, so it must not be editable.
      if (!signedChatId(chatId)) return json(res, 409, { error: "chat_id" });
      if (text.length > MAX_TEXT) return json(res, 413, { error: "too_long", max: MAX_TEXT });
      const offer = kind === "winter_offer" && offersForCountry(chatId.split("-")[1]).find((item) => item.id === offerId);
      if (kind === "winter_offer" && !offer) return json(res, 410, { error: "offer_unavailable" });
      const ip = clientIp(req);
      const wait = rateLimit(ip, chatId);
      if (wait) {
        console.warn(`rate limited ${ip} ${chatId} (${wait}s)`);
        res.setHeader("Retry-After", wait);
        return json(res, 429, { error: "rate_limited", retryAfter: wait });
      }
      console.log(`send ${chatId}`);
      chat(chatId).sentAt = chat(chatId).touched = Date.now();
      recordEvent(EVENTS_FILE, { at: new Date().toISOString(), chatId, event: "message" }).catch((e) => console.error(e));
      // Only what the guest typed; button / picker messages are not questions.
      if (!kind || kind === "typed")
        recordQuestion(QUESTIONS_FILE, { at: new Date().toISOString(), chatId, lang: clip(lang, 5), text }).catch((e) => console.error(e));
      // In-stay guests: the Pearl learns who and where they are with the first message of the chat
      // (again after a server restart, which is harmless).
      const stay = stayToken ? readStayGuest(stayToken) : null;
      // Only the server may write these lines: a guest typing one gets it neutralised.
      let pearlText = text.replace(/\[(\s*(?:in-house guest|guest sign-in))/gi, "($1");
      if (offer) pearlText = offerChatText(offer, lang, chatId.split("-")[1]);
      // Sign-in checked by the Pearl (see /api/stay): only a ticket from there turns into this line.
      if (kind === "stay_signin") {
        const tk = readStay(ticket);
        if (tk?.t !== "signin" || !STAY_HOTELS[tk.hotel]) return json(res, 400, { error: "signin" });
        const h = STAY_HOTELS[tk.hotel];
        // The Pearl has one fixed-address lookup node per hotel and picks it by this exact name.
        pearlText = `[Guest sign-in: hotel=${h.name}; room=${tk.room}; birth=${tk.birth}]`;
      }
      if (stay && !chat(chatId).stayTold) {
        chat(chatId).stayTold = true;
        pearlText = `[In-house guest: ${stay.name}, ${STAY_HOTELS[stay.hotel].name}, room ${stay.room}${stay.checkIn ? `, checked in ${stay.checkIn}` : ""}]\n${pearlText}`;
      }
      if (DEMO) demoReply(chatId, pearlText);
      else
        await pearl("Message", {
          messageId: crypto.randomUUID(),
          chatId,
          senderName: stay?.name || senderName || "Web Guest",
          timestamp: new Date().toISOString(),
          text: pearlText,
        });
      return json(res, 202, { ok: true });
    }

    if (req.method === "POST" && url.pathname === "/api/feedback") {
      const f = JSON.parse(await readBody(req, 16 << 10));
      if (!validChatId(f.chatId) || typeof f.messageId !== "string" || !["up", "down"].includes(f.rating)) return json(res, 400, { error: "feedback" });
      if (f.reason && !REASONS.has(f.reason)) return json(res, 400, { error: "reason" });
      if (!feedbackAllowed(clientIp(req))) return json(res, 429, { error: "rate_limited" });
      const entry = {
        at: new Date().toISOString(), chatId: f.chatId, messageId: clip(f.messageId, 100), rating: f.rating,
        ...(f.reason ? { reason: f.reason } : {}), lang: clip(f.lang, 5), question: clip(f.question, 2000), answer: clip(f.answer, 6000),
      };
      await mkdir(DATA_DIR, { recursive: true });
      await appendFile(FEEDBACK_FILE, JSON.stringify(entry) + "\n");
      console.log(`feedback ${entry.rating}${entry.reason ? " " + entry.reason : ""} ${entry.chatId}`);
      return json(res, 200, { ok: true });
    }

    if (req.method === "POST" && url.pathname === "/api/event") {
      const e = JSON.parse(await readBody(req, 4 << 10));
      if (!validChatId(e.chatId) || !EVENTS.has(e.event) || e.event === "message") return json(res, 400, { error: "event" });
      if (!eventAllowed(clientIp(req))) return json(res, 429, { error: "rate_limited" });
      await recordEvent(EVENTS_FILE, cleanEvent(e, req));
      return json(res, 200, { ok: true });
    }

    const adminPath = url.pathname.replace(/\/$/, "");
    const adminPages = ["/admin", "/admin/feedback", "/admin/topics"];
    if ((req.method === "GET" && adminPages.includes(adminPath)) || (req.method === "POST" && adminPath === "/admin/topics/run")) {
      const ok = adminAuthorized(req);
      if (ok === null) return json(res, 404, { error: "not found" });
      if (!ok) {
        res.writeHead(401, { "WWW-Authenticate": 'Basic realm="Flipper admin", charset="UTF-8"' });
        return res.end("Yetkisiz");
      }
      const days = (() => { const d = url.searchParams.get("days"); return d === null ? null : Math.max(0, Math.min(3650, Number(d) || 0)); })();
      if (adminPath === "/admin/topics/run") {
        // Browsers resend cached basic-auth credentials cross-site, so only accept this from our own pages.
        const origin = req.headers.origin;
        if (origin && new URL(origin).host !== req.headers.host) return json(res, 403, { error: "origin" });
        let msg = "Analiz başladı. Yaklaşık 1 dakika sonra sayfayı yenileyin.";
        if (!aiAvailable()) msg = "ANTHROPIC_API_KEY tanımlı değil.";
        else runAiReport({ questionsFile: QUESTIONS_FILE, reportFile: AI_REPORT_FILE, days: days || 7 })
          .catch((e) => console.error("AI konu raporu:", e.message));
        res.writeHead(303, { Location: `/admin/topics?days=${days || 7}&msg=${encodeURIComponent(msg)}` });
        return res.end();
      }
      if (adminPath === "/admin/topics") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" });
        return res.end(await topicsHtml({ questionsFile: QUESTIONS_FILE, reportFile: AI_REPORT_FILE, days: days ?? 7, message: clip(url.searchParams.get("msg"), 200) }));
      }
      if (adminPath === "/admin") {
        if (url.searchParams.get("format") === "jsonl") {
          res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "Content-Disposition": "attachment; filename=events.jsonl" });
          return res.end(await readFile(EVENTS_FILE).catch(() => ""));
        }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" });
        return res.end(await dashboardHtml({ eventsFile: EVENTS_FILE, feedbackFile: FEEDBACK_FILE, days: days ?? 30, geoInfo: geo?.meta }));
      }
      if (url.searchParams.get("format") === "jsonl") {
        res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "Content-Disposition": "attachment; filename=feedback.jsonl" });
        return res.end(await readFile(FEEDBACK_FILE).catch(() => ""));
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" });
      return res.end(await feedbackPage(url.searchParams.has("all")));
    }

    if (req.method === "POST" && url.pathname === "/api/end") {
      const { chatId } = JSON.parse(await readBody(req, 4 << 10));
      if (!validChatId(chatId)) return json(res, 400, { error: "chatId" });
      if (!DEMO) await pearl("EndConversation", { chatId }).catch(() => {});
      chats.delete(chatId);
      return json(res, 200, { ok: true });
    }

    if (req.method === "GET" && url.pathname.replace(/\/$/, "").toLowerCase() === OFFERS_PATH.toLowerCase()) {
      const [country, theme, styles] = await Promise.all([
        offersCountry(req),
        readFile(join(PUBLIC_DIR, "flipper-theme.css"), "utf8"),
        readFile(join(PUBLIC_DIR, "winter-offers.css"), "utf8"),
      ]);
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" });
      return res.end(renderOffers(country, pickLang(url, req).lang, theme + "\n" + styles));
    }

    // SEO / AEO: the chat page gets its head in the page language; /about, robots, sitemap, llms.txt.
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
      let html = renderIndex(await readFile(join(PUBLIC_DIR, "index.html"), "utf8"), url, req);
      const offerId = url.searchParams.get("offer");
      if (offerId) {
        const country = await offersCountry(req);
        const offer = offersForCountry(country).find((item) => item.id === offerId);
        const selection = offer ? { id: offer.id, hotel: offer.hotel, start: offer.start, end: offer.end, season: offer.season || "winter" } : null;
        html = html.replace("<!-- WINTER_OFFER -->", `<script id="winterOffer" type="application/json">${JSON.stringify(selection)}</script>`);
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Vary": "Accept-Language", "Cache-Control": offerId ? "private, no-store" : "no-cache" });
      return res.end(html);
    }
    const seoPages = { "/about": ["text/html; charset=utf-8", () => renderAbout(url, req)], "/robots.txt": ["text/plain; charset=utf-8", robotsTxt],
      "/sitemap.xml": ["application/xml; charset=utf-8", sitemapXml], "/llms.txt": ["text/plain; charset=utf-8", llmsTxt] };
    if (req.method === "GET" && seoPages[url.pathname.replace(/\/$/, "") || "/"]) {
      const [type, render] = seoPages[url.pathname.replace(/\/$/, "")];
      res.writeHead(200, { "Content-Type": type, "Vary": "Accept-Language", "Cache-Control": "public, max-age=3600" });
      return res.end(render());
    }

    if (req.method === "GET") {
      const file = normalize(join(PUBLIC_DIR, url.pathname === "/" ? "index.html" : url.pathname));
      if (!file.startsWith(normalize(PUBLIC_DIR))) return json(res, 403, { error: "forbidden" });
      const data = await readFile(file).catch(() => null);
      if (!data) return json(res, 404, { error: "not found" });
      const type = MIME[extname(file)] || "application/octet-stream";
      // Chrome only seeks/replays a <video> when the server answers byte ranges.
      const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
      if (range && (range[1] || range[2])) {
        let start = range[1] ? Number(range[1]) : data.length - Number(range[2]);
        let end = range[1] && range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
        start = Math.max(0, start);
        if (start > end) {
          res.writeHead(416, { "Content-Range": `bytes */${data.length}` });
          return res.end();
        }
        res.writeHead(206, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${data.length}`, "Content-Length": end - start + 1 });
        return res.end(data.subarray(start, end + 1));
      }
      res.writeHead(200, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Length": data.length });
      return res.end(data);
    }

    console.warn(`404 ${req.method} ${req.url}`);
    json(res, 404, { error: "not found" });
  } catch (err) {
    console.error(err);
    json(res, 502, { error: String(err.message || err) });
  }
});

// HOST=127.0.0.1 behind a reverse proxy (deploy/setup.sh); unset listens on all interfaces.
server.listen(PORT, HOST, () => {
  console.log(`Delphin web chat: http://localhost:${PORT}${DEMO ? "  (DEMO modu - NLPearl bağlı değil)" : ""}`);
  if (LIVE_PREVIEW) console.log(`Canlı rezervasyon önizlemesi: ${BOOKING_ORIGIN}`);
  else if (!DEMO) console.log(`NLPearl Outbound URL olarak şunu girin: https://<public-adresiniz>/webhook/pearl`);
});
