-- update_user_profile_on_signup() let anyone overwrite any user's profile.
-- It now accepts only the caller's own id. The signature is unchanged because
-- installed apps still send the WhatsApp arguments, which are ignored.

-- When signup returns no session (email confirmation on), the apps skip the
-- call and the signup trigger copies name and phone from the signup metadata.
-- Make sure that trigger does so.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'create_user_profile'
      AND p.prosrc NOT ILIKE '%raw_user_meta_data%'
  ) THEN
    CREATE OR REPLACE FUNCTION public.create_user_profile()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public
    AS $fn$
    DECLARE
      meta_full_name TEXT;
      meta_phone TEXT;
    BEGIN
      meta_full_name := NULLIF(TRIM(COALESCE(
        NEW.raw_user_meta_data->>'full_name',
        COALESCE(NEW.raw_user_meta_data->>'first_name', '') || ' ' || COALESCE(NEW.raw_user_meta_data->>'last_name', '')
      )), '');
      meta_phone := NULLIF(TRIM(NEW.raw_user_meta_data->>'phone'), '');

      BEGIN
        INSERT INTO public.user_profiles (id, full_name, phone_number, email)
        VALUES (NEW.id, meta_full_name, meta_phone, NEW.email)
        ON CONFLICT (id) DO UPDATE SET
          full_name = COALESCE(user_profiles.full_name, EXCLUDED.full_name),
          phone_number = COALESCE(NULLIF(TRIM(user_profiles.phone_number), ''), EXCLUDED.phone_number),
          email = COALESCE(NULLIF(TRIM(user_profiles.email), ''), EXCLUDED.email),
          updated_at = TIMEZONE('utc'::text, NOW());
      EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'Error in create_user_profile for user %: %', NEW.id, SQLERRM;
      END;
      RETURN NEW;
    END;
    $fn$;
  END IF;
END;
$$;

-- Older overloads would stay open.
DO $$
DECLARE
  f regprocedure;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'update_user_profile_on_signup'
  LOOP
    EXECUTE format('DROP FUNCTION %s', f);
  END LOOP;
END;
$$;

CREATE FUNCTION public.update_user_profile_on_signup(
  user_id UUID,
  phone_number_param TEXT,
  phone_verified_param BOOLEAN DEFAULT true,
  whatsapp_notifications_param BOOLEAN DEFAULT true,
  email_notifications_param BOOLEAN DEFAULT true,
  full_name_param TEXT DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM user_id THEN
    RAISE EXCEPTION 'You can only update your own profile' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.user_profiles (id)
  VALUES (user_id)
  ON CONFLICT (id) DO NOTHING;

  UPDATE public.user_profiles
  SET
    phone_number = COALESCE(NULLIF(TRIM(phone_number_param), ''), phone_number),
    email_notifications_enabled = COALESCE(email_notifications_param, email_notifications_enabled),
    full_name = COALESCE(NULLIF(TRIM(full_name_param), ''), full_name),
    updated_at = TIMEZONE('utc'::text, NOW())
  WHERE id = user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_user_profile_on_signup(UUID, TEXT, BOOLEAN, BOOLEAN, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_user_profile_on_signup(UUID, TEXT, BOOLEAN, BOOLEAN, BOOLEAN, TEXT) TO authenticated;

NOTIFY pgrst, 'reload schema';
