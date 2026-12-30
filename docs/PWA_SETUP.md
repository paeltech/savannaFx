# PWA Setup Guide for SavannaFX

## ✅ Completed Steps

1. ✅ `vite-plugin-pwa` installed (v1.2.0)
2. ✅ `vite.config.ts` configured with full PWA settings
3. ✅ `index.html` updated with PWA meta tags
4. ✅ PWA icons generated in `public/brand/`

## 📋 Setup and Testing

### Step 1: PWA Icons

The icons are already generated and committed. `mobile/scripts/generate-icons.js` renders them from the master SVGs in `shared/brand/svg/`. To regenerate the web assets:

```bash
cd mobile
npm install
npm run generate-icons -- --web
```

Icons used by the PWA, all in `public/brand/`:

| File | Use |
|---|---|
| `savannafx-icon-192-v2.png` | Manifest icon (`any`) |
| `savannafx-icon-512-v2.png` | Manifest icon (`any`) |
| `savannafx-maskable-192-v2.png` | Maskable manifest icon |
| `savannafx-maskable-512-v2.png` | Maskable manifest icon |
| `savannafx-icon-96-v2.png` | App shortcut icon |
| `savannafx-apple-touch-icon-180-v2.png` | iOS home screen, linked in `index.html` |
| `savannafx-favicon-v3.ico` | Browser favicon (16, 32, 48 px), linked in `index.html` and preferred by Safari |
| `savannafx-favicon-v3.svg` | Vector browser favicon, linked in `index.html` |

The service worker caches images for 30 days, so changed artwork needs new filenames. Bump `WEB_VERSION` in the script, regenerate, and update the paths in `vite.config.ts` (the `brandIcon` helper), `index.html` and `supabase/email-templates/signup-confirmation.html`. See `mobile/scripts/README.md` for the full list of generated files.

The favicon has its own version, `FAVICON_VERSION`. Safari caches favicons by URL, so `index.html` links only versioned files. `public/favicon.ico` and `public/apple-touch-icon*.png` exist for browsers that request those paths directly.

### Step 2: Create Screenshots (Optional but Recommended)

Screenshots help users preview your app before installing:

1. **Desktop Screenshot** (`public/screenshot-wide.png`):
   - Open your app in a browser at 1280x720 resolution
   - Take a screenshot of the dashboard
   - Save as `screenshot-wide.png` in `public/`

2. **Mobile Screenshot** (`public/screenshot-mobile.png`):
   - Open your app in mobile view (750x1334)
   - Take a screenshot of the signals page
   - Save as `screenshot-mobile.png` in `public/`

Screenshots are optional and the manifest in `vite.config.ts` currently has none. To use them, add a `screenshots` section to `manifest`.

### Step 3: Build and Test

```bash
# Build the PWA
npm run build

# Preview the built app
npm run preview
```

### Step 4: Test PWA Installation

#### On Desktop (Chrome/Edge):
1. Open http://localhost:4173 (after `npm run preview`)
2. Look for the install button (⊕) in the address bar
3. Click to install
4. The app should open as a standalone window

#### On Android:
1. Deploy your built app to your hosting (e.g., Netlify, Vercel)
2. Open the site on your Android device
3. Chrome will show "Add to Home Screen" banner
4. Tap to install
5. App appears on home screen like a native app!

#### On iPhone (Limited PWA Support):
1. Open the site in Safari
2. Tap the Share button
3. Select "Add to Home Screen"
4. App appears on home screen (limited features)

### Step 5: Verify PWA Audit

Use Chrome DevTools to verify your PWA:

1. Open DevTools (F12)
2. Go to "Lighthouse" tab
3. Select "Progressive Web App" category
4. Click "Generate report"
5. Aim for 90+ score

## 🎯 PWA Features Configured

### ✅ Installable
- Users can add SavannaFX to home screen
- Works like a native app
- Full-screen experience (no browser chrome)

### ✅ Offline Support
- Service worker caches assets
- App loads even without internet
- Previously viewed pages work offline

### ✅ Caching Strategy
- **Fonts**: Self-hosted `woff2` files are precached on install
- **Images**: Cached for 30 days in `images-cache-v2`. The landing page's WebP scenes are cached on first view. Site icons are excluded from this cache, and `public/sw-cleanup.js` deletes the retired `images-cache` when a new service worker activates.
- **Supabase API**: Network-first (5-minute cache)
- **Static assets**: Precached on install. On a first visit `src/lib/service-worker.ts` waits a few seconds after load before registering, so precaching does not slow the first page.
- **HTTP caching**: `public/_headers` caches hashed build output in `/assets/` for a year and `/scenes/` and `/brand/` for a week.

### ✅ Auto-Update
- Page loads fetch `index.html` from the network first (`public/sw-navigation.js`), so a new deploy shows on the first visit after it. The precached copy is used offline or when the network takes longer than 3 seconds.
- New versions of the static assets download in the background. Open tabs check for an update when they return to the foreground or change page.
- `src/lib/service-worker.ts` compares the `build` meta tag in the page with the deployed one. An open tab is never reloaded in place. The update waits until the visitor follows a link to another page or goes back, so form input is kept. It also waits while a save is in progress.
- Browsers still running a service worker from before this change need one extra reload, or a hard refresh, to pick it up.

### ✅ App Shortcuts
Pre-configured shortcuts for Android:
- **Dashboard**: Direct link to `/dashboard`
- **Courses**: Direct link to `/dashboard/course`
- **Signals**: Direct link to `/dashboard/signals`

### ✅ Theme Integration
- Theme color: Obsidian (#161616)
- Background: Obsidian (#161616)
- The manifest reads both from `shared/constants/colors.ts`. Keep `theme-color` in `index.html` in sync.
- Status bar styled for your app

## 🚀 Deployment Recommendations

### Netlify (Recommended for PWA)
```toml
# netlify.toml
[[headers]]
  for = "/manifest.webmanifest"
  [headers.values]
    Content-Type = "application/manifest+json"
    Cache-Control = "public, max-age=0, must-revalidate"

[[headers]]
  for = "/sw.js"
  [headers.values]
    Content-Type = "application/javascript"
    Cache-Control = "public, max-age=0, must-revalidate"

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"
```

### Vercel
```json
// vercel.json
{
  "headers": [
    {
      "source": "/sw.js",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=0, must-revalidate"
        }
      ]
    }
  ]
}
```

## 📊 Expected Results

After completing setup:

### Desktop (Chrome/Edge)
- ✅ Install button appears
- ✅ Standalone window mode
- ✅ Splash screen on launch
- ✅ App shortcuts in launcher

### Android
- ✅ "Add to Home Screen" prompt
- ✅ Icon on home screen
- ✅ Full-screen mode
- ✅ Splash screen with your branding
- ✅ App switcher shows your app
- ✅ Shortcuts in long-press menu
- ✅ Works offline

### iPhone/iOS
- ✅ Can add to home screen
- ⚠️ Limited features (iOS restrictions)
- ⚠️ No install prompt
- ⚠️ No background sync

## 🔧 Customization Options

### Enable PWA in Development Mode

To test PWA features during development:

```typescript
// vite.config.ts
devOptions: {
  enabled: true, // Change to true
  type: 'module'
}
```

### Adjust Cache Sizes

Modify `maximumFileSizeToCacheInBytes` if needed:

```typescript
workbox: {
  maximumFileSizeToCacheInBytes: 3000000 // 3MB (current)
}
```

### Add More Shortcuts

```typescript
shortcuts: [
  {
    name: 'Events',
    url: '/dashboard/events',
    icons: [brandIcon('icon', 96)]
  }
]
```

## 🐛 Troubleshooting

### "Failed to register service worker"
- Build the app first (`npm run build`)
- Service workers only work in production or with `devOptions.enabled: true`
- Use HTTPS or localhost

### "PWA not installable"
- Check all icon files exist
- Verify manifest.json is generated (check browser DevTools → Application → Manifest)
- Ensure HTTPS (required for PWA)

### "Icons not showing"
- Clear browser cache
- Rebuild the app
- Check icon paths in `public/brand/` and that their version matches `vite.config.ts`

### "Offline mode not working"
- Service worker needs to be registered
- Visit the site at least once online
- Check Application → Service Workers in DevTools

## 📱 Testing Checklist

- [ ] Icons present in `public/brand/`
- [ ] Build completes without errors
- [ ] Install button appears on desktop
- [ ] App installs successfully
- [ ] App opens in standalone mode
- [ ] Splash screen displays
- [ ] Theme color matches your brand
- [ ] Shortcuts work (Android long-press)
- [ ] Offline mode works
- [ ] Lighthouse PWA score > 90

## 🎉 Launch Checklist

Before announcing PWA to users:

- [ ] All icons generated
- [ ] Screenshots added (optional)
- [ ] Tested on Android device
- [ ] Tested on iPhone (if supporting iOS)
- [ ] Lighthouse audit passes
- [ ] Service worker registered successfully
- [ ] Deployed to production with HTTPS
- [ ] Install flow tested end-to-end

## 📈 Next Steps After Launch

1. **Monitor Installation Rates**
   - Track how many users install PWA
   - Use analytics to measure engagement

2. **Add Web Push Notifications** (Future)
   - Integrate with your in-app notification system
   - Send trading signal alerts via push

3. **Add Background Sync** (Future)
   - Sync data when user comes online
   - Queue failed requests

4. **App Shortcuts Enhancement**
   - Add more shortcuts based on user behavior
   - Dynamic shortcuts for frequent actions

## 🔗 Resources

- [PWA Builder](https://www.pwabuilder.com/)
- [Vite PWA Plugin Docs](https://vite-pwa-org.netlify.app/)
- [Web.dev PWA Guide](https://web.dev/progressive-web-apps/)
- [MDN PWA Documentation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)

---

**Your PWA is configured and ready to deploy.** 🚀
