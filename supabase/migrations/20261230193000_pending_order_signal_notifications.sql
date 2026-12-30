-- Name pending orders in new-signal notifications and the push alerts built
-- from them: "BUY LIMIT signal for XAU/USD at 3438.27600".
-- Requires 20261230180000_add_signal_order_type.sql. Recipients and the
-- wording for other signals are unchanged from
-- 20261009220000_paid_only_signal_reads.sql.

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
        WHEN NEW.signal_type IN ('buy', 'sell') AND NEW.order_type IN ('limit', 'stop')
          THEN UPPER(NEW.signal_type) || ' ' || UPPER(NEW.order_type) || ' signal for ' || NEW.trading_pair || ' at ' || NEW.entry_price
        WHEN NEW.signal_type = 'buy' THEN 'BUY signal for ' || NEW.trading_pair || ' at ' || NEW.entry_price
        WHEN NEW.signal_type = 'sell' THEN 'SELL signal for ' || NEW.trading_pair || ' at ' || NEW.entry_price
        ELSE 'New signal for ' || NEW.trading_pair
      END,
      jsonb_build_object(
        'signal_id', NEW.id,
        'trading_pair', NEW.trading_pair,
        'signal_type', NEW.signal_type,
        'order_type', NEW.order_type,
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
