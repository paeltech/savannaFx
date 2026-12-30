// In-memory stand-in for Supabase, used by the screenshot script.
// Every request to Supabase is answered inside the test browser, so nothing
// reaches production and the app needs no auth bypass.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const config = await fs.readFile(path.resolve(here, "../../shared/constants/supabase.ts"), "utf8");
export const SUPABASE_URL = config.match(/SUPABASE_URL\s*=\s*["']([^"']+)["']/)[1];
const storageKey = `sb-${new URL(SUPABASE_URL).hostname.split(".")[0]}-auth-token`;

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const iso = (offset) => new Date(Date.now() + offset).toISOString();
const day = (offsetDays) => {
  const d = new Date(Date.now() + offsetDays * DAY);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const at = (offsetDays, hour) => {
  const d = new Date(Date.now() + offsetDays * DAY);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
/** Keeps "today" rows on today's date even just after midnight. */
const earlierToday = (offset) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return new Date(Math.max(start.getTime() + 60_000, Date.now() - offset)).toISOString();
};

export const USER_ID = "00000000-0000-4000-8000-000000000001";

const user = {
  id: USER_ID,
  aud: "authenticated",
  role: "authenticated",
  email: "amani@example.com",
  app_metadata: { provider: "email" },
  user_metadata: { full_name: "Amani Mushi" },
  created_at: iso(-90 * DAY),
};

function makeSession() {
  const exp = Math.floor(Date.now() / 1000) + 24 * 3600;
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return {
    access_token: `${enc({ alg: "HS256", typ: "JWT" })}.${enc({ sub: USER_ID, exp, role: "authenticated" })}.mock`,
    refresh_token: "mock-refresh",
    token_type: "bearer",
    expires_in: 24 * 3600,
    expires_at: exp,
    user,
  };
}

function signal(id, trading_pair, signal_type, entry_price, stop_loss, tps, created_at, extra = {}) {
  return {
    id, trading_pair, signal_type, entry_price, stop_loss,
    take_profit_1: tps[0] ?? null, take_profit_2: tps[1] ?? null, take_profit_3: tps[2] ?? null,
    title: `${trading_pair} ${signal_type}`, analysis: null, confidence_level: "medium", status: "active",
    created_at, updated_at: created_at, ...extra,
  };
}

function analysis(id, trading_pair, offset, risk_level, title, summary, extra = {}) {
  return {
    id, trading_pair, analysis_date: day(offset), risk_level, title, summary,
    content: `${summary}\n\nWatch how price reacts at the levels above before acting. If the setup does not form, standing aside is a valid choice.`,
    technical_analysis: null, fundamental_analysis: null, entry_levels: null, exit_levels: null,
    price: 0, created_at: iso(offset * DAY), updated_at: iso(offset * DAY), created_by: null, ...extra,
  };
}

function event(id, title, category, type, location, offset, hour, description, capacity = 80) {
  return {
    id, title, organizer: "SavannaFX", description, category, type, location, capacity,
    price_type: "Free", price: 0, cover_image_url: null,
    start_date: at(offset, hour), end_date: at(offset, hour + 2),
    registration_start_date: iso(-10 * DAY), registration_end_date: at(offset, hour - 1),
    status: "published",
  };
}

export function createFixtures({ paid = true, empty = false } = {}) {
  const subscription = { user_id: USER_ID, status: "active", payment_status: "completed", amount_paid: 30000, end_date: iso(12 * DAY) };
  const base = {
    user_profiles: [{ id: USER_ID, full_name: "Amani Mushi", phone_number: "0754123456" }],
    signal_subscriptions: paid ? [subscription] : [],
    signal_pricing: [
      { id: "p1", pricing_type: "daily", price: 2000, currency: "TZS", is_active: true },
      { id: "p2", pricing_type: "weekly", price: 10000, currency: "TZS", is_active: true },
      { id: "p3", pricing_type: "monthly", price: 30000, currency: "TZS", is_active: true },
    ],
    signal_payments: [],
    notification_preferences: [{ user_id: USER_ID, email_signals: false, push_courses: false, marketing_emails: false }],
    event_registrations: [],
    enquiries: [],
    push_tokens: [],
  };
  if (empty) return base;

  const first = signal("sig-1", "EUR/USD", "buy", 1.0842, 1.0802, [1.0902, 1.0942, 1.0990], earlierToday(0.4 * HOUR), {
    title: "Pullback to support in the London session",
    analysis: "Price has returned to the support zone that held twice this week. The stop sits below the recent swing low.",
    confidence_level: "high",
  });
  const votes = [];
  const mix = { "EUR/USD": [12, 5, 3], "GBP/USD": [6, 9, 3], "USD/JPY": [8, 4, 6], "AUD/USD": [5, 5, 4], "USD/CAD": [3, 8, 2], "EUR/GBP": [4, 4, 7], "XAU/USD": [15, 3, 2] };
  for (const [currency_pair, counts] of Object.entries(mix)) {
    ["bullish", "bearish", "neutral"].forEach((sentiment, i) => {
      for (let n = 0; n < counts[i]; n++) votes.push({ id: `v${votes.length}`, user_id: `u${votes.length}`, currency_pair, sentiment });
    });
  }
  votes.push({ id: "mine", user_id: USER_ID, currency_pair: "EUR/USD", sentiment: "bullish" });

  return {
    ...base,
    signals: [
      first,
      signal("sig-2", "XAU/USD", "sell", 2648.5, 2662.0, [2628.0, 2612.5], earlierToday(2.5 * HOUR)),
      signal("sig-3", "GBP/USD", "buy", 1.2634, 1.2590, [1.2700, 1.2745], earlierToday(5 * HOUR), { confidence_level: "low" }),
      signal("sig-4", "USD/JPY", "sell", 151.82, 152.40, [150.95, 150.30], at(-1, 14), { status: "closed" }),
      signal("sig-5", "AUD/USD", "buy", 0.6521, 0.6488, [0.6570], at(-1, 9), { status: "closed" }),
      signal("sig-6", "USD/CAD", "sell", 1.3912, 1.3960, [1.3840, 1.3790], at(-4, 11), { status: "closed" }),
    ],
    signal_updates: [
      { id: "u1", signal_id: "sig-1", revision_type: "initial", snapshot: { trading_pair: "EUR/USD", signal_type: "buy", entry_price: 1.0842, stop_loss: 1.0795, take_profit_1: 1.0902, take_profit_2: 1.0942, take_profit_3: 1.0990, confidence_level: "high", status: "active" }, created_at: earlierToday(0.3 * HOUR) },
      { id: "u2", signal_id: "sig-1", revision_type: "update", changes: { stop_loss: { old: 1.0795, new: 1.0802 } }, created_at: earlierToday(0.2 * HOUR) },
    ],
    trade_analyses: [
      analysis("an-1", "EUR/USD", 0, "medium", "Euro holds support ahead of inflation data", "Buyers defended 1.0800 for a third session. A close above 1.0900 would open the way higher, while a break lower puts 1.0750 in view.", {
        entry_levels: { buy_zone: "1.0820 – 1.0845", confirmation: "1.0860" },
        exit_levels: { stop_loss: "1.0790", first_target: "1.0900", second_target: "1.0960" },
        technical_analysis: { trend: "Range-bound on the daily chart with higher lows since last week.", momentum: "RSI is near 55, leaving room in either direction." },
        fundamental_analysis: { central_banks: "Markets expect the ECB to hold rates at its next meeting.", upcoming_data: "Eurozone flash inflation is due this week and may lift volatility." },
      }),
      analysis("an-2", "XAU/USD", 0, "high", "Gold stalls below resistance as yields rise", "The rally paused near 2,660. Firmer US yields are weighing on demand, so expect wider swings around the New York open."),
      analysis("an-3", "GBP/USD", -1, "low", "Sterling trades in a narrow range", "Price remains between 1.2600 and 1.2700 with no major UK releases scheduled this week."),
      analysis("an-4", "USD/JPY", -3, "medium", "Yen firms on intervention concerns", "Sellers stepped in above 152.00. Watch for comments from Japanese officials before the next policy meeting."),
      analysis("an-5", "AUD/USD", -10, "low", "Australian dollar looks for direction", "Quiet trade continues as markets wait for fresh data from China."),
    ],
    events: [
      event("ev-1", "Risk management workshop", "Workshop", "Physical", "Dar es Salaam", 3, 17, "A hands-on evening on position sizing, stop placement and keeping a trading journal."),
      event("ev-2", "Reading the economic calendar", "Webinar", "Virtual", null, 6, 19, "How interest rates, inflation and jobs data move currency pairs, and how to prepare for them.", 200),
      event("ev-3", "Building a trading plan", "Seminar", "Hybrid", "Arusha", 11, 10, "Write a one-page plan that covers your markets, your rules and your limits."),
      event("ev-4", "Traders' community meetup", "Networking", "Physical", "Nairobi", 18, 18, "Meet other learners and compare notes on process and discipline.", 60),
    ],
    notifications: [
      { id: "n1", user_id: USER_ID, notification_type: "signal", title: "New signal: EUR/USD", message: "A new buy signal is available.", read: false, deleted: false, created_at: iso(-0.4 * HOUR), metadata: { signal_id: "sig-1" } },
      { id: "n2", user_id: USER_ID, notification_type: "event", title: "Risk management workshop", message: "Registration is open for this week's workshop.", read: false, deleted: false, created_at: iso(-5 * HOUR), metadata: { event_id: "ev-1" } },
      { id: "n3", user_id: USER_ID, notification_type: "announcement", title: "New analysis published", message: "Gold stalls below resistance as yields rise.", read: true, deleted: false, created_at: iso(-1 * DAY), metadata: { analysis_id: "an-2" } },
      { id: "n4", user_id: USER_ID, notification_type: "tip", title: "Tip of the day", message: "Decide your exit before you enter.", read: true, deleted: false, created_at: iso(-2 * DAY), metadata: {} },
    ],
    trading_tips: [
      { id: "t1", title: "Plan the exit first", body: "Know where you will get out before you get in.", content_kind: "tip", sort_order: 1, active: true },
      { id: "t2", title: "Protect your capital", body: "Keeping losses small lets you stay in the market long enough to learn.", content_kind: "tip", sort_order: 2, active: true },
      { id: "t3", title: "On patience", body: "The market rewards those who can wait.", content_kind: "quote", sort_order: 3, active: true },
      { id: "t4", title: "Keep a journal", body: "Record the reason for each trade and how you felt when you took it.", content_kind: "tip", sort_order: 4, active: true },
    ],
    sentiment_votes: votes,
  };
}

const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

function matches(row, params) {
  for (const [key, raw] of params) {
    if (RESERVED.has(key) || !(key in row)) continue;
    const dot = raw.indexOf(".");
    const op = raw.slice(0, dot);
    const val = raw.slice(dot + 1);
    const cell = row[key] == null ? "" : String(row[key]);
    if (op === "eq" && cell !== val) return false;
    if (op === "neq" && cell === val) return false;
    if (op === "gte" && cell < val) return false;
    if (op === "lte" && cell > val) return false;
    if (op === "in" && !val.replace(/[()"]/g, "").split(",").includes(cell)) return false;
  }
  return true;
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "*",
  "access-control-expose-headers": "content-range",
};

/**
 * Installs the mock on a Playwright browser context.
 * Options: signedIn, paid, empty, fail (all table reads error), delay (ms).
 * Returns the mutable database so tests can inspect or change it.
 */
export async function mockSupabase(context, options = {}) {
  const { signedIn = true, fail = false, delay = 0 } = options;
  const db = createFixtures(options);
  const session = makeSession();
  const state = { db, paymentStatus: "pending", requests: [] };

  if (signedIn) {
    await context.addInitScript(([key, value]) => {
      if (!sessionStorage.getItem("mock-seeded")) {
        localStorage.setItem(key, value);
        sessionStorage.setItem("mock-seeded", "1");
      }
    }, [storageKey, JSON.stringify(session)]);
  }

  await context.routeWebSocket(/supabase\.co/, () => {});

  await context.route(`${SUPABASE_URL}/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    const json = (body, status = 200, headers = {}) =>
      route.fulfill({ status, headers: { ...CORS, "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const body = (() => { try { return req.postDataJSON(); } catch { return null; } })();
    state.requests.push({ method, path: url.pathname, body });

    if (url.pathname.startsWith("/auth/v1/")) {
      const action = url.pathname.slice(9);
      if (action === "token") {
        if (body?.password === "wrong-password") return json({ code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" }, 400);
        return json(session);
      }
      if (action === "user") return json(user);
      if (action === "signup") return json(user);
      if (action === "logout") return route.fulfill({ status: 204, headers: CORS });
      return json({});
    }

    if (url.pathname.startsWith("/functions/v1/")) {
      if (url.pathname.endsWith("create-signal-payment")) {
        db.signal_payments.push({ id: "pay-1", user_id: USER_ID, status: "pending", ...body });
        return json({ payment_id: "pay-1" });
      }
      return json({ success: true, ok: true });
    }

    if (delay) await new Promise((r) => setTimeout(r, delay));

    if (url.pathname.startsWith("/rest/v1/rpc/")) {
      return json(url.pathname.endsWith("get_event_registration_count") ? 34 : null);
    }

    const table = url.pathname.replace("/rest/v1/", "");
    if (fail) return json({ code: "XX000", message: "Mock failure" }, 500);
    const rows = (db[table] ??= []);

    if (table === "signal_payments" && state.paymentStatus !== "pending") {
      for (const r of rows) r.status = state.paymentStatus;
      if (state.paymentStatus === "completed" && db.signal_subscriptions.length === 0) {
        db.signal_subscriptions.push({ user_id: USER_ID, status: "active", payment_status: "completed", amount_paid: 30000, end_date: iso(30 * DAY) });
      }
    }

    let found = rows.filter((r) => matches(r, url.searchParams));
    const single = (req.headers().accept || "").includes("vnd.pgrst.object");
    const reply = (list, status = 200) => {
      const headers = { "content-range": `0-${Math.max(0, list.length - 1)}/${list.length}` };
      if (method === "HEAD") return route.fulfill({ status, headers: { ...CORS, ...headers } });
      if (single) return list.length === 1 ? json(list[0], status, headers) : json({ code: "PGRST116", message: "No rows", details: "The result contains 0 rows" }, 406);
      return json(list, status, headers);
    };

    if (method === "POST") {
      const added = (Array.isArray(body) ? body : [body]).map((r, i) => ({ id: `${table}-${rows.length + i}`, ...r }));
      const upsert = (req.headers().prefer || "").includes("resolution=merge-duplicates");
      for (const r of added) {
        const existing = upsert && rows.find((row) => row.id === r.id);
        if (existing) Object.assign(existing, r);
        else rows.push(r);
      }
      return reply(added, 201);
    }
    if (method === "PATCH") {
      found.forEach((r) => Object.assign(r, body));
      return reply(found);
    }
    if (method === "DELETE") {
      db[table] = rows.filter((r) => !found.includes(r));
      return reply(found);
    }

    const order = url.searchParams.get("order")?.split(",")[0].split(".");
    if (order) {
      const [key, dir] = order;
      found = [...found].sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * (dir === "desc" ? -1 : 1));
    }
    if (table === "signals" && url.searchParams.get("select")?.includes("signal_updates(")) {
      const kind = url.searchParams.get("signal_updates.revision_type")?.replace("eq.", "");
      found = found.map((s) => ({
        ...s,
        signal_updates: (db.signal_updates ?? []).filter((u) => u.signal_id === s.id && (!kind || u.revision_type === kind)).map((u) => ({ id: u.id })),
      }));
    }
    const limit = Number(url.searchParams.get("limit"));
    return reply(limit ? found.slice(0, limit) : found);
  });

  return state;
}
