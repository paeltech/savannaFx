import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { isRunningInExpoGo } from 'expo';
import { ErrorCode, getAvailablePurchases, useIAP, type Product, type Purchase } from 'expo-iap';
import { supabase } from '../lib/supabase';
import { Reveal, useShake } from './motion';
import { PassPicker, PayButton, PaymentConfirmed, PaywallIntro } from './paywall/PaywallParts';
import { usePaymentConfirmation } from './paywall/usePaymentConfirmation';
import { Button, FieldError, RiskNote, SkeletonList, Spacing, Text } from './ui';

const PRODUCT_IDS = ['signals_daily', 'signals_weekly', 'signals_monthly'] as const;
const PLAN_META: Record<(typeof PRODUCT_IDS)[number], { label: string; duration: string; detail: string; days: number; badge?: string }> = {
  signals_daily: { label: 'Daily', duration: '1 day', detail: 'Live signals for today', days: 1 },
  signals_weekly: { label: 'Weekly', duration: '7 days', detail: 'A full trading week', days: 7 },
  signals_monthly: { label: 'Monthly', duration: '30 days', detail: 'Lowest cost per day', days: 30, badge: 'Best value' },
};

function formatPlayPrice(displayPrice: string): string {
  return displayPrice.replace(/\.00$/, '');
}

function perDayPrice(product: Product, days: number): string | null {
  if (days <= 1 || product.price == null || !Number.isFinite(product.price)) return null;
  const amount = Math.round(product.price / days).toLocaleString('en-TZ');
  const currency = product.currency === 'TZS' ? 'TSh' : product.currency;
  return `${currency} ${amount} / day`;
}

function isSignalProduct(productId: string): productId is (typeof PRODUCT_IDS)[number] {
  return (PRODUCT_IDS as readonly string[]).includes(productId);
}

async function readInvokeError(error: unknown): Promise<{ error?: string } | null> {
  const context = (error as { context?: { json?: () => Promise<unknown> } })?.context;
  if (!context?.json) return null;
  try {
    return (await context.json()) as { error?: string };
  } catch {
    return null;
  }
}

export default function SignalPaywall({ onPaid }: { onPaid: () => void }) {
  // Expo Go does not include the expo-iap native module.
  if (isRunningInExpoGo()) {
    return <RiskNote tone="info" title="Google Play unavailable">Google Play payments need a development or store build. They do not work in Expo Go.</RiskNote>;
  }
  return <PlayPaywall onPaid={onPaid} />;
}

function PlayPaywall({ onPaid }: { onPaid: () => void }) {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [selectedId, setSelectedId] = useState<(typeof PRODUCT_IDS)[number]>('signals_monthly');
  const shake = useShake(message);
  const { confirmed, confirm: confirmPaid } = usePaymentConfirmation(onPaid);
  const onPaidRef = useRef(confirmPaid);
  onPaidRef.current = confirmPaid;
  const finishing = useRef(new Set<string>());
  const finishTransactionRef = useRef<((args: { purchase: Purchase; isConsumable?: boolean }) => Promise<void>) | null>(null);
  const productsRef = useRef<Product[]>([]);

  const deliver = async (purchase: Purchase) => {
    const token = purchase.purchaseToken;
    const productId = purchase.productId;
    if (!token || !isSignalProduct(productId)) {
      setBusy(false);
      return;
    }
    if (finishing.current.has(token)) return;
    if (purchase.purchaseState === 'pending') {
      setMessage('Payment is still pending.');
      setBusy(false);
      return;
    }
    if (purchase.purchaseState && purchase.purchaseState !== 'purchased') {
      setBusy(false);
      return;
    }

    finishing.current.add(token);
    setBusy(true);
    setMessage(null);
    try {
      const product = productsRef.current.find((item) => item.id === productId);
      const { data, error } = await supabase.functions.invoke('verify-play-purchase', {
        body: {
          product_id: productId,
          purchase_token: token,
          price_amount: product?.price ?? null,
          price_currency: product?.currency ?? null,
        },
      });
      if (error || !data?.ok) {
        const payload = error ? await readInvokeError(error) : null;
        setMessage(payload?.error || data?.error || 'Could not confirm the purchase. Try again.');
        return;
      }
      try {
        await finishTransactionRef.current?.({ purchase, isConsumable: true });
      } catch (finishError) {
        console.warn('finishTransaction', finishError);
      }
      onPaidRef.current();
    } finally {
      finishing.current.delete(token);
      setBusy(false);
    }
  };

  const deliverRef = useRef(deliver);
  deliverRef.current = deliver;

  const { connected, products, fetchProducts, requestPurchase, finishTransaction } = useIAP({
    onPurchaseSuccess: (purchase) => {
      void deliverRef.current(purchase);
    },
    onPurchaseError: (error) => {
      if (error.code === ErrorCode.UserCancelled) return;
      setMessage(error.message || 'Could not open Google Play. Try again.');
      setBusy(false);
    },
  });
  finishTransactionRef.current = finishTransaction;
  productsRef.current = products;

  useEffect(() => {
    if (!connected) return;
    let cancelled = false;
    void fetchProducts({ skus: [...PRODUCT_IDS], type: 'in-app' }).finally(() => {
      if (!cancelled) setCatalogLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [connected, fetchProducts]);

  const buy = async (productId: (typeof PRODUCT_IDS)[number]) => {
    setMessage(null);
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) {
      setMessage('Sign in to subscribe.');
      return;
    }
    setBusy(true);
    try {
      await requestPurchase({
        type: 'in-app',
        request: {
          google: { skus: [productId], obfuscatedAccountId: userId },
        },
      });
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== ErrorCode.UserCancelled) {
        setMessage('Could not open Google Play. Try again.');
      }
      setBusy(false);
    }
  };

  const restore = async () => {
    if (!connected) {
      setMessage('Google Play is not ready yet.');
      return;
    }
    setMessage(null);
    setBusy(true);
    try {
      const owned = await getAvailablePurchases();
      const pending = owned.filter((purchase) => isSignalProduct(purchase.productId));
      if (pending.length === 0) {
        setMessage('No purchases to restore.');
        return;
      }
      for (const purchase of pending) {
        await deliverRef.current(purchase);
      }
    } catch {
      setMessage('Could not restore purchases. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const ordered = PRODUCT_IDS
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));

  useEffect(() => {
    const available = PRODUCT_IDS.filter((id) => products.some((product) => product.id === id));
    if (available.length === 0 || available.includes(selectedId)) return;
    setSelectedId(available.includes('signals_monthly') ? 'signals_monthly' : available[0]);
  }, [products, selectedId]);

  const selectedProduct = ordered.find((product) => product.id === selectedId) ?? null;
  const selectedMeta = selectedProduct && isSignalProduct(selectedProduct.id) ? PLAN_META[selectedProduct.id] : null;

  if (confirmed) return <PaymentConfirmed />;

  const options = ordered.flatMap((product) => {
    if (!isSignalProduct(product.id)) return [];
    const meta = PLAN_META[product.id];
    return [{ id: product.id, label: meta.label, detail: `${meta.duration} · ${meta.detail}`, price: formatPlayPrice(product.displayPrice), rate: perDayPrice(product, meta.days), badge: meta.badge }];
  });

  return (
    <View style={{ gap: Spacing.section }}>
      <PaywallIntro title="Choose a pass" body="One-time Google Play payment. Access lasts for the pass you choose and does not renew automatically." />
      {!connected ? <Text tone="muted">Connecting to Google Play…</Text> : null}
      {connected && !catalogLoaded ? <SkeletonList count={3} lines={1} /> : null}
      {options.length > 0 && (
        <Reveal index={1}>
          <PassPicker
            options={options}
            value={selectedId}
            disabled={busy}
            onChange={(id) => {
              if (isSignalProduct(id)) setSelectedId(id);
            }}
          />
        </Reveal>
      )}
      {catalogLoaded && ordered.length === 0 ? <Text tone="muted">Plans are not available from Google Play yet.</Text> : null}
      {message ? (
        <Animated.View style={shake}>
          <FieldError message={message} />
        </Animated.View>
      ) : null}
      <View style={{ gap: Spacing.item }}>
        <PayButton
          label={selectedProduct && selectedMeta ? `Continue with ${selectedMeta.label}` : 'Continue with Google Play'}
          loadingLabel="Processing…"
          price={selectedProduct && selectedMeta ? formatPlayPrice(selectedProduct.displayPrice) : null}
          loading={busy}
          disabled={!selectedProduct || busy}
          onPress={() => {
            if (selectedProduct && isSignalProduct(selectedProduct.id)) void buy(selectedProduct.id);
          }}
        />
        <Text variant="caption" tone="subtle" align="center">
          Payment is completed in Google Play. SavannaFX never sees your card or wallet PIN.
        </Text>
        <Button label="Restore purchases" variant="ghost" onPress={restore} disabled={busy} />
      </View>
      <RiskNote variant="inline" />
    </View>
  );
}
