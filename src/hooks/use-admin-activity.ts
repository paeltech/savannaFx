import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PostgrestError } from "@supabase/supabase-js";
import {
  BarChart3,
  CalendarDays,
  GraduationCap,
  Handshake,
  KeyRound,
  Landmark,
  MessageCircle,
  MessageSquare,
  ShoppingCart,
  UserPlus,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { SIGNAL_PROVIDERS } from "@shared/utils/signal-payment";
import { courses } from "@/components/course/courses";
import type { Tone } from "@/components/dashboard/ui";
import supabase from "@/integrations/supabase/client";
import { adminLinks, formatAmount, formatUsd, humanize, personName, planName } from "@/utils/admin";
import { analysisTitle, formatDate, formatPair } from "@/utils/dashboard";

export const activityTypes = {
  signup: { label: "Signups", icon: UserPlus },
  payment: { label: "Payments", icon: Wallet },
  subscription: { label: "Subscriptions", icon: KeyRound },
  purchase: { label: "Analysis purchases", icon: ShoppingCart },
  enrollment: { label: "Course enrollments", icon: GraduationCap },
  event: { label: "Event registrations", icon: CalendarDays },
  enquiry: { label: "Enquiries", icon: MessageSquare },
  vote: { label: "Sentiment votes", icon: BarChart3 },
  verification: { label: "Broker verifications", icon: Landmark },
  collaboration: { label: "Collaborations", icon: Handshake },
  whatsapp: { label: "WhatsApp groups", icon: MessageCircle },
} satisfies Record<string, { label: string; icon: LucideIcon }>;

export type ActivityType = keyof typeof activityTypes;

export const isActivityType = (value: string | null): value is ActivityType =>
  !!value && Object.prototype.hasOwnProperty.call(activityTypes, value);

export interface ActivityUser {
  id: string;
  full_name?: string | null;
  email?: string | null;
  phone_number?: string | null;
  created_at: string;
}

export interface Activity {
  id: string;
  type: ActivityType;
  at: string;
  userId: string | null;
  /** Who did it. Guests have a name but no account. */
  actor: string;
  /** Reads after the actor's name, e.g. "signed up". */
  action: string;
  detail?: string;
  problem?: string | null;
  amount?: string;
  status?: string | null;
  tag?: { label: string; tone: Tone };
  /** The related record in the admin dashboard. */
  href?: string;
  secondary?: { label: string; href: string };
  /** Shown in a dialog when the record has no admin page. */
  facts?: [string, string | null | undefined][];
  /** Fuller detail for the user timeline, where those facts are shown inline. */
  inlineDetail?: string;
}

export interface ActivityFilters {
  userId?: string | null;
  type?: ActivityType | null;
  /** ISO timestamps. `from` is inclusive, `to` exclusive. */
  from?: string | null;
  to?: string | null;
  limit: number;
}

export interface ActivityFeed {
  items: Activity[];
  hasMore: boolean;
  /** Sources that failed while others loaded. */
  failed: ActivityType[];
  /** Optional sources whose table does not exist. */
  missing: ActivityType[];
}

/** PostgREST returns at most 1000 rows per request. */
export const MAX_ACTIVITY = 1000;

// Rows come from many tables; each source's `map` reads only the columns it selects.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
type Condition = [column: string, operator: "eq" | "gt" | "lte" | "in", value: string | number];
type Draft = Omit<Activity, "id" | "type" | "at" | "userId" | "actor"> & { actor?: string };

interface Source {
  type: ActivityType;
  table: string;
  select: string;
  time: string;
  /** The table may not exist in every environment. */
  optional?: boolean;
  where?: () => Condition[];
  map: (row: Row) => Draft;
}

const join = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(" · ");
const pass = (type: string) => `${planName(type).toLowerCase()} pass`;
const provider = (id: string) => SIGNAL_PROVIDERS.find((candidate) => candidate.id === id)?.label ?? humanize(id);
const method = (value: string | null) =>
  !value ? null : value === "play_store" ? "Google Play" : value.startsWith("snippe_") ? provider(value.slice(7)) : humanize(value);

const paymentVerbs: Record<string, string> = {
  completed: "paid for a",
  pending: "started paying for a",
  failed: "failed to pay for a",
};
const voteTones: Record<string, Tone> = { bullish: "gain", bearish: "loss", neutral: "neutral" };

const subscriptionColumns = "id, user_id, subscription_type, status, payment_status, payment_method, amount_paid, end_date, created_at";
// Zero-amount rows are the old complimentary passes created on signup.
const paidOnly: Condition = ["amount_paid", "gt", 0];

const sources: Source[] = [
  {
    type: "payment",
    table: "signal_payments",
    select: "id, user_id, subscription_type, amount, currency, phone_number, provider, status, failure_reason, created_at",
    time: "created_at",
    map: (row) => ({
      actor: row.phone_number,
      action: `${paymentVerbs[row.status] ?? "attempted to pay for a"} ${pass(row.subscription_type)}`,
      detail: join(row.provider && provider(row.provider), row.phone_number),
      problem: row.failure_reason,
      amount: formatAmount(row.amount, row.currency),
      status: row.status,
      href: adminLinks.payment(row.id),
    }),
  },
  {
    type: "subscription",
    table: "signal_subscriptions",
    select: subscriptionColumns,
    time: "created_at",
    where: () => [paidOnly],
    map: (row) => {
      const lapsed = row.status === "active" && row.end_date && new Date(row.end_date).getTime() <= Date.now();
      return {
        action: row.payment_status === "completed" ? `started a ${pass(row.subscription_type)}` : `requested a ${pass(row.subscription_type)}`,
        detail: join(row.end_date && `Access until ${formatDate(row.end_date)}`, method(row.payment_method)),
        status: lapsed ? "expired" : row.status,
        href: adminLinks.access(row.user_id),
      };
    },
  },
  {
    type: "subscription",
    table: "signal_subscriptions",
    select: subscriptionColumns,
    time: "end_date",
    where: () => [
      paidOnly,
      ["payment_status", "eq", "completed"],
      ["status", "in", "(active,expired)"],
      ["end_date", "lte", new Date().toISOString()],
    ],
    map: (row) => ({
      action: `reached the end of a ${pass(row.subscription_type)}`,
      detail: `Started ${formatDate(row.created_at)}`,
      status: "expired",
      href: adminLinks.access(row.user_id),
    }),
  },
  {
    type: "purchase",
    table: "trade_analysis_purchases",
    select: "id, user_id, trade_analysis_id, payment_status, amount_paid, purchased_at, trade_analysis:trade_analyses(title, trading_pair)",
    time: "purchased_at",
    map: (row) => {
      const analysis = row.trade_analysis;
      const purchase = adminLinks.purchases(row.id);
      return {
        action: `${row.payment_status === "completed" ? "bought" : "ordered"} ${analysis ? `“${analysisTitle(analysis)}”` : "a trade analysis"}`,
        detail: analysis ? `${formatPair(analysis.trading_pair)} analysis` : "Analysis unavailable",
        amount: formatUsd(row.amount_paid ?? 0),
        status: row.payment_status,
        href: analysis ? adminLinks.analysis(row.trade_analysis_id) : purchase,
        secondary: analysis ? { label: "View purchase", href: purchase } : undefined,
      };
    },
  },
  {
    type: "enrollment",
    table: "user_course_enrollments",
    select: "id, user_id, course_id, created_at",
    time: "created_at",
    optional: true,
    map: (row) => {
      const course = courses.find((candidate) => candidate.id === row.course_id);
      const title = course?.title ?? humanize(String(row.course_id ?? "a course").replace(/-/g, " "));
      return {
        action: `enrolled in ${title}`,
        detail: course ? `${course.level} course · ${course.lessonsCount} lessons` : "Course",
        facts: [
          ["Course", title],
          ["Level", course?.level],
          ["Lessons", course && String(course.lessonsCount)],
          ["Course ID", row.course_id],
        ],
      };
    },
  },
  {
    type: "event",
    table: "event_registrations",
    select: "id, user_id, event_id, registration_status, payment_status, amount_paid, registered_at, event:events(title, start_date)",
    time: "registered_at",
    map: (row) => {
      const paid = Number(row.amount_paid) > 0;
      return {
        action: `registered for ${row.event?.title ?? "an event"}`,
        detail: join(
          row.event?.start_date && `Event on ${formatDate(row.event.start_date)}`,
          paid && row.payment_status && row.payment_status !== "completed" && `Payment ${humanize(row.payment_status).toLowerCase()}`,
        ),
        amount: paid ? formatUsd(row.amount_paid) : undefined,
        status: row.registration_status,
        href: adminLinks.event(row.event_id),
      };
    },
  },
  {
    type: "enquiry",
    table: "enquiries",
    select: "id, user_id, name, email, enquiry_type, subject, status, created_at",
    time: "created_at",
    map: (row) => ({
      actor: row.name || row.email,
      action: "sent an enquiry",
      detail: join(row.subject, humanize(row.enquiry_type)),
      status: row.status,
      href: adminLinks.enquiry(row.id),
    }),
  },
  {
    type: "vote",
    table: "sentiment_votes",
    select: "id, user_id, currency_pair, sentiment, created_at, updated_at",
    // Only the latest vote per market is kept, so it belongs at its last change.
    time: "updated_at",
    map: (row) => {
      const changed = new Date(row.updated_at).getTime() - new Date(row.created_at).getTime() > 60_000;
      return {
        action: `${changed ? "changed their vote on" : "voted on"} ${formatPair(row.currency_pair)}`,
        detail: changed ? `First voted ${formatDate(row.created_at)}` : "Market sentiment",
        tag: { label: humanize(row.sentiment), tone: voteTones[row.sentiment] ?? "neutral" },
        href: adminLinks.sentiment(row.currency_pair),
      };
    },
  },
  {
    type: "verification",
    table: "broker_verifications",
    select: "id, user_id, email, broker_account_id, telegram_username, status, created_at",
    time: "created_at",
    optional: true,
    map: (row) => ({
      actor: row.email,
      action: "asked for broker verification",
      detail: join(row.broker_account_id && `Account ${row.broker_account_id}`, row.telegram_username) || "Trade With Savanna",
      inlineDetail: join(row.broker_account_id && `Account ${row.broker_account_id}`, row.telegram_username, row.email) || undefined,
      status: row.status,
      facts: [
        ["Email", row.email],
        ["Broker account", row.broker_account_id],
        ["Telegram", row.telegram_username],
        ["Status", humanize(row.status)],
      ],
    }),
  },
  {
    type: "collaboration",
    table: "collaborations",
    select: "id, user_id, name, email, company, collaboration_type, subject, status, created_at",
    time: "created_at",
    optional: true,
    map: (row) => ({
      actor: row.name || row.email,
      action: `proposed a collaboration${row.company ? ` with ${row.company}` : ""}`,
      detail: join(row.subject, humanize(row.collaboration_type)),
      status: row.status,
      href: adminLinks.collaboration(row.id),
    }),
  },
  {
    type: "whatsapp",
    table: "whatsapp_group_operations",
    select: "id, user_id, operation_type, phone_number, success, error_message, created_at, group:whatsapp_groups(group_name)",
    time: "created_at",
    where: () => [["operation_type", "in", "(add_member,remove_member)"]],
    map: (row) => {
      const group = row.group?.group_name ?? "a WhatsApp group";
      const adding = row.operation_type === "add_member";
      return {
        actor: row.phone_number,
        action: row.success
          ? adding ? `was added to ${group}` : `was removed from ${group}`
          : adding ? `couldn't be added to ${group}` : `couldn't be removed from ${group}`,
        detail: join("WhatsApp group", row.phone_number),
        problem: row.success ? null : row.error_message,
        status: row.success ? null : "failed",
        href: "/admin/signals?tab=groups",
      };
    },
  },
];

const isMissingTable = (error: PostgrestError) => error.code === "PGRST205" || error.code === "42P01";
// Remembered for the session so an absent table is not requested again.
const missingTables = new Set<ActivityType>();

/** Reads every page of a result, up to a safety cap. */
async function readAll(page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: PostgrestError | null }>) {
  const rows: Row[] = [];
  for (let from = 0; from < 20 * MAX_ACTIVITY; from += MAX_ACTIVITY) {
    const { data, error } = await page(from, from + MAX_ACTIVITY - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < MAX_ACTIVITY) break;
  }
  return rows;
}

/** Every account, newest first, with profile names attached. */
async function fetchDirectory(): Promise<ActivityUser[]> {
  const [accounts, profiles] = await Promise.allSettled([
    readAll((from, to) => supabase.rpc("get_all_users_with_roles").range(from, to)),
    readAll((from, to) =>
      supabase.from("user_profiles").select("id, full_name, email, phone_number, created_at").order("created_at", { ascending: false }).range(from, to),
    ),
  ]);
  const profileRows = (profiles.status === "fulfilled" ? profiles.value : []) as ActivityUser[];
  if (accounts.status === "rejected") {
    if (profiles.status === "rejected") throw profiles.reason;
    return profileRows;
  }
  const byId = new Map(profileRows.map((profile) => [profile.id, profile]));
  return accounts.value.map((account) => {
    const profile = byId.get(account.user_id);
    return {
      id: account.user_id,
      full_name: profile?.full_name ?? account.full_name ?? null,
      email: account.email || profile?.email || null,
      phone_number: profile?.phone_number ?? null,
      created_at: account.created_at,
    };
  });
}

const directoryQuery = { queryKey: ["admin-activity-users"], queryFn: fetchDirectory, staleTime: 2 * 60 * 1000 };

export const useActivityUsers = () => useQuery(directoryQuery);

const time = (value: string) => new Date(value).getTime();

async function fetchActivity({ userId, type, from, to, limit }: ActivityFilters, loadUsers: () => Promise<ActivityUser[]>): Promise<ActivityFeed> {
  const wanted = (candidate: ActivityType) => !type || type === candidate;
  const active = sources.filter((source) => wanted(source.type) && !missingTables.has(source.type));

  const [users, ...results] = await Promise.all([
    loadUsers().then(
      (list) => ({ list, error: null }),
      (error: unknown) => ({ list: [] as ActivityUser[], error }),
    ),
    ...active.map(async (source) => {
      let query = supabase.from(source.table).select(source.select);
      for (const [column, operator, value] of source.where?.() ?? []) query = query.filter(column, operator, value);
      if (userId) query = query.eq("user_id", userId);
      if (from) query = query.gte(source.time, from);
      if (to) query = query.lt(source.time, to);
      const { data, error } = await query.order(source.time, { ascending: false }).limit(limit);
      return { source, rows: (data ?? []) as unknown as Row[], error };
    }),
  ]);

  const people = new Map(users.list.map((user) => [user.id, user]));
  const items: Activity[] = [];
  const failed = new Set<ActivityType>();
  let loaded = 0;
  // A source that filled its limit may hold more just below its oldest row.
  let cutoff = -Infinity;
  const markFull = (rows: number, oldest: string | undefined) => {
    if (rows >= limit && oldest) cutoff = Math.max(cutoff, time(oldest));
  };

  if (wanted("signup")) {
    if (users.error) failed.add("signup");
    else {
      loaded++;
      const signups = users.list
        .filter((user) => (!userId || user.id === userId) && (!from || time(user.created_at) >= time(from)) && (!to || time(user.created_at) < time(to)))
        .sort((a, b) => time(b.created_at) - time(a.created_at))
        .slice(0, limit);
      markFull(signups.length, signups[signups.length - 1]?.created_at);
      for (const user of signups) {
        items.push({
          id: `signup:${user.id}`,
          type: "signup",
          at: user.created_at,
          userId: user.id,
          actor: personName(user, user.id),
          action: "created an account",
          detail: user.full_name ? user.email ?? undefined : undefined,
          href: adminLinks.user(user.id),
        });
      }
    }
  }

  for (const { source, rows, error } of results) {
    if (error) {
      if (source.optional && isMissingTable(error)) missingTables.add(source.type);
      else failed.add(source.type);
      continue;
    }
    loaded++;
    markFull(rows.length, rows[rows.length - 1]?.[source.time]);
    for (const row of rows) {
      if (!row[source.time] || Number.isNaN(time(row[source.time]))) continue;
      const { actor, ...draft } = source.map(row);
      const person = row.user_id ? people.get(row.user_id) : undefined;
      items.push({
        ...draft,
        id: `${source.table}:${source.time}:${row.id}`,
        type: source.type,
        at: row[source.time],
        userId: row.user_id ?? null,
        actor: person ? personName(person, person.id) : actor || (row.user_id ? personName(null, row.user_id) : "Guest"),
      });
    }
  }

  if (!loaded && failed.size) throw new Error("Activity could not be loaded");

  const complete = items.filter((item) => time(item.at) >= cutoff).sort((a, b) => time(b.at) - time(a.at));
  return {
    items: complete.slice(0, limit),
    hasMore: complete.length > limit || cutoff > -Infinity,
    failed: [...failed],
    missing: [...missingTables],
  };
}

/** `knownUser` skips the user directory when only that user's activity is wanted. */
export function useActivity(filters: ActivityFilters, { refetchInterval, knownUser }: { refetchInterval?: number; knownUser?: ActivityUser } = {}) {
  const client = useQueryClient();
  return useQuery({
    queryKey: ["admin-activity", filters, !!knownUser],
    queryFn: () => fetchActivity(filters, () => (knownUser ? Promise.resolve([knownUser]) : client.fetchQuery(directoryQuery))),
    placeholderData: keepPreviousData,
    refetchInterval,
    retry: 1,
  });
}
