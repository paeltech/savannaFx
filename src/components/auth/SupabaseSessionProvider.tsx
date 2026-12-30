"use client";

import React from "react";
import type { AuthChangeEvent, Session, SupabaseClient } from "@supabase/supabase-js";
import { useNavigate, useLocation } from "react-router-dom";
import { AUTH_STORAGE_KEY, loadClient, loadedClient, mayHaveSession, onAuthChange, whenClientLoads } from "@/lib/auth-client";

type SessionContextValue = {
  session: Session | null;
  loading: boolean;
};

const SessionContext = React.createContext<SessionContextValue>({
  session: null,
  loading: true,
});

const SupabaseSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = React.useState<Session | null>(null);
  // With nothing stored and no auth link, the visitor is known to be signed out.
  const [loading, setLoading] = React.useState(() => !!loadedClient() || mayHaveSession());
  const navigate = useNavigate();
  const location = useLocation();

  React.useEffect(() => {
    let active = true;
    let stop: (() => void) | undefined;

    const handle = (event: AuthChangeEvent, currentSession: Session | null) => {
      setSession(currentSession || null);
      if (event === "SIGNED_IN") {
        // Check if there's a redirect path stored
        const redirectPath = sessionStorage.getItem("redirectAfterLogin");
        if (redirectPath) {
          sessionStorage.removeItem("redirectAfterLogin");
          navigate(redirectPath, { replace: true });
        } else if (location.pathname === "/") {
          navigate("/dashboard", { replace: true });
        }
      } else if (event === "PASSWORD_RECOVERY") {
        // Handle password recovery - user clicked reset link
        // The ResetPassword page will handle the token from the URL
        if (location.pathname !== "/reset-password") {
          navigate("/reset-password", { replace: true });
        }
      } else if (event === "SIGNED_OUT") {
        // Redirect to landing page when signed out
        navigate("/", { replace: true });
      }
    };

    const connect = (supabase: SupabaseClient) => {
      if (!active || stop) return;
      stop = onAuthChange(handle);
      supabase.auth.getSession().then(({ data }) => {
        setSession(data.session);
        setLoading(false);
        // If already signed in and on landing page, redirect to dashboard
        if (data.session && location.pathname === "/") {
          navigate("/dashboard", { replace: true });
        }
      });
    };

    let cancel = () => {};
    const onStorage = (e: StorageEvent) => {
      if (e.key === AUTH_STORAGE_KEY && e.newValue) loadClient().catch(() => {});
    };
    const ready = loadedClient();
    if (ready) connect(ready);
    else {
      // Signed-out visitors on public pages connect once a page needs the
      // client or another tab signs in.
      cancel = whenClientLoads(connect);
      window.addEventListener("storage", onStorage);
      if (mayHaveSession()) loadClient().catch(() => setLoading(false));
    }

    return () => {
      active = false;
      cancel();
      window.removeEventListener("storage", onStorage);
      stop?.();
    };
  }, [navigate, location.pathname]);

  const value = React.useMemo(() => ({ session, loading }), [session, loading]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export const useSupabaseSession = () => {
  const ctx = React.useContext(SessionContext);
  return ctx;
};

export default SupabaseSessionProvider;
