-- ==============================================================================
-- RoadGuard AI - 04_promote_admin_and_realtime.sql
-- Instructions to promote your registered user to admin and enable Realtime.
-- ==============================================================================

-- 1. Enable Supabase Realtime on tables that benefit from live updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.reports;
ALTER PUBLICATION supabase_realtime ADD TABLE public.report_updates;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- 2. To promote YOUR OWN account to Administrator:
--    Step A: Register normally via the RoadGuard AI Registration page.
--    Step B: Replace 'your-email@example.com' below with your registered email
--            and run ONLY the UPDATE statement in Supabase SQL Editor.
--
-- UPDATE public.profiles
-- SET role = 'admin'
-- WHERE email = 'your-email@example.com';
--
-- NOTE: Never commit real passwords or service_role keys to source control.
