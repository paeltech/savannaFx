// Captures every mobile screen from a running Expo web server.
//
//   npm run web            (in another terminal)
//   npm run screenshots
//
// Signed-in screens use mocked Supabase data (see mock-supabase.mjs).
//
// Environment:
//   EXPO_BASE_URL      default http://localhost:8081
//   SCREENSHOT_DIR     default ./screenshots
//   SCREENSHOT_ONLY    comma-separated names, e.g. home,signals
//   SCREENSHOT_SIZE    viewport as WIDTHxHEIGHT, default 420x912
//   SCREENSHOT_SCALE   device scale factor, default 3 (gives 1260x2736)
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";
import sharp from "sharp";

import { mockSupabase } from "./mock-supabase.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const baseUrl = process.env.EXPO_BASE_URL || "http://localhost:8081";
const outDir = path.resolve(process.env.SCREENSHOT_DIR || path.join(here, "..", "screenshots"));
const [width, height] = (process.env.SCREENSHOT_SIZE || "420x912").split("x").map(Number);
const scale = Number(process.env.SCREENSHOT_SCALE || 3);
const only = process.env.SCREENSHOT_ONLY?.split(",").filter(Boolean);

const TIMEOUT = 90_000;
const SETTLE = 1600;

const SIGNED_OUT = [
  { name: "index", route: "/", expect: "Read the" },
  { name: "auth__login", route: "/auth/login" },
  { name: "auth__signup", route: "/auth/signup" },
  { name: "auth__forgot-password", route: "/auth/forgot-password" },
];

const SIGNED_IN = [
  "/home", "/signals", "/signals/sig-1", "/analysis", "/analysis/an-1", "/academy", "/profile",
  "/mentorship", "/one-on-one", "/events", "/events/ev-1", "/calculator", "/calendar", "/sentiment",
  "/tips", "/help", "/notifications", "/notification-preferences", "/about", "/faq", "/terms",
  "/privacy", "/delete-account",
].map((route) => ({ name: route.slice(1).replaceAll("/", "__"), route }));

const UNPAID = [{ name: "signals__paywall", route: "/signals" }];

async function waitForServer() {
  const start = Date.now();
  while (Date.now() - start < 60_000) {
    try {
      if ((await fetch(baseUrl)).ok) return;
    } catch {
      // Server not up yet.
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Expo web server not reachable at ${baseUrl}. Start it with: cd mobile && npm run web`);
}

async function launch() {
  try {
    return await chromium.launch();
  } catch (error) {
    // Fall back to an installed Chrome when Playwright's browser is missing.
    return chromium.launch({ channel: "chrome" }).catch(() => {
      throw error;
    });
  }
}

/** Waits until the app has rendered text, fonts are ready and skeletons are gone. */
async function waitForScreen(page, expect) {
  await page.waitForFunction(
    (text) => {
      const content = document.getElementById("root")?.innerText?.trim() ?? "";
      return content.length > 0 && (!text || content.includes(text));
    },
    expect ?? null,
    { timeout: TIMEOUT },
  );
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  await page.waitForFunction(() => !document.querySelector('[data-testid="skeleton"]'), null, { timeout: 15_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(SETTLE);
}

async function capture(page, { name, route, expect }) {
  const errors = [];
  const onError = (e) => errors.push(e.message);
  page.on("pageerror", onError);
  try {
    await page.goto(new URL(route, baseUrl).toString(), { waitUntil: "domcontentloaded", timeout: TIMEOUT });
    await waitForScreen(page, expect);
    const landed = new URL(page.url()).pathname;
    if (landed !== route) throw new Error(`redirected to ${landed}`);
    if (await page.getByText("Something went wrong", { exact: true }).count()) {
      throw new Error(`error screen: ${await page.locator("#root").innerText()}`);
    }
    if (errors.length) throw new Error(errors.join("; "));

    const image = await page.screenshot({ type: "png" });
    const { channels } = await sharp(image).stats();
    if (channels.slice(0, 3).every((c) => c.stdev < 2)) throw new Error("blank image");
    const file = path.join(outDir, `${name}.png`);
    await fs.writeFile(file, image);
    console.log(`Saved ${path.relative(process.cwd(), file)}`);
  } finally {
    page.off("pageerror", onError);
  }
}

async function main() {
  await fs.mkdir(outDir, { recursive: true });
  await waitForServer();
  const browser = await launch();
  const failures = [];
  const groups = [
    [SIGNED_OUT, { signedIn: false }],
    [SIGNED_IN, { signedIn: true }],
    [UNPAID, { signedIn: true, paid: false }],
  ];

  try {
    for (const [shots, options] of groups) {
      const selected = only ? shots.filter((s) => only.includes(s.name)) : shots;
      if (!selected.length) continue;
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 800, hasTouch: true, colorScheme: "dark" });
      await mockSupabase(context, options);
      const page = await context.newPage();
      page.on("dialog", (d) => d.dismiss());
      for (const shot of selected) {
        try {
          await capture(page, shot);
        } catch (error) {
          failures.push(shot.name);
          console.error(`Failed ${shot.name}: ${error.message}`);
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
  if (failures.length) throw new Error(`${failures.length} screenshot(s) failed: ${failures.join(", ")}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
