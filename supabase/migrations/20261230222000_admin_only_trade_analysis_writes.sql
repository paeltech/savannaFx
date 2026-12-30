-- "Service role can manage trade analyses" let anyone add, edit or delete
-- analyses, and each insert notifies every member. Only the admin page writes
-- this table. Reading stays open. The service role bypasses row security.

ALTER TABLE public.trade_analyses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role can manage trade analyses" ON public.trade_analyses;

DROP POLICY IF EXISTS "Anyone can read trade analyses" ON public.trade_analyses;
CREATE POLICY "Anyone can read trade analyses" ON public.trade_analyses
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage trade analyses" ON public.trade_analyses;
CREATE POLICY "Admins can manage trade analyses" ON public.trade_analyses
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Holds even if another permissive write policy exists.
DROP POLICY IF EXISTS "Require admin to insert" ON public.trade_analyses;
CREATE POLICY "Require admin to insert" ON public.trade_analyses
  AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin(auth.uid())));
DROP POLICY IF EXISTS "Require admin to update" ON public.trade_analyses;
CREATE POLICY "Require admin to update" ON public.trade_analyses
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin(auth.uid()))) WITH CHECK ((SELECT public.is_admin(auth.uid())));
DROP POLICY IF EXISTS "Require admin to delete" ON public.trade_analyses;
CREATE POLICY "Require admin to delete" ON public.trade_analyses
  AS RESTRICTIVE FOR DELETE TO authenticated USING ((SELECT public.is_admin(auth.uid())));

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.trade_analyses FROM anon;
REVOKE TRUNCATE ON public.trade_analyses FROM authenticated;
