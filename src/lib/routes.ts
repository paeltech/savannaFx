import type { ComponentType, ReactNode } from "react";
import { matchRoutes } from "react-router-dom";
import { ROUTE_TABLE, type RouteKind } from "@/route-table";
import { loadClient, mayHaveSession } from "./auth-client";

/* Loads each page's code on demand and ahead of time. */

export type PageProps = { path: string };
type Page = ComponentType<PageProps>;
const loaders = import.meta.glob<{ default: ComponentType<Partial<PageProps>>; prefetch?: () => void }>([
  "/src/pages/**/*.tsx",
  "!/src/pages/Dashboard.tsx",
  "/src/components/auth-layout/SignupPage.tsx",
  "/src/components/auth/DashboardOrRedirectAdmin.tsx",
]);

export interface LoadedPage {
  Page: Page;
  /** Wraps app pages in their providers and guard. */
  Frame?: ComponentType<{ kind: RouteKind; children: ReactNode }>;
  /** Starts fetching the page's data. */
  prefetch?: () => void;
}

interface Entry {
  module: string;
  kind: RouteKind;
  loaded?: LoadedPage;
  pending?: Promise<LoadedPage>;
}

const entries = new Map<string, Entry>();

export const routes = ROUTE_TABLE.map(([path, module, kind]) => {
  let entry = entries.get(module);
  if (!entry) entries.set(module, (entry = { module, kind }));
  return { path, entry };
});

export type RouteEntry = Entry;

export const findRoute = (pathname: string) => matchRoutes(routes, pathname)?.[0].route ?? routes[routes.length - 1];

const RELOAD_KEY = "savannafx.chunkReload";

/** A deploy removes the old files. Reload once to pick up the new ones. */
function recover(error: unknown): Promise<never> {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (navigator.onLine && Date.now() - last > 30000) {
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
      window.location.reload();
      return new Promise(() => {});
    }
  } catch {
    /* Storage is unavailable, so a reload loop could not be prevented. */
  }
  return Promise.reject(error);
}

export function loadRoute(entry: Entry): Promise<LoadedPage> {
  if (entry.loaded) return Promise.resolve(entry.loaded);
  if (entry.pending) return entry.pending;
  const page = loaders[`/${entry.module}`];
  let work: Promise<LoadedPage>;
  if (entry.kind === "site") work = page().then((m) => ({ Page: m.default as Page }));
  else if (entry.kind === "auth") {
    work = Promise.all([loadClient(), import("@/toaster").then((m) => m.mountToaster()), page()]).then(([, , m]) => ({ Page: m.default as Page }));
  } else {
    // The client starts first so no auth event is missed.
    const client = loadClient();
    work = Promise.all([client, import("@/toaster").then((m) => m.mountToaster()), import("@/app-runtime"), page()]).then(([, , runtime, m]) => ({
      Page: m.default as Page,
      Frame: runtime.default,
      prefetch: m.prefetch,
    }));
  }
  entry.pending = work.then(
    (loaded) => (entry.loaded = loaded),
    (error) => {
      entry.pending = undefined;
      throw error;
    },
  );
  return entry.pending;
}

export const loadRouteOrReload = (entry: Entry) => loadRoute(entry).catch(recover);

let warmData: ((pathname: string) => void) | undefined;
/** Lets the app runtime fetch a page's data before it opens. */
export const setDataPrefetch = (fn: (pathname: string) => void) => {
  warmData = fn;
};

/** Fetches the data of an app page as soon as the runtime is ready. */
export function prefetchRouteData(pathname: string) {
  const { kind } = findRoute(pathname).entry;
  if (kind !== "member" && kind !== "admin") return;
  if (warmData) warmData(pathname);
  else import("@/app-runtime").then(() => warmData?.(pathname), () => {});
}

export function prefetchRoute(pathname: string) {
  const { entry } = findRoute(pathname);
  loadRoute(entry).catch(() => {});
  if (mayHaveSession()) prefetchRouteData(pathname);
}

const saveData = () => {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!c && (c.saveData || /2g/.test(c.effectiveType ?? ""));
};

const idle = (fn: () => void) =>
  "requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500);

// Pages left out of idle prefetching: rarely visited or unusually heavy.
const SKIP_IDLE = new Set(["src/pages/NotFound.tsx", "src/pages/Privacy.tsx", "src/pages/DebugAdmin.tsx", "src/pages/DeleteAccount.tsx", "src/pages/admin/AdminSentiment.tsx"]);

/** Fetches the code of related pages one at a time while the browser is idle. */
export function prefetchGroup(kind: RouteKind) {
  if (saveData()) return () => {};
  let stopped = false;
  // After signing in, the visitor lands on the dashboard.
  const group = kind === "auth" ? [findRoute("/dashboard").entry] : [...entries.values()].filter((e) => e.kind === kind);
  const queue = group.filter((e) => !e.loaded && !SKIP_IDLE.has(e.module));
  const next = () => {
    const entry = queue.shift();
    if (stopped || !entry) return;
    idle(() => {
      if (!stopped) loadRoute(entry).then(next, () => {});
    });
  };
  const timer = setTimeout(next, 2500);
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

/** Prepares a link's page as soon as the visitor points at or touches it. */
export function watchLinks() {
  let timer: ReturnType<typeof setTimeout>;
  const target = (e: Event) => {
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a || a.origin !== window.location.origin || a.target === "_blank" || a.hasAttribute("download")) return null;
    return a.pathname === window.location.pathname ? null : a.pathname;
  };
  const now = (e: Event) => {
    const path = target(e);
    if (path) prefetchRoute(path);
  };
  const hover = (e: PointerEvent) => {
    clearTimeout(timer);
    if (e.pointerType !== "mouse") return;
    const path = target(e);
    if (path) timer = setTimeout(() => prefetchRoute(path), 60);
  };
  document.addEventListener("pointerover", hover, { passive: true });
  document.addEventListener("touchstart", now, { passive: true });
  document.addEventListener("focusin", now);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("pointerover", hover);
    document.removeEventListener("touchstart", now);
    document.removeEventListener("focusin", now);
  };
}
