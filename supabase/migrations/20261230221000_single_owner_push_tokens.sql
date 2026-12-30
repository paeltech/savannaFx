-- A device belongs to the account that registered it last. When a session
-- ended without a logout, the old account's token stayed behind and its
-- signal pushes reached whoever signed in next on that device.
-- The app's upsert on (user_id, expo_push_token) keeps working.

DO $$
BEGIN
  LOCK TABLE public.push_tokens IN SHARE ROW EXCLUSIVE MODE;

  DELETE FROM public.push_tokens
  WHERE id IN (
    SELECT id FROM (
      SELECT id, ROW_NUMBER() OVER (
        PARTITION BY expo_push_token ORDER BY updated_at DESC, created_at DESC, id DESC
      ) AS n
      FROM public.push_tokens
    ) ranked
    WHERE n > 1
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_push_token()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- One claim per device at a time.
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.expo_push_token, 0));
  DELETE FROM public.push_tokens
  WHERE expo_push_token = NEW.expo_push_token
    AND user_id <> NEW.user_id;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_push_token() FROM PUBLIC, anon, authenticated;

-- Runs before the insert so the unique index below sees a single owner. If row
-- security then refuses the write, the delete is rolled back with it.
DROP TRIGGER IF EXISTS claim_push_token ON public.push_tokens;
CREATE TRIGGER claim_push_token
  BEFORE INSERT OR UPDATE OF expo_push_token, user_id, updated_at ON public.push_tokens
  FOR EACH ROW
  EXECUTE FUNCTION public.claim_push_token();

CREATE UNIQUE INDEX IF NOT EXISTS push_tokens_expo_push_token_unique
  ON public.push_tokens (expo_push_token);
