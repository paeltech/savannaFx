import { queryOptions, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import supabase from "@/integrations/supabase/client";
import { queryClient } from "@/lib/query-client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { fetchSignalAccessDetails } from "@shared/utils/signal-payment";
import { pickDailyTip, type TradingTipRow } from "@shared/utils/trading-tips";
import type { Signal, SignalUpdate } from "@shared/types/signal";
import type { AnalysisContent } from "@/components/dashboard/AnalysisDetail";

export interface MemberEvent {
  id: string;
  title: string;
  organizer: string;
  description: string;
  category: string;
  type: "Physical" | "Virtual" | "Hybrid";
  price_type: "Free" | "Paid";
  price: number;
  location: string | null;
  capacity: number;
  cover_image_url: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  is_featured?: boolean | null;
  registration_count?: number;
}

/** Fields shown before an analysis is purchased. */
export interface AnalysisPreview {
  id: string;
  trading_pair: string;
  analysis_date: string;
  title: string;
  summary: string | null;
  risk_level: "low" | "medium" | "high" | null;
  price: number;
}

export interface AnalysisRecord extends AnalysisPreview, AnalysisContent {
  risk_level: AnalysisPreview["risk_level"];
  created_at: string;
}

/** Postgres rejects ids that are not UUIDs. For a link, that means "not found". */
const isMalformedId = (error: { code?: string }) => error.code === "22P02";

const fetchSignals = async (): Promise<Signal[]> => {
  const { data, error } = await supabase
    .from("signals")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
};

const PAID_HINT = "savannafx.paidUntil";

/** Remembers only when a pass ends, so signals can load alongside the access check next time. */
function expectPaid(userId: string) {
  try {
    const [id, until] = (localStorage.getItem(PAID_HINT) ?? "").split("|");
    return id === userId && Number(until) > Date.now();
  } catch {
    return false;
  }
}

function rememberPaid(userId: string, endDate: string | null) {
  try {
    if (endDate) localStorage.setItem(PAID_HINT, `${userId}|${new Date(endDate).getTime()}`);
    else localStorage.removeItem(PAID_HINT);
  } catch {
    /* The hint is optional. */
  }
}

// Signals requested early. They are used only once access is confirmed.
let earlySignals: { userId: string; at: number; result: Promise<Signal[]> } | null = null;

type SignalAccess = { active: boolean; endDate: string | null };
const NO_ACCESS: SignalAccess = { active: false, endDate: null };
const DAY = 24 * 60 * 60 * 1000;

const isLiveAccess = (access: SignalAccess | undefined) =>
  !!access?.active && !!access.endDate && new Date(access.endDate).getTime() > Date.now();

export const signalAccessQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["signal-access-details", userId],
    queryFn: async () => {
      const before = queryClient.getQueryData<SignalAccess>(["signal-access-details", userId]);
      const cached = queryClient.getQueryState(["signals", userId, true]);
      const wanted = !cached?.data || cached.isInvalidated || Date.now() - cached.dataUpdatedAt > 25000;
      const early = wanted && expectPaid(userId!) ? { userId: userId!, at: Date.now(), result: fetchSignals() } : null;
      early?.result.catch(() => {});
      earlySignals = early;
      const access = await fetchSignalAccessDetails(supabase, userId!);
      rememberPaid(userId!, access.active ? access.endDate : null);
      if (!access.active) {
        earlySignals = null;
        queryClient.removeQueries({ queryKey: ["signals", userId, true] });
        queryClient.removeQueries({ queryKey: ["signal-updates"] });
      }
      // The database shows signal notifications only while access lasts.
      if (before && before.active !== access.active) {
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
        queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] });
      }
      return access;
    },
  });

/** Signal access for the signed-in user. A pass that runs out while a page is open ends at once. */
export function useSignalAccess() {
  const { session } = useSupabaseSession();
  const userId = session?.user?.id;
  const query = useQuery({ ...signalAccessQuery(userId), enabled: !!userId });
  const endDate = query.data?.active ? query.data.endDate : null;

  useEffect(() => {
    if (!endDate) return;
    const left = new Date(endDate).getTime() - Date.now();
    // Longer waits overflow timers. Returning to the page checks again.
    if (left > DAY) return;
    const key = ["signal-access-details", userId];
    const timer = setTimeout(async () => {
      // A renewal may have extended the pass.
      await queryClient.refetchQueries({ queryKey: key, exact: true }, { cancelRefetch: false });
      const now = queryClient.getQueryData<SignalAccess>(key);
      if (now?.active && !isLiveAccess(now)) {
        queryClient.setQueryData(key, NO_ACCESS);
        queryClient.removeQueries({ queryKey: ["signals", userId, true] });
        queryClient.removeQueries({ queryKey: ["signal-updates"] });
      }
    }, Math.max(0, left) + 500);
    return () => clearTimeout(timer);
  }, [endDate, userId]);

  const data = query.data?.active && !isLiveAccess(query.data) ? NO_ACCESS : query.data;
  return { data, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch };
}

export const signalsQuery = (userId: string | undefined, isPaidMember: boolean) =>
  queryOptions<Signal[]>({
    queryKey: ["signals", userId, isPaidMember],
    queryFn: () => {
      const early = earlySignals;
      earlySignals = null;
      return early && early.userId === userId && Date.now() - early.at < 10000 ? early.result : fetchSignals();
    },
  });

export function useSignals(isPaidMember: boolean) {
  const { session } = useSupabaseSession();
  return useQuery({ ...signalsQuery(session?.user?.id, isPaidMember), enabled: !!isPaidMember });
}

/** Selects events with the number of active registrations in the same request. */
export const EVENT_WITH_COUNT = "*, event_registrations(count)";
export const ACTIVE_REGISTRATIONS = ["pending", "confirmed"];

export function withRegistrationCount<T>({ event_registrations, ...event }: { event_registrations?: { count: number }[] }) {
  return { ...event, registration_count: event_registrations?.[0]?.count || 0 } as T;
}

export const eventsQuery = queryOptions<MemberEvent[]>({
  queryKey: ["events"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("events")
      .select(EVENT_WITH_COUNT)
      .in("event_registrations.registration_status", ACTIVE_REGISTRATIONS)
      .eq("status", "published")
      .order("start_date", { ascending: true, nullsFirst: false });

    if (error) throw error;
    return (data || []).map((row) => withRegistrationCount<MemberEvent>(row));
  },
});

export function useEvents() {
  return useQuery(eventsQuery);
}

export function useSignalUpdates(signalId: string | undefined, version?: string) {
  return useQuery<SignalUpdate[]>({
    queryKey: ["signal-updates", signalId, version],
    enabled: !!signalId,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("signal_updates")
        .select("*")
        .eq("signal_id", signalId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });
}

/** Same ordering as the mobile analysis list, limited to preview fields. */
export const latestAnalysesQuery = (limit = 6, pair?: string) =>
  queryOptions<AnalysisPreview[]>({
    queryKey: ["latest-analyses", limit, pair ?? ""],
    queryFn: async () => {
      let query = supabase
        .from("trade_analyses")
        .select("id, trading_pair, analysis_date, title, summary, risk_level, price");
      if (pair) query = query.eq("trading_pair", pair);
      const { data, error } = await query.order("analysis_date", { ascending: false }).limit(limit);
      if (error) throw error;
      return data || [];
    },
  });

export function useLatestAnalyses(limit = 6, pair?: string) {
  return useQuery({
    ...latestAnalysesQuery(limit, pair),
    // Keep the list in place while more of it loads.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[2] === (pair ?? "") ? previous : undefined),
  });
}

export const analysisQuery = (id: string | undefined) =>
  queryOptions<AnalysisRecord | null>({
    queryKey: ["trade-analysis", id],
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.from("trade_analyses").select("*").eq("id", id).maybeSingle();
      if (error && isMalformedId(error)) return null;
      if (error) throw error;
      return data;
    },
  });

export function useAnalysis(id: string | undefined) {
  return useQuery({ ...analysisQuery(id), enabled: !!id });
}

export const tipsQuery = queryOptions<TradingTipRow[]>({
  queryKey: ["trading-tips"],
  staleTime: 60 * 60 * 1000,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("trading_tips")
      .select("id, title, body, content_kind, sort_order, active")
      .eq("active", true)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });
    if (error) throw error;
    return (data || []) as TradingTipRow[];
  },
});

export function useTips() {
  return useQuery(tipsQuery);
}

export function useDailyTip() {
  const { data, isLoading } = useTips();
  return { data: data ? pickDailyTip(data) : null, isLoading };
}

export interface MemberEventDetail {
  id: string;
  title: string;
  organizer: string;
  description: string;
  category: string;
  type: "Physical" | "Virtual" | "Hybrid";
  price_type: "Free" | "Paid";
  price: number;
  location: string | null;
  capacity: number;
  cover_image_url: string | null;
  start_date: string | null;
  end_date: string | null;
  registration_start_date: string | null;
  registration_end_date: string | null;
  status: string;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  registration_count?: number;
  user_registration?: {
    id: string;
    registration_status: string;
    payment_status: string | null;
  } | null;
}

export const eventQuery = (eventId: string | undefined, userId: string | undefined) =>
  queryOptions<MemberEventDetail | null>({
    queryKey: ["event", eventId],
    retry: 1,
    queryFn: async () => {
      if (!eventId) throw new Error("Event ID is required");

      const [{ data, error }, registration] = await Promise.all([
        supabase
          .from("events")
          .select(EVENT_WITH_COUNT)
          .in("event_registrations.registration_status", ACTIVE_REGISTRATIONS)
          .eq("id", eventId)
          .eq("status", "published")
          .maybeSingle(),
        userId
          ? supabase
              .from("event_registrations")
              .select("id, registration_status, payment_status")
              .eq("event_id", eventId)
              .eq("user_id", userId)
              .maybeSingle()
          : null,
      ]);

      if (error && isMalformedId(error)) return null;
      if (error) throw error;
      if (!data) return null;

      return { ...withRegistrationCount<MemberEventDetail>(data), user_registration: registration?.data ?? null };
    },
  });

/** Completed analysis purchases with their full records. */
export const purchasesQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["my-analysis-purchases", userId],
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("trade_analysis_purchases")
        .select(`
          *,
          trade_analysis:trade_analyses(*)
        `)
        .eq("user_id", userId)
        .eq("payment_status", "completed")
        .order("purchased_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

export interface SentimentVoteRow {
  currency_pair: string;
  sentiment: string;
  user_id: string;
}

export const sentimentVotesQuery = queryOptions<SentimentVoteRow[]>({
  queryKey: ["sentiment-votes"],
  retry: false,
  staleTime: 5000,
  queryFn: async () => {
    const { data, error } = await supabase.from("sentiment_votes").select("currency_pair, sentiment, user_id");
    if (error) throw error;
    return data || [];
  },
});
