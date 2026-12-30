import { useQuery } from "@tanstack/react-query";
import supabase from "@/integrations/supabase/client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { fetchSignalAccessDetails } from "@shared/utils/signal-payment";
import { pickDailyTip, type TradingTipRow } from "@shared/utils/trading-tips";
import type { Signal } from "@shared/types/signal";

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

export function useSignalAccess() {
  const { session } = useSupabaseSession();
  return useQuery({
    queryKey: ["signal-access-details", session?.user?.id],
    enabled: !!session?.user?.id,
    queryFn: () => fetchSignalAccessDetails(supabase, session!.user.id),
  });
}

export function useSignals(isPaidMember: boolean) {
  const { session } = useSupabaseSession();
  return useQuery<Signal[]>({
    queryKey: ["signals", session?.user?.id, isPaidMember],
    enabled: !!isPaidMember,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("signals")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
  });
}

export function useEvents() {
  return useQuery<MemberEvent[]>({
    queryKey: ["events"],
    queryFn: async () => {
      const { data: eventsData, error: eventsError } = await supabase
        .from("events")
        .select("*")
        .eq("status", "published")
        .order("start_date", { ascending: true, nullsFirst: false });

      if (eventsError) throw eventsError;

      // Get registration counts for each event
      const eventsWithCounts = await Promise.all(
        (eventsData || []).map(async (event) => {
          const { count } = await supabase
            .from("event_registrations")
            .select("*", { count: "exact", head: true })
            .eq("event_id", event.id)
            .in("registration_status", ["pending", "confirmed"]);

          return {
            ...event,
            registration_count: count || 0,
          };
        })
      );

      return eventsWithCounts;
    },
  });
}

/** Same ordering as the mobile analysis list, limited to preview fields. */
export function useLatestAnalyses(limit = 6) {
  return useQuery<AnalysisPreview[]>({
    queryKey: ["latest-analyses", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("trade_analyses")
        .select("id, trading_pair, analysis_date, title, summary, risk_level, price")
        .order("analysis_date", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data || [];
    },
  });
}

export function useDailyTip() {
  return useQuery<TradingTipRow | null>({
    queryKey: ["daily-tip"],
    staleTime: 60 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("trading_tips")
        .select("id, title, body, content_kind, sort_order, active")
        .eq("active", true)
        .order("sort_order", { ascending: true })
        .order("id", { ascending: true });
      if (error) throw error;
      return pickDailyTip((data || []) as TradingTipRow[]);
    },
  });
}
