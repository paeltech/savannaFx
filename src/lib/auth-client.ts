import type { AuthChangeEvent, Session, SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@shared/constants/supabase";

/*
 * The Supabase client loads on demand, so visitors who have never signed in
 * get the public site without it.
 */

/** Where supabase-js keeps the session. */
export const AUTH_STORAGE_KEY = `sb-${new URL(SUPABASE_URL).hostname.split(".")[0]}-auth-token`;

type Listener = (event: AuthChangeEvent, session: Session | null) => void;

let client: SupabaseClient | null = null;
let pending: Promise<SupabaseClient> | null = null;
let listener: Listener | null = null;
// Events raised before the session provider subscribes, such as the SIGNED_IN
// that follows a restored session or an email link.
let early: [AuthChangeEvent, Session | null][] | null = [];
const waiting = new Set<(client: SupabaseClient) => void>();

/** True when a stored session or an auth link in the URL may sign the visitor in. */
export function mayHaveSession() {
  if (/access_token|error_description|[?&#]code=/.test(window.location.search + window.location.hash)) return true;
  try {
    return localStorage.getItem(AUTH_STORAGE_KEY) !== null;
  } catch {
    return true;
  }
}

export const loadedClient = () => client;

/** Calls back once something else loads the client. */
export function whenClientLoads(callback: (client: SupabaseClient) => void) {
  waiting.add(callback);
  return () => {
    waiting.delete(callback);
  };
}

export function loadClient(): Promise<SupabaseClient> {
  pending ??= import("@/integrations/supabase/client").then(
    ({ default: supabase }) => {
      client = supabase;
      supabase.auth.onAuthStateChange((event, session) => {
        if (listener) listener(event, session);
        else if (early && event !== "INITIAL_SESSION") early.push([event, session]);
      });
      waiting.forEach((callback) => callback(supabase));
      waiting.clear();
      return supabase;
    },
    (error) => {
      pending = null;
      throw error;
    },
  );
  return pending;
}

/** Listens to auth changes. One listener at a time, as the session provider is the only one. */
export function onAuthChange(next: Listener) {
  listener = next;
  const queued = early;
  early = null;
  queued?.forEach(([event, session]) => next(event, session));
  return () => {
    if (listener === next) listener = null;
  };
}
