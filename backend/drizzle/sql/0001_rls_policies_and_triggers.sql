-- ============================================================================
-- Row-Level Security policies, triggers and indexes
-- Applied by `npm run db:setup` after the Drizzle schema push
-- ============================================================================

-- ============================================================================
-- 1. HELPER FUNCTIONS
-- ============================================================================

-- Function: Auto-update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function: Auto-create profile when new user signs up
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 2. TRIGGERS - USER & PROFILE
-- ============================================================================

-- Trigger: Auto-create profile on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Trigger: Auto-update updated_at on profiles
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 3. TRIGGERS - ORGANIZATIONS
-- ============================================================================

-- Trigger: Auto-update updated_at on organizations
DROP TRIGGER IF EXISTS update_organizations_updated_at ON organizations;
CREATE TRIGGER update_organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger: Auto-update updated_at on organization_memberships
DROP TRIGGER IF EXISTS update_memberships_updated_at ON organization_memberships;
CREATE TRIGGER update_memberships_updated_at
  BEFORE UPDATE ON organization_memberships
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 4. TRIGGERS - NOTIFICATIONS
-- ============================================================================

-- notifications has no updated_at column (read_at tracks changes)
DROP TRIGGER IF EXISTS update_notifications_updated_at ON notifications;

-- ============================================================================
-- 5. ENABLE ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_invitations ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 6. RLS POLICIES - PROFILES
-- ============================================================================

-- Users can view their own profile
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Users can view profiles of members in their organizations
DROP POLICY IF EXISTS "Users can view org members profiles" ON profiles;
CREATE POLICY "Users can view org members profiles"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM organization_memberships om1
      JOIN organization_memberships om2 ON om1.organization_id = om2.organization_id
      WHERE om1.user_id = auth.uid()
        AND om2.user_id = profiles.id
    )
  );

-- ============================================================================
-- 7. RLS POLICIES - ORGANIZATIONS
-- ============================================================================

-- Members can view their organizations
DROP POLICY IF EXISTS "Members can view organization" ON organizations;
CREATE POLICY "Members can view organization"
  ON organizations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM organization_memberships
      WHERE organization_id = organizations.id
        AND user_id = auth.uid()
    )
  );

-- Authenticated users can create organizations
DROP POLICY IF EXISTS "Users can create organizations" ON organizations;
CREATE POLICY "Users can create organizations"
  ON organizations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Only owners can update organizations
DROP POLICY IF EXISTS "Owners can update organization" ON organizations;
CREATE POLICY "Owners can update organization"
  ON organizations FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM organization_memberships
      WHERE organization_id = organizations.id
        AND user_id = auth.uid()
        AND role = 'owner'
    )
  );

-- Only owners can delete organizations
DROP POLICY IF EXISTS "Owners can delete organization" ON organizations;
CREATE POLICY "Owners can delete organization"
  ON organizations FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM organization_memberships
      WHERE organization_id = organizations.id
        AND user_id = auth.uid()
        AND role = 'owner'
    )
  );

-- ============================================================================
-- 8. RLS POLICIES - ORGANIZATION_MEMBERSHIPS
-- ============================================================================

-- Members can view memberships in their organizations
DROP POLICY IF EXISTS "Members can view org memberships" ON organization_memberships;
CREATE POLICY "Members can view org memberships"
  ON organization_memberships FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM organization_memberships AS om
      WHERE om.organization_id = organization_memberships.organization_id
        AND om.user_id = auth.uid()
    )
  );

-- System can insert memberships (via service role)
DROP POLICY IF EXISTS "System can insert memberships" ON organization_memberships;
CREATE POLICY "System can insert memberships"
  ON organization_memberships FOR INSERT
  WITH CHECK (true);

-- Admins and owners can update memberships
DROP POLICY IF EXISTS "Admins can update memberships" ON organization_memberships;
CREATE POLICY "Admins can update memberships"
  ON organization_memberships FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM organization_memberships AS om
      WHERE om.organization_id = organization_memberships.organization_id
        AND om.user_id = auth.uid()
        AND om.role IN ('admin', 'owner')
    )
  );

-- Admins and owners can delete memberships
DROP POLICY IF EXISTS "Admins can delete memberships" ON organization_memberships;
CREATE POLICY "Admins can delete memberships"
  ON organization_memberships FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM organization_memberships AS om
      WHERE om.organization_id = organization_memberships.organization_id
        AND om.user_id = auth.uid()
        AND om.role IN ('admin', 'owner')
    )
  );

-- ============================================================================
-- 9. RLS POLICIES - ORGANIZATION_INVITATIONS
-- ============================================================================

-- Members can view invitations in their organizations
DROP POLICY IF EXISTS "Members can view org invitations" ON organization_invitations;
CREATE POLICY "Members can view org invitations"
  ON organization_invitations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM organization_memberships
      WHERE organization_id = organization_invitations.organization_id
        AND user_id = auth.uid()
    )
  );

-- Admins and owners can create invitations
DROP POLICY IF EXISTS "Admins can create invitations" ON organization_invitations;
CREATE POLICY "Admins can create invitations"
  ON organization_invitations FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM organization_memberships
      WHERE organization_id = organization_invitations.organization_id
        AND user_id = auth.uid()
        AND role IN ('admin', 'owner')
    )
  );

-- Admins and owners can delete invitations
DROP POLICY IF EXISTS "Admins can delete invitations" ON organization_invitations;
CREATE POLICY "Admins can delete invitations"
  ON organization_invitations FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM organization_memberships
      WHERE organization_id = organization_invitations.organization_id
        AND user_id = auth.uid()
        AND role IN ('admin', 'owner')
    )
  );

-- Users can view invitations sent to their email
DROP POLICY IF EXISTS "Users can view own invitations" ON organization_invitations;
CREATE POLICY "Users can view own invitations"
  ON organization_invitations FOR SELECT
  USING (
    email = (SELECT email FROM auth.users WHERE id = auth.uid())
  );

-- ============================================================================
-- 11. AVATAR STORAGE BUCKET (Supabase Storage)
-- ============================================================================

-- Insert bucket configuration
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage policies
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
CREATE POLICY "Users can delete their own avatar"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Public can view avatars" ON storage.objects;
CREATE POLICY "Public can view avatars"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'avatars');

-- ============================================================================
-- DONE!
-- ============================================================================
