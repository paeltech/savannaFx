"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import supabase from "@/integrations/supabase/client";

/** One shared role lookup per user, reused across pages. */
export const adminQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["is-admin", userId],
    staleTime: 5 * 60 * 1000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle();
      if (error) {
        console.error("Error checking admin status:", error);
        console.error("User ID:", userId);
        // Thrown so a failed lookup is not remembered.
        throw error;
      }
      return data?.role === "admin";
    },
  });

export const useAdmin = () => {
  const { session, loading: sessionLoading } = useSupabaseSession();
  const userId = session?.user?.id;
  const { data, isPending } = useQuery({ ...adminQuery(userId), enabled: !!userId });

  return { isAdmin: data ?? false, loading: sessionLoading || (!!userId && isPending) };
};
