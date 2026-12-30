import { useCallback, useState } from "react";
import { DEFAULT_START, PRINCIPLES, STARTS, type PrincipleId, type StartId } from "./content";

export interface LearningPath {
  principle: PrincipleId | null;
  risk: number | null;
  start: StartId | null;
}

const PATH_KEY = "savannafx.learningPath";
const PENDING_KEY = "savannafx.pendingRedirect";
const REDIRECT_KEY = "redirectAfterLogin";
const PENDING_TTL = 7 * 24 * 60 * 60 * 1000;

const EMPTY: LearningPath = { principle: null, risk: null, start: null };

const ALLOWED = [
  "/dashboard",
  ...["course", "trade-analysis", "signals", "one-on-one", "events", "lot-size", "sentiment", "enquiry"].map(
    (slug) => `/dashboard/${slug}`,
  ),
];

const isAllowed = (to: unknown): to is string => typeof to === "string" && ALLOWED.includes(to.split("?")[0]);

// Storage can be unavailable in private browsing. The page works without it.
function read(key: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export function loadPath(): LearningPath {
  const raw = read(PATH_KEY);
  if (!raw) return EMPTY;
  const risk = Number(raw.risk);
  return {
    principle: PRINCIPLES.find((p) => p.id === raw.principle)?.id ?? null,
    risk: raw.risk != null && risk > 0 && risk <= 100 ? risk : null,
    start: STARTS.find((s) => s.id === raw.start)?.id ?? null,
  };
}

export function useLearningPath() {
  const [path, setPath] = useState(loadPath);
  const update = useCallback((patch: Partial<LearningPath>) => {
    setPath((prev) => {
      const next = { ...prev, ...patch };
      write(PATH_KEY, next);
      return next;
    });
  }, []);
  return [path, update] as const;
}

export const startFor = (path: LearningPath) => STARTS.find((s) => s.id === (path.start ?? DEFAULT_START))!;

function readPending(): string | null {
  const raw = read(PENDING_KEY);
  if (!raw) return null;
  if (!isAllowed(raw.to) || !(Date.now() - Number(raw.at) < PENDING_TTL)) {
    write(PENDING_KEY, null);
    return null;
  }
  return raw.to;
}

/** Remembers where to go after auth, in this tab and across the email confirmation. */
export function setDestination(to: string) {
  if (!isAllowed(to)) return;
  sessionStorage.setItem(REDIRECT_KEY, to);
  write(PENDING_KEY, { to, at: Date.now() });
}

/**
 * Restores a remembered destination. RequireAuth overwrites the stored value
 * with the bare pathname, so a matching pathname gets its query back.
 */
export function restoreDestination() {
  const pending = readPending();
  if (!pending) return;
  const current = sessionStorage.getItem(REDIRECT_KEY);
  if (!current || current === pending.split("?")[0]) sessionStorage.setItem(REDIRECT_KEY, pending);
}

export function clearDestination() {
  write(PENDING_KEY, null);
}

/** The destination waiting after auth, if the visitor chose one. */
export function pendingDestination(): string | null {
  return sessionStorage.getItem(REDIRECT_KEY) ?? readPending();
}
