# Brand asset generation

`generate-icons.js` renders the app icons and the website's brand images from the master SVGs in `shared/brand/svg/`.

## Run it

From `mobile/`:

```bash
npm run generate-icons              # mobile and web assets
npm run generate-icons -- --mobile  # mobile assets only
npm run generate-icons -- --web     # web assets only
npm run generate-icons -- --favicon # web favicons only
npm run generate-icons -- --share   # social share image only
```

`sharp` and `playwright` are dev dependencies of the mobile app. The share image is rendered in a browser so it uses the font bound in `src/fonts.css`. The script uses Playwright's Chromium or an installed Google Chrome. Otherwise run `npx playwright install chromium` or set `CHROME_PATH`.

## Mobile assets

Written to `mobile/assets/` and referenced from `mobile/app.json`.

| File | Size | Use |
|---|---|---|
| `icon.png` | 1024 × 1024 | App icon. Opaque, as the App Store requires. |
| `adaptive-icon.png` | 1024 × 1024 | Android adaptive foreground on a transparent canvas. The mark fits the 66 dp safe circle. |
| `adaptive-icon-monochrome.png` | 1024 × 1024 | Android 13 themed icon. |
| `splash-icon.png` | 1024 × 1024 | Reversed stacked logo. `imageWidth` in the `expo-splash-screen` plugin sets its width in dp, and `SPLASH_LOGO_WIDTH` in `app/index.tsx` must match. Keep it at 160 or less so Android does not clip it. |
| `notification-icon.png` | 96 × 96 | White silhouette for Android notifications, tinted by the `expo-notifications` `color`. |
| `favicon.png` | 48 × 48 | Favicon for Expo web. |

Icon and splash changes reach users only in a new store build. Raise `expo.version` in `app.json` for that build. `runtimeVersion` follows it, which keeps over-the-air updates off older builds.

## Web assets

Written to `public/brand/` with a version suffix.

| File | Use |
|---|---|
| `savannafx-favicon-v3.ico` | Browser favicon at 16, 32 and 48 px. Safari uses this one. |
| `savannafx-favicon-v3.svg` | Vector browser favicon |
| `savannafx-apple-touch-icon-180-v2.png` | iOS home screen |
| `savannafx-icon-{192,512}-v2.png` | PWA icons |
| `savannafx-maskable-{192,512}-v2.png` | Maskable PWA icons |
| `savannafx-icon-96-v2.png` | PWA shortcuts |
| `savannafx-email-logo-v2.png` | Email logo, shown at 208 × 68 |
| `savannafx-share-v3.jpg` | 1200 × 630 social share image |

The script also writes `public/favicon.ico`, `public/apple-touch-icon.png` and `public/apple-touch-icon-precomposed.png`, which browsers and crawlers request directly, and `public/assets/placeholder.svg`, the fallback cover for courses and events.

The service worker caches images for 30 days. When the artwork changes, bump `WEB_VERSION` and update the paths in `index.html`, `vite.config.ts` and `supabase/email-templates/signup-confirmation.html`.

The favicon has its own version, `FAVICON_VERSION`. Safari keeps a cached favicon for as long as its URL is unchanged, so bump it for every favicon change and never link `/favicon.ico` from `index.html`.

## Customization

- `BRAND_COLORS` mirrors `shared/constants/colors.ts`.
- `ICON` sets the size of the mark in each icon. A `mark` of 0.66 or less keeps the full brand clear space. Favicons fill most of the tile because they render below the 24 px minimum.
- `SHARE` holds the share image copy. Bump `SHARE_VERSION` and update `index.html` when it changes.
- `EMAIL_LOGO` sets the email logo size and is checked for clear space.

# Worklet check

`npm run check-worklets` compiles the app's Reanimated worklets for a native build and fails when one calls a plain JavaScript function. That mistake passes in the web preview but closes the app in Expo Go and release builds. Compute the value outside the worklet, mark the function with `'worklet'`, or call it through `scheduleOnRN()`.
