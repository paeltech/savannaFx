import { isWriting } from "./data-writes";

const CHECK_EVERY = 60 * 1000;
const RELOADED_KEY = "savannafx.buildReload";

let pending: string | null = null;
let linkClickedAt = 0;
let checkForUpdate = () => {};

const buildIn = (html: string) => html.match(/<meta name="build" content="([^"]+)"/)?.[1];

/** Reloads into the pending build, at most once per build. */
function reloadInto(build: string) {
  pending = null;
  try {
    if (sessionStorage.getItem(RELOADED_KEY) === build) return false;
    sessionStorage.setItem(RELOADED_KEY, build);
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

async function compareBuilds() {
  const running = document.querySelector<HTMLMetaElement>('meta[name="build"]')?.content;
  if (!running) return;
  // The worker that just took over holds the deployed shell. The previous one
  // may linger briefly, and the newest entry comes last.
  const name = (await caches.keys()).find((key) => key.startsWith("workbox-precache"));
  if (!name) return;
  const shells = await (await caches.open(name)).matchAll("/index.html", { ignoreSearch: true });
  const shell = shells[shells.length - 1];
  const deployed = shell && buildIn(await shell.text());
  pending = deployed && deployed !== running ? deployed : null;
}

/**
 * Called when the visitor moves to another page. Returns true if the tab is
 * reloading into a newer build. Open tabs are never reloaded in place, so
 * form input is kept. Only following a link or going back counts, so
 * redirects after saving or signing in finish in this tab. A save still in
 * progress puts the update off until a later page change.
 */
export function applyUpdateOnNavigation(action: string) {
  checkForUpdate();
  const chosen = action === "POP" || (action === "PUSH" && Date.now() - linkClickedAt < 1000);
  linkClickedAt = 0;
  return chosen && !!pending && !isWriting() && reloadInto(pending);
}

/** Registers the service worker after the first page has loaded, so precaching does not compete with it. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const workers = navigator.serviceWorker;
  let controlled = !!workers.controller;
  let checked = Date.now();

  window.addEventListener(
    "click",
    (e) => {
      if ((e.target as Element | null)?.closest?.("a[href]")) linkClickedAt = Date.now();
    },
    true,
  );

  workers.addEventListener("controllerchange", () => {
    if (controlled) compareBuilds().catch(() => {});
    controlled = true;
  });

  const register = () =>
    workers.register("/sw.js", { scope: "/" }).then(
      (registration) => {
        // Tabs and installed apps can stay open for days.
        checkForUpdate = () => {
          if (document.hidden || Date.now() - checked < CHECK_EVERY) return;
          checked = Date.now();
          registration.update().catch(() => {});
        };
        document.addEventListener("visibilitychange", () => checkForUpdate());
      },
      () => {},
    );
  // Returning visitors check for updates straight away.
  const delay = controlled ? 0 : 4000;
  const later = () => setTimeout(register, delay);
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
}
