import type { ComponentType, ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { QueryClientProvider } from "@tanstack/react-query";
import RequireAuth from "@/components/auth/RequireAuth";
import RequireAdmin from "@/components/auth/RequireAdmin";
import supabase from "@/integrations/supabase/client";
import { queryClient } from "@/lib/query-client";
import { prefetchData } from "@/lib/prefetch-data";
import { findRoute, loadRoute, setDataPrefetch } from "@/lib/routes";
import type { RouteKind } from "@/route-table";

/* Everything dashboard pages share. Public and sign-in pages never load it. */

export const Providers = ({ children }: { children: ReactNode }) => (
  <MotionConfig reducedMotion="user">
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  </MotionConfig>
);

let owner: string | undefined;
supabase.auth.onAuthStateChange((_event, session) => {
  const userId = session?.user.id;
  // Cached data belongs to one account.
  if (owner && owner !== userId) queryClient.clear();
  owner = userId;
});

const warmAdmin = async (pathname: string) => (await loadRoute(findRoute(pathname).entry)).prefetch?.();

setDataPrefetch((pathname) => {
  prefetchData(pathname, warmAdmin).catch(() => {});
});

const guards: Partial<Record<RouteKind, ComponentType<{ children: ReactNode }>>> = {
  member: RequireAuth,
  admin: RequireAdmin,
};

const AppFrame = ({ kind, children }: { kind: RouteKind; children: ReactNode }) => {
  const Guard = guards[kind];
  return <Providers>{Guard ? <Guard>{children}</Guard> : children}</Providers>;
};

export default AppFrame;
