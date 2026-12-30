-- Retires the WhatsApp integration and the service role key it kept in the
-- database. Its triggers and cron jobs are removed. Tables, columns and rows
-- are kept; only the stored key is cleared.

-- 1. Triggers that broadcast signals or manage WhatsApp group membership.
DO $$
DECLARE
  t RECORD;
BEGIN
  FOR t IN
    SELECT tg.tgrelid::regclass AS tbl, tg.tgname
    FROM pg_trigger tg
    JOIN pg_proc p ON p.oid = tg.tgfoid
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE NOT tg.tgisinternal
      AND n.nspname = 'public'
      AND (
        p.proname IN ('trigger_signal_broadcast', 'add_user_to_whatsapp_group', 'remove_user_from_whatsapp_group')
        OR p.prosrc ~* '(send-whatsapp-notification|manage-whatsapp-groups|refresh-whatsapp-groups)'
      )
  LOOP
    EXECUTE format('DROP TRIGGER %I ON %s', t.tgname, t.tbl);
    RAISE NOTICE 'Removed trigger % on %', t.tgname, t.tbl;
  END LOOP;
END;
$$;

-- 2. Cron jobs, such as refresh-whatsapp-groups-monthly.
DO $$
DECLARE
  j RECORD;
BEGIN
  IF to_regclass('cron.job') IS NULL THEN
    RETURN;
  END IF;

  FOR j IN EXECUTE $q$
    SELECT jobid, jobname FROM cron.job
    WHERE command ~* 'whatsapp|wasender' OR COALESCE(jobname, '') ~* 'whatsapp|wasender'
  $q$
  LOOP
    EXECUTE format('SELECT cron.unschedule(%s::bigint)', j.jobid);
    RAISE NOTICE 'Removed cron job % (%)', j.jobname, j.jobid;
  END LOOP;
END;
$$;

-- 3. Leftover functions can no longer be called through the API.
DO $$
DECLARE
  f regprocedure;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'trigger_signal_broadcast', 'add_user_to_whatsapp_group', 'remove_user_from_whatsapp_group',
        'call_refresh_whatsapp_groups', 'increment_group_member_count'
      )
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
  END LOOP;
END;
$$;

-- 4. notification_logs holds past WhatsApp messages. Its write policies were
-- meant for the service role but let anyone write. The service role bypasses
-- row security, so it needs no policy.
DO $$
BEGIN
  IF to_regclass('public.notification_logs') IS NOT NULL THEN
    ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Service role can insert notification logs" ON public.notification_logs;
    DROP POLICY IF EXISTS "Service role can update notification logs" ON public.notification_logs;
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.notification_logs FROM anon, authenticated;
  END IF;
END;
$$;

-- 5. The push trigger and the daily tip job take their key from
-- push_edge_config alone. They used to fall back to the service role key.
CREATE TABLE IF NOT EXISTS public.push_edge_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.get_push_edge_bearer_key()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  bearer TEXT;
BEGIN
  SELECT value INTO bearer FROM public.push_edge_config WHERE key = 'bearer_key' LIMIT 1;
  RETURN COALESCE(bearer, '');
END;
$$;

COMMENT ON FUNCTION public.get_push_edge_bearer_key() IS
  'Returns the Bearer token for push Edge Functions. Set push_edge_config.bearer_key.';
COMMENT ON TABLE public.push_edge_config IS
  'Bearer token for invoking push Edge Functions. Readable only by SECURITY DEFINER functions and the service role.';

-- 6. Stored credentials. get_app_setting() is SECURITY DEFINER and returned
-- the service role key to anyone who called it, and push_edge_config had no
-- row security. No client reads either.
DO $$
DECLARE
  f regprocedure;
  tbl TEXT;
  caller TEXT;
  s RECORD;
BEGIN
  -- Push must keep working: every function that reads these settings has to
  -- run as an owner that still has access.
  SELECT string_agg(p.proname, ', ') INTO caller
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  JOIN pg_roles r ON r.oid = p.proowner
  WHERE n.nspname = 'public'
    AND p.prosrc ~* 'get_push_edge_bearer_key|get_app_setting|push_edge_config|app_settings'
    AND p.proname NOT IN (
      'get_push_edge_bearer_key', 'get_app_setting', 'trigger_signal_broadcast',
      'add_user_to_whatsapp_group', 'remove_user_from_whatsapp_group', 'call_refresh_whatsapp_groups'
    )
    AND (NOT p.prosecdef OR r.rolname IN ('anon', 'authenticated'));
  IF caller IS NOT NULL THEN
    RAISE EXCEPTION 'These functions read stored credentials as the calling user: %', caller;
  END IF;

  FOR f IN
    SELECT p.oid::regprocedure
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('get_app_setting', 'get_push_edge_bearer_key', 'trigger_distribute_daily_tip_http')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f);
  END LOOP;

  FOREACH tbl IN ARRAY ARRAY['push_edge_config', 'app_settings'] LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', tbl);
    END IF;
  END LOOP;

  -- 7. Clear the stored service role key. The row stays, emptied.
  IF to_regclass('public.app_settings') IS NOT NULL THEN
    UPDATE public.app_settings SET value = '' WHERE key = 'service_role_key' AND value <> '';
  END IF;

  -- The same key may have been set with ALTER DATABASE or ALTER ROLE.
  FOR s IN
    SELECT d.datname, r.rolname
    FROM pg_db_role_setting c
    LEFT JOIN pg_database d ON d.oid = c.setdatabase
    LEFT JOIN pg_roles r ON r.oid = c.setrole
    WHERE EXISTS (SELECT 1 FROM unnest(c.setconfig) AS cfg WHERE cfg LIKE 'app.settings.service\_role\_key=%')
      AND (c.setdatabase = 0 OR d.datname = current_database())
  LOOP
    BEGIN
      IF s.rolname IS NULL THEN
        EXECUTE format('ALTER DATABASE %I RESET app.settings.service_role_key', s.datname);
      ELSIF s.datname IS NULL THEN
        EXECUTE format('ALTER ROLE %I RESET app.settings.service_role_key', s.rolname);
      ELSE
        EXECUTE format('ALTER ROLE %I IN DATABASE %I RESET app.settings.service_role_key', s.rolname, s.datname);
      END IF;
    EXCEPTION WHEN insufficient_privilege THEN
      RAISE WARNING 'Could not clear app.settings.service_role_key (role: %). Rotate the key.', COALESCE(s.rolname, 'all');
    END;
  END LOOP;

  SELECT string_agg(p.proname, ', ') INTO caller
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prosrc ~* '''(app\.settings\.)?service_role_key'''
    AND p.proname NOT IN (
      'trigger_signal_broadcast', 'add_user_to_whatsapp_group',
      'remove_user_from_whatsapp_group', 'call_refresh_whatsapp_groups'
    );
  IF caller IS NOT NULL THEN
    RAISE WARNING 'These functions still read the cleared service role key: %', caller;
  END IF;

  IF public.get_push_edge_bearer_key() = '' THEN
    RAISE WARNING 'push_edge_config.bearer_key is empty, so no push notifications are sent until it is set.';
  END IF;
END;
$$;
