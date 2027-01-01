// Imported by the generated service worker (see vite.config.ts), ahead of
// Workbox's own listeners.
//
// Page loads ask the network first, so a new deploy shows on the first visit
// after it. The precached app shell is the fallback when offline or slow.

const SHELL_TIMEOUT = 3000;
// Same exclusions as navigateFallbackDenylist in vite.config.ts.
const NOT_PAGES = [/^\/brand\//, /^\/privacy(?:\.html)?\/?$/, /\.(?:ico|png|svg|webmanifest)$/];

async function cachedShell() {
  const name = (await caches.keys()).find((key) => key.startsWith('workbox-precache'));
  if (!name) return undefined;
  const shells = await (await caches.open(name)).matchAll('/index.html', { ignoreSearch: true });
  const shell = shells[shells.length - 1];
  // Browsers refuse a redirected response for a page load.
  if (shell && shell.redirected) {
    return new Response(shell.body, { status: shell.status, statusText: shell.statusText, headers: shell.headers });
  }
  return shell;
}

async function loadShell(request) {
  // Revalidate, whatever the HTTP cache holds.
  const network = fetch(request.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' });
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(resolve, SHELL_TIMEOUT);
  });
  try {
    const response = await Promise.race([network, timeout]);
    if (response && (response.ok || response.type === 'opaqueredirect')) return response;
    const shell = await cachedShell();
    if (!shell) return response || (await network);
    network.catch(() => {});
    return shell;
  } catch (error) {
    const shell = await cachedShell();
    if (shell) return shell;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const { pathname } = new URL(request.url);
  if (NOT_PAGES.some((pattern) => pattern.test(pathname))) return;
  event.stopImmediatePropagation();
  event.respondWith(loadShell(request));
});
