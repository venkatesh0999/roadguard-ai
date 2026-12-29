-- ==============================================================================
-- RoadGuard AI - 01_schema.sql
-- Complete PostgreSQL schema for Supabase (Free Tier Compatible)
-- Run this first in Supabase SQL Editor.
-- ==============================================================================

-- Enable useful extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. PROFILES TABLE (linked to auth.users)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  phone TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  city TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'admin')),
  notification_email BOOLEAN NOT NULL DEFAULT TRUE,
  notification_status_updates BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 2. REPORTS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (
    category IN (
      'Pothole',
      'Cracked road',
      'Waterlogging',
      'Road collapse',
      'Damaged speed breaker',
      'Other'
    )
  ),
  severity TEXT NOT NULL DEFAULT 'Medium' CHECK (
    severity IN ('Low', 'Medium', 'High', 'Critical')
  ),
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  address TEXT NOT NULL DEFAULT '',
  landmark TEXT DEFAULT '',
  city TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  detection_status TEXT NOT NULL DEFAULT 'Manual' CHECK (
    detection_status IN ('Manual', 'AI Confirmed', 'AI Rejected', 'Pending Review')
  ),
  detection_metadata JSONB DEFAULT NULL,
  report_status TEXT NOT NULL DEFAULT 'Submitted' CHECK (
    report_status IN (
      'Submitted',
      'Under Review',
      'Verified',
      'Repair in Progress',
      'Resolved',
      'Rejected'
    )
  ),
  admin_remarks TEXT DEFAULT '',
  rejection_reason TEXT DEFAULT '',
  verified_at TIMESTAMPTZ DEFAULT NULL,
  resolved_at TIMESTAMPTZ DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_user_id ON public.reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(report_status);
CREATE INDEX IF NOT EXISTS idx_reports_severity ON public.reports(severity);
CREATE INDEX IF NOT EXISTS idx_reports_coords ON public.reports(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON public.reports(created_at DESC);

-- ==============================================================================
-- 3. REPORT UPDATES TABLE (status timeline & audit trail)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.report_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL CHECK (
    new_status IN (
      'Submitted',
      'Under Review',
      'Verified',
      'Repair in Progress',
      'Resolved',
      'Rejected'
    )
  ),
  remarks TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_report_updates_report_id ON public.report_updates(report_id, created_at DESC);

-- ==============================================================================
-- 4. REPAIR RECORDS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.repair_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  assigned_team TEXT NOT NULL DEFAULT '',
  supervisor_name TEXT DEFAULT '',
  estimated_completion DATE DEFAULT NULL,
  repair_status TEXT NOT NULL DEFAULT 'Scheduled' CHECK (
    repair_status IN ('Scheduled', 'In Progress', 'Completed', 'On Hold')
  ),
  repair_notes TEXT DEFAULT '',
  before_image_url TEXT DEFAULT '',
  after_image_url TEXT DEFAULT '',
  completed_at TIMESTAMPTZ DEFAULT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_repair_records_report_id ON public.repair_records(report_id);

-- ==============================================================================
-- 5. NOTIFICATIONS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  report_id UUID REFERENCES public.reports(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (
    type IN ('info', 'success', 'warning', 'error', 'status_update', 'repair')
  ),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

-- ==============================================================================
-- 6. REPAIR FEEDBACK TABLE (Citizen verification after repair)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.repair_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  is_fixed BOOLEAN NOT NULL DEFAULT TRUE,
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (report_id, user_id)
);

-- ==============================================================================
-- 7. HELPER FUNCTIONS & TRIGGERS
-- ==============================================================================

-- Auto-update updated_at column
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_reports_updated_at ON public.reports;
CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_repair_records_updated_at ON public.repair_records;
CREATE TRIGGER trg_repair_records_updated_at
  BEFORE UPDATE ON public.repair_records
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Generate human-readable unique report code (e.g. RG-2026-4812)
CREATE OR REPLACE FUNCTION public.generate_report_code()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.report_code IS NULL OR NEW.report_code = '' THEN
    NEW.report_code := 'RG-' || TO_CHAR(NOW(), 'YYYY') || '-' || UPPER(SUBSTRING(gen_random_uuid()::TEXT FROM 1 FOR 6));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reports_code ON public.reports;
CREATE TRIGGER trg_reports_code
  BEFORE INSERT ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.generate_report_code();

-- Auto-create profile when a new user registers via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    'citizen' -- Always default to citizen; never accept role from client metadata!
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent citizens from escalating their own role
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Unauthorized: only administrators can change user roles.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Helper: check if current authenticated user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

DROP TRIGGER IF EXISTS trg_profiles_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_profiles_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- Prevent non-admins from changing official report status or admin fields
CREATE OR REPLACE FUNCTION public.protect_admin_report_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF NEW.report_status IS DISTINCT FROM OLD.report_status
      OR NEW.admin_remarks IS DISTINCT FROM OLD.admin_remarks
      OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
      OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
      OR NEW.resolved_at IS DISTINCT FROM OLD.resolved_at
      OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Unauthorized: only administrators can modify official report statuses or remarks.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reports_protect_admin_fields ON public.reports;
CREATE TRIGGER trg_reports_protect_admin_fields
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.protect_admin_report_fields();

-- Automatically log initial status update + notify user on new report
CREATE OR REPLACE FUNCTION public.handle_new_report()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.report_updates (report_id, updated_by, previous_status, new_status, remarks)
  VALUES (NEW.id, NEW.user_id, NULL, NEW.report_status, 'Report submitted by citizen.');

  INSERT INTO public.notifications (user_id, report_id, title, message, type)
  VALUES (
    NEW.user_id,
    NEW.id,
    'Report Submitted: ' || NEW.report_code,
    'Your report "' || NEW.title || '" has been received and queued for review.',
    'success'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reports_after_insert ON public.reports;
CREATE TRIGGER trg_reports_after_insert
  AFTER INSERT ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_report();

-- ==============================================================================
-- 8. SAFE PUBLIC RPC FUNCTIONS (No PII exposed!)
-- ==============================================================================

-- Public community map & analytics view (excludes user_id, email, phone, private remarks)
CREATE OR REPLACE FUNCTION public.get_public_reports()
RETURNS TABLE (
  id UUID,
  report_code TEXT,
  title TEXT,
  category TEXT,
  severity TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  address TEXT,
  city TEXT,
  image_url TEXT,
  detection_status TEXT,
  report_status TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    r.id,
    r.report_code,
    r.title,
    r.category,
    r.severity,
    r.latitude,
    r.longitude,
    r.address,
    r.city,
    r.image_url,
    r.detection_status,
    r.report_status,
    r.created_at,
    r.updated_at,
    r.resolved_at
  FROM public.reports r
  WHERE r.report_status <> 'Rejected'
  ORDER BY r.created_at DESC
  LIMIT 1000;
$$;

-- Haversine duplicate report check (radius in meters, default 100m)
CREATE OR REPLACE FUNCTION public.find_nearby_reports(
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_radius_meters DOUBLE PRECISION DEFAULT 100
)
RETURNS TABLE (
  id UUID,
  report_code TEXT,
  title TEXT,
  category TEXT,
  severity TEXT,
  report_status TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  distance_meters DOUBLE PRECISION,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    r.id,
    r.report_code,
    r.title,
    r.category,
    r.severity,
    r.report_status,
    r.latitude,
    r.longitude,
    (
      6371000 * ACOS(
        LEAST(1.0, GREATEST(-1.0,
          COS(RADIANS(p_lat)) * COS(RADIANS(r.latitude)) *
          COS(RADIANS(r.longitude) - RADIANS(p_lng)) +
          SIN(RADIANS(p_lat)) * SIN(RADIANS(r.latitude))
        ))
      )
    ) AS distance_meters,
    r.created_at
  FROM public.reports r
  WHERE r.report_status NOT IN ('Rejected', 'Resolved')
    AND (
      6371000 * ACOS(
        LEAST(1.0, GREATEST(-1.0,
          COS(RADIANS(p_lat)) * COS(RADIANS(r.latitude)) *
          COS(RADIANS(r.longitude) - RADIANS(p_lng)) +
          SIN(RADIANS(p_lat)) * SIN(RADIANS(r.latitude))
        ))
      )
    ) <= p_radius_meters
  ORDER BY distance_meters ASC
  LIMIT 10;
$$;

-- Public repair showcase (verified resolved reports with before/after images)
CREATE OR REPLACE FUNCTION public.get_public_repair_showcase()
RETURNS TABLE (
  report_id UUID,
  report_code TEXT,
  title TEXT,
  city TEXT,
  category TEXT,
  severity TEXT,
  before_image_url TEXT,
  after_image_url TEXT,
  completed_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    r.id,
    r.report_code,
    r.title,
    r.city,
    r.category,
    r.severity,
    COALESCE(NULLIF(rr.before_image_url, ''), r.image_url) AS before_image_url,
    rr.after_image_url,
    rr.completed_at
  FROM public.repair_records rr
  JOIN public.reports r ON r.id = rr.report_id
  WHERE r.report_status = 'Resolved'
    AND rr.after_image_url <> ''
  ORDER BY rr.completed_at DESC NULLS LAST
  LIMIT 12;
$$;
