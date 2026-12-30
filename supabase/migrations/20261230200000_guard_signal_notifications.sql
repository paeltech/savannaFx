-- Guards on signal notifications. Existing rows are left alone.
-- 1. Only paid members and admins receive them, whatever inserted the row.
-- 2. The on_signal_created_notification trigger is the only source of
--    new-signal notifications. Older admin clients insert a second copy for
--    every active subscription row, including free and expired ones.
-- Apply before deploying send-push-for-notification, which calls
-- can_receive_signal_notifications().

-- Refuse to install the guard unless the trigger that replaces the client
-- path is enabled and runs as a role the guard lets through.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger t
    JOIN pg_proc p ON p.oid = t.tgfoid
    JOIN pg_roles r ON r.oid = p.proowner
    WHERE t.tgrelid = 'public.signals'::regclass
      AND t.tgname = 'on_signal_created_notification'
      AND t.tgenabled IN ('O', 'A')
      AND p.prosecdef
      AND r.rolname NOT IN ('authenticated', 'anon')
  ) THEN
    RAISE EXCEPTION 'on_signal_created_notification must be enabled and run a SECURITY DEFINER function owned by a non-client role';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.skip_client_new_signal_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  -- Must stay SECURITY INVOKER so current_user is the inserting role. Inside
  -- create_signal_notifications() (SECURITY DEFINER) that is its owner, even
  -- when an admin session inserted the signal. service_role and postgres pass.
  -- Returning NULL skips the row quietly, so no push is sent for it.
  IF current_user IN ('authenticated', 'anon') THEN
    RETURN NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS skip_client_new_signal_notification ON public.notifications;
CREATE TRIGGER skip_client_new_signal_notification
  BEFORE INSERT ON public.notifications
  FOR EACH ROW
  WHEN (
    NEW.notification_type = 'signal'
    AND NEW.metadata ? 'signal_id'
    AND NOT (NEW.metadata ? 'updated')
  )
  EXECUTE FUNCTION public.skip_client_new_signal_notification();

COMMENT ON FUNCTION public.skip_client_new_signal_notification() IS
  'Drops new-signal notifications inserted directly by client sessions. The signals trigger creates them.';

-- Who may receive signal notifications.
-- Same rule as create_signal_notifications() and on_signal_updated_store_and_notify().
CREATE OR REPLACE FUNCTION public.can_receive_signal_notifications(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.has_paid_signal_access(user_uuid), false)
      OR COALESCE(public.is_admin(user_uuid), false);
$$;

REVOKE ALL ON FUNCTION public.can_receive_signal_notifications(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_receive_signal_notifications(UUID) TO service_role;

-- Covers new signals, updates and any other source of signal notifications.
CREATE OR REPLACE FUNCTION public.skip_unpaid_signal_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.can_receive_signal_notifications(NEW.user_id) THEN
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS skip_unpaid_signal_notification ON public.notifications;
CREATE TRIGGER skip_unpaid_signal_notification
  BEFORE INSERT ON public.notifications
  FOR EACH ROW
  WHEN (NEW.notification_type = 'signal' OR NEW.metadata ? 'signal_id')
  EXECUTE FUNCTION public.skip_unpaid_signal_notification();

COMMENT ON FUNCTION public.skip_unpaid_signal_notification() IS
  'Drops signal notifications addressed to anyone who is neither a paid member nor an admin.';

-- Make the new function visible to the API right away.
NOTIFY pgrst, 'reload schema';
