-- Backstops for paid signal access. No existing rows are changed.

-- Whether the caller may see signals. Takes no argument, so it cannot be
-- used to look up someone else's access.
CREATE OR REPLACE FUNCTION public.viewer_has_signal_access()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    COALESCE(public.has_paid_signal_access(auth.uid()), false)
    OR COALESCE(public.is_admin(auth.uid()), false)
  );
$$;

CREATE OR REPLACE FUNCTION public.viewer_is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND COALESCE(public.is_admin(auth.uid()), false);
$$;

REVOKE ALL ON FUNCTION public.viewer_has_signal_access() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.viewer_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.viewer_has_signal_access() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.viewer_is_admin() TO anon, authenticated, service_role;

-- Restrictive policies apply on top of every existing policy, so a stray
-- permissive policy cannot reopen access.
ALTER TABLE public.signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.signal_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.signal_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Require paid signal access" ON public.signals;
CREATE POLICY "Require paid signal access" ON public.signals
  AS RESTRICTIVE FOR SELECT TO anon, authenticated
  USING ((SELECT public.viewer_has_signal_access()));

DROP POLICY IF EXISTS "Require paid signal access" ON public.signal_updates;
CREATE POLICY "Require paid signal access" ON public.signal_updates
  AS RESTRICTIVE FOR SELECT TO anon, authenticated
  USING ((SELECT public.viewer_has_signal_access()));

-- Only admins and the service role may grant access or roles.
DO $$
DECLARE
  tbl TEXT;
  invoker_fn TEXT;
BEGIN
  SELECT string_agg(DISTINCT p.proname, ', ') INTO invoker_fn
  FROM pg_trigger t
  JOIN pg_proc p ON p.oid = t.tgfoid
  WHERE NOT t.tgisinternal
    AND t.tgenabled <> 'D'
    AND NOT p.prosecdef
    AND p.prosrc ~* '(insert\s+into|update|delete\s+from)\s+(public\.)?(signals|signal_updates|signal_subscriptions|signal_payments|user_roles)\M';
  IF invoker_fn IS NOT NULL THEN
    RAISE EXCEPTION 'Trigger functions write access tables without SECURITY DEFINER: %', invoker_fn;
  END IF;

  FOREACH tbl IN ARRAY ARRAY['signals', 'signal_updates', 'signal_subscriptions', 'signal_payments', 'user_roles'] LOOP
    IF to_regclass('public.' || tbl) IS NULL THEN
      CONTINUE;
    END IF;
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Require admin to insert" ON public.%I', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Require admin to update" ON public.%I', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Require admin to delete" ON public.%I', tbl);
    EXECUTE format('CREATE POLICY "Require admin to insert" ON public.%I AS RESTRICTIVE FOR INSERT TO anon, authenticated WITH CHECK ((SELECT public.viewer_is_admin()))', tbl);
    EXECUTE format('CREATE POLICY "Require admin to update" ON public.%I AS RESTRICTIVE FOR UPDATE TO anon, authenticated USING ((SELECT public.viewer_is_admin())) WITH CHECK ((SELECT public.viewer_is_admin()))', tbl);
    EXECUTE format('CREATE POLICY "Require admin to delete" ON public.%I AS RESTRICTIVE FOR DELETE TO anon, authenticated USING ((SELECT public.viewer_is_admin()))', tbl);
  END LOOP;
END;
$$;

NOTIFY pgrst, 'reload schema';
