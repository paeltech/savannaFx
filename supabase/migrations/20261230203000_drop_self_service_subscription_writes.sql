-- Members could insert or update their own signal_subscriptions rows and so
-- grant themselves paid access. These two drops were in
-- 20261003160000_signal_snippe_payments.sql but never reached production.
--
-- Writers that remain: payment edge functions (service_role), admins through
-- their own policy, and the auto-subscribe triggers (SECURITY DEFINER).
-- Members keep read access to their own rows. Existing rows are unchanged.

-- Refuse if dropping the policies would lock admins out or break a trigger
-- that writes subscriptions as the calling user.
DO $$
DECLARE
  invoker_fn TEXT;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'signal_subscriptions'
      AND cmd IN ('ALL', 'UPDATE')
      AND permissive = 'PERMISSIVE'
      AND policyname <> 'Users can update their own subscriptions'
  ) THEN
    RAISE EXCEPTION 'signal_subscriptions has no admin write policy; admins would lose the ability to edit subscriptions';
  END IF;

  SELECT string_agg(DISTINCT p.proname, ', ') INTO invoker_fn
  FROM pg_trigger t
  JOIN pg_proc p ON p.oid = t.tgfoid
  WHERE NOT t.tgisinternal
    AND t.tgenabled <> 'D'
    AND NOT p.prosecdef
    AND p.prosrc ~* '(insert\s+into|update)\s+(public\.)?signal_subscriptions';

  IF invoker_fn IS NOT NULL THEN
    RAISE EXCEPTION 'Trigger functions write signal_subscriptions without SECURITY DEFINER: %', invoker_fn;
  END IF;
END;
$$;

DROP POLICY IF EXISTS "Users can insert their own subscriptions" ON public.signal_subscriptions;
DROP POLICY IF EXISTS "Users can update their own subscriptions" ON public.signal_subscriptions;
