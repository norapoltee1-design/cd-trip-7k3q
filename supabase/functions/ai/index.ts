// Wanla AI (Supabase Edge Function "ai")
// The app sends trip data or pasted review text; this function calls Claude with the
// owner's ANTHROPIC_API_KEY (a Supabase secret, never in the app) and returns JSON.
//
// Modes:
//   { mode: "plan",   trip: {...}, prefs: {...} } -> reorder each day's places, suggest stay times, tips
//   { mode: "review", text: "...", cities: [...] } -> place names found in user-pasted review text
//
// Secrets (Supabase Dashboard > Edge Functions > Secrets):
//   ANTHROPIC_API_KEY   required
//   AI_MODEL            optional, default claude-opus-5-5
//   AI_PLAN_DAY / AI_PLAN_MONTH / AI_REVIEW_DAY / AI_REVIEW_MONTH   optional quota per user
import Anthropic from "npm:@anthropic-ai/sdk";

const MODEL = Deno.env.get("AI_MODEL") || "claude-opus-5-5";
const LIMITS = {
  plan: [num("AI_PLAN_DAY", 3), num("AI_PLAN_MONTH", 10)],
  review: [num("AI_REVIEW_DAY", 10), num("AI_REVIEW_MONTH", 30)],
} as const;
// Server-side fallback on a policy decline: supported on these models (not Haiku).
const FALLBACK_OK = /^claude-(opus-5-5|opus-5|sonnet-5-5|fable-5)/.test(MODEL);

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function num(name: string, d: number): number {
  const v = Number(Deno.env.get(name));
  return Number.isFinite(v) && v >= 0 ? v : d;
}
function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}
const str = (v: unknown, max: number) => String(v ?? "").slice(0, max);

/* ---------- quota (Postgres functions from supabase/ai.sql, called as the signed-in user) ---------- */
async function rpc(fn: string, args: unknown, auth: string, apikey: string) {
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { Authorization: auth, apikey, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const t = await r.text();
  return { ok: r.ok, status: r.status, body: t ? JSON.parse(t) : null };
}

/* ---------- schemas for structured output ---------- */
const PLAN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "days"],
  properties: {
    summary: { type: "string" },
    days: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["day", "items", "tips"],
        properties: {
          day: { type: "integer" },
          items: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["id", "stay", "why"],
              properties: { id: { type: "string" }, stay: { type: "integer" }, why: { type: "string" } },
            },
          },
          tips: { type: "array", items: { type: "string" } },
        },
      },
    },
  },
};
const REVIEW_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "places"],
  properties: {
    summary: { type: "string" },
    places: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name_th", "zh", "en", "city", "tag", "tip"],
        properties: {
          name_th: { type: "string" },
          zh: { type: "string" },
          en: { type: "string" },
          city: { type: "string" },
          tag: { type: "string", enum: ["see", "eat", "shop", "cafe"] },
          tip: { type: "string" },
        },
      },
    },
  },
};

const PLAN_SYSTEM = `You plan days for Thai travellers in mainland China, inside the Wanla trip app.
You receive the trip as JSON: each day has a date, city, hotel, sunrise/sunset, a crowd note, and places with ids, names, type and GCJ-02 coordinates.
Rearrange the places so each day flows well:
- Order each day to keep travel short (follow geography from the hotel outward and back), put photo spots at good light (sunrise/sunset times are given), put meals at meal times, avoid crowded times when the crowd note warns.
- You may move a place to another day of the trip if that clearly saves travel or fits better, but every input id must appear exactly once in your answer, and never invent ids.
- Do not include the hotel or flights; only the place ids you were given.
- stay = suggested minutes at the place (15-240).
- why = one short Thai phrase (max 60 chars) explaining the slot, e.g. "แสงเย็นสวย 16:30" or "ใกล้จุดก่อนหน้า เดิน 5 นาที".
- tips = 0-3 short Thai tips for that day (transport, booking, crowd, weather). No made-up opening hours or prices; say "ตรวจเวลาเปิดก่อนไป" when unsure.
- summary = 1-2 Thai sentences on what you changed.
Respect the traveller preferences given. Write all text in Thai.`;

const REVIEW_SYSTEM = `You read travel review text that a Thai traveller pasted into the Wanla app (often copied from TikTok or Xiaohongshu captions, in Chinese, Thai or English).
Extract the real places in mainland China that the text recommends: attractions, restaurants, cafes, shops, photo spots.
- zh = the place's Chinese name as written or its standard Chinese name; en = English name if known, else "".
- name_th = a short Thai name (transliteration or Thai description).
- city = the city's lowercase pinyin, e.g. "chengdu", "chongqing", "shanghai"; use one of the trip cities when the text fits them, "" if unknown.
- tag: see / eat / shop / cafe.
- tip = one short Thai tip based only on what the text says (dish to order, best time, queue warning). Do not copy sentences from the text; paraphrase briefly. "" if none.
- Skip generic words (e.g. 火锅 alone), places outside China, and anything not clearly a place.
- summary = one Thai sentence describing what the text is about.
At most 25 places. Write all text in Thai except zh/en.`;

/* ---------- input clean-up (keep requests small and well-formed) ---------- */
function cleanTrip(t: any) {
  const days = Array.isArray(t?.days) ? t.days.slice(0, 20) : [];
  return {
    title: str(t?.title, 80),
    days: days.map((d: any) => ({
      day: Number(d?.day) || 0,
      date: str(d?.date, 10),
      city: str(d?.city, 40),
      start: str(d?.start, 5),
      hotel: d?.hotel ? { name: str(d.hotel.name, 80), ll: d.hotel.ll } : null,
      sun: d?.sun ? { rise: str(d.sun.rise, 5), set: str(d.sun.set, 5) } : null,
      crowd: str(d?.crowd, 120),
      weather: str(d?.weather, 40),
      places: (Array.isArray(d?.places) ? d.places.slice(0, 20) : []).map((p: any) => ({
        id: str(p?.id, 12),
        name: str(p?.name, 80),
        zh: str(p?.zh, 60),
        type: str(p?.type, 10),
        ll: Array.isArray(p?.ll) ? p.ll.slice(0, 2).map(Number) : null,
        stay: Number(p?.stay) || null,
        fixed: str(p?.fixed, 5) || null,
      })),
    })),
  };
}
function cleanPrefs(p: any) {
  return {
    pace: ["slow", "normal", "fast"].includes(p?.pace) ? p.pace : "normal",
    tags: (Array.isArray(p?.tags) ? p.tags : []).map((x: unknown) => str(x, 20)).slice(0, 8),
  };
}

/* ---------- Claude call ---------- */
async function ask(system: string, user: string, schema: object, effort: "low" | "medium") {
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    system,
    messages: [{ role: "user", content: user }],
    output_config: { effort, format: { type: "json_schema", schema } },
    ...(FALLBACK_OK ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" } : {}),
  } as any);
  if (res.stop_reason === "refusal") throw new Error("refusal");
  if (res.stop_reason === "max_tokens") throw new Error("too_long");
  const text = res.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
  return { data: JSON.parse(text), usage: res.usage };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reply(405, { error: "method" });
  if (!Deno.env.get("ANTHROPIC_API_KEY")) return reply(503, { error: "not_configured" });

  const auth = req.headers.get("Authorization") || "";
  const apikey = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY") || "";
  let body: any;
  try { body = await req.json(); } catch { return reply(400, { error: "bad_json" }); }
  const mode = body?.mode === "review" ? "review" : body?.mode === "plan" ? "plan" : null;
  if (!mode) return reply(400, { error: "bad_mode" });

  // Build the request first so a bad input never uses quota.
  let user: string;
  if (mode === "plan") {
    const trip = cleanTrip(body.trip);
    const count = trip.days.reduce((n: number, d: any) => n + d.places.length, 0);
    if (count < 2) return reply(400, { error: "too_few_places" });
    user = "Traveller preferences:\n" + JSON.stringify(cleanPrefs(body.prefs)) + "\n\nTrip:\n" + JSON.stringify(trip);
  } else {
    const text = str(body.text, 6000).trim();
    if (text.length < 4) return reply(400, { error: "empty_text" });
    const cities = (Array.isArray(body.cities) ? body.cities : []).map((c: unknown) => str(c, 30)).slice(0, 10);
    user = "Trip cities: " + JSON.stringify(cities) + "\n\nPasted text:\n<<<\n" + text + "\n>>>";
  }

  // Quota: also proves the caller is a signed-in Wanla user (auth.uid() must be set).
  const [dayLimit, monthLimit] = LIMITS[mode];
  const q = await rpc("ai_take", { p_kind: mode, p_day_limit: dayLimit, p_month_limit: monthLimit }, auth, apikey);
  if (!q.ok) {
    const msg = JSON.stringify(q.body || "");
    if (/quota_day/.test(msg)) return reply(429, { error: "quota_day", limit: dayLimit });
    if (/quota_month/.test(msg)) return reply(429, { error: "quota_month", limit: monthLimit });
    if (q.status === 401 || /not signed in|JWT/i.test(msg)) return reply(401, { error: "sign_in" });
    console.error("ai_take failed", q.status, msg);
    return reply(500, { error: "quota_check" });
  }

  try {
    const out = mode === "plan"
      ? await ask(PLAN_SYSTEM, user, PLAN_SCHEMA, "medium")
      : await ask(REVIEW_SYSTEM, user, REVIEW_SCHEMA, "low");
    console.log(JSON.stringify({ mode, model: MODEL, usage: out.usage }));
    return reply(200, { ok: true, mode, result: out.data, left: q.body });
  } catch (e) {
    await rpc("ai_refund", { p_kind: mode }, auth, apikey).catch(() => {});
    if (e instanceof Anthropic.RateLimitError) return reply(503, { error: "busy" });
    if (e instanceof Anthropic.AuthenticationError) { console.error("bad ANTHROPIC_API_KEY"); return reply(503, { error: "not_configured" }); }
    if (e instanceof Anthropic.APIError) { console.error("anthropic", e.status, e.message); return reply(502, { error: "ai_failed" }); }
    const m = e instanceof Error ? e.message : String(e);
    console.error("ai error", m);
    return reply(502, { error: m === "refusal" ? "refusal" : m === "too_long" ? "too_long" : "ai_failed" });
  }
});
