# Compliant mobile payment flows — Google Play and App Store

> Implementation plan for store-compliant signal checkout on the SavannaFX mobile app.

**Goal:** Unpaid members buy daily, weekly, or monthly signal access with Google Play Billing on Android and Apple In-App Purchase on iOS. The website keeps Snippe. A paid Savanna account unlocks signals on every surface.

**Architecture:** One account entitlement in `signal_subscriptions`. Android verifies Play purchase tokens. iOS verifies App Store transactions. Both grant the same prepaid duration. The apps never open a website, web view, or USSD checkout.

**Tech stack:** Expo 54, `expo-iap` ^6, Supabase Edge Functions, Google Play Developer API, App Store Server API.

## Global constraints

- Android package and iOS bundle ID: `com.savannafx.mobile`
- Supabase project: `iurstpwtdnlmpvwyhqfn`
- Product IDs on both stores: `signals_daily`, `signals_weekly`, `signals_monthly`
- Durations: daily = 1 day, weekly = 7 days, monthly = 30 days
- Website checkout stays Snippe. Mobile apps must not mention Snippe, USSD, mobile money, or “pay on the website.”
- Receipt verification is server-side only. The app never grants access by itself.
- Client price is display-only. `amount_paid` comes from `signal_pricing.price`.
- Bind each store purchase to the signed-in user: Android `obfuscatedAccountId`, iOS `appAccountToken`. Supabase user IDs are UUIDs, which Apple requires for `appAccountToken`.
- `expo-iap` is a native module. Purchases cannot be tested in Expo Go.
- Do not commit store keys, service-account JSON, or `.p8` files.
- Locked-catalog browsing is out of scope for this plan. This plan is the payment rails only.

---

## 1. Why this is the compliant flow

Netflix can send iOS users to its website because it is a reader app whose main product is video. Savanna sells trading signals. That is paid digital content consumed in the app.

| Surface | Required checkout | Forbidden in the app |
|---|---|---|
| Android | Google Play Billing | Web view, website link, Snippe, USSD |
| iOS | Apple In-App Purchase | Web view, website link, Snippe, USSD |
| Website | Snippe | unchanged |

A website purchase may still unlock the apps after sign-in, because the same three plans are also sold in the apps.

## 2. Current state

Already usable:

- Paid access check: `shared/utils/signal-payment.ts`
- RLS: unpaid users cannot read `signals`
- Website: `create-signal-payment` + `snippe-webhook`
- Android WIP: `mobile/components/SignalPaywall.android.tsx`, `supabase/functions/verify-play-purchase/index.ts`, `expo-iap` in `mobile/package.json` and `mobile/app.json`

Still non-compliant or incomplete:

- iOS paywall is USSD: `mobile/components/SignalPaywall.tsx`
- iOS Home copy still says “USSD prompt”: `mobile/app/home.tsx`
- Terms still say the mobile app is free: `mobile/app/terms.tsx`
- Last Apple review notes said the iOS build had no IAP: `mobile/APPLE_RESUBMIT_CHECKLIST.txt`
- Play verifier trusts client `price_amount`
- Play grant inserts a new row and does not stack the same way a second purchase should be recorded for refunds
- No Apple verifier, no refund webhooks

React Native loads `SignalPaywall.android.tsx` on Android and `SignalPaywall.tsx` on iOS. Keep that split.

## 3. Product catalog

| Plan | Product ID | Google Play type | Apple type | Why |
|---|---|---|---|---|
| Daily | `signals_daily` | Consumable one-time | Consumable | Short pass; members must be able to buy it again |
| Weekly | `signals_weekly` | Consumable one-time | Non-renewing subscription | Time-boxed access; Apple often rejects sub-7-day non-renewing products, so only daily is consumable |
| Monthly | `signals_monthly` | Consumable one-time | Non-renewing subscription | Same |

All three are prepaid. None auto-renew.

Store prices are whatever Play Console and App Store Connect return. The app shows `displayPrice`. Website TZS prices stay on the website.

On iOS, fetch all three with `type: 'in-app'`. Non-renewing subscriptions are not auto-renewing `subs`.

## 4. Target purchase flow

```text
Unpaid member opens Signals
  -> SignalPaywall shows store plans and store prices
  -> Member taps a plan
  -> Store sheet (Play or Apple)
  -> App sends purchase proof to Supabase
  -> Server verifies with Google or Apple
  -> Server grants or stacks signal access
  -> App finishes the store transaction
  -> Signals unlock
```

Restore:

- Android: recover unfinished / unconsumed Play purchases, verify, grant, consume.
- iOS: call restore, verify unfinished transactions, grant, finish.
- After a consumable is finished, store history will not return it. Access then comes from the Savanna account.

Website-paid member:

- Signs in on Android or iOS.
- `fetchPaidSignalAccess` is true.
- No store purchase required.

## 5. File map

Create:

- `supabase/functions/_shared/grant-signal-access.ts` — idempotent grant, one row per payment reference
- `supabase/functions/_shared/signal-products.ts` — product ID map and durations
- `supabase/functions/verify-apple-purchase/index.ts` — iOS receipt check
- `supabase/functions/play-billing-rtdn/index.ts` — Play refunds / voids
- `supabase/functions/apple-billing-notifications/index.ts` — Apple refunds / revokes
- `mobile/lib/signal-iap.ts` — shared product IDs and invoke-error helper
- `mobile/APPLE_IAP_SETUP.txt` — App Store Connect and secret checklist

Modify:

- `supabase/functions/verify-play-purchase/index.ts` — ignore client price, use shared grant
- `supabase/functions/snippe-webhook/index.ts` — use shared grant so website stacking matches stores
- `supabase/config.toml` — JWT flags for new functions
- `mobile/components/SignalPaywall.tsx` — replace USSD with StoreKit
- `mobile/components/SignalPaywall.android.tsx` — stop sending price, process unfinished purchases on open
- `mobile/app/home.tsx` — iOS copy: subscribe with the App Store
- `mobile/app/profile.tsx` — remaining time, restore, store-specific unpaid copy
- `mobile/app/terms.tsx` — paid signal access on mobile
- `mobile/PLAY_BILLING_SETUP.txt` — note shared grant and refund webhook
- `mobile/APPLE_RESUBMIT_CHECKLIST.txt` — IAP review notes

Leave unchanged:

- Website paywall and Snippe checkout UI
- `has_paid_signal_access` and signal RLS
- Analysis, academy, tips, events

## 6. Data rules

Keep `signal_subscriptions` as the entitlement table.

Grant rules:

1. Look up `payment_reference`. If it already exists, return that row. Do not add time again.
2. If the user has a current paid row, insert a **new** row whose `end_date` is current `end_date` plus the new duration.
3. If not, insert a new row ending `now + duration`.
4. Never overwrite an old `payment_reference`. Refunds must still find the original purchase.
5. `payment_method` is `play_store`, `app_store`, or `snippe_<provider>`.
6. `amount_paid` is `signal_pricing.price` for that plan.
7. Access remains: `status = active`, `payment_status = completed`, `amount_paid > 0`, `end_date` in the future. `fetchSignalAccessDetails` already uses the latest paid `end_date`.

Refund rules:

- Find the row by store reference.
- Set `status = 'expired'` and `payment_status = 'refunded'`.
- Recompute nothing else. If another paid row still has a future `end_date`, access continues until that date.

Do not add a second entitlement table in v1.

## 7. Implementation tasks

### Task 1: Shared product map and grant helper

**Files:**

- Create `supabase/functions/_shared/signal-products.ts`
- Create `supabase/functions/_shared/grant-signal-access.ts`

**Produces:**

```ts
export const SIGNAL_PRODUCTS = {
  signals_daily: { type: "daily", days: 1 },
  signals_weekly: { type: "weekly", days: 7 },
  signals_monthly: { type: "monthly", days: 30 },
} as const;

export async function grantSignalAccess(admin, input: {
  userId: string;
  pricingId: string;
  subscriptionType: "daily" | "weekly" | "monthly";
  amount: number;
  paymentMethod: string;
  reference: string;
}): Promise<string>
```

Implementation requirements:

- Idempotent on `reference`
- Stack by inserting a new row, never by rewriting an old reference
- Unique violation `23505` returns the existing row for that reference

**Verify:** code review against the data rules in section 6. No deploy yet.

### Task 2: Point Snippe grants at the shared helper

**Files:**

- Modify `supabase/functions/snippe-webhook/index.ts`

Replace local `grantAccess` with `grantSignalAccess`. Keep webhook signature checks and payment-row updates.

**Verify:** a completed Snippe payment still unlocks access. A second website payment extends the latest `end_date` and keeps both payment references.

### Task 3: Harden Google Play verification

**Files:**

- Modify `supabase/functions/verify-play-purchase/index.ts`
- Modify `mobile/components/SignalPaywall.android.tsx`

Server:

- Accept only `product_id` and `purchase_token`
- Ignore `price_amount` and `price_currency`
- Verify token with Play Developer API
- Reject `purchaseState !== 0`
- Reject mismatched `obfuscatedExternalAccountId`
- Load active `signal_pricing` row
- Call `grantSignalAccess` with `amount = Number(pricing.price)` and `paymentMethod = "play_store"`
- Consume, or acknowledge if consume fails
- Existing reference: re-check account binding, settle if needed, return `already_granted: true`

Android client:

- Stop sending price fields
- Keep `obfuscatedAccountId: userId`
- Keep Restore
- On paywall mount, call `getAvailablePurchases()` and deliver unfinished signal purchases
- Finish only after `{ ok: true }`
- Pending purchases show “Payment is still pending.” and do not unlock

**Verify:**

```bash
supabase functions deploy verify-play-purchase --project-ref iurstpwtdnlmpvwyhqfn
```

License tester buys `signals_daily`. Row appears with `payment_method = play_store`. Tampered client price does not change `amount_paid`.

### Task 4: Google Play Console and secrets

Do this before Android device testing. Follow `mobile/PLAY_BILLING_SETUP.txt`, updated in Task 3.

1. Create the three consumable products and set Tanzania prices.
2. Put the app on an internal testing track.
3. Add license testers.
4. Enable Google Play Android Developer API.
5. Create a service account, invite it in Play Console with financial and order permissions.
6. Set secret `GOOGLE_PLAY_SERVICE_ACCOUNT`.
7. Build a preview APK/AAB. Expo Go cannot buy.

**Verify:** tester sees Play prices on the Android paywall and can open the Play sheet.

### Task 5: Apple products and secrets

**Files:**

- Create `mobile/APPLE_IAP_SETUP.txt`

App Store Connect:

1. Sign the Paid Apps agreement, tax, and banking.
2. Create `signals_daily` as Consumable.
3. Create `signals_weekly` and `signals_monthly` as Non-Renewing Subscriptions.
4. Add localizations, Tanzania prices, and review screenshots.
5. Create sandbox testers.
6. Create an App Store Connect API key with App Store Server API access. Download the `.p8` once.

Supabase secrets:

- `APPLE_IAP_ISSUER_ID`
- `APPLE_IAP_KEY_ID`
- `APPLE_IAP_PRIVATE_KEY` — contents of the `.p8`
- `APPLE_IAP_BUNDLE_ID` = `com.savannafx.mobile`

First IAP products must be submitted with a new iOS version.

**Verify:** products are Ready to Submit or approved in sandbox, and secrets exist in the project.

### Task 6: Apple purchase verification function

**Files:**

- Create `supabase/functions/verify-apple-purchase/index.ts`
- Modify `supabase/config.toml`

```toml
[functions.verify-apple-purchase]
verify_jwt = true
```

Request body:

```json
{
  "product_id": "signals_monthly",
  "transaction_id": "2000000123456789"
}
```

Server steps:

1. Require a signed-in user.
2. Map `product_id` through `SIGNAL_PRODUCTS`. Reject unknown IDs.
3. Create an App Store Server API JWT with ES256 from the `.p8`.
4. `GET /inApps/v1/transactions/{transactionId}`. Try production `https://api.storekit.apple.com`, then sandbox `https://api.storekit-sandbox.apple.com` if Apple returns transaction-not-found.
5. Verify the returned JWS. Decode the payload.
6. Require `bundleId = com.savannafx.mobile`, matching `productId`, and no `revocationDate`.
7. If `appAccountToken` is present, it must equal `auth.uid()`.
8. Use `transactionId` as `payment_reference`.
9. Grant with `paymentMethod = "app_store"` and `amount = signal_pricing.price`.
10. Return `{ ok: true, subscription_id }`.

Do not trust a client-supplied JWS as the only proof. The server must fetch the transaction from Apple.

**Verify:**

```bash
supabase functions deploy verify-apple-purchase --project-ref iurstpwtdnlmpvwyhqfn
```

Sandbox purchase of each product grants the matching duration. Replaying the same `transaction_id` does not add time twice. Another user’s token is rejected.

### Task 7: iOS StoreKit paywall

**Files:**

- Create `mobile/lib/signal-iap.ts`
- Replace `mobile/components/SignalPaywall.tsx`

Move shared IDs and `readInvokeError` into `mobile/lib/signal-iap.ts`. Point the Android paywall at that helper too.

iOS paywall behavior:

- `useIAP` + `fetchProducts({ skus, type: 'in-app' })`
- Show Daily / Weekly / Monthly and `displayPrice`
- Buy:

```ts
await requestPurchase({
  type: 'in-app',
  request: {
    apple: { sku: productId, appAccountToken: userId },
  },
});
```

- On success, require `purchase.id` as the Apple transaction id
- Invoke `verify-apple-purchase` with `{ product_id, transaction_id }`
- Then `finishTransaction({ purchase, isConsumable: productId === 'signals_daily' })`
- Restore: `restorePurchases()` if available, otherwise `getAvailablePurchases()`, then verify each unfinished signal purchase
- Copy: “Choose a pass. The App Store handles the payment.”
- Include Restore purchases
- Include links to in-app Terms and Privacy
- No phone field, no provider buttons, no USSD copy

On paywall mount, process unfinished purchases the same way as Restore.

**Verify:** sandbox buy, cancel, restore after reinstall while a transaction is unfinished, and sign-in of a website-paid account.

### Task 8: Mobile copy and membership status

**Files:**

- Modify `mobile/app/home.tsx`
- Modify `mobile/app/profile.tsx`
- Modify `mobile/app/terms.tsx`
- Modify `mobile/APPLE_RESUBMIT_CHECKLIST.txt`

Copy:

- Android unpaid: “Subscribe with Google Play.”
- iOS unpaid: “Subscribe with the App Store.”
- Paid Profile: use `fetchSignalAccessDetails` and show `accessRemainingLabel(endDate)`
- Terms: signals in the app require a paid pass; payment is handled by Google Play or the App Store; website payment is a separate channel

Replace the old “no IAP” Apple notes with:

- Signals require a paid pass
- iOS uses In-App Purchase
- Restore Purchases is on the paywall
- Provide two demo accounts: unpaid, and paid
- Website-paid members can sign in without buying again

**Verify:** no remaining USSD / mobile-money / website-pay strings on iOS or Android payment screens. Grep the mobile app for `USSD`, `mobile money`, and `Snippe`.

### Task 9: Refund and revoke webhooks

**Files:**

- Create `supabase/functions/play-billing-rtdn/index.ts`
- Create `supabase/functions/apple-billing-notifications/index.ts`
- Modify `supabase/config.toml`

```toml
[functions.play-billing-rtdn]
verify_jwt = false

[functions.apple-billing-notifications]
verify_jwt = false
```

Play:

- Pub/Sub push to the function URL
- Decode the notification
- On voided / refunded one-time purchase, look up `purchaseToken` and mark that subscription refunded

Apple:

- App Store Server Notifications V2 URL
- Verify the signed payload
- On `REFUND` or `REVOKE`, look up `transactionId` and mark that subscription refunded

**Verify:** a refunded sandbox / license-test purchase locks signals on the next access check if no other paid row remains.

### Task 10: Store builds and review

Android:

```bash
cd mobile
npx eas-cli build --platform android --profile preview
```

Install on a license tester. Buy each pass. Confirm website-paid unlock.

iOS:

```bash
cd mobile
npx eas-cli build --platform ios --profile production
npx eas-cli submit --platform ios --latest
```

Submit the three IAP products with the new version. App description and screenshots must say signals require purchase.

## 8. Test plan

Android license tester:

- Buy daily, weekly, monthly
- Cancel the Play sheet: stay locked
- Pending purchase: stay locked
- Kill the app after Play success but before verify: reopen paywall, unfinished purchase grants once
- Restore unfinished purchase
- Second purchase extends access
- Website-paid account unlocks with no Play purchase
- Other account cannot claim the first account’s token

iOS sandbox:

- Buy each product
- Cancel: stay locked
- Restore unfinished transaction
- Reinstall, sign in: paid account still unlocked
- Website-paid iOS user is not forced to buy
- Replay of the same transaction id does not stack twice

Both:

- After `end_date`, paywall returns
- Refund webhook locks access
- Unpaid `signals` select still returns no rows
- Website Snippe checkout still works

## 9. Out of scope

- Website-in-app checkout, web views, or external payment links
- Auto-renewing subscriptions
- Free trials
- Locked catalog teasers
- Changing Snippe prices or providers
- Paywalling analysis, academy, tips, or events

## 10. Success criteria

- Android checkout uses only Google Play Billing
- iOS checkout uses only Apple In-App Purchase
- Server verifies every store purchase before unlock
- One Savanna account carries access across website, Android, and iOS
- Restore and unfinished-purchase recovery work
- Refunded store purchases lose that purchase’s access
- Review builds contain no USSD or website-pay checkout

## 11. Build order

1. Shared grant helper
2. Snippe webhook switch
3. Hardened Play verifier and Android paywall
4. Play Console products and Android preview build
5. Apple products, secrets, and `verify-apple-purchase`
6. iOS StoreKit paywall and a new iOS build
7. Copy, terms, and review notes
8. Refund webhooks
9. Production store submissions
