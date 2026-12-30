import { useEffect, useRef } from "react";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { clearDestination, pendingDestination, restoreDestination } from "@/components/landing/learning-path";

/**
 * Restores the destination chosen before auth and keeps a copy, because the
 * session provider consumes the stored value on SIGNED_IN before the form does.
 */
export function usePendingDestination() {
  const { session, loading } = useSupabaseSession();
  const destination = useRef<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (session) {
      clearDestination();
      return;
    }
    restoreDestination();
    destination.current = pendingDestination();
  }, [session, loading]);

  return destination;
}
