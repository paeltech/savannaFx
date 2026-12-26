import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Check } from 'lucide-react-native';
import { ErrorCode, getAvailablePurchases, useIAP, type Product, type Purchase } from 'expo-iap';
import { Colors } from '../../shared/constants/colors';
import { supabase } from '../lib/supabase';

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
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [selectedId, setSelectedId] = useState<(typeof PRODUCT_IDS)[number]>('signals_monthly');
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;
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

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>Signal access</Text>
      <Text style={styles.title}>Choose a pass</Text>
      <Text style={styles.hint}>One-time Google Play payment. Access lasts for the pass you choose and does not renew automatically.</Text>

      {!connected ? <Text style={styles.status}>Connecting to Google Play…</Text> : null}
      {connected && !catalogLoaded ? (
        <ActivityIndicator color={Colors.gold} style={{ marginVertical: 20 }} />
      ) : null}

      {ordered.map((product) => {
        if (!isSignalProduct(product.id)) return null;
        const meta = PLAN_META[product.id];
        const selected = selectedId === product.id;
        const dailyRate = perDayPrice(product, meta.days);
        return (
          <TouchableOpacity
            key={product.id}
            style={[styles.option, selected && styles.optionSelected]}
            onPress={() => {
              if (isSignalProduct(product.id)) setSelectedId(product.id);
            }}
            disabled={busy}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${meta.label} pass, ${formatPlayPrice(product.displayPrice)}`}
          >
            <View style={[styles.radio, selected && styles.radioSelected]}>
              {selected ? <Check size={14} color="#111111" strokeWidth={3} /> : null}
            </View>
            <View style={styles.optionCopy}>
              <View style={styles.optionTitleRow}>
                <Text style={styles.optionLabel}>{meta.label}</Text>
                {meta.badge ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{meta.badge}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.optionDetail}>{meta.duration} · {meta.detail}</Text>
            </View>
            <View style={styles.optionPriceBlock}>
              <Text style={[styles.optionPrice, selected && styles.optionPriceSelected]}>
                {formatPlayPrice(product.displayPrice)}
              </Text>
              {dailyRate ? <Text style={styles.optionRate}>{dailyRate}</Text> : null}
            </View>
          </TouchableOpacity>
        );
      })}

      {catalogLoaded && ordered.length === 0 ? (
        <Text style={styles.status}>Plans are not available from Google Play yet.</Text>
      ) : null}

      {message ? <Text style={styles.error}>{message}</Text> : null}

      <TouchableOpacity
        style={[styles.buyButton, (!selectedProduct || busy) && styles.buyButtonDisabled]}
        onPress={() => {
          if (selectedProduct && isSignalProduct(selectedProduct.id)) void buy(selectedProduct.id);
        }}
        disabled={!selectedProduct || busy}
        activeOpacity={0.88}
      >
        {busy ? (
          <ActivityIndicator color="#111111" />
        ) : (
          <Text style={styles.buyButtonText}>
            {selectedProduct && selectedMeta
              ? `Continue with ${selectedMeta.label} · ${formatPlayPrice(selectedProduct.displayPrice)}`
              : 'Continue with Google Play'}
          </Text>
        )}
      </TouchableOpacity>

      <Text style={styles.trust}>Payment is completed in Google Play. Savanna never sees your card or wallet PIN.</Text>

      <TouchableOpacity style={styles.restore} onPress={restore} disabled={busy}>
        <Text style={styles.restoreText}>Restore purchases</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#161616',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 100, 0.28)',
  },
  eyebrow: {
    color: Colors.gold,
    fontSize: 12,
    fontFamily: 'Axiforma-Medium',
    marginBottom: 6,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontFamily: 'Axiforma-Bold',
    marginBottom: 8,
  },
  hint: {
    color: '#B5B5B5',
    fontSize: 14,
    fontFamily: 'Axiforma-Regular',
    lineHeight: 21,
    marginBottom: 18,
  },
  status: {
    color: '#A0A0A0',
    fontSize: 14,
    fontFamily: 'Axiforma-Regular',
    lineHeight: 20,
    marginBottom: 12,
  },
  option: {
    borderWidth: 1,
    borderColor: '#2C2C2C',
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionSelected: {
    borderColor: Colors.gold,
    backgroundColor: 'rgba(244, 196, 100, 0.08)',
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#5A5A5A',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioSelected: {
    backgroundColor: Colors.gold,
    borderColor: Colors.gold,
  },
  optionCopy: {
    flex: 1,
    paddingRight: 10,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  optionLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Axiforma-Bold',
  },
  badge: {
    backgroundColor: Colors.gold,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    color: '#111111',
    fontSize: 10,
    fontFamily: 'Axiforma-Bold',
  },
  optionDetail: {
    color: '#A0A0A0',
    fontSize: 12,
    fontFamily: 'Axiforma-Regular',
  },
  optionPriceBlock: {
    alignItems: 'flex-end',
  },
  optionPrice: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'Axiforma-Bold',
  },
  optionPriceSelected: {
    color: Colors.gold,
  },
  optionRate: {
    color: '#8E8E8E',
    fontSize: 11,
    fontFamily: 'Axiforma-Regular',
    marginTop: 3,
  },
  error: {
    color: '#F87171',
    marginTop: 4,
    marginBottom: 8,
    fontFamily: 'Axiforma-Regular',
  },
  buyButton: {
    marginTop: 8,
    backgroundColor: Colors.gold,
    borderRadius: 14,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buyButtonDisabled: {
    opacity: 0.55,
  },
  buyButtonText: {
    color: '#111111',
    fontFamily: 'Axiforma-Bold',
    fontSize: 15,
    textAlign: 'center',
  },
  trust: {
    color: '#8A8A8A',
    fontSize: 12,
    lineHeight: 18,
    fontFamily: 'Axiforma-Regular',
    textAlign: 'center',
    marginTop: 12,
  },
  restore: {
    marginTop: 4,
    paddingVertical: 12,
    alignItems: 'center',
  },
  restoreText: {
    color: Colors.gold,
    fontFamily: 'Axiforma-Medium',
    fontSize: 14,
  },
});
