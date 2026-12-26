-- Unpaid users could read every signal. The open SELECT policies were still in place
-- because the paywall migration's policy changes never landed on this database.

CREATE OR REPLACE FUNCTION public.has_paid_signal_access(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.signal_subscriptions
    WHERE user_id = user_uuid
      AND status = 'active'
      AND payment_status = 'completed'
      AND amount_paid > 0
      AND end_date IS NOT NULL
      AND end_date > TIMEZONE('utc'::text, NOW())
  );
$$;

REVOKE ALL ON FUNCTION public.has_paid_signal_access(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_paid_signal_access(UUID) TO authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can read active signals" ON public.signals;
DROP POLICY IF EXISTS "Authenticated users can read all signals" ON public.signals;
DROP POLICY IF EXISTS "Paid members and admins can read signals" ON public.signals;
CREATE POLICY "Paid members and admins can read signals"
  ON public.signals
  FOR SELECT
  USING (is_admin(auth.uid()) OR public.has_paid_signal_access(auth.uid()));

DROP POLICY IF EXISTS "Users can read signal updates for readable signals" ON public.signal_updates;
DROP POLICY IF EXISTS "Admins can read all signal updates" ON public.signal_updates;
DROP POLICY IF EXISTS "Paid members and admins can read signal updates" ON public.signal_updates;
CREATE POLICY "Paid members and admins can read signal updates"
  ON public.signal_updates
  FOR SELECT
  USING (is_admin(auth.uid()) OR public.has_paid_signal_access(auth.uid()));

-- Stop putting entry, stop, and target prices into unpaid users' notifications.
CREATE OR REPLACE FUNCTION public.create_signal_notifications()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'active' THEN
    INSERT INTO notifications (user_id, notification_type, title, message, metadata)
    SELECT
      np.user_id,
      'signal',
      '🚀 New Trading Signal: ' || NEW.trading_pair,
      CASE
        WHEN NEW.signal_type = 'buy' THEN 'BUY signal for ' || NEW.trading_pair || ' at ' || NEW.entry_price
        WHEN NEW.signal_type = 'sell' THEN 'SELL signal for ' || NEW.trading_pair || ' at ' || NEW.entry_price
        ELSE 'New signal for ' || NEW.trading_pair
      END,
      jsonb_build_object(
        'signal_id', NEW.id,
        'trading_pair', NEW.trading_pair,
        'signal_type', NEW.signal_type,
        'entry_price', NEW.entry_price,
        'stop_loss', NEW.stop_loss,
        'take_profit_1', NEW.take_profit_1,
        'take_profit_2', NEW.take_profit_2,
        'confidence_level', NEW.confidence_level
      )
    FROM notification_preferences np
    WHERE np.push_signals = true
      AND (
        public.has_paid_signal_access(np.user_id)
        OR public.is_admin(np.user_id)
      );
  END IF;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Failed to create signal notifications: %', SQLERRM;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.on_signal_updated_store_and_notify()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ch JSONB;
  is_first BOOLEAN;
  msg_text TEXT;
  title_text TEXT;
BEGIN
  ch := build_signal_changes(OLD, NEW);
  IF ch = '{}'::jsonb THEN
    RETURN NEW;
  END IF;

  SELECT NOT EXISTS (SELECT 1 FROM signal_updates WHERE signal_id = OLD.id LIMIT 1) INTO is_first;

  IF is_first THEN
    INSERT INTO signal_updates (signal_id, revision_type, snapshot, created_at)
    VALUES (OLD.id, 'initial', signal_row_to_snapshot(OLD), OLD.updated_at);
  END IF;

  INSERT INTO signal_updates (signal_id, revision_type, changes, created_at)
  VALUES (NEW.id, 'update', ch, TIMEZONE('utc'::text, NOW()));

  title_text := '📝 Signal updated: ' || NEW.trading_pair;
  msg_text := 'SL/TP or details updated. Tap to view changes.';
  IF ch ? 'stop_loss' OR ch ? 'take_profit_1' OR ch ? 'take_profit_2' OR ch ? 'take_profit_3' THEN
    msg_text := 'Stop loss or take profit levels updated. Tap to view.';
  ELSIF ch ? 'entry_price' THEN
    msg_text := 'Entry price updated. Tap to view.';
  ELSIF ch ? 'status' THEN
    msg_text := 'Status: ' || (ch->'status'->>'old') || ' → ' || (ch->'status'->>'new');
  END IF;

  INSERT INTO notifications (user_id, notification_type, title, message, metadata)
  SELECT
    np.user_id,
    'signal',
    title_text,
    msg_text,
    jsonb_build_object(
      'signal_id', NEW.id,
      'trading_pair', NEW.trading_pair,
      'signal_type', NEW.signal_type,
      'updated', true,
      'changes', ch
    )
  FROM notification_preferences np
  WHERE np.push_signals = true
    AND (
      public.has_paid_signal_access(np.user_id)
      OR public.is_admin(np.user_id)
    );

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'signal_updates trigger failed: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- Remove prices already stored on notifications for people who have not paid.
UPDATE public.notifications AS n
SET
  title = 'New trading signal',
  message = 'Subscribe to view this signal.',
  metadata = CASE
    WHEN COALESCE(n.metadata, '{}'::jsonb) ? 'signal_id'
      THEN jsonb_build_object('signal_id', n.metadata->'signal_id', 'locked', true)
    ELSE jsonb_build_object('locked', true)
  END
WHERE n.notification_type = 'signal'
  AND NOT (
    public.has_paid_signal_access(n.user_id)
    OR public.is_admin(n.user_id)
  );
