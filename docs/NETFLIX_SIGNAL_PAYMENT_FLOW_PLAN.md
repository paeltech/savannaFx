# Netflix-like signal payment flow — research and implementation plan

Date: 2026-12-25  
Scope: SavannaFX mobile app (iOS + Android), with backend entitlement shared with the website  
Status: Superseded for checkout. Netflix-style website payment inside the mobile apps is not store-compliant in Tanzania. Use `docs/MOBILE_STORE_PAYMENT_PLAN.md` for the Google Play and App Store payment flows.

## 1. What “Netflix-like” means for SavannaFX

Netflix’s payment flow is not “a prettier checkout form.” It is an access system:

1. The app is free to open after sign-in.
2. Unpaid members can browse a locked catalog so they can see that content exists.
3. Tapping locked content opens a plan picker, not a dead end.
4. Payment happens through the platform the user is on.
5. Access unlocks immediately for the whole catalog.
6. The same Savanna account unlocks on phone and website.
7. Membership status, remaining time, restore, and renew live on Profile.
8. When access expires, the catalog locks again without deleting the account.

SavannaFX already has pieces of this (paid-only reads, daily/weekly/monthly plans, Android Play Billing work in progress). The current unpaid experience is the opposite of Netflix: Home, Signals, and signal detail hide the catalog and show a paywall instead.

This plan keeps the existing business model (prepaid 1 / 7 / 30 day passes) and rebuilds the mobile access and checkout experience around it.

## 2. Current state

### Entitlement (already in place)

- Access is account-based: `signal_subscriptions` with `status = active`, `payment_status = completed`, `amount_paid > 0`, and `end_date` in the future.
- Shared helper: `shared/utils/signal-payment.ts` (`fetchPaidSignalAccess`, `fetchSignalAccessDetails`).
- Database gate: `public.has_paid_signal_access(uuid)` and RLS on `signals` / `signal_updates`.
- Unpaid users cannot read signal rows. Notifications for unpaid users are rewritten to “Subscribe to view this signal.”

### Payment rails today

| Surface | Checkout | Status |
|---|---|---|
| Website | Snippe USSD mobile money (`create-signal-payment`, `snippe-webhook`) | Shipped |
| Android app | Google Play consumable passes via `expo-iap` + `verify-play-purchase` | Uncommitted WIP |
| iOS app | Still uses the USSD paywall (`mobile/components/SignalPaywall.tsx`) | Live, and a store-review risk |

Android WIP files:

- `mobile/components/SignalPaywall.android.tsx`
- `supabase/functions/verify-play-purchase/index.ts`
- `mobile/PLAY_BILLING_SETUP.txt`
- Product IDs: `signals_daily`, `signals_weekly`, `signals_monthly`

iOS currently has no StoreKit products. The last App Store notes said the iOS build had no in-app purchases. That cannot stay true if unpaid iOS users are asked to pay inside the app.

### Unpaid mobile UX today

- Home: gold card that says “Pay for signals.”
- Signals list: paywall only; no catalog.
- Signal detail: paywall only.
- Notifications: locked copy, tap still routes to signal detail / paywall.
- Profile: “Unpaid” badge. No remaining-time, restore, or renew.

### Gaps in the Android WIP

These should be fixed as part of the Netflix flow, not left for later:

1. `verify-play-purchase` trusts `price_amount` from the client. Amount must come from the store or from `signal_pricing`, never from the app.
2. Play grant inserts a new `signal_subscriptions` row. Snippe extends the current active row. Both should stack time the same way.
3. Restore on Android only recovers unconsumed purchases. After consume, access must come from the Savanna account, not from Play history.
4. There is no App Store Server notification / Play Real-time Developer Notification path for refunds.
5. iOS is not implemented.
6. The paywall is a form. It is not a catalog + plan picker + unlock loop.

## 3. Store and market constraints

These constraints decide the architecture. They are not optional polish.

### Apple (Tanzania App Store)

- Guideline 3.1.1: unlocking in-app digital content requires In-App Purchase.
- Guideline 3.1.3(b): a website purchase may unlock the iOS app only if the same item is also sold as IAP in the app.
- Reader-app exception does not apply. Trading signals are not magazines, books, audio, music, or video.
- iOS must not show USSD checkout, “pay on the website,” or a mobile-money CTA.
- Daily / short passes: App Review has rejected sub-7-day non-renewing subscriptions in similar apps and asked for consumables. Plan: daily = consumable; weekly and monthly = non-renewing subscriptions.
- Restore Purchases is required.
- First IAP products must be submitted with a new app version.

### Google Play

- Digital signal access sold in the Android app must use Play Billing.
- The Android app must not send users to Snippe or the website to pay.
- Current WIP uses consumable one-time products so a member can buy the same pass again after it expires. Keep that for v1.
- Official Play payment methods listed for Tanzania are Visa, Mastercard, and JCB. Mobile-money on Play is unreliable. Many members will still pay with Snippe on the website, then sign in. That is allowed as long as the Android app itself only offers Play Billing.

### Cross-platform rule

One entitlement, three checkouts:

- Website checkout: Snippe.
- Android checkout: Google Play.
- iOS checkout: App Store.
- After any successful payment, `has_paid_signal_access` is true everywhere the member signs in.

## 4. Approaches considered

### A. Netflix catalog + prepaid store passes (recommended)

Keep daily / weekly / monthly. Rebuild unpaid UX as a locked catalog. Finish Android Play Billing. Add iOS StoreKit. Keep Snippe on the website.

Why this fits:

- Matches how members already buy.
- Matches the website plans.
- Daily passes cannot be auto-renewing store subscriptions.
- Works with prepaid, pay-as-you-go buying habits in Tanzania.
- Reuses `signal_subscriptions` and RLS.

Cost: iOS IAP, teaser API, catalog UI, refunds, unified grant logic.

### B. True Netflix auto-renew monthly only

One monthly auto-renewing subscription on Play and the App Store.

Why not v1:

- Drops daily and weekly, which already exist.
- Auto-renew is a weaker fit where cards are uncommon.
- Website would also need a recurring product; Snippe today is one-shot USSD.
- Larger billing, cancel, grace-period, and store-review surface.

Can be added later as an optional monthly auto-renew SKU.

### C. Locked catalog, checkout only on the website

Simplest technically. Rejected for the stores:

- iOS would violate 3.1.1 / 3.1.3(b) if the app asks people to pay.
- Android would violate Play payments policy if the app steers users off Play Billing.

## 5. Recommended design

### 5.1 Access model

Keep prepaid time-boxed access. Do not switch to auto-renew in v1.

Plans stay:

| Plan | Duration | Website price (TZS) | Android product | iOS product type |
|---|---|---|---|---|
| Daily | 1 day | 10,000 | `signals_daily` consumable | `signals_daily` consumable |
| Weekly | 7 days | 40,000 | `signals_weekly` consumable | `signals_weekly` non-renewing |
| Monthly | 30 days | 120,000 | `signals_monthly` consumable | `signals_monthly` non-renewing |

Store prices are whatever Play / App Store return. The app displays `displayPrice` from the store, not the TZS website price.

Buying while already paid stacks time onto the current `end_date`, same as Snippe.

### 5.2 Unpaid catalog (the Netflix part)

Unpaid members see that signals exist. They do not see pair, direction, entry, stop, targets, analysis, or confidence.

Safe teaser fields only:

- `id`
- `created_at`
- `status` (`active` / `closed` / `cancelled` / `inactive`)
- `locked: true`

Do not expose `trading_pair` or `signal_type` on the unpaid path. For this product, pair + buy/sell is the paid content.

UI:

- Home: “3 signals today” locked card, lock icon, CTA “Subscribe to unlock.”
- Signals: same Today / Yesterday / Previous sections, locked cards with time only.
- Signal detail: locked screen with subscribe CTA, no prices.
- Notifications: keep locked copy; tap opens the locked detail / subscribe screen.

Paid members keep the current full cards and live updates.

### 5.3 Subscribe screen

Replace the inline form-as-the-page with a dedicated flow:

1. Member taps a locked signal or Subscribe.
2. Plan picker: Daily / Weekly / Monthly, store price, short benefit line.
3. Primary CTA starts the platform sheet (Play or Apple).
4. App verifies the receipt on the server.
5. Catalog unlocks and, if the member came from a signal, returns to that signal.

Also on this screen:

- Restore purchases
- Terms and privacy links
- Remaining-time copy if they are already paid and topping up

iOS copy must not mention mobile money or the website. Android copy must not mention Snippe or the website.

### 5.4 Profile membership

Paid:

- “Paid member”
- Access until date
- Days remaining (`accessRemainingLabel`)
- Renew / add time (opens plan picker)
- Restore purchases

Unpaid:

- “Signals locked”
- Subscribe CTA

### 5.5 Backend

Keep `has_paid_signal_access` as the only unlock check.

Add:

1. `list_locked_signal_teasers()` — `SECURITY DEFINER` RPC. Authenticated users may call it. If the caller is paid or admin, the app should use the normal `signals` query instead. The RPC returns only the teaser fields above, newest first, limit 20.
2. Shared grant helper used by Snippe, Play, and Apple:
   - idempotent on payment reference
   - stack onto current paid `end_date`
   - never trust client-reported price
3. `verify-play-purchase` (harden existing function):
   - verify token with Google Play Developer API
   - bind `obfuscatedExternalAccountId` to `auth.uid()`
   - grant using `signal_pricing.price` or Play’s verified price, not the client body
   - consume / acknowledge
4. `verify-apple-purchase` (new):
   - accept StoreKit 2 transaction id + signed transaction
   - verify with App Store Server API
   - bind `appAccountToken` to `auth.uid()`
   - grant the matching duration
   - finish only after grant
5. Store notifications:
   - Play Real-time Developer Notifications → refund / revoke expires the matching subscription
   - App Store Server Notifications V2 → refund / revoke expires the matching subscription

Purchase tables:

- Keep `signal_payments` for Snippe.
- Store IAP references stay on `signal_subscriptions.payment_reference` (Play token or Apple original transaction id), with `payment_method` = `play_store` or `app_store`.
- Unique `payment_reference` already prevents double grants.

### 5.6 Client structure

Use React Native platform files so screens stay shared:

- `mobile/components/SignalPaywall.tsx` — iOS StoreKit paywall (replace USSD)
- `mobile/components/SignalPaywall.android.tsx` — Play Billing paywall (harden existing)
- `mobile/components/LockedSignalCard.tsx` — unpaid catalog card
- `mobile/hooks/use-signal-access.ts` — one access hook for Home, Signals, detail, Profile, Notifications
- `mobile/app/subscribe.tsx` — dedicated plan picker if the paywall should be a route rather than inline

`expo-iap` is already a dependency and plugin. iOS needs a new native build after StoreKit is wired.

### 5.7 What stays out of v1

- Auto-renewing monthly subscriptions
- Free trials
- Family sharing
- Showing pair names on locked cards
- Changing website Snippe checkout
- Paywalling Analysis, Academy, Tips, or Events
- In-app links that send Android or iOS users to the website to pay

## 6. User flows

### Unpaid member opens Signals

1. App checks `fetchPaidSignalAccess`.
2. If unpaid, load teasers from `list_locked_signal_teasers`.
3. Render locked catalog + Subscribe bar.
4. Tap card or Subscribe → plan picker → store sheet → server verify → unlock → full list.

### Paid website member opens the iOS or Android app

1. Sign in.
2. `has_paid_signal_access` is true.
3. Full catalog. No store purchase required.

### Paid store member reinstalls

1. Sign in. Server entitlement unlocks even if the consumable was already consumed.
2. Restore still runs to finish any unfinished store transaction and grant if the server missed it.

### Access expires

1. Hourly `expire_signal_subscriptions` marks the row expired.
2. Next access check fails.
3. Catalog returns to locked teasers.
4. Profile shows Subscribe again.

### Refund

1. Store notification hits the webhook.
2. Matching `payment_reference` subscription is marked refunded / expired.
3. Next app open locks the catalog.

## 7. Implementation plan

Do this in order. Each phase should leave the app usable.

### Phase 0 — Finish and harden Android billing already started

Goal: Android can buy, verify, unlock, restore unfinished purchases, and stack time.

Files:

- Harden `supabase/functions/verify-play-purchase/index.ts`
- Extract shared grant helper (new): `supabase/functions/_shared/grant-signal-access.ts`
- Update `supabase/functions/snippe-webhook/index.ts` to use the same helper
- Finish `mobile/components/SignalPaywall.android.tsx`
- Keep `mobile/PLAY_BILLING_SETUP.txt` in sync
- Deploy function, set `GOOGLE_PLAY_SERVICE_ACCOUNT`, create the three Play products

Done when:

- License tester can buy each pass on a preview build.
- Second purchase extends `end_date`.
- Client `price_amount` cannot change the stored grant.
- Website-paid account unlocks on Android without buying again.

### Phase 1 — Locked catalog and shared access hook

Goal: unpaid members browse locked signals instead of a blank paywall.

Files:

- New migration: teaser RPC, grants, RLS unchanged for full `signals` rows
- `shared/utils/signal-payment.ts`: `fetchLockedSignalTeasers`
- `mobile/hooks/use-signal-access.ts`
- `mobile/components/LockedSignalCard.tsx`
- `mobile/app/home.tsx`
- `mobile/app/signals.tsx`
- `mobile/app/signals/[id].tsx`
- `mobile/app/notifications.tsx`

Done when:

- Unpaid account sees counts and locked cards, never pair or prices.
- Paid account still sees the current full UI.
- Direct `signals` select as unpaid still returns no rows.

### Phase 2 — Netflix subscribe screen

Goal: one plan picker used from Home, Signals, detail, and Profile.

Files:

- `mobile/app/subscribe.tsx` (or keep paywall component if a route is unnecessary)
- Update Android paywall UI: plan cards, store prices, restore, legal links
- `mobile/app/profile.tsx`: remaining time, renew, restore
- `mobile/app/_layout.tsx`: register the subscribe route if added

Done when:

- Unpaid tap lands on plan picker.
- Successful purchase returns to the originating signal when there is one.
- Profile shows remaining time for paid members.

### Phase 3 — iOS StoreKit

Goal: iOS sells the same three passes and never shows USSD.

Files:

- Replace `mobile/components/SignalPaywall.tsx` with StoreKit UI using `expo-iap`
- New `supabase/functions/verify-apple-purchase/index.ts`
- `supabase/config.toml`: `verify_jwt = true` for the new function
- App Store Connect: create the three products, Paid Apps agreement, sandbox testers
- Secrets: App Store Connect API key, issuer id, key id, bundle id `com.savannafx.mobile`
- Update `mobile/APPLE_RESUBMIT_CHECKLIST.txt` for IAP review notes and a paid demo account

Done when:

- Sandbox purchase of each product unlocks signals.
- Restore works after reinstall.
- Website-paid Apple user unlocks by signing in.
- Review notes explain IAP, restore, and the demo accounts (paid + unpaid).

### Phase 4 — Refunds and store webhooks

Goal: refunded purchases lose access.

Files:

- `supabase/functions/play-billing-rtdn/index.ts`
- `supabase/functions/apple-billing-notifications/index.ts`
- Both `verify_jwt = false`, with store signature checks
- Expire / refund the matching subscription row

Done when:

- A refunded sandbox / license-test purchase locks the catalog after the webhook.

### Phase 5 — Store submission and payment-method reality check

Android:

- Internal testing track
- License testers
- Confirm which Play payment methods actually appear on Tanzanian tester accounts
- If cards / carrier billing are missing, website Snippe remains the practical path for those members; the Android app still only offers Play Billing

iOS:

- New binary with IAP
- Paid and unpaid demo accounts
- Metadata says signals require purchase
- Remove any “no IAP” review notes from the previous submission

## 8. Security rules

- Full signal reads stay behind `has_paid_signal_access`.
- Teaser RPC never returns pair, direction, or prices.
- Receipt verification is server-side only.
- Client price is display-only.
- Purchase is bound to the signed-in user (`obfuscatedAccountId` / `appAccountToken`).
- Grant is idempotent on store reference.
- Users cannot insert or update `signal_subscriptions` (already revoked).
- Service role keys and store credentials stay in Supabase secrets.

## 9. Test plan

Unpaid:

- Home, Signals, detail, notifications show locked state and no prices.
- Teaser RPC returns no trading fields.
- Direct table read of `signals` fails.

Paid website member:

- Android and iOS unlock after sign-in.

Android store:

- Buy daily, weekly, monthly.
- Pending purchase does not unlock.
- Kill app mid-purchase, reopen, unfinished purchase grants once.
- Restore unfinished purchase.
- Top-up stacks time.
- Other user’s purchase token is rejected.

iOS store:

- Sandbox buy each product.
- Restore after reinstall.
- Website-paid iOS user is not forced to buy again.

Expiry and refund:

- After `end_date`, catalog locks.
- Refund webhook locks access.

Regression:

- Website Snippe checkout still works.
- Admin can still read all signals.
- Push notifications still omit prices for unpaid users.

## 10. Risks

| Risk | Why it matters | Mitigation |
|---|---|---|
| iOS still on USSD | Likely App Review rejection | Phase 3 before the next iOS submit |
| Play payment methods in Tanzania | Members without cards cannot complete Play checkout | Keep website Snippe; do not link to it from the Android app |
| Teaser leaks trade ideas | Pair or direction is paid content | Teaser returns time and lock only |
| Consumable restore confusion | Consumed passes disappear from store history | Account entitlement is source of truth; Restore finishes unfinished txs |
| Play WIP trusts client price | Tampered amount | Ignore client amount |
| Daily iOS subscription rejection | Reviewers sometimes require ≥7 days | Daily as consumable |
| Store fees | Play / Apple take a cut vs Snippe | Price store SKUs with that in mind |

## 11. Success criteria

- Unpaid members can browse a locked signal catalog and reach a plan picker in one tap.
- Paying on website, Android, or iOS unlocks the same catalog on every surface after sign-in.
- Android and iOS never show mobile-money checkout.
- Full signal data remains unreadable without paid access.
- Profile shows membership and remaining time.
- Restore and unfinished-purchase recovery work.
- Refunded purchases lose access.

## 12. Decision needed before build

Approve approach A: prepaid daily / weekly / monthly passes, locked catalog, store billing on both mobile platforms, Snippe remaining website-only.

If you instead want true Netflix auto-renew monthly, that is approach B and needs a separate plan.
