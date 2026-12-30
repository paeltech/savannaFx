-- Moves the push trigger and the daily tip cron call off the legacy JWT.
-- Both now send a Supabase secret key (sb_secret_...) from Vault on the
-- `apikey` header, which send-push-for-notification and distribute-daily-tip
-- check themselves (verify_jwt = false).
--
-- Before applying, store a secret key in Vault from the SQL Editor. Never put
-- the key in a migration:
--   SELECT vault.create_secret('sb_secret_...', 'push_edge_secret_key');
--
-- Apply this before deploying the new send-push-for-notification. The previous
-- version accepts these calls, while the new one rejects the legacy JWT.

BEGIN;

-- Refuse to switch while the key is missing: the trigger only warns on
-- failure, so push notifications would stop silently.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM vault.decrypted_secrets
    WHERE name = 'push_edge_secret_key'
      AND decrypted_secret LIKE 'sb\_secret\_%'
  ) THEN
    RAISE EXCEPTION 'Vault secret push_edge_secret_key is missing or is not an sb_secret_ key';
  END IF;
END;
$$;

-- The key is read inline so that no callable function returns it. The URL is
-- fixed so the key can only be sent to this project.
CREATE OR REPLACE FUNCTION public.trigger_send_push_for_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  secret_key TEXT;
BEGIN
  SELECT decrypted_secret INTO secret_key
  FROM vault.decrypted_secrets
  WHERE name = 'push_edge_secret_key'
    AND decrypted_secret LIKE 'sb\_secret\_%';

  IF secret_key IS NULL THEN
    RAISE WARNING 'Push trigger: Vault secret push_edge_secret_key is missing or invalid.';
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := 'https://iurstpwtdnlmpvwyhqfn.supabase.co/functions/v1/send-push-for-notification',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', secret_key
    ),
    body := jsonb_build_object('notification_id', NEW.id::text)
  );

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Failed to trigger push for notification: %', SQLERRM;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.trigger_send_push_for_notification() IS
  'Invokes send-push-for-notification via pg_net with the Vault secret push_edge_secret_key on the apikey header.';

REVOKE ALL ON FUNCTION public.trigger_send_push_for_notification() FROM PUBLIC, anon, authenticated;

-- Shares the push trigger's key. The distribute-daily-tip-utc cron job keeps
-- calling this function.
CREATE OR REPLACE FUNCTION public.trigger_distribute_daily_tip_http()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  secret_key TEXT;
BEGIN
  SELECT decrypted_secret INTO secret_key
  FROM vault.decrypted_secrets
  WHERE name = 'push_edge_secret_key'
    AND decrypted_secret LIKE 'sb\_secret\_%';

  IF secret_key IS NULL THEN
    RAISE WARNING 'distribute-daily-tip cron: Vault secret push_edge_secret_key is missing or invalid.';
    RETURN;
  END IF;

  PERFORM net.http_post(
    url := 'https://iurstpwtdnlmpvwyhqfn.supabase.co/functions/v1/distribute-daily-tip',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', secret_key
    ),
    body := '{}'::jsonb
  );
END;
$$;

COMMENT ON FUNCTION public.trigger_distribute_daily_tip_http() IS
  'POSTs to distribute-daily-tip with the Vault secret push_edge_secret_key on the apikey header; scheduled 07:00 UTC.';

-- pg_cron runs the job as its owner. Clients have no reason to call it.
REVOKE ALL ON FUNCTION public.trigger_distribute_daily_tip_http() FROM PUBLIC, anon, authenticated;

-- Legacy key lookup and storage. Dropping the lookup also removes the
-- dependency on get_app_setting().
DROP FUNCTION IF EXISTS public.get_push_edge_bearer_key();
DROP TABLE IF EXISTS public.push_edge_config;

COMMIT;
