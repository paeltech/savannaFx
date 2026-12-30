import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Phone } from 'lucide-react-native';
import { supabase } from '../lib/supabase';
import type { SignalPricing } from '../../shared/types/signal';
import {
  SIGNAL_DURATIONS,
  SIGNAL_PROVIDERS,
  formatTzs,
  normalizeTzPhone,
  phoneMatchesProvider,
  providerForPhone,
  type SignalDuration,
  type SignalProviderId,
} from '../../shared/utils/signal-payment';
import { Reveal, useShake } from './motion';
import { PassPicker, PayButton, PaymentConfirmed, PaymentPending, PaywallIntro } from './paywall/PaywallParts';
import { usePaymentConfirmation } from './paywall/usePaymentConfirmation';
import { Chip, FieldError, Input, RiskNote, Row, SkeletonList, Spacing, Text } from './ui';

async function readInvokeError(error: unknown): Promise<{ payment_id?: string; error?: string } | null> {
  const context = (error as { context?: { json?: () => Promise<unknown> } })?.context;
  if (!context?.json) return null;
  try {
    return (await context.json()) as { payment_id?: string; error?: string };
  } catch {
    return null;
  }
}

export default function SignalPaywall({ onPaid }: { onPaid: () => void }) {
  const [plans, setPlans] = useState<SignalPricing[]>([]);
  const [duration, setDuration] = useState<SignalDuration>('monthly');
  const [provider, setProvider] = useState<SignalProviderId>('mpesa');
  const [phone, setPhone] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const shake = useShake(message ? `${attempt}:${message}` : null);
  const { confirmed, confirm: confirmPaid } = usePaymentConfirmation(onPaid);
  const onPaidRef = useRef(confirmPaid);
  onPaidRef.current = confirmPaid;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id;
      if (!userId) {
        if (!cancelled) setLoaded(true);
        return;
      }
      const [{ data: pricing }, { data: profile }, { data: pending }] = await Promise.all([
        supabase.from('signal_pricing').select('*').eq('is_active', true).order('price'),
        supabase.from('user_profiles').select('phone_number').eq('id', userId).maybeSingle(),
        supabase
          .from('signal_payments')
          .select('id, phone_number, provider')
          .eq('user_id', userId)
          .eq('status', 'pending')
          .maybeSingle(),
      ]);
      if (cancelled) return;
      setPlans((pricing as SignalPricing[]) ?? []);
      setLoaded(true);
      const defaultPhone = profile?.phone_number || '';
      setPhone(defaultPhone);
      const detected = providerForPhone(defaultPhone);
      if (detected) setProvider(detected);
      if (pending?.id) {
        setPaymentId(pending.id);
        setWaiting(true);
        if (pending.phone_number) setPhone(pending.phone_number);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!waiting || !paymentId) return;
    let stopped = false;
    const check = async () => {
      const { data } = await supabase
        .from('signal_payments')
        .select('status, failure_reason')
        .eq('id', paymentId)
        .maybeSingle();
      if (stopped || !data) return;
      if (data.status === 'completed') {
        onPaidRef.current();
        return;
      }
      if (data.status === 'failed' || data.status === 'expired' || data.status === 'voided') {
        setWaiting(false);
        setPaymentId(null);
        setMessage(data.failure_reason || 'The payment was not completed. You can try again.');
      }
    };
    check();
    const timer = setInterval(check, 3000);
    const channel = supabase
      .channel(`signal-payment-${paymentId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'signal_payments', filter: `id=eq.${paymentId}` },
        () => { check(); },
      )
      .subscribe();
    return () => {
      stopped = true;
      clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [waiting, paymentId]);

  const confirm = async () => {
    setMessage(null);
    if (!normalizeTzPhone(phone)) {
      setMessage('Enter a valid Tanzanian phone number.');
      return;
    }
    if (!phoneMatchesProvider(phone, provider)) {
      setMessage('That number does not match the selected provider.');
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase.functions.invoke('create-signal-payment', {
      body: { subscription_type: duration, provider, phone_number: phone },
    });
    setSubmitting(false);
    if (error) {
      const payload = await readInvokeError(error);
      if (payload?.payment_id) {
        setPaymentId(payload.payment_id);
        setWaiting(true);
        return;
      }
      setMessage(payload?.error || 'Could not start the payment. Try again.');
      return;
    }
    if (data?.payment_id) {
      setPaymentId(data.payment_id);
      setWaiting(true);
      return;
    }
    setMessage(data?.error || 'Could not start the payment. Try again.');
  };

  if (confirmed) return <PaymentConfirmed />;

  if (waiting) {
    return <PaymentPending title="Approve the prompt on your phone" body="A mobile-money prompt is on its way. Enter your PIN to finish. This screen updates on its own." />;
  }

  const selectedPlan = plans.find((plan) => plan.pricing_type === duration);
  const phoneError = message && (message.startsWith('Enter a valid') || message.startsWith('That number')) ? message : null;
  const options = SIGNAL_DURATIONS.map((option) => {
    const plan = plans.find((item) => item.pricing_type === option.id);
    const price = plan ? Number(plan.price) : null;
    return {
      id: option.id,
      label: option.label,
      detail: `${option.days} ${option.days === 1 ? 'day' : 'days'} of access`,
      price: plan ? formatTzs(Number(plan.price)) : '—',
      rate: price && option.days > 1 ? `${Math.round(price / option.days).toLocaleString('en-TZ')} TZS / day` : null,
      badge: option.id === 'monthly' ? 'Best value' : undefined,
    };
  });

  return (
    <View style={{ gap: Spacing.section }}>
      <PaywallIntro body="Pick how long you want access, then confirm the phone that will receive the mobile-money prompt." />
      {!loaded ? (
        <SkeletonList count={3} lines={1} />
      ) : (
        <>
          <Reveal index={1}>
            <PassPicker options={options} value={duration} onChange={(id) => setDuration(id as SignalDuration)} />
          </Reveal>
          <Reveal index={2} style={{ gap: Spacing.field }}>
            <View style={{ gap: Spacing.related }}>
              <Text variant="label" tone="secondary">
                Mobile money provider
              </Text>
              <Row wrap>
                {SIGNAL_PROVIDERS.map((option) => (
                  <Chip key={option.id} label={option.label} selected={provider === option.id} onPress={() => setProvider(option.id)} />
                ))}
              </Row>
            </View>
            <Input label="Phone number" icon={Phone} value={phone} onChangeText={setPhone} placeholder="0712345678" keyboardType="phone-pad" tabular error={phoneError} errorKey={attempt} />
          </Reveal>
          {message && !phoneError ? (
            <Animated.View style={shake}>
              <FieldError message={message} />
            </Animated.View>
          ) : null}
          <PayButton
            label="Confirm payment"
            loadingLabel="Sending prompt…"
            price={selectedPlan ? formatTzs(Number(selectedPlan.price)) : null}
            loading={submitting}
            disabled={!selectedPlan || submitting}
            onPress={() => {
              setAttempt((n) => n + 1);
              confirm();
            }}
          />
        </>
      )}
      <RiskNote variant="inline" />
    </View>
  );
}
