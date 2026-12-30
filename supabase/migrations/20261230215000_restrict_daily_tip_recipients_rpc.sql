-- list_user_ids_opted_in_daily_tips() returned every user id to anyone. Only
-- the distribute-daily-tip edge function calls it, with the service role.
-- Revoking from PUBLIC alone left the direct grants to client roles.
DO $$
DECLARE
  f regprocedure;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'list_user_ids_opted_in_daily_tips'
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f);
  END LOOP;
END;
$$;
