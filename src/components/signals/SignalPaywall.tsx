"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Check, Loader2, Smartphone } from "lucide-react";
import ShieldContour from "@/components/brand/ShieldContour";
import EmptyState from "@/components/common/EmptyState";
import { spring, tween } from "@/lib/animations";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import supabase from "@/integrations/supabase/client";
import { markQueriesStale } from "@/lib/query-client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import type { SignalPricing } from "@shared/types/signal";
import {
  SIGNAL_DURATIONS,
  SIGNAL_PROVIDERS,
  formatMoney,
  isSellableSignalPlan,
  normalizeTzPhone,
  phoneMatchesProvider,
  providerForPhone,
  sellablePlanIssue,
  type SignalDuration,
  type SignalProviderId,
} from "@shared/utils/signal-payment";

type Phase = "form" | "waiting";

interface PendingPayment {
  payment_id: string;
  status: string;
  subscription_type?: string;
  phone_number?: string;
  amount?: number;
  currency?: string;
}

interface WaitingDetails {
  duration: SignalDuration;
  phone: string;
  amount: number | null;
  currency: string;
}

async function readInvokeError(error: unknown): Promise<PendingPayment & { error?: string } | null> {
  const context = (error as { context?: Response })?.context;
  if (!context || typeof context.json !== "function") return null;
  try {
    return await context.json();
  } catch {
    return null;
  }
}

function planLabel(type: string) {
  return SIGNAL_DURATIONS.find((option) => option.id === type)?.label ?? type;
}

const SignalPaywall: React.FC<{ onPaid: () => void }> = ({ onPaid }) => {
  const { session } = useSupabaseSession();
  const [plans, setPlans] = useState<SignalPricing[]>([]);
  const [plansLoaded, setPlansLoaded] = useState(false);
  const [duration, setDuration] = useState<SignalDuration>("daily");
  const [provider, setProvider] = useState<SignalProviderId>("mpesa");
  const [phone, setPhone] = useState("");
  const [phase, setPhase] = useState<Phase>("form");
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [waiting, setWaiting] = useState<WaitingDetails | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const userId = session?.user?.id;
      if (!userId) return;
      const [{ data: pricing }, { data: profile }, { data: pending }] = await Promise.all([
        supabase.from("signal_pricing").select("*").eq("is_active", true).order("price"),
        supabase.from("user_profiles").select("phone_number").eq("id", userId).maybeSingle(),
        supabase
          .from("signal_payments")
          .select("id, status, subscription_type, phone_number, provider, amount, currency")
          .eq("user_id", userId)
          .eq("status", "pending")
          .maybeSingle(),
      ]);
      if (cancelled) return;
      const loaded = (pricing as SignalPricing[]) ?? [];
      setPlans(loaded);
      setPlansLoaded(true);
      const defaultPhone = profile?.phone_number || "";
      setPhone(defaultPhone);
      const detected = providerForPhone(defaultPhone);
      if (detected) setProvider(detected);
      const firstSellable = SIGNAL_DURATIONS.find((option) =>
        isSellableSignalPlan(loaded.find((plan) => plan.pricing_type === option.id)),
      );
      if (firstSellable) setDuration(firstSellable.id);
      if (pending?.id) {
        setPaymentId(pending.id);
        setPhase("waiting");
        if (pending.phone_number) setPhone(pending.phone_number);
        if (pending.provider && SIGNAL_PROVIDERS.some((item) => item.id === pending.provider)) {
          setProvider(pending.provider as SignalProviderId);
        }
        const pendingType = SIGNAL_DURATIONS.some((option) => option.id === pending.subscription_type)
          ? (pending.subscription_type as SignalDuration)
          : firstSellable?.id ?? "daily";
        setDuration(pendingType);
        setWaiting({
          duration: pendingType,
          phone: pending.phone_number || defaultPhone,
          amount: pending.amount ?? null,
          currency: pending.currency || "TZS",
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id]);

  useEffect(() => {
    if (phase !== "waiting" || !paymentId) return;
    let stopped = false;

    const check = async () => {
      const { data } = await supabase
        .from("signal_payments")
        .select("status, failure_reason")
        .eq("id", paymentId)
        .maybeSingle();
      if (stopped || !data) return;
      if (data.status === "completed") {
        onPaidRef.current();
        return;
      }
      if (data.status === "failed" || data.status === "expired" || data.status === "voided") {
        setPhase("form");
        setPaymentId(null);
        setWaiting(null);
        setMessage(data.failure_reason || "The payment was not completed. You can try again.");
      }
    };

    check();
    const timer = window.setInterval(check, 3000);
    const channel = supabase
      .channel(`signal-payment-${paymentId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "signal_payments", filter: `id=eq.${paymentId}` },
        () => { check(); },
      )
      .subscribe();

    return () => {
      stopped = true;
      // The payment may settle after this page closes.
      markQueriesStale();
      window.clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [phase, paymentId]);

  const selectedPlan = plans.find((plan) => plan.pricing_type === duration);
  const selectedIssue = sellablePlanIssue(selectedPlan);
  const sellablePlans = plans.filter((plan) => isSellableSignalPlan(plan));

  const onPhoneChange = (value: string) => {
    setPhone(value);
    const detected = providerForPhone(value);
    if (detected) setProvider(detected);
  };

  const confirm = async () => {
    setMessage(null);
    if (!normalizeTzPhone(phone)) {
      setMessage("Enter a valid Tanzanian phone number, for example 0712345678.");
      return;
    }
    if (!phoneMatchesProvider(phone, provider)) {
      setMessage("That number does not match the selected provider. The provider updates when the number matches one.");
      return;
    }
    if (!selectedPlan || selectedIssue) {
      setMessage(selectedIssue || "Choose an available plan.");
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase.functions.invoke("create-signal-payment", {
      body: { subscription_type: duration, provider, phone_number: phone },
    });
    setSubmitting(false);
    if (error) {
      const payload = await readInvokeError(error);
      if (payload?.payment_id) {
        setPaymentId(payload.payment_id);
        setWaiting({
          duration,
          phone,
          amount: payload.amount ?? Number(selectedPlan.price),
          currency: payload.currency || selectedPlan.currency,
        });
        setPhase("waiting");
        return;
      }
      setMessage(payload?.error || "Could not start the payment. Try again.");
      return;
    }
    if (data?.payment_id) {
      setPaymentId(data.payment_id);
      setWaiting({
        duration,
        phone: data.phone_number || phone,
        amount: data.amount ?? Number(selectedPlan.price),
        currency: data.currency || selectedPlan.currency,
      });
      setPhase("waiting");
      return;
    }
    setMessage(data?.error || "Could not start the payment. Try again.");
  };

  if (phase === "waiting") {
    const shownAmount = waiting?.amount != null ? formatMoney(waiting.amount, waiting.currency) : null;
    return (
      <PaywallFrame step={2}>
        <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={tween("base")} className="space-y-6">
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-primary-muted text-primary">
            <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full border border-primary/50 motion-reduce:hidden" />
            <Smartphone aria-hidden="true" className="h-6 w-6" />
          </div>
          <div role="status">
            <p className="type-overline text-primary">Step 2 of 2</p>
            <h2 className="type-h2 mt-2">Approve the prompt on your phone</h2>
            <p className="type-body-small mt-2 text-muted-foreground">
              A mobile-money prompt is on its way. Enter your PIN to finish. This page updates on its own.
            </p>
          </div>
          <dl className="divide-y divide-border rounded-lg bg-background px-4 text-sm">
            {[
              ["Plan", planLabel(waiting?.duration || duration)],
              ["Amount", shownAmount || "—"],
              ["Phone", waiting?.phone || phone],
            ].map(([term, value]) => (
              <div key={term} className="flex items-center justify-between gap-4 py-3.5">
                <dt className="text-muted-foreground">{term}</dt>
                <dd className="font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </motion.div>
      </PaywallFrame>
    );
  }

  return (
    <PaywallFrame step={1}>
      <div className="space-y-6">
        <div>
          <p className="type-overline text-primary">Step 1 of 2</p>
          <h2 className="type-h2 mt-2">Choose your pass</h2>
          <p className="type-body-small mt-2 text-muted-foreground">
            Pick how long you want access, then confirm the phone that will receive the mobile-money prompt.
          </p>
        </div>

        {!plansLoaded ? (
          <div role="status" aria-label="Loading passes" className="grid gap-3 sm:grid-cols-3">
            {SIGNAL_DURATIONS.map((option) => (
              <Skeleton key={option.id} className="h-28 rounded-lg bg-surface-raised" />
            ))}
          </div>
        ) : sellablePlans.length === 0 ? (
          <EmptyState
            compact
            title="No passes available"
            description="No signal plans are available for payment right now."
          />
        ) : (
          <div role="radiogroup" aria-label="Pass length" className="grid gap-3 sm:grid-cols-3">
            {SIGNAL_DURATIONS.map((option) => {
              const plan = plans.find((item) => item.pricing_type === option.id);
              const issue = sellablePlanIssue(plan);
              const active = duration === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={!!issue}
                  onClick={() => setDuration(option.id)}
                  className={cn(
                    "relative rounded-lg border border-border p-4 text-left transition-colors",
                    issue ? "cursor-not-allowed opacity-50" : "hover:border-border-strong",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="paywall-plan"
                      transition={spring("snappy")}
                      className="absolute -inset-px rounded-lg border border-primary bg-primary-muted"
                    />
                  )}
                  <span className="relative flex items-center justify-between gap-2">
                    <span className="type-label">{option.label}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-full border",
                        active ? "border-primary bg-primary text-primary-foreground" : "border-border-strong",
                      )}
                    >
                      {active && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                  </span>
                  <span className="relative mt-3 block text-lg font-bold tabular-nums">
                    {plan ? formatMoney(Number(plan.price), plan.currency) : "Not set up"}
                  </span>
                  <span className="type-caption relative mt-1 block text-muted-foreground">
                    {issue || `${option.days} day${option.days === 1 ? "" : "s"} of access`}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="signal-pay-phone" className="type-label">Phone number for the prompt</Label>
          <Input
            id="signal-pay-phone"
            value={phone}
            onChange={(event) => onPhoneChange(event.target.value)}
            placeholder="0712345678"
            inputMode="tel"
            autoComplete="tel"
            aria-describedby="signal-pay-phone-hint"
            className="h-11 tabular-nums"
          />
          <p id="signal-pay-phone-hint" className="type-caption text-muted-foreground">
            The provider is selected automatically when the number matches one.
          </p>
        </div>

        <div className="space-y-2">
          <p id="signal-pay-provider" className="type-label">Mobile money provider</p>
          <div role="radiogroup" aria-labelledby="signal-pay-provider" className="grid grid-cols-2 gap-2">
            {SIGNAL_PROVIDERS.map((option) => (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={provider === option.id}
                onClick={() => setProvider(option.id)}
                className={cn(
                  "rounded-md border px-3 py-2.5 text-left text-sm transition-colors",
                  provider === option.id
                    ? "border-primary bg-primary-muted text-foreground"
                    : "border-border text-foreground-secondary hover:border-border-strong",
                )}
              >
                <span className="block">{option.label}</span>
                <span className="type-caption mt-0.5 block tabular-nums text-muted-foreground">
                  {option.prefixes.map((prefix) => `0${prefix}`).join(", ")}
                </span>
              </button>
            ))}
          </div>
        </div>

        {message && (
          <p role="alert" className="type-body-small flex items-start gap-2 rounded-md bg-loss-muted p-3 text-loss">
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            {message}
          </p>
        )}

        <Button
          type="button"
          size="lg"
          onClick={confirm}
          disabled={submitting || !!selectedIssue || sellablePlans.length === 0}
          className="h-12 w-full overflow-hidden px-4 text-base font-bold tabular-nums hover:bg-primary-hover"
        >
          {submitting ? (
            <>
              <Loader2 aria-hidden="true" className="animate-spin" />
              Sending prompt…
            </>
          ) : selectedPlan && !selectedIssue ? (
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={selectedPlan.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={tween("instant")}
              >
                {`Send prompt · ${formatMoney(Number(selectedPlan.price), selectedPlan.currency)}`}
              </motion.span>
            </AnimatePresence>
          ) : (
            "Send prompt"
          )}
        </Button>
      </div>
    </PaywallFrame>
  );
};

const included = [
  "Entry, stop loss and take-profit levels for each signal",
  "The reasoning behind each trade idea",
  "Every signal published while your pass is active",
];

const PaywallFrame = ({ step, children }: { step: 1 | 2; children: React.ReactNode }) => (
  <div className="grid overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
    <aside className="relative isolate flex flex-col overflow-hidden border-b border-border bg-surface-raised p-6 sm:p-8 lg:border-b-0 lg:border-r">
      <ShieldContour
        className="absolute inset-x-0 bottom-0 -z-10 hidden h-1/2 [mask-image:linear-gradient(to_top,black_40%,transparent)] lg:block"
        centerX={0.5}
        centerY={1.05}
        innerSize={140}
        spacing={48}
        strokeWidth={1.2}
        opacityRange={[0.6, 0.08]}
        reveal
      />
      <p className="type-overline text-primary">Signal pass</p>
      <p className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">Find trade ideas worth evaluating.</p>
      <ul className="mt-6 space-y-3">
        {included.map((item) => (
          <li key={item} className="type-body-small flex gap-3 text-foreground-secondary">
            <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            {item}
          </li>
        ))}
      </ul>
    </aside>
    <div className="p-6 sm:p-8">
      <div aria-hidden="true" className="mb-6 grid grid-cols-2 gap-2">
        <span className="h-1 rounded-full bg-primary" />
        <span className={cn("h-1 rounded-full transition-colors", step === 2 ? "bg-primary" : "bg-muted")} />
      </div>
      {children}
    </div>
  </div>
);

export default SignalPaywall;
