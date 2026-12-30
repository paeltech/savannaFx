import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PACKAGE_NAME = "com.savannafx.mobile";
const DURATION_DAYS: Record<string, number> = { daily: 1, weekly: 7, monthly: 30 };
const PRODUCT_TYPES: Record<string, string> = {
  signals_daily: "daily",
  signals_weekly: "weekly",
  signals_monthly: "monthly",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function base64url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemToPkcs8(pem: string): ArrayBuffer {
  const body = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

let cachedToken: { value: string; expiresAt: number } | null = null;

async function playAccessToken(serviceAccountJson: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expiresAt > now + 60) return cachedToken.value;

  const account = JSON.parse(serviceAccountJson) as { client_email?: string; private_key?: string };
  if (!account.client_email || !account.private_key) {
    throw new Error("Play service account is incomplete");
  }

  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToPkcs8(account.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const header = base64url(new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const payload = base64url(new TextEncoder().encode(JSON.stringify({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })));
  const signingInput = new TextEncoder().encode(`${header}.${payload}`);
  const signature = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, signingInput));
  const assertion = `${header}.${payload}.${base64url(signature)}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const tokenBody = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || typeof tokenBody.access_token !== "string") {
    throw new Error("Play authorization failed");
  }
  cachedToken = {
    value: tokenBody.access_token,
    expiresAt: now + Number(tokenBody.expires_in ?? 3600),
  };
  return cachedToken.value;
}

type ProductPurchase = {
  purchaseState?: number;
  acknowledgementState?: number;
  consumptionState?: number;
  obfuscatedExternalAccountId?: string;
};

async function fetchPlayPurchase(
  accessToken: string,
  productId: string,
  purchaseToken: string,
): Promise<{ ok: true; purchase: ProductPurchase } | { ok: false; status: number }> {
  const url =
    `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}` +
    `/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, status: res.status };
  return { ok: true, purchase: body as ProductPurchase };
}

async function postPlayAction(
  accessToken: string,
  productId: string,
  purchaseToken: string,
  action: "consume" | "acknowledge",
): Promise<boolean> {
  const url =
    `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}` +
    `/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:${action}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  if (!res.ok && res.status !== 400) {
    const detail = await res.text().catch(() => "");
    console.error(`play ${action} failed`, res.status, detail);
  }
  return res.ok;
}

async function settlePurchase(
  accessToken: string,
  productId: string,
  purchaseToken: string,
  purchase: ProductPurchase,
) {
  if (purchase.consumptionState === 1) return;
  const consumed = await postPlayAction(accessToken, productId, purchaseToken, "consume");
  if (!consumed && purchase.acknowledgementState !== 1) {
    await postPlayAction(accessToken, productId, purchaseToken, "acknowledge");
  }
}

function paidAmount(planPrice: number): number | null {
  if (Number.isFinite(planPrice) && planPrice > 0) return planPrice;
  return null;
}

/** The subscription this purchase already paid for, if any. */
async function findGranted(admin: ReturnType<typeof createClient>, reference: string) {
  const { data, error } = await admin
    .from("signal_subscriptions")
    .select("id, user_id")
    .eq("payment_reference", reference)
    .maybeSingle();
  // Treating a failed lookup as "not granted" could grant the purchase twice.
  if (error) throw error;
  return data as { id: string; user_id: string } | null;
}

async function grantAccess(
  admin: ReturnType<typeof createClient>,
  purchase: {
    userId: string;
    pricingId: string;
    subscriptionType: string;
    amount: number;
    reference: string;
  },
): Promise<string | undefined> {
  const days = DURATION_DAYS[purchase.subscriptionType] ?? 30;
  const now = new Date();

  const { data: current } = await admin
    .from("signal_subscriptions")
    .select("id, end_date")
    .eq("user_id", purchase.userId)
    .eq("status", "active")
    .eq("payment_status", "completed")
    .gt("amount_paid", 0)
    .gt("end_date", now.toISOString())
    .order("end_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  const base = current?.end_date ? new Date(current.end_date) : now;
  const end = new Date(base.getTime() + days * 24 * 60 * 60 * 1000);

  const { data: created, error } = await admin
    .from("signal_subscriptions")
    .insert({
      user_id: purchase.userId,
      pricing_id: purchase.pricingId,
      subscription_type: purchase.subscriptionType,
      status: "active",
      payment_status: "completed",
      payment_method: "play_store",
      payment_reference: purchase.reference,
      amount_paid: purchase.amount,
      start_date: now.toISOString(),
      end_date: end.toISOString(),
      email_notifications: true,
      telegram_notifications: false,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      const { data: raced } = await admin
        .from("signal_subscriptions")
        .select("id")
        .eq("payment_reference", purchase.reference)
        .maybeSingle();
      return raced?.id;
    }
    throw error;
  }
  return created?.id;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const serviceAccount = Deno.env.get("GOOGLE_PLAY_SERVICE_ACCOUNT") ?? "";
    if (!serviceAccount) return json({ error: "Play billing is not configured yet." }, 500);

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const productId = typeof body.product_id === "string" ? body.product_id : "";
    const purchaseToken = typeof body.purchase_token === "string" ? body.purchase_token : "";
    const subscriptionType = PRODUCT_TYPES[productId];
    if (!subscriptionType || !purchaseToken) {
      return json({ error: "That purchase could not be verified." }, 400);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const existing = await findGranted(admin, purchaseToken);
    if (existing?.id) {
      if (existing.user_id !== user.id) {
        return json({ error: "That purchase belongs to another account." }, 403);
      }
      try {
        const accessToken = await playAccessToken(serviceAccount);
        const verified = await fetchPlayPurchase(accessToken, productId, purchaseToken);
        if (verified.ok) {
          const accountId = verified.purchase.obfuscatedExternalAccountId;
          if (accountId && accountId !== user.id) {
            return json({ error: "That purchase belongs to another account." }, 403);
          }
          await settlePurchase(accessToken, productId, purchaseToken, verified.purchase);
        }
      } catch (error) {
        console.error("play settle existing", error);
      }
      return json({ ok: true, subscription_id: existing.id, already_granted: true });
    }

    const accessToken = await playAccessToken(serviceAccount);
    const verified = await fetchPlayPurchase(accessToken, productId, purchaseToken);
    if (!verified.ok) return json({ error: "That purchase could not be verified." }, 400);

    const purchase = verified.purchase;
    if (purchase.purchaseState !== 0) {
      return json({ error: "That purchase is not completed yet." }, 409);
    }
    if (purchase.obfuscatedExternalAccountId && purchase.obfuscatedExternalAccountId !== user.id) {
      return json({ error: "That purchase belongs to another account." }, 403);
    }

    // Purchases are settled only after access is granted. A settled one with no
    // subscription was used before and its reference has since been replaced or removed.
    if (purchase.consumptionState === 1 || purchase.acknowledgementState === 1) {
      const raced = await findGranted(admin, purchaseToken);
      if (raced?.user_id === user.id) {
        return json({ ok: true, subscription_id: raced.id, already_granted: true });
      }
      return json({ error: "That purchase has already been used." }, 409);
    }

    const { data: pricing, error: pricingError } = await admin
      .from("signal_pricing")
      .select("id, price")
      .eq("pricing_type", subscriptionType)
      .eq("is_active", true)
      .maybeSingle();
    if (pricingError || !pricing) return json({ error: "That plan is not available." }, 400);

    const amount = paidAmount(Number(pricing.price));
    if (amount == null) return json({ error: "That plan is not available." }, 400);

    const subscriptionId = await grantAccess(admin, {
      userId: user.id,
      pricingId: pricing.id,
      subscriptionType,
      amount,
      reference: purchaseToken,
    });

    if (!subscriptionId) throw new Error("Purchase was not granted");
    await settlePurchase(accessToken, productId, purchaseToken, purchase);

    return json({ ok: true, subscription_id: subscriptionId });
  } catch (error) {
    console.error("verify-play-purchase:", error);
    return json({ error: "Could not confirm the purchase. Try again." }, 500);
  }
});
