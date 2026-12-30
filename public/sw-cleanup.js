// Imported by the generated service worker (see vite.config.ts).
// Workbox only removes its own outdated precaches, so runtime caches from
// earlier versions of the site are deleted here when a new worker activates.
const RETIRED_CACHES = ['images-cache', 'google-fonts-cache', 'gstatic-fonts-cache', 'supabase-api-cache'];

self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all(RETIRED_CACHES.map((name) => caches.delete(name))));
});
