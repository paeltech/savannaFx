#!/usr/bin/env node

/**
 * Brand asset generator for SavannaFX.
 *
 * Renders every raster brand asset from the master SVGs in shared/brand/svg/:
 *   - mobile/assets/   app icon, adaptive icon, splash, notification icon, favicon
 *   - public/brand/    web favicon, PWA icons, email logo and social share image
 *   - public/favicon.ico and public/apple-touch-icon*.png for direct requests
 *
 * Usage (from mobile/):
 *   npm run generate-icons              everything
 *   npm run generate-icons -- --mobile  mobile assets only
 *   npm run generate-icons -- --web     web assets only
 *   npm run generate-icons -- --favicon web favicons only
 *   npm run generate-icons -- --share   social share image only
 *
 * See scripts/README.md.
 */

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '../..');
const BRAND_DIR = path.join(ROOT, 'shared/brand');
const MOBILE_DIR = path.join(__dirname, '../assets');
const PUBLIC_DIR = path.join(ROOT, 'public');
const WEB_DIR = path.join(PUBLIC_DIR, 'brand');

// Mirrors Palette and Colors in shared/constants/colors.ts.
const BRAND_COLORS = {
  copper: '#C49F8C',
  card: '#1F1F1F',
  obsidian: '#161616',
  softWhite: '#EFEFEF',
};
// Android reads only the alpha channel of these icons.
const MONOCHROME = '#FFFFFF';

// The PWA caches images for 30 days. Bump this when the artwork changes and
// update the references in index.html, vite.config.ts and the email template.
const WEB_VERSION = 'v2';
// Browsers, Safari above all, keep a favicon for as long as its URL stays the
// same. Bump this whenever the favicon changes and update index.html.
const FAVICON_VERSION = 'v3';
// Bump this when the share copy changes and update index.html.
const SHARE_VERSION = 'v3';

// Share image copy. Keep it in step with the landing page hero.
const SHARE = {
  width: 1200,
  height: 630,
  headline: ['Become a', 'better trader.'],
  subline: ['One place to learn, prepare', 'and grow as a trader.'],
};

// Display size of the email logo. Must match the <img> in
// supabase/email-templates/signup-confirmation.html.
const EMAIL_LOGO = { width: 208, height: 68, artwork: 184, scale: 3 };

/* ---------- Master artwork ---------- */

function readMaster(name) {
  const file = path.join(BRAND_DIR, 'svg', `SavannaFX-${name}.svg`);
  const svg = fs.readFileSync(file, 'utf8');
  const viewBox = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const paths = {};
  for (const [tag] of svg.matchAll(/<path\b[^>]*>/g)) {
    const attr = (key) => (tag.match(new RegExp(`\\s${key}="([^"]+)"`)) || [])[1];
    paths[attr('id')] = { d: attr('d'), rule: attr('fill-rule') || 'nonzero' };
  }
  return { viewBox, paths };
}

const symbol = readMaster('Standalone-Symbol');
const horizontal = readMaster('Primary-Horizontal');
const stacked = readMaster('Stacked-Vertical');
// The stacked master cuts the kudu out of the shield. Split it as in shared/brand/paths.ts.
{
  const [outline, ...kudu] = stacked.paths.shield.d.split('Z').map((part) => part.trim()).filter(Boolean);
  stacked.paths.shield = { d: `${outline}Z`, rule: 'evenodd' };
  stacked.paths.animal = { d: kudu.map((part) => `${part}Z`).join(' '), rule: 'evenodd' };
}
// The first subpath of the standalone symbol is the outer shield outline.
const shieldOutline = `${symbol.paths.shield.d.split('Z')[0]}Z`;

// Shield height in the horizontal master's units, as in shared/brand/logo.ts.
const HORIZONTAL_SHIELD_HEIGHT = 192;
const CLEAR_SPACE = 0.25;

const n = (value) => Number(value.toFixed(3));

function layer({ d, rule }, fill) {
  return `<path fill="${fill}" fill-rule="${rule}" d="${d}"/>`;
}

/** Places a master's artwork centred on (cx, cy), scaled to `width`. */
function place({ viewBox: [x, y, w, h] }, { cx, cy, width }, content) {
  const s = width / w;
  const tx = cx - (x + w / 2) * s;
  const ty = cy - (y + h / 2) * s;
  return `<g transform="translate(${n(tx)} ${n(ty)}) scale(${Number(s.toFixed(5))})">${content}</g>`;
}

/** Standalone symbol with the kudu cut out. `height` is the artboard height. */
function symbolMark({ cx, cy, height, fill = BRAND_COLORS.copper }) {
  const [, , w, h] = symbol.viewBox;
  return place(symbol, { cx, cy, width: (height * w) / h }, layer(symbol.paths.shield, fill));
}

/** Reversed lockup for dark backgrounds. */
function reversedLogo({ cx, cy, width, master = horizontal }) {
  const { shield, animal, wordmark } = master.paths;
  return place(
    master,
    { cx, cy, width },
    layer(shield, BRAND_COLORS.copper) + layer(animal, BRAND_COLORS.obsidian) + layer(wordmark, BRAND_COLORS.softWhite),
  );
}

/** Nested shield contours, following the construction of the master pattern. */
function contours({ cx, cy, inner, step, rings, stroke = 1.65, opacity = [0.22, 0.74], color = BRAND_COLORS.copper }) {
  return Array.from({ length: rings }, (_, i) => {
    const s = (inner + step * i) / 280;
    const t = rings > 1 ? i / (rings - 1) : 1;
    const alpha = opacity[0] + (opacity[1] - opacity[0]) * t;
    return `<path transform="translate(${n(cx - 140 * s)} ${n(cy - 151 * s)}) scale(${Number(s.toFixed(4))})" d="${shieldOutline}" fill="none" stroke="${color}" stroke-width="${n(stroke / s)}" opacity="${n(alpha)}"/>`;
  }).join('');
}

function svgDoc(width, height, content, outScale = 1) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * outScale}" height="${height * outScale}" viewBox="0 0 ${width} ${height}">${content}</svg>`;
}

/**
 * Square icon. `mark` is the symbol height as a fraction of the canvas.
 * 2/3 or less keeps the full brand clear space on every side.
 */
function iconSvg(size, { mark, background = BRAND_COLORS.obsidian, fill, radius = 0 }) {
  const bg = background ? `<rect width="${size}" height="${size}" rx="${n(size * radius)}" fill="${background}"/>` : '';
  return svgDoc(size, size, bg + symbolMark({ cx: size / 2, cy: size / 2, height: size * mark, fill }));
}

/* ---------- Output ---------- */

function ensureDir(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
}

function report(file, note) {
  const kb = (fs.statSync(file).size / 1024).toFixed(1);
  console.log(`  ${path.relative(ROOT, file).padEnd(52)} ${note}  ${kb} KB`);
}

async function renderPng(svg, { opaque = false } = {}) {
  let image = sharp(Buffer.from(svg));
  if (opaque) image = image.flatten({ background: BRAND_COLORS.obsidian }).removeAlpha();
  return image.png({ compressionLevel: 9 }).toBuffer();
}

async function writePng(file, svg, options) {
  ensureDir(file);
  const buffer = await renderPng(svg, options);
  fs.writeFileSync(file, buffer);
  const { width, height } = await sharp(buffer).metadata();
  report(file, `${width}x${height}`);
}

/** Encodes one frame as a 32-bit BMP, the classic ICO payload for small sizes. */
async function toIcoFrame(svg, size) {
  const rgba = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
  const maskStride = Math.ceil(size / 32) * 4;
  const frame = Buffer.alloc(40 + size * size * 4 + maskStride * size);
  frame.writeUInt32LE(40, 0);
  frame.writeInt32LE(size, 4);
  frame.writeInt32LE(size * 2, 8); // Colour rows plus mask rows.
  frame.writeUInt16LE(1, 12);
  frame.writeUInt16LE(32, 14);
  frame.writeUInt32LE(size * size * 4 + maskStride * size, 20);
  const maskStart = 40 + size * size * 4;
  for (let y = 0; y < size; y++) {
    const row = size - 1 - y; // BMP rows run bottom to top.
    for (let x = 0; x < size; x++) {
      const src = (y * size + x) * 4;
      const dst = 40 + (row * size + x) * 4;
      frame[dst] = rgba[src + 2];
      frame[dst + 1] = rgba[src + 1];
      frame[dst + 2] = rgba[src];
      frame[dst + 3] = rgba[src + 3];
      if (rgba[src + 3] === 0) frame[maskStart + row * maskStride + (x >> 3)] |= 0x80 >> (x & 7);
    }
  }
  return { size, buffer: frame };
}

/** Packs frames into an .ico container. */
function toIco(frames) {
  const header = Buffer.alloc(6 + 16 * frames.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);
  let offset = header.length;
  frames.forEach(({ size, buffer }, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(size % 256, at);
    header.writeUInt8(size % 256, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(buffer.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += buffer.length;
  });
  return Buffer.concat([header, ...frames.map((frame) => frame.buffer)]);
}

/* ---------- Icon proportions ---------- */

const ICON = {
  // Full-bleed square. iOS and launchers apply their own mask.
  app: { mark: 0.62 },
  // Android shows the middle 72 of 108 dp, so this matches `app` once masked.
  // The farthest point of the shield (0.57 x height) stays inside the 66 dp safe circle.
  adaptive: { mark: 0.42, background: null },
  // Rounded tile for contexts that show the icon unmasked.
  tile: { mark: 0.62, radius: 0.22 },
  // Maskable PWA icons keep everything inside a circle of 80% diameter.
  maskable: { mark: 0.56 },
  // Favicons render below the 24 px minimum. The Obsidian tile keeps contrast
  // on light tab bars, and the mark fills most of it so the kudu stays readable.
  favicon: { mark: 0.9, radius: 0.22 },
  // 24 dp status bar grid with about 2 dp of padding.
  notification: { mark: 0.86, background: null, fill: MONOCHROME },
};

/* ---------- Mobile ---------- */

async function generateMobile() {
  console.log('Mobile assets');
  const out = (name) => path.join(MOBILE_DIR, name);

  // App Store icons must have no alpha channel.
  await writePng(out('icon.png'), iconSvg(1024, ICON.app), { opaque: true });
  await writePng(out('adaptive-icon.png'), iconSvg(1024, ICON.adaptive));
  await writePng(out('adaptive-icon-monochrome.png'), iconSvg(1024, { ...ICON.adaptive, fill: MONOCHROME }));
  await writePng(out('notification-icon.png'), iconSvg(96, ICON.notification));
  await writePng(out('favicon.png'), iconSvg(48, ICON.favicon));

  // expo-splash-screen draws this square at `imageWidth` dp (see app.json).
  // The stacked lockup spans the full width so that value is the logo width.
  // Keep it in step with SPLASH_LOGO_WIDTH in app/index.tsx.
  await writePng(out('splash-icon.png'), svgDoc(1024, 1024, reversedLogo({ cx: 512, cy: 512, width: 1024, master: stacked })));
}

/* ---------- Web ---------- */

const webFile = (name, ext = 'png', version = WEB_VERSION) => path.join(WEB_DIR, `savannafx-${name}-${version}.${ext}`);

function emailLogoSvg() {
  const { width, height, artwork, scale } = EMAIL_LOGO;
  const [, , w, h] = horizontal.viewBox;
  const clear = (HORIZONTAL_SHIELD_HEIGHT * artwork * CLEAR_SPACE) / w;
  if ((width - artwork) / 2 < clear || (height - (h * artwork) / w) / 2 < clear) {
    throw new Error('EMAIL_LOGO leaves less than the required clear space.');
  }
  // An opaque background keeps the logo legible when a mail client recolours the page.
  const bg = `<rect width="${width}" height="${height}" fill="${BRAND_COLORS.obsidian}"/>`;
  return svgDoc(width, height, bg + reversedLogo({ cx: width / 2, cy: height / 2, width: artwork }), scale);
}

function shareHtml() {
  const { width, height, headline, subline } = SHARE;
  const { obsidian, copper, softWhite } = BRAND_COLORS;
  const margin = 80;
  const logoWidth = 232;
  const logoHeight = (logoWidth * horizontal.viewBox[3]) / horizontal.viewBox[2];
  const logo = svgDoc(logoWidth, n(logoHeight), reversedLogo({ cx: logoWidth / 2, cy: logoHeight / 2, width: logoWidth }));
  const rings = svgDoc(
    width,
    height,
    contours({ cx: 850, cy: 196, inner: 124, step: 56, rings: 12, stroke: 1.6, opacity: [0.9, 0.1] }),
  );

  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/src/fonts.css">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { width: ${width}px; height: ${height}px; overflow: hidden; position: relative;
    background: ${obsidian}; color: ${softWhite}; font-family: var(--font-sans); }
  .layer { position: absolute; inset: 0; width: 100%; height: 100%; }
  .land { left: 130px; top: 130px; width: 1120px; height: 630px; object-fit: cover;
    -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 22%); }
  .sky { background: radial-gradient(ellipse 620px 380px at 1050px 170px, #6b5a52 0%, #3a312d 45%, ${obsidian} 100%); }
  .rings { -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 32%, transparent 50%); }
  .shade { background:
    linear-gradient(90deg, ${obsidian} 0%, ${obsidian} 36%, rgba(22,22,22,0.82) 46%, rgba(22,22,22,0.25) 62%, rgba(22,22,22,0) 74%),
    linear-gradient(0deg, rgba(22,22,22,0.7) 0%, rgba(22,22,22,0) 30%); }
  .copy { position: absolute; left: ${margin}px; top: 72px; bottom: 76px; display: flex; flex-direction: column; justify-content: space-between; }
  h1 { font-size: 104px; line-height: 0.98; font-weight: 800; letter-spacing: -0.03em; margin-left: -5px; }
  p { margin-top: 30px; font-size: 31px; line-height: 1.3; font-weight: 400; color: ${copper}; }
  svg { display: block; }
</style></head><body>
<div class="layer sky"></div>
<img class="layer land" src="/shared/brand/images/savanna-landscape.jpg">
<div class="layer rings">${rings}</div>
<div class="layer shade"></div>
<div class="copy">${logo}<div><h1>${headline.join('<br>')}</h1><p>${subline.join('<br>')}</p></div></div>
</body></html>`;
}

async function launchBrowser() {
  const { chromium } = require('playwright');
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    return await chromium.launch();
  } catch {
    try {
      return await chromium.launch({ channel: 'chrome' });
    } catch {
      throw new Error('The share image needs a browser. Run `npx playwright install chromium` or set CHROME_PATH.');
    }
  }
}

async function generateShareImage() {
  const origin = 'http://share.local';
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ viewport: { width: SHARE.width, height: SHARE.height }, deviceScaleFactor: 2 });
    await page.route(`${origin}/**`, (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: shareHtml() });
      return route.fulfill({ path: path.join(ROOT, decodeURIComponent(pathname)) });
    });
    await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].some((face) => face.status === 'loaded');
    });
    if (!loaded) throw new Error('The brand font from src/fonts.css did not load.');

    const shot = await page.screenshot({ type: 'png' });
    const file = webFile('share', 'jpg', SHARE_VERSION);
    ensureDir(file);
    // JPEG keeps the file well under the 300 KB limit some messengers apply.
    await sharp(shot)
      .resize(SHARE.width, SHARE.height)
      .jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4' })
      .toFile(file);
    report(file, `${SHARE.width}x${SHARE.height}`);
  } finally {
    await browser.close();
  }
}

function writeFile(file, data, note) {
  ensureDir(file);
  fs.writeFileSync(file, data);
  report(file, note);
}

async function generateFavicons() {
  console.log('Web favicons');
  writeFile(webFile('favicon', 'svg', FAVICON_VERSION), `${iconSvg(64, ICON.favicon)}\n`, 'vector');

  const sizes = [16, 32, 48];
  const frames = [];
  for (const size of sizes) frames.push(await toIcoFrame(iconSvg(size, ICON.favicon), size));
  const ico = toIco(frames);
  // index.html links the versioned copy. The root file answers direct requests.
  writeFile(webFile('favicon', 'ico', FAVICON_VERSION), ico, sizes.join(', '));
  writeFile(path.join(PUBLIC_DIR, 'favicon.ico'), ico, sizes.join(', '));
}

async function generateWeb() {
  await generateFavicons();
  console.log('Web assets');

  await writePng(webFile('apple-touch-icon-180'), iconSvg(180, ICON.app), { opaque: true });
  // Safari probes these root paths when it has no usable icon link.
  for (const name of ['apple-touch-icon.png', 'apple-touch-icon-precomposed.png']) {
    await writePng(path.join(PUBLIC_DIR, name), iconSvg(180, ICON.app), { opaque: true });
  }
  for (const size of [96, 192, 512]) await writePng(webFile(`icon-${size}`), iconSvg(size, ICON.tile));
  for (const size of [192, 512]) {
    await writePng(webFile(`maskable-${size}`), iconSvg(size, ICON.maskable), { opaque: true });
  }
  await writePng(webFile('email-logo'), emailLogoSvg(), { opaque: true });

  // Fallback cover for courses and events. Kept quiet so labels over it stay legible.
  const placeholder = path.join(PUBLIC_DIR, 'assets/placeholder.svg');
  const field = contours({ cx: 400, cy: 225, inner: 120, step: 56, rings: 14, stroke: 1.5, opacity: [0.32, 0.06] });
  fs.writeFileSync(
    placeholder,
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice"><rect width="800" height="450" fill="${BRAND_COLORS.card}"/>${field}</svg>\n`,
  );
  report(placeholder, 'vector');
  await generateShareImage();
}

async function main() {
  const args = process.argv.slice(2);
  const targets = { '--mobile': generateMobile, '--web': generateWeb, '--favicon': generateFavicons, '--share': generateShareImage };
  const unknown = args.filter((arg) => !targets[arg]);
  if (unknown.length) throw new Error(`Unknown option ${unknown.join(' ')}. Use ${Object.keys(targets).join(', ')}.`);
  for (const arg of args.length ? args : ['--mobile', '--web']) await targets[arg]();
}

main().catch((error) => {
  console.error(`Asset generation failed: ${error.message}`);
  process.exit(1);
});
