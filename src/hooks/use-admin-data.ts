import { useQuery } from "@tanstack/react-query";
import type { PostgrestError } from "@supabase/supabase-js";
import supabase from "@/integrations/supabase/client";

export interface Person {
  id: string;
  full_name: string | null;
  email?: string | null;
  phone_number: string | null;
}

/** Looks up names for a set of user ids. Missing profiles are simply absent. */
export async function fetchPeople(ids: string[]): Promise<Record<string, Person>> {
  const unique = [...new Set(ids.filter(Boolean))];
  const chunks: string[][] = [];
  // Short batches keep the request URL within limits.
  for (let i = 0; i < unique.length; i += 100) chunks.push(unique.slice(i, i + 100));
  const results = await Promise.all(
    chunks.map((chunk) => supabase.from("user_profiles").select("*").in("id", chunk)),
  );
  const people = results.flatMap(({ data }) => (data ?? []) as Person[]);
  return Object.fromEntries(people.map((person) => [person.id, person]));
}

export function usePerson(id: string | null | undefined) {
  return useQuery({
    queryKey: ["admin-person", id],
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => (await fetchPeople([id]))[id] ?? null,
  });
}

export interface AnalysisPurchase {
  id: string;
  user_id: string;
  payment_status: string;
  amount_paid: number;
  purchased_at: string;
}

export function useAnalysisPurchases(analysisId: string) {
  return useQuery({
    queryKey: ["admin-purchases", "analysis", analysisId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("trade_analysis_purchases")
        .select("id, user_id, payment_status, amount_paid, purchased_at")
        .eq("trade_analysis_id", analysisId)
        .order("purchased_at", { ascending: false });
      if (error) throw error;
      const purchases = (data ?? []) as AnalysisPurchase[];
      return { purchases, people: await fetchPeople(purchases.map((purchase) => purchase.user_id)) };
    },
  });
}

export interface Registration {
  id: string;
  user_id: string;
  registration_status: string;
  payment_status: string | null;
  amount_paid: number | null;
  registered_at: string;
}

export function useEventRegistrations(eventId: string) {
  return useQuery({
    queryKey: ["admin-event-registrations", eventId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("event_registrations")
        .select("id, user_id, registration_status, payment_status, amount_paid, registered_at")
        .eq("event_id", eventId)
        .order("registered_at", { ascending: false });
      if (error) throw error;
      const registrations = (data ?? []) as Registration[];
      return { registrations, people: await fetchPeople(registrations.map((registration) => registration.user_id)) };
    },
  });
}

/**
 * Starts reading a table of profiles before the ids are known, so the lookup
 * overlaps the query that produces them. The returned lookup resolves to at
 * least the rows for `ids`.
 */
export function prefetchProfiles<T extends { id: string }>(columns: string) {
  const all = Promise.resolve(supabase.from("user_profiles").select(columns, { count: "exact" }));
  return async (ids: string[]): Promise<{ data: T[] | null; error: PostgrestError | null }> => {
    const { data, error, count } = await all;
    if (!error && data && count !== null && data.length >= count) return { data: data as unknown as T[], error: null };
    const fallback = await supabase.from("user_profiles").select(columns).in("id", ids);
    return { data: fallback.data as unknown as T[] | null, error: fallback.error };
  };
}
