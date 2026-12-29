-- ==============================================================================
-- RoadGuard AI - 02_rls_policies.sql
-- Strict Row Level Security policies for Supabase (follows latest Postgres best practices)
-- Run this AFTER 01_schema.sql.
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_feedback ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- PROFILES POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id OR public.is_admin())
  WITH CHECK (
    ((select auth.uid()) = id AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (select auth.uid())))
    OR public.is_admin()
  );

-- ==============================================================================
-- REPORTS POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Users view own reports or admin views all" ON public.reports;
CREATE POLICY "Users view own reports or admin views all"
  ON public.reports FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Authenticated users can create own reports" ON public.reports;
CREATE POLICY "Authenticated users can create own reports"
  ON public.reports FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND report_status = 'Submitted'
  );

DROP POLICY IF EXISTS "Users update own pending reports or admin updates any" ON public.reports;
CREATE POLICY "Users update own pending reports or admin updates any"
  ON public.reports FOR UPDATE
  TO authenticated
  USING (
    ((select auth.uid()) = user_id AND report_status = 'Submitted')
    OR public.is_admin()
  )
  WITH CHECK (
    ((select auth.uid()) = user_id AND report_status = 'Submitted')
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Only admins can delete reports" ON public.reports;
CREATE POLICY "Only admins can delete reports"
  ON public.reports FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ==============================================================================
-- REPORT UPDATES POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Users view updates for own reports or admin views all" ON public.report_updates;
CREATE POLICY "Users view updates for own reports or admin views all"
  ON public.report_updates FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.reports r
      WHERE r.id = report_id AND r.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Only admins insert report status updates" ON public.report_updates;
CREATE POLICY "Only admins insert report status updates"
  ON public.report_updates FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- REPAIR RECORDS POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Users view repair records for own reports or admin views all" ON public.repair_records;
CREATE POLICY "Users view repair records for own reports or admin views all"
  ON public.repair_records FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.reports r
      WHERE r.id = report_id AND r.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Only admins manage repair records" ON public.repair_records;
CREATE POLICY "Only admins manage repair records"
  ON public.repair_records FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- NOTIFICATIONS POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users update own notifications read flag" ON public.notifications;
CREATE POLICY "Users update own notifications read flag"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;
CREATE POLICY "Users can delete own notifications"
  ON public.notifications FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Admins can insert notifications" ON public.notifications;
CREATE POLICY "Admins can insert notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin() OR (select auth.uid()) = user_id);

-- ==============================================================================
-- REPAIR FEEDBACK POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Users view own feedback or admin views all" ON public.repair_feedback;
CREATE POLICY "Users view own feedback or admin views all"
  ON public.repair_feedback FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users submit feedback on own resolved reports" ON public.repair_feedback;
CREATE POLICY "Users submit feedback on own resolved reports"
  ON public.repair_feedback FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.reports r
      WHERE r.id = report_id
        AND r.user_id = (select auth.uid())
        AND r.report_status = 'Resolved'
    )
  );

-- Explicit Data API grants (paired with strict RLS above)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_reports() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_nearby_reports(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_repair_showcase() TO anon, authenticated;
