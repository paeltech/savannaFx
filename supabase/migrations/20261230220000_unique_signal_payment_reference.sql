-- One payment grants access once. snippe-webhook and verify-play-purchase rely
-- on this index. It was in 20261003160000_signal_snippe_payments.sql but never
-- reached production.
DO $$
DECLARE
  duplicates INTEGER;
BEGIN
  SELECT COUNT(*) INTO duplicates FROM (
    SELECT 1 FROM public.signal_subscriptions
    WHERE payment_reference IS NOT NULL
    GROUP BY payment_reference
    HAVING COUNT(*) > 1
  ) d;
  IF duplicates > 0 THEN
    RAISE EXCEPTION '% payment references are used by more than one subscription. Resolve them first.', duplicates;
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS signal_subscriptions_payment_reference_unique
  ON public.signal_subscriptions (payment_reference)
  WHERE payment_reference IS NOT NULL;
