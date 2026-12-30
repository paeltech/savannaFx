// Supabase clients and caller checks for Edge Functions, on the publishable
// and secret API keys. Nothing here reads the legacy anon or service_role keys.
import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2.121.0";

export type AdminClient = SupabaseClient;

const serverAuth = { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false };

export function supabaseUrl(): string {
  const url = Deno.env.get("SUPABASE_URL");
  if (!url) throw new Error("SUPABASE_URL is not set");
  return url;
}

/** Supabase injects each key type as a JSON object of key name to value. */
function readKeys(variable: string, prefix: string): Record<string, string> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Deno.env.get(variable) ?? "{}");
  } catch {
    // The parser's message can quote the input, so it is not passed on.
    throw new Error(`${variable} is not valid JSON`);
  }
  const keys: Record<string, string> = {};
  if (parsed && typeof parsed === "object") {
    for (const [name, value] of Object.entries(parsed)) {
      if (typeof value === "string" && value.startsWith(prefix)) keys[name] = value;
    }
  }
  return keys;
}

/** The `default` key, or another one if `default` was deleted in a rotation. */
function pickKey(variable: string, prefix: string): string {
  const keys = readKeys(variable, prefix);
  const key = keys["default"] ?? keys[Object.keys(keys).sort()[0]];
  if (!key) throw new Error(`${variable} has no ${prefix} key`);
  return key;
}

const secretKeys = () => readKeys("SUPABASE_SECRET_KEYS", "sb_secret_");

/** Client that bypasses Row Level Security. Check the caller before using it. */
export function createAdminClient(): AdminClient {
  return createClient(supabaseUrl(), pickKey("SUPABASE_SECRET_KEYS", "sb_secret_"), { auth: serverAuth });
}

/**
 * The signed-in user behind the request, or null.
 *
 * Only the user's access token is read. The API key the client sent is
 * ignored, so apps still on the legacy anon key keep working. Supabase Auth
 * checks the token, which accepts both legacy HS256 and asymmetric signatures.
 */
export async function getCaller(req: Request): Promise<User | null> {
  const token = req.headers.get("Authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  // API keys and other non-JWT values never identify a user.
  if (!token || token.split(".").length !== 3) return null;

  const client = createClient(supabaseUrl(), pickKey("SUPABASE_PUBLISHABLE_KEYS", "sb_publishable_"), {
    auth: serverAuth,
  });
  const { data, error } = await client.auth.getUser(token);
  return error || !data?.user ? null : data.user;
}

async function digest(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

/**
 * True when the `apikey` header holds one of this project's secret keys.
 * Every secret key already has full access, so accepting any of them lets the
 * database use its own key and lets keys overlap during a rotation.
 */
export async function hasSecretKey(req: Request): Promise<boolean> {
  const keys = Object.values(secretKeys());
  if (!keys.length) throw new Error("SUPABASE_SECRET_KEYS has no sb_secret_ key");

  const presented = req.headers.get("apikey");
  if (!presented) return false;

  const actual = await digest(presented);
  let matched = false;
  for (const key of keys) {
    const expected = await digest(key);
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected[i] ^ actual[i];
    if (diff === 0) matched = true;
  }
  return matched;
}
