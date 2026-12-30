import React from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { directionLabel } from "@shared/utils/signal-setup";
import { queryClient } from "@/lib/query-client";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  ExternalLink,
  Inbox,
  LineChart,
  PauseCircle,
  Plus,
  Receipt,
  Signal as SignalIcon,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { AnimatedBar, AnimatedNumber, Reveal } from "@/components/dashboard/motion";
import { ArrowLink, DirectionTag, ListSkeleton, LoadError, Panel, RiskTag, Tag } from "@/components/dashboard/ui";
import { RecentActivityPanel } from "@/components/admin/activity";
import { Initials, QuietNote, StatusTag } from "@/components/admin/ui";
import ShieldContour from "@/components/brand/ShieldContour";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import supabase from "@/integrations/supabase/client";
import { MEMBER_APP_HREF } from "@/lib/member-view";
import { cn } from "@/lib/utils";
import { latestAnalysesQuery, useLatestAnalyses } from "@/hooks/use-member-data";
import { adminLinks, formatAmount, humanize, planName, statusMeta } from "@/utils/admin";
import { analysisTitle, formatDate, formatPair, pluralize } from "@/utils/dashboard";

const PLANS_HREF = "/admin/signals?tab=subscriptions";
const PAYMENTS_HREF = `${PLANS_HREF}&section=payments`;
const NEW_SIGNAL_HREF = "/admin/signals?new=1";
const NEW_ANALYSIS_HREF = "/admin/trade-analyses?new=1";

const greeting = (hour: number) => (hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");

const rowClass =
  "flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-raised focus-visible:outline-offset-[-2px]";

const plans = [
  { key: "daily", className: "bg-primary" },
  { key: "weekly", className: "bg-primary/60" },
  { key: "monthly", className: "bg-foreground-secondary" },
] as const;

interface PaymentRow {
  id: string;
  phone_number: string;
  subscription_type: string;
  amount: number;
  currency: string;
  status: string;
  failure_reason: string | null;
  created_at: string;
}

interface SubscriptionRow {
  status: string;
  payment_status: string;
  amount_paid: number | string;
  end_date: string | null;
  subscription_type: string;
}

interface EnquiryRow {
  id: string;
  name: string;
  subject: string;
  status: string;
  created_at: string;
}

interface SignalRow {
  id: string;
  trading_pair: string;
  signal_type: string;
  order_type?: string | null;
  status: string;
  created_at: string;
}

interface Overview {
  monthRevenue: number;
  activeMembers: number;
  planCounts: { daily: number; weekly: number; monthly: number };
  pendingPayments: number;
  failedPayments: number;
  openEnquiries: number;
  payments: PaymentRow[];
  enquiries: EnquiryRow[];
  signals: SignalRow[];
  paymentsError: string | null;
}

function isCurrentAccess(row: SubscriptionRow) {
  if (row.status !== "active" || row.payment_status !== "completed") return false;
  if (!(Number(row.amount_paid) > 0) || !row.end_date) return false;
  return new Date(row.end_date).getTime() > Date.now();
}

const RevenuePanel = ({ data, month }: { data?: Overview; month: string }) => {
  const lastPaid = data?.payments.find((payment) => payment.status === "completed");

  return (
    <section aria-label="Revenue and access" className="grid h-full overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[1.15fr_1fr]">
      <div className="relative isolate flex min-h-[180px] md:min-h-[220px] flex-col justify-between gap-6 overflow-hidden bg-surface-raised p-6">
        <ShieldContour
          className="absolute inset-0 -z-10"
          centerX={1}
          centerY={0.15}
          innerSize={120}
          spacing={44}
          strokeWidth={1.2}
          opacityRange={[0.55, 0.08]}
          reveal
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-surface-raised via-surface-raised/80 to-transparent" />
        <p className="type-overline text-primary">Collected in {month}</p>
        {!data ? (
          <Skeleton className="h-20 w-48" />
        ) : (
          <div>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <AnimatedNumber
                value={data.monthRevenue}
                className={cn("text-4xl font-extrabold leading-none tracking-tight sm:text-5xl", !data.monthRevenue && "text-foreground-secondary")}
              />
              <span className="text-foreground-secondary">TZS</span>
            </p>
            <p className="type-body-small mt-3 max-w-xs text-foreground-secondary">
              {data.monthRevenue
                ? "From completed signal payments this month."
                : lastPaid
                  ? `No completed payments yet this month. The most recent was on ${formatDate(lastPaid.created_at)}.`
                  : "No completed signal payments yet this month."}
            </p>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-col p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="type-h4">Members with access</h2>
          <ArrowLink to={PLANS_HREF}>Manage</ArrowLink>
        </div>
        {!data ? (
          <Skeleton className="mt-5 h-28 w-full bg-surface-raised" />
        ) : (
          <div className="mt-auto pt-5">
            {data.activeMembers ? (
              <p className="flex items-baseline gap-2">
                <AnimatedNumber value={data.activeMembers} className="type-numeric-large" />
                <span className="type-body-small text-muted-foreground">paid and in date</span>
              </p>
            ) : (
              <div>
                <p className="flex items-baseline gap-2">
                  <span className="type-numeric-large text-foreground-subtle">0</span>
                  <span className="type-label text-foreground-secondary">No active passes</span>
                </p>
                <p className="type-body-small mt-1 text-muted-foreground">Members appear here once they pay for a pass.</p>
              </div>
            )}
            <AnimatedBar
              className="mt-4"
              segments={plans.map(({ key, className }) => ({
                key,
                className,
                value: data.activeMembers ? (data.planCounts[key] / data.activeMembers) * 100 : 0,
              }))}
            />
            <dl className="mt-4 grid grid-cols-3 gap-3">
              {plans.map(({ key, className }) => (
                <div key={key}>
                  <dt className="type-caption flex items-center gap-1.5 text-muted-foreground">
                    <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", data.activeMembers ? className : "bg-border-strong")} />
                    {planName(key)}
                  </dt>
                  <dd className={cn("mt-0.5 text-lg font-bold tabular-nums", !data.planCounts[key] && "text-foreground-subtle")}>
                    {data.planCounts[key]}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
};

const AttentionPanel = ({ data }: { data?: Overview }) => {
  const waiting = data ? data.openEnquiries + data.pendingPayments : 0;
  const items = data
    ? [
        { label: "Enquiries to answer", detail: "Pending or in progress", value: data.openEnquiries, to: "/admin/enquiries" },
        {
          label: "Payments waiting",
          detail: `PIN not entered · ${data.failedPayments} failed`,
          value: data.pendingPayments,
          to: PAYMENTS_HREF,
        },
      ]
    : [];

  return (
    <section aria-label="Needs attention" className="theme-copper relative isolate flex h-full flex-col overflow-hidden rounded-xl p-6">
      <ShieldContour
        className="absolute inset-0 -z-10"
        background="copper"
        centerX={1.05}
        centerY={0}
        innerSize={110}
        spacing={40}
        rings={6}
        strokeWidth={1.2}
        opacityRange={[0.35, 0.1]}
      />
      <p className="type-overline">Needs attention</p>
      {!data ? (
        <div className="mt-5 space-y-3" aria-hidden="true">
          <div className="h-6 w-3/4 rounded bg-muted" />
          <div className="h-4 w-full rounded bg-muted" />
        </div>
      ) : (
        <>
            <h2 className="type-h2 mt-3">{waiting ? `${pluralize(waiting, "item")} waiting.` : "All caught up."}</h2>
            <ul className="-mx-2 mt-auto pt-4">
              {items.map((item) => (
                <li key={item.label}>
                  <Link to={item.to} className="flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-foreground/10">
                    <span className="w-9 text-2xl font-extrabold tabular-nums">{item.value}</span>
                    <span className="min-w-0 flex-1">
                      <span className="type-label block">{item.label}</span>
                      <span className="type-caption block text-foreground-secondary">{item.detail}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
      )}
    </section>
  );
};

const outcomes = [
  { key: "completed", label: "completed", className: "bg-gain" },
  { key: "pending", label: "waiting", className: "bg-warning" },
  { key: "failed", label: "failed", className: "bg-loss" },
  { key: "other", label: "other", className: "bg-foreground-subtle" },
];

const PaymentOutcomes = ({ payments }: { payments: PaymentRow[] }) => {
  const known = outcomes.map((outcome) => outcome.key);
  const counts = outcomes
    .map((outcome) => ({
      ...outcome,
      count: payments.filter((payment) => (known.includes(payment.status) ? payment.status : "other") === outcome.key).length,
    }))
    .filter((outcome) => outcome.count > 0);
  return (
    <div className="mt-auto border-t border-border px-5 py-4">
      <div className="type-caption mb-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
        <span className="mr-auto text-foreground-secondary">{payments.length === 1 ? "Latest attempt" : `Last ${payments.length} attempts`}</span>
        {counts.map((outcome) => (
          <span key={outcome.key} className="flex items-center gap-1.5 tabular-nums">
            <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", outcome.className)} />
            {outcome.count} {outcome.label}
          </span>
        ))}
      </div>
      <AnimatedBar
        className="h-1.5 gap-0.5"
        segments={counts.map((outcome) => ({ key: outcome.key, className: outcome.className, value: (outcome.count / payments.length) * 100 }))}
      />
    </div>
  );
};

const PaymentsPanel = ({ data, onRetry }: { data?: Overview; onRetry: () => void }) => (
  <Panel title="Latest payments" action={<ArrowLink to={PAYMENTS_HREF}>All payments</ArrowLink>} className="overflow-hidden">
    {!data ? (
      <ListSkeleton className="px-5 pb-5" />
    ) : data.paymentsError ? (
      <EmptyState
        compact
        plain
        tone="error"
        className="flex-1"
        title="We couldn't load payments"
        description={data.paymentsError}
        action={<Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>}
      />
    ) : !data.payments.length ? (
      <EmptyState
        compact
        plain
        icon={Receipt}
        className="flex-1 pb-10"
        title="No payments yet"
        description="Mobile-money payments for signal passes will be listed here, including attempts that didn't go through."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to={PLANS_HREF}>Review plans</Link>
          </Button>
        }
      />
    ) : (
      <>
      <ul className="divide-y divide-border border-t border-border">
        {data.payments.map((payment) => (
          <li key={payment.id}>
            <Link to={adminLinks.payment(payment.id)} className={rowClass}>
              <span aria-hidden="true" className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-raised text-muted-foreground sm:flex">
                <Wallet className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="type-label truncate tabular-nums">{payment.phone_number}</p>
                <p className="type-caption mt-0.5 text-muted-foreground">
                  {planName(payment.subscription_type)} pass · {formatDate(payment.created_at, "d MMM yyyy, HH:mm")}
                </p>
                {payment.failure_reason && <p className="type-caption mt-1 break-words text-loss">{payment.failure_reason}</p>}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row-reverse sm:items-center sm:gap-5">
                <p className="type-label tabular-nums sm:w-28 sm:text-right">{formatAmount(payment.amount, payment.currency)}</p>
                <span className="sm:w-24"><StatusTag status={payment.status} /></span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <PaymentOutcomes payments={data.payments} />
      </>
    )}
  </Panel>
);

const EnquiriesPanel = ({ data }: { data?: Overview }) => (
  <Panel title="Open enquiries" action={<ArrowLink to="/admin/enquiries">All</ArrowLink>} className="overflow-hidden">
    {!data ? (
      <ListSkeleton rows={2} className="px-5 pb-5" />
    ) : !data.enquiries.length ? (
      <EmptyState compact plain icon={Inbox} className="pb-8" title="Inbox is clear" description="New enquiries from members and visitors will show up here." />
    ) : (
      <ul className="divide-y divide-border border-t border-border">
        {data.enquiries.map((enquiry) => (
          <li key={enquiry.id}>
            <Link to={adminLinks.enquiry(enquiry.id)} className={rowClass}>
              <Initials name={enquiry.name} />
              <div className="min-w-0 flex-1">
                <p className="type-label truncate">{enquiry.subject}</p>
                <p className="type-caption mt-1 flex items-center gap-1.5 text-muted-foreground">
                  <span aria-hidden="true" className={cn("h-1.5 w-1.5 shrink-0 rounded-full", enquiry.status === "pending" ? "bg-warning" : "bg-info")} />
                  <span className="truncate">
                    <span className="text-foreground-secondary">{statusMeta(enquiry.status).label}</span> · {enquiry.name} · {formatDate(enquiry.created_at, "d MMM")}
                  </span>
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    )}
  </Panel>
);

const SignalsPanel = ({ data }: { data?: Overview }) => {
  const quiet = !!data?.signals.length && !data.signals.some((signal) => signal.status === "active");
  return (
    <Panel title="Recent signals" action={<ArrowLink to="/admin/signals">Manage</ArrowLink>} className="flex-1 overflow-hidden">
      {!data ? (
        <ListSkeleton rows={2} className="px-5 pb-5" />
      ) : !data.signals.length ? (
        <EmptyState
          compact
          plain
          icon={SignalIcon}
          className="flex-1 pb-8"
          title="No signals published"
          description="Signals you publish will be listed here."
          action={
            <Button asChild variant="outline" size="sm">
              <Link to={NEW_SIGNAL_HREF}>Publish a signal</Link>
            </Button>
          }
        />
      ) : (
        <>
          {quiet && (
            <QuietNote icon={PauseCircle} className="mx-5 mb-4 rounded-lg bg-surface-raised px-3 py-2.5">
              None of these signals is live. The latest was published on {formatDate(data.signals[0].created_at)}.
            </QuietNote>
          )}
          <ul className="divide-y divide-border border-t border-border">
            {data.signals.map((signal) => (
              <li key={signal.id}>
                <Link to={adminLinks.signal(signal.id)} className={cn(rowClass, "gap-3 py-3")}>
                  {quiet ? (
                    <>
                      <span className="type-label w-[72px] shrink-0 text-foreground-secondary">{formatPair(signal.trading_pair)}</span>
                      <span className="type-caption min-w-0 flex-1 truncate text-muted-foreground">
                        {directionLabel(signal.signal_type, signal.order_type)} · {humanize(signal.status)}
                      </span>
                      <span className="type-caption shrink-0 tabular-nums text-foreground-subtle">{formatDate(signal.created_at, "d MMM, HH:mm")}</span>
                    </>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1">
                        <p className="type-label">{formatPair(signal.trading_pair)}</p>
                        <p className="type-caption mt-0.5 text-muted-foreground">{formatDate(signal.created_at, "d MMM, HH:mm")}</p>
                      </div>
                      <DirectionTag direction={signal.signal_type} orderType={signal.order_type} />
                      <span className="w-[88px] text-right"><StatusTag status={signal.status} /></span>
                    </>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
};

const AnalysesPanel = () => {
  const { data, isLoading, isError, refetch } = useLatestAnalyses(4);
  return (
    <Panel title="Recent analyses" action={<ArrowLink to="/admin/trade-analyses">Manage</ArrowLink>} className="overflow-hidden">
      {isLoading ? (
        <ListSkeleton rows={2} className="px-5 pb-5" />
      ) : isError ? (
        <LoadError nested what="analyses" onRetry={() => refetch()} />
      ) : !data?.length ? (
        <EmptyState
          compact
          plain
          icon={LineChart}
          className="pb-8"
          title="No analysis published"
          description="Analyses you publish will be listed here."
          action={
            <Button asChild variant="outline" size="sm">
              <Link to={NEW_ANALYSIS_HREF}>Write an analysis</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3 px-5 pb-5 sm:grid-cols-2 xl:grid-cols-4">
          {data.map((analysis) => (
            <li key={analysis.id} className="min-w-0">
              <Link
                to={adminLinks.analysis(analysis.id)}
                className="group flex h-full flex-col gap-3 rounded-lg border border-border bg-background p-4 transition-colors hover:border-border-strong"
              >
                <span className="flex items-center justify-between gap-2">
                  <Tag tone="brand">{formatPair(analysis.trading_pair)}</Tag>
                  <RiskTag level={analysis.risk_level} />
                </span>
                <span className="min-w-0">
                  <span className="type-label line-clamp-2 break-words transition-colors group-hover:text-primary">{analysisTitle(analysis)}</span>
                  {analysis.summary && <span className="type-caption mt-1 line-clamp-2 break-words text-muted-foreground">{analysis.summary}</span>}
                </span>
                <span className="type-caption mt-auto flex items-center justify-between text-foreground-subtle">
                  {formatDate(analysis.analysis_date)}
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};

const shortcuts: { to: string; icon: LucideIcon; label: string; detail: string }[] = [
  { to: NEW_ANALYSIS_HREF, icon: LineChart, label: "Write an analysis", detail: "Publish a market note" },
  { to: PLANS_HREF, icon: Wallet, label: "Review plans", detail: "Prices and member access" },
  { to: "/admin/users", icon: UsersRound, label: "Manage users", detail: "Accounts and roles" },
];

const overviewQuery = queryOptions<Overview>({
  queryKey: ["admin-overview"],
  queryFn: async () => {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [
      paymentsRes,
      subscriptionsRes,
      enquiriesRes,
      signalsRes,
      { data: monthPayments },
      { count: pendingPayments },
      { count: failedPayments },
      { count: openEnquiryCount },
    ] = await Promise.all([
      supabase
        .from("signal_payments")
        .select("id, phone_number, subscription_type, amount, currency, status, failure_reason, created_at")
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("signal_subscriptions")
        .select("status, payment_status, amount_paid, end_date, subscription_type"),
      supabase
        .from("enquiries")
        .select("id, name, subject, status, created_at")
        .in("status", ["pending", "in_progress"])
        .order("created_at", { ascending: false })
        .limit(6),
      // Every column, so order_type comes along wherever that column exists.
      supabase
        .from("signals")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(6),
      supabase
        .from("signal_payments")
        .select("amount, currency, status, created_at")
        .eq("status", "completed")
        .gte("created_at", monthStart.toISOString()),
      supabase
        .from("signal_payments")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("signal_payments")
        .select("id", { count: "exact", head: true })
        .eq("status", "failed"),
      supabase
        .from("enquiries")
        .select("id", { count: "exact", head: true })
        .in("status", ["pending", "in_progress"]),
    ]);

    const payments = (paymentsRes.data ?? []) as PaymentRow[];
    const subscriptions = (subscriptionsRes.data ?? []) as SubscriptionRow[];
    const active = subscriptions.filter(isCurrentAccess);

    const monthRevenue = (monthPayments ?? [])
      .filter((row) => row.currency === "TZS")
      .reduce((sum, row) => sum + Number(row.amount), 0);

    return {
      monthRevenue,
      activeMembers: active.length,
      planCounts: {
        daily: active.filter((row) => row.subscription_type === "daily").length,
        weekly: active.filter((row) => row.subscription_type === "weekly").length,
        monthly: active.filter((row) => row.subscription_type === "monthly").length,
      },
      pendingPayments: pendingPayments ?? 0,
      failedPayments: failedPayments ?? 0,
      openEnquiries: openEnquiryCount ?? 0,
      payments,
      enquiries: (enquiriesRes.data ?? []) as EnquiryRow[],
      signals: (signalsRes.data ?? []) as SignalRow[],
      paymentsError: paymentsRes.error?.message ?? null,
    };
  },
});

export const prefetch = () => {
  queryClient.prefetchQuery(overviewQuery);
  queryClient.prefetchQuery(latestAnalysesQuery(4));
};

const AdminDashboard: React.FC = () => {
  const { session } = useSupabaseSession();
  const firstName = session?.user?.user_metadata?.first_name;
  const now = new Date();

  const { data, refetch } = useQuery({ ...overviewQuery, refetchInterval: 30000 });

  return (
    <DashboardLayout>
      <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="type-overline text-primary">{format(now, "EEEE d MMMM")}</p>
          <h1 className="type-h2 mt-1.5 md:type-h1">
            {greeting(now.getHours())}
            {firstName ? `, ${firstName}` : ""}.
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="border-border bg-card">
            <a href={MEMBER_APP_HREF} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" className="text-primary" />
              Open member app
            </a>
          </Button>
          <Button asChild className="font-bold">
            <Link to={NEW_SIGNAL_HREF}>
              <Plus aria-hidden="true" />
              New signal
            </Link>
          </Button>
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-3">
        <Reveal className="min-w-0 xl:col-span-2">
          <RevenuePanel data={data} month={format(now, "MMMM")} />
        </Reveal>
        <Reveal index={1} className="min-w-0">
          <AttentionPanel data={data} />
        </Reveal>
        <Reveal index={2} className="flex min-w-0 flex-col gap-5 xl:col-span-2">
          <PaymentsPanel data={data} onRetry={() => refetch()} />
          <RecentActivityPanel className="flex-1" />
        </Reveal>
        <Reveal index={3} className="flex min-w-0 flex-col gap-5">
          <EnquiriesPanel data={data} />
          <SignalsPanel data={data} />
          <nav aria-label="Shortcuts" className="grid overflow-hidden rounded-xl border border-border bg-card divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0 xl:grid-cols-1 xl:divide-x-0 xl:divide-y divide-border">
            {shortcuts.map(({ to, icon: Icon, label, detail }) => (
              <Link key={to} to={to} className="group flex items-center gap-3 px-5 py-4 transition-colors hover:bg-surface-raised focus-visible:outline-offset-[-2px]">
                <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="type-label block truncate">{label}</span>
                  <span className="type-caption block truncate text-muted-foreground">{detail}</span>
                </span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            ))}
          </nav>
        </Reveal>
        <Reveal index={4} className="min-w-0 xl:col-span-3">
          <AnalysesPanel />
        </Reveal>
      </div>

      <p className="type-caption mt-6 flex items-center gap-2 text-foreground-subtle">
        <Clock aria-hidden="true" className="h-3.5 w-3.5" />
        Refreshes every 30 seconds.
      </p>
    </DashboardLayout>
  );
};

export default AdminDashboard;
