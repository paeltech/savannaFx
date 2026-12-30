-- Signal notifications carry prices. From now on they are hidden while the
-- reader has no access and return when access does. Notifications sent before
-- 2026-12-30 20:00 UTC stay visible to their owners. No rows are changed.
-- Requires viewer_has_signal_access() from 20261230212000.
-- Keep the cutoff in step with src/hooks/use-notifications.tsx.

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Require paid access for signal notifications" ON public.notifications;
CREATE POLICY "Require paid access for signal notifications" ON public.notifications
  AS RESTRICTIVE FOR SELECT TO anon, authenticated
  USING (
    (notification_type IS DISTINCT FROM 'signal' AND NOT COALESCE(metadata ? 'signal_id', false))
    OR created_at < TIMESTAMPTZ '2026-12-30 20:00:00+00'
    OR (SELECT public.viewer_has_signal_access())
  );
