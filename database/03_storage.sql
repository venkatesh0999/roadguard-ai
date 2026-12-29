-- ==============================================================================
-- RoadGuard AI - 03_storage.sql
-- Storage bucket configuration & policies for Supabase Free Tier
-- Run this AFTER 02_rls_policies.sql.
-- ==============================================================================

-- Bucket for citizen road damage images (max 5 MB, images only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'road-images',
  'road-images',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Bucket for admin repair before/after images (max 5 MB, images only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'repair-images',
  'repair-images',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access for displaying report thumbnails on the community map
DROP POLICY IF EXISTS "Public read road-images" ON storage.objects;
CREATE POLICY "Public read road-images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'road-images');

-- Authenticated users upload only into their own user_id folder
DROP POLICY IF EXISTS "Authenticated users upload own road-images" ON storage.objects;
CREATE POLICY "Authenticated users upload own road-images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'road-images'
    AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
  );

-- Users can delete only their own road images (admins can delete any)
DROP POLICY IF EXISTS "Users delete own road-images" ON storage.objects;
CREATE POLICY "Users delete own road-images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'road-images'
    AND (
      (storage.foldername(name))[1] = (select auth.uid())::TEXT
      OR public.is_admin()
    )
  );

-- Public read repair-images
DROP POLICY IF EXISTS "Public read repair-images" ON storage.objects;
CREATE POLICY "Public read repair-images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'repair-images');

-- Only admins can upload/update/delete repair verification images
DROP POLICY IF EXISTS "Admins manage repair-images" ON storage.objects;
CREATE POLICY "Admins manage repair-images"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'repair-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'repair-images' AND public.is_admin());
