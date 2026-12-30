import { useCallback, useEffect, useRef, useState } from 'react';

const CONFIRM_HOLD = 2000;

/**
 * Holds the hand-off after a confirmed payment just long enough to show the
 * checkmark. If the paywall unmounts early, the hand-off runs immediately.
 */
export function usePaymentConfirmation(onPaid: () => void) {
  const [confirmed, setConfirmed] = useState(false);
  const latest = useRef(onPaid);
  latest.current = onPaid;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finish = useCallback(() => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    latest.current();
    setConfirmed(false);
  }, []);

  const confirm = useCallback(() => {
    if (timer.current) return;
    setConfirmed(true);
    timer.current = setTimeout(finish, CONFIRM_HOLD);
  }, [finish]);

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
        latest.current();
      }
    },
    [],
  );

  return { confirmed, confirm };
}

