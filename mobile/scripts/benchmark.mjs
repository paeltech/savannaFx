// Measures startup, navigation and rendering of a production web export.
//
//   EXPO_USE_METRO_WORKSPACE_ROOT=0 npx expo export --platform web
//   npm run benchmark -- dist
//
// Supabase is mocked (see mock-supabase.mjs), so nothing reaches production.
//
// Environment:
//   BENCH_RUNS     runs per scenario, median reported. Default 3
//   BENCH_LATENCY  delay added to every database request in ms. Default 250
//   BENCH_CPU      CPU slowdown factor. Default 4
//   BENCH_OUT      file to write the results to as JSON
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import process from "node:process";
import zlib from "node:zlib";

import { chromium } from "playwright";

import { mockSupabase } from "./mock-supabase.mjs";

const root = path.resolve(process.argv[2] || "dist");
const runs = Number(process.env.BENCH_RUNS || 3);
const latency = Number(process.env.BENCH_LATENCY || 250);
const cpu = Number(process.env.BENCH_CPU || 4);

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".ttf": "font/ttf", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".webp": "image/webp", ".png": "image/png", ".ico": "image/x-icon" };

function serve() {
  const server = http.createServer((req, res) => {
    let file = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, "index.html");
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "max-age=3600" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

/** Installed in the page: finds content and times how long it takes to show. */
function probe() {
  const shown = (el) => {
    if (!el || !el.getClientRects().length) return false;
    let opacity = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
    return opacity >= 0.9;
  };
  const find = (target) => {
    if (target.startsWith("@")) return [...document.querySelectorAll(`[aria-label^="${target.slice(1)}"]`)].find(shown);
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeValue.includes(target) && shown(n.parentElement)) return n.parentElement;
    }
  };
  const until = (target) =>
    new Promise((resolve, reject) => {
      const start = performance.now();
      const tick = () => {
        if (find(target)) resolve(performance.now());
        else if (performance.now() - start > 30000) reject(new Error(`Timed out waiting for ${target}`));
        else requestAnimationFrame(tick);
      };
      tick();
    });
  window.__bench = {
    until,
    async tap(selector, target) {
      const els = [...document.querySelectorAll(selector)].filter((el) => el.getClientRects().length);
      const el = els[els.length - 1];
      if (!el) throw new Error(`No element ${selector}`);
      el.scrollIntoView({ block: "center" });
      const start = performance.now();
      el.click();
      return (await until(target)) - start;
    },
  };
}

const tab = (name) => `[role="tab"][aria-label="${name}"]`;
const label = (prefix) => `[aria-label^="${prefix}"]`;
const BACK = label("Back");

const HOME = "@EUR/USD buy signal";
const SIGNALS = "@XAU/USD sell signal";
const ANALYSIS = "@XAU/USD:";
const PROFILE = "Edit profile";

const JOURNEY = [
  ["Open Signals tab (first visit)", tab("Signals"), SIGNALS],
  ["Open signal details", label("EUR/USD buy signal"), "Pullback to support"],
  ["Back", BACK, SIGNALS],
  ["Open Analysis tab (first visit)", tab("Analysis"), ANALYSIS],
  ["Open analysis details", label("EUR/USD:"), "Watch how price reacts"],
  ["Back", BACK, ANALYSIS],
  ["Open Profile tab (first visit)", tab("Profile"), PROFILE],
  ["Revisit Signals tab", tab("Signals"), SIGNALS],
  ["Revisit Analysis tab", tab("Analysis"), ANALYSIS],
  ["Revisit Profile tab", tab("Profile"), PROFILE],
  ["Return to Home tab", tab("Home"), HOME],
  ["Open event details from Home", label("Risk management workshop"), "Reserve your place"],
  ["Back", BACK, HOME],
  ["Open notifications", label("Notifications"), "Decide your exit"],
  ["Back", BACK, HOME],
];

async function session(browser, signedIn = true) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mock = await mockSupabase(context, { signedIn, delay: latency });
  await context.addInitScript(probe);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  await cdp.send("Performance.enable");
  const busy = async () => {
    const { metrics } = await cdp.send("Performance.getMetrics");
    const get = (n) => metrics.find((m) => m.name === n).value * 1000;
    return get("ScriptDuration") + get("LayoutDuration") + get("RecalcStyleDuration");
  };
  return { context, mock, page, busy };
}

const settle = (page, ms = 1500) => page.waitForTimeout(ms);
const until = (page, target) => page.evaluate((t) => window.__bench.until(t), target);
const tap = (page, sel, target) => page.evaluate(([s, t]) => window.__bench.tap(s, t), [sel, target]);
const reads = (mock) => mock.requests.filter((r) => r.path.startsWith("/rest/")).length;

async function run(browser, base) {
  const out = {};

  let s = await session(browser, false);
  await s.page.goto(base);
  out["Cold start to welcome screen"] = await until(s.page, "@Log in");
  await s.context.close();

  s = await session(browser);
  await s.page.goto(base);
  out["Cold start to Home with signals"] = await until(s.page, HOME);
  await settle(s.page, 2500);
  out["Database requests at cold start (#)"] = reads(s.mock);
  out["Main-thread work at cold start"] = await s.busy();

  const before = reads(s.mock);
  const work = await s.busy();
  for (const [name, sel, target] of JOURNEY) {
    const ms = await tap(s.page, sel, target);
    if (sel !== BACK) out[name] = ms;
    await settle(s.page, 1200);
  }
  out["Database requests over the journey (#)"] = reads(s.mock) - before;
  out["Main-thread work over the journey"] = (await s.busy()) - work;

  // Rendering: open and close a lesson sheet on Home.
  let w = await s.busy();
  for (let i = 0; i < 3; i++) {
    await tap(s.page, '[aria-label*="Write the plan before the trade"]', "Try this");
    await settle(s.page, 500);
    await s.page.keyboard.press("Escape");
    await settle(s.page, 600);
  }
  out["Main-thread work opening 3 lesson sheets"] = (await s.busy()) - w;

  // Animation: swipe the lesson carousel and scroll the page.
  w = await s.busy();
  await s.page.evaluate(async () => {
    const frames = async (n, fn) => {
      for (let i = 0; i <= n; i++) {
        fn(i / n);
        await new Promise(requestAnimationFrame);
      }
    };
    const card = document.querySelector('[aria-label*="Write the plan before the trade"]');
    const scroller = (el, axis) => {
      for (let n = el.parentElement; n; n = n.parentElement) {
        const st = getComputedStyle(n);
        if (/auto|scroll/.test(axis === "x" ? st.overflowX : st.overflowY)) return n;
      }
    };
    const x = scroller(card, "x");
    const y = scroller(x, "y");
    x.style.scrollSnapType = "none";
    await frames(60, (t) => (x.scrollLeft = (x.scrollWidth - x.clientWidth) * t));
    await frames(60, (t) => (y.scrollTop = (y.scrollHeight - y.clientHeight) * t));
  });
  out["Main-thread work swiping and scrolling"] = (await s.busy()) - w;

  await s.page.goto(base);
  out["Relaunch to Home with signals"] = await until(s.page, HOME);
  await s.context.close();
  return out;
}

function bundle() {
  const dir = path.join(root, "_expo/static/js/web");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const initial = [...html.matchAll(/src="([^"]+\.js)"/g)].map((m) => fs.readFileSync(path.join(root, m[1])));
  const all = fs.readdirSync(dir).filter((f) => f.endsWith(".js")).map((f) => fs.readFileSync(path.join(dir, f)));
  const kb = (n) => Math.round(n / 1024);
  return {
    "Initial JavaScript (KB)": kb(initial.reduce((a, b) => a + b.length, 0)),
    "Initial JavaScript gzipped (KB)": kb(initial.reduce((a, b) => a + zlib.gzipSync(b).length, 0)),
    "Total JavaScript (KB)": kb(all.reduce((a, b) => a + b.length, 0)),
  };
}

const server = await serve();
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }));
try {
  const results = [];
  for (let i = 0; i < runs; i++) results.push(await run(browser, base));
  const median = (v) => v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const summary = { ...bundle() };
  for (const key of Object.keys(results[0])) summary[key] = Math.round(median(results.map((r) => r[key])));
  console.log(`Median of ${runs} runs, ${latency} ms per request, ${cpu}x CPU slowdown. Times in ms.`);
  console.table(summary);
  if (process.env.BENCH_OUT) fs.writeFileSync(process.env.BENCH_OUT, JSON.stringify(summary, null, 2));
} finally {
  await browser.close();
  server.close();
}
