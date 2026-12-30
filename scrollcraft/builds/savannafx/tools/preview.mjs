#!/usr/bin/env node
// Renders the hero layers from src/components/landing/hero-scene.json in headless Chrome.
//
//   node tools/preview.mjs posters            writes public/scenes/hero-poster*.webp
//   node tools/preview.mjs frames <outDir>    writes inspection frames with sample copy
//
// Needs playwright-core (resolved from the cwd or NODE_PATH) and Chrome.
// CONTRAST=1 prints worst-case text contrast; LAYERS=1 renders each desktop plane alone.
// Optional: CHROME=/path/to/chrome, OUTFIT_DIR=folder with outfit-latin-<weight>-normal.woff2.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BUILD = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = path.resolve(BUILD, "../../..");
const ASSETS = path.join(ROOT, "public/scenes");
const scene = JSON.parse(fs.readFileSync(path.join(ROOT, "src/components/landing/hero-scene.json"), "utf8"));
const { chromium } = createRequire(path.join(process.cwd(), "package.json"))("playwright-core");

const [mode = "frames", outDir = "/tmp/savannafx-frames"] = process.argv.slice(2);

const dataUrl = (file) => {
  const type = { ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" }[path.extname(file)];
  return `data:${type};base64,${fs.readFileSync(file).toString("base64")}`;
};
const cache = new Map();
const asset = (f) => cache.get(f) ?? cache.set(f, dataUrl(path.join(f.endsWith(".svg") ? path.join(BUILD, "source") : ASSETS, f))).get(f);

const fonts = process.env.OUTFIT_DIR
  ? [400, 700, 800].map((w) => `@font-face{font-family:Outfit;font-weight:${w};src:url(${dataUrl(path.join(process.env.OUTFIT_DIR, `outfit-latin-${w}-normal.woff2`))})}`).join("")
  : "";
const logo = fs.readFileSync(path.join(ROOT, "shared/brand/svg/SavannaFX-Primary-Horizontal.svg"), "utf8")
  .replace(/(id="wordmark" fill=")#161616/, "$1#EFEFEF");

const lerp = (a, b, t) => a + (b - a) * t;

function html(kind, vw, vh, p, { copy, only } = {}) {
  const s = scene[kind];
  const [sw, sh] = s.stage;
  const k = Math.max(vw / sw, vh / sh);
  const W = sw * k, H = sh * k;
  const layers = s.layers.filter((l) => !only || l.id === only).map((l) => {
    const [ty, sc, op] = l.from.map((v, i) => lerp(v, l.to[i], p));
    const shift = s.compact && vh / vw < s.compact.below && l.id !== "sky" ? s.compact.shiftY : 0;
    const x = (l.x / 100) * W, y = ((l.y + shift) / 100) * H, w = (l.w / 100) * W;
    const h = l.h ? `height:${(l.h / 100) * H}px;object-fit:cover;` : "height:auto;";
    const [ox, oy] = s.origin;
    const origin = `${(ox / 100) * W - x}px ${(oy / 100) * H - y}px`;
    return `<img src="${asset(l.src)}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;${h}transform-origin:${origin};transform:translateY(${(ty / 100) * H}px) scale(${sc});opacity:${op}">`;
  }).join("");
  const mobile = kind === "portrait";
  const ui = copy ? `
    <div class="scrim"></div>
    <header>${logo}<nav>${mobile ? "" : "<span>Method</span><span>Principles</span><span>Inside</span>"}<span class="login">Log in</span></nav></header>
    <main><h1>Read the<br>market.</h1><p>Learn the fundamentals. Build a disciplined process.</p><a>Start learning</a></main>` : "";
  return `<!doctype html><style>${fonts}
  *{box-sizing:border-box;margin:0}
  body{width:${vw}px;height:${vh}px;overflow:hidden;background:${only ? "#8a8f96" : "#161616"};color:#EFEFEF;font-family:Outfit,system-ui,sans-serif;position:relative}
  .stage{position:absolute;left:${(vw - W) / 2}px;top:${(vh - H) * (s.anchorY ?? 0.5)}px;width:${W}px;height:${H}px}
  .floor{position:absolute;inset:auto 0 0 0;height:${s.floor}%;background:linear-gradient(transparent,#161616)}
  .scrim{position:absolute;inset:0;background:${s.scrim}}
  header{position:absolute;inset:0 0 auto 0;display:flex;justify-content:space-between;align-items:center;padding:${mobile ? "22px 24px" : "36px 72px"}}
  header svg{width:${mobile ? 140 : 176}px;height:auto}
  nav{display:flex;gap:36px;font-size:16px}
  .login{text-decoration:underline;text-underline-offset:6px;text-decoration-color:#C49F8C}
  main{position:absolute;left:${mobile ? 24 : 72}px;top:${mobile ? (vh < 700 ? 92 : 128) : Math.round(vh * 0.27)}px;right:24px}
  h1{font-weight:800;font-size:${mobile ? (vh < 700 ? 52 : 64) : Math.round(vw * 0.088)}px;line-height:.98;letter-spacing:-.03em}
  p{margin-top:${mobile ? 16 : 28}px;font-size:${mobile ? 17 : 22}px;line-height:1.45;color:#C49F8C;max-width:${mobile ? 300 : 400}px}
  a{display:inline-block;margin-top:${mobile ? 22 : 40}px;background:#C49F8C;color:#161616;font-weight:700;font-size:${mobile ? 16 : 18}px;padding:${mobile ? "14px 26px" : "18px 34px"};border-radius:10px}
  </style><div class="stage">${layers}</div>${only ? "" : '<div class="floor"></div>'}${ui}`;
}

const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome" });
const page = await browser.newPage();
async function shot(kind, vw, vh, p, opts) {
  await page.setViewportSize({ width: vw, height: vh });
  await page.setContent(html(kind, vw, vh, p, opts));
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  return page.screenshot({ type: "png" });
}

if (mode === "posters") {
  for (const [kind, name] of [["desktop", "hero-poster"], ["portrait", "hero-poster-portrait"]]) {
    const [w, h] = scene[kind].stage.map((v) => v * (kind === "portrait" ? 2 : 1));
    const png = await shot(kind, w, h, 0);
    const b64 = await page.evaluate(async (src) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      c.getContext("2d").drawImage(img, 0, 0);
      return c.toDataURL("image/webp", 0.8).split(",")[1];
    }, `data:image/png;base64,${png.toString("base64")}`);
    fs.writeFileSync(path.join(ASSETS, `${name}.webp`), Buffer.from(b64, "base64"));
    console.log(`${name}.webp ${w}x${h}`);
  }
} else {
  fs.mkdirSync(outDir, { recursive: true });
  const sizes = [["desktop", 1440, 900], ["portrait", 390, 844], ["portrait", 360, 640]];
  for (const [kind, w, h] of sizes)
    for (const p of [0, 0.5, 1])
      fs.writeFileSync(path.join(outDir, `${w}x${h}-${p}.png`), await shot(kind, w, h, p, { copy: true }));
  if (process.env.CONTRAST) {
    // Worst-case contrast of the subline and headline against the pixels beneath them.
    for (const [kind, w, h] of [...sizes, ["desktop", 1920, 1080], ["desktop", 1280, 800]])
      for (const p of [0, 1]) {
        await shot(kind, w, h, p, { copy: true });
        const boxes = await page.evaluate(() => ["h1", "p", "nav"].map((q) => {
          const r = document.createRange(); r.selectNodeContents(document.querySelector(q));
          const b = r.getBoundingClientRect(); return [q, b.x, b.y, b.width, b.height];
        }));
        await page.addStyleTag({ content: "header,main{visibility:hidden}" });
        const png = (await page.screenshot()).toString("base64");
        const res = await page.evaluate(async ([png, boxes]) => {
          const img = new Image(); img.src = "data:image/png;base64," + png; await img.decode();
          const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
          const g = c.getContext("2d"); g.drawImage(img, 0, 0);
          const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          const L = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
          return boxes.map(([q, ...b]) => {
            const d = g.getImageData(...b.map(Math.round)).data, ls = [];
            for (let i = 0; i < d.length; i += 4) ls.push(L(d[i], d[i + 1], d[i + 2]));
            ls.sort((a, z) => a - z);
            const ink = q === "p" ? L(196, 159, 140) : L(239, 239, 239);
            return `${q} ${((ink + 0.05) / (ls[Math.floor(ls.length * 0.98)] + 0.05)).toFixed(1)}`;
          });
        }, [png, boxes]);
        console.log(`${w}x${h} p=${p}  ${res.join("  ")}`);
      }
  }
  if (process.env.LAYERS)
    for (const l of scene.desktop.layers)
      fs.writeFileSync(path.join(outDir, `layer-${l.id}.png`), await shot("desktop", 800, 500, 0.5, { only: l.id }));
}
await browser.close();
