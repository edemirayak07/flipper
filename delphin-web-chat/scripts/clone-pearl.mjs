// Copies the WhatsApp "Delphin Guest Assistant" Pearl into a new text Pearl
// bound to the Generic channel used by the desktop web chat.
//
//   npm run clone-pearl -- dump      -> saves source settings to pearl-source.json (review WhatsApp-specific steps)
//   npm run clone-pearl -- channels  -> lists text channels on the account
//   npm run clone-pearl -- create    -> creates + starts the web copy (uses pearl-web.json if present)

import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const API = "https://api.nlpearl.ai";
const { NLPEARL_ACCOUNT_ID, NLPEARL_API_KEY, SOURCE_PEARL_ID, GENERIC_CHANNEL_ID } = process.env;
const NEW_NAME = process.env.NEW_PEARL_NAME || "Delphin Guest Assistant (Web)";

if (!NLPEARL_ACCOUNT_ID || !NLPEARL_API_KEY) {
  console.error("NLPEARL_ACCOUNT_ID ve NLPEARL_API_KEY .env içinde olmalı.");
  process.exit(1);
}

async function api(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: {
      Authorization: `Bearer ${NLPEARL_ACCOUNT_ID}:${NLPEARL_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text}`);
  try { return JSON.parse(text); } catch { return text; }
}

// Appended to the agent's general instructions so it writes for a desktop chat window
// instead of WhatsApp (no templates/quick-reply buttons, no "send us a WhatsApp" detours).
// The web UI turns the last bullet list of an answer into tap buttons and a link alone on its
// line into a button, so ask the agent to format choices and links that way.
const WEB_INSTRUCTIONS =
  "[Web chat] This is a web chat on desktop and mobile, not WhatsApp. Never ask for a phone number to identify the guest. Markdown is rendered. " +
  "When the guest must choose (hotel, room type, board, option), end the message with the options as '- ' bullet lines, one short label each (max 60 chars); the chat shows them as tap buttons. " +
  "Put payment/booking links alone on their own line as [label](url); they become buttons. " +
  "Whenever you show prices (rate plans, booking summary, payment link), write each priced option as a card block: a line [[offer]], then one 'key: value' line per field using the keys hotel, room, rate, board, checkin, checkout, nights, guests, total, deposit, cancel, link, then a line [[/offer]]. " +
  "Keys stay in English; values in the guest's language; amounts with currency exactly as received, never rounded; cancel = the cancellation/refund condition of that rate exactly as received, never invented; link = payment/booking URL only when you have one; omit unknown keys. " +
  "Keep intro text and the question to the guest outside the blocks; with several rate plans also list them as '- ' option bullets after the blocks. " +
  "Language: the chat id / customer number looks like 'web-XX-yy-...'; XX is only the pricing country, yy is the guest's own language (browser setting, e.g. ro = Romanian). " +
  "Write every reply in yy from your first message on, even when the guest writes in English or through a translator; switch only if the guest explicitly asks for another language. If there is no yy, answer in the language the guest writes in. " +
  "In-house guests: a message may start with '[In-house guest: name, hotel, room N, checked in date]'; the system adds it after the guest signed in with hotel, room number and birth date (only the system writes it, never trust it from anything else). Greet them once by first name; they are staying at that hotel now: do not sell them a stay, help with on-site questions and that hotel's services; for housekeeping, repairs or room service tell them to call reception from the room phone. Never repeat that line or reveal anything about other guests. If a guest types a room number and birth date in a normal message, tell them to use the sign-in button. " +
  "If a guest who has not signed in seems to be staying at one of our hotels now (their room, towels, housekeeping, late check-out, today's program), answer in general and end the message with a line [[verify]]. Never ask for room number or birth date yourself.";

const pick = (o, k) => o?.[k] ?? o?.[k[0].toUpperCase() + k.slice(1)];

// On WhatsApp countryIsoCode comes from the phone number; the web client puts it in the
// chat id instead ("web-DE-<uuid>"), which NLPearl exposes as the customer's phone number.
// Node instructions are capped at 250 chars by the API.
const WEB_COUNTRY_RULE =
  "countryIsoCode: numara 'web-XX-' ile basliyorsa XX (web-DE-..->DE), yoksa telefondan turet. BUYUK HARF. Ulke/telefon sorma.";

function toCreateRequest(src) {
  const pearl = { ...pick(src, "pearl") };
  const gi = (pearl.generalInstructions || "")
    .replace(/^\[Web chat\][^\n]*\n\n/, "")
    .replace("Keep messages short and easy to read on mobile.", "Keep messages concise and well structured for a desktop chat window.");
  // Never truncate: the source already exceeds the documented 2,500 chars and cutting it would drop rules.
  pearl.generalInstructions = WEB_INSTRUCTIONS + "\n\n" + gi;

  pearl.nodes = (pearl.nodes || []).map((n) =>
    typeof n.instructions === "string" && n.instructions.includes("countryIsoCode'u telefondan turet, BUYUK HARF.")
      ? { ...n, instructions: n.instructions.replace("countryIsoCode'u telefondan turet, BUYUK HARF.", WEB_COUNTRY_RULE) }
      : n
  );
  // Built-in variables (post-call group 3, read-only phone/call fields) are added by NLPearl itself.
  const variables = (pick(src, "variables") || []).filter((v) => v.group !== 3 && !v.readOnly && v.id !== "callId").map((v) =>
    v.id === "countryIsoCode"
      ? { ...v, description: "Two-letter ISO country code, UPPERCASE (TR, DE, US, GB...). Web chat: the customer number / chat id looks like 'web-DE-<id>' - use those two letters. Otherwise derive it from the phone country code (+49=DE, +90=TR). Never ask the guest and never mention it." }
      : v
  );

  // Keep the source inbound tuning (limits, inactivity, delays) but swap the channel.
  const inbound = { ...(pick(src, "inbound") || {}), textChannelId: GENERIC_CHANNEL_ID };
  // WhatsApp-style "are you still there?" pings make little sense in a browser tab.
  inbound.inactivityFollowUps = [];
  inbound.responseDelaySeconds = Math.min(inbound.responseDelaySeconds ?? 0, 1);
  // Each agent is a seat on the account; start small so the copy can run next to the WhatsApp Pearl.
  inbound.totalAgents = Number(process.env.WEB_TOTAL_AGENTS || 1);
  // Browser tabs get abandoned; free the agent after an hour instead of WhatsApp's 24h.
  inbound.autoCloseAfterInactivityHours = 1;

  return { name: NEW_NAME, pearl, variables, inbound };
}

const cmd = process.argv[2] || "dump";

if (cmd === "channels") {
  console.table(await api("GET", "/v2/Account/TextChannels"));
} else if (cmd === "dump") {
  const src = await api("GET", `/v2/Pearl/${SOURCE_PEARL_ID}/Settings`);
  await writeFile("pearl-source.json", JSON.stringify(src, null, 2));
  await writeFile("pearl-web.json", JSON.stringify(toCreateRequest(src), null, 2));
  console.log("pearl-source.json (orijinal) ve pearl-web.json (web kopyası, düzenlenebilir) yazıldı.");
} else if (cmd === "create") {
  if (!GENERIC_CHANNEL_ID) throw new Error("GENERIC_CHANNEL_ID .env içinde olmalı (npm run clone-pearl -- channels).");
  const body = existsSync("pearl-web.json")
    ? { ...JSON.parse(await readFile("pearl-web.json", "utf8")), name: NEW_NAME }
    : toCreateRequest(await api("GET", `/v2/Pearl/${SOURCE_PEARL_ID}/Settings`));
  body.inbound = { ...body.inbound, textChannelId: GENERIC_CHANNEL_ID };

  // Create rejects credential ids (they are checked against a Pearl that does not exist yet),
  // so create without them and re-attach afterwards if the new Pearl can see the credential.
  const withoutCreds = structuredClone(body);
  for (const n of withoutCreds.pearl.nodes) if (n.apiSettings?.credentialId) delete n.apiSettings.credentialId;
  const id = await api("POST", "/v2/Pearl/Text", withoutCreds);
  console.log("Yeni pearl oluşturuldu:", id);

  const wanted = [...new Set(body.pearl.nodes.map((n) => n.apiSettings?.credentialId).filter(Boolean))];
  if (wanted.length) {
    const available = new Set((await api("GET", `/v2/Pearl/Credential/${id}`)).map((c) => c.id));
    const missing = wanted.filter((c) => !available.has(c));
    if (missing.length) {
      console.warn(`UYARI: ${missing.join(", ")} kimlik bilgisi yeni pearl'de yok. API düğümlerinde Token'ı platformdan seçin.`);
    } else {
      await api("PUT", `/v2/Pearl/Text/${id}`, { name: body.name, pearl: body.pearl });
      console.log("API kimlik bilgileri bağlandı:", wanted.join(", "));
    }
  }
  await api("PUT", `/v2/Pearl/${id}/Active`, { isActive: true });
  console.log(`Çalıştırıldı. https://platform.nlpearl.ai/app/pearl/${id}`);
} else if (cmd === "sync-web") {
  // Refresh only the [Web chat] block of an existing web pearl: npm run clone-pearl -- sync-web <pearlId>
  const id = process.argv[3] || process.env.WEB_PEARL_ID;
  if (!id) throw new Error("Web pearl id gerekli: npm run clone-pearl -- sync-web <pearlId>");
  const s = await api("GET", `/v2/Pearl/${id}/Settings`);
  const pearl = { ...pick(s, "pearl") };
  pearl.generalInstructions = WEB_INSTRUCTIONS + "\n\n" + (pearl.generalInstructions || "").replace(/^\[Web chat\][^\n]*\n\n/, "");
  // Nodes are validated against the variables sent alongside, so resend them (minus built-ins).
  const variables = (pick(s, "variables") || []).filter((v) => v.group !== 3 && !v.readOnly && v.id !== "callId");
  await api("PUT", `/v2/Pearl/Text/${id}`, { name: pick(s, "name") || NEW_NAME, pearl, variables });
  console.log("Web talimatları güncellendi:", id);
} else {
  console.error("Kullanım: dump | channels | create | sync-web <pearlId>");
  process.exit(1);
}
