-- ============================================================================
-- Seed data: role tags, system roles, plans and feature flags.
-- Idempotent: safe to run more than once. Run after 0001.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Role tags
-- ----------------------------------------------------------------------------
INSERT INTO role_tags (name, priority, description) VALUES
  ('owner',  1,   'Organization owners'),
  ('admin',  10,  'Organization administrators'),
  ('member', 100, 'Regular organization members'),
  ('custom', 200, 'Custom roles created by organizations')
ON CONFLICT (name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. System roles (organization_id = NULL), assigned when an invitation is
--    accepted. Owners and admins already have full access inside their own
--    organization; these rows keep role listings consistent.
-- ----------------------------------------------------------------------------
INSERT INTO roles (organization_id, role_tag_id, label, description, rules, is_system)
SELECT NULL, (SELECT id FROM role_tags WHERE name = 'owner'),
  'Default Owner', 'Full access to the organization',
  '[{"action": "manage", "subject": "all"}]'::jsonb, true
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE label = 'Default Owner' AND organization_id IS NULL);

INSERT INTO roles (organization_id, role_tag_id, label, description, rules, is_system)
SELECT NULL, (SELECT id FROM role_tags WHERE name = 'admin'),
  'Default Admin', 'Manage members, settings and invitations; view billing',
  '[
    {"action": "manage", "subject": "Organization:Member"},
    {"action": "manage", "subject": "Organization:Settings"},
    {"action": "manage", "subject": "Organization:Invitation"},
    {"action": "read",   "subject": "Billing:Subscription"},
    {"action": "read",   "subject": "Billing:Invoice"},
    {"action": "read",   "subject": "Organization:AuditLog"}
  ]'::jsonb, true
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE label = 'Default Admin' AND organization_id IS NULL);

INSERT INTO roles (organization_id, role_tag_id, label, description, rules, is_system)
SELECT NULL, (SELECT id FROM role_tags WHERE name = 'member'),
  'Team Member', 'View the organization and work on projects and tasks',
  '[
    {"action": "read",   "subject": "Organization"},
    {"action": "read",   "subject": "Organization:Dashboard"},
    {"action": ["read", "list"], "subject": "Organization:Member"},
    {"action": "read",   "subject": "Organization:Report"},
    {"action": "manage", "subject": "Project"},
    {"action": "manage", "subject": "Project:Task"}
  ]'::jsonb, true
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE label = 'Team Member' AND organization_id IS NULL);

-- ----------------------------------------------------------------------------
-- 3. Subscription plans (tiers used by @RequiresPlan, lowest first)
-- ----------------------------------------------------------------------------
INSERT INTO subscription_plans (slug, name, description, price_cents, interval, trial_days, features) VALUES
  ('trial',      'Trial',      'Try the product',                  0,     'month', 14, '["notifications"]'::jsonb),
  ('starter',    'Starter',    'For small teams',                  2900,  'month', 0,  '["notifications", "api-access"]'::jsonb),
  ('pro',        'Pro',        'For growing teams',                7900,  'month', 0,  '["notifications", "api-access", "audit-logs"]'::jsonb),
  ('enterprise', 'Enterprise', 'For large organizations',          19900, 'month', 0,  '["notifications", "api-access", "audit-logs"]'::jsonb)
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4. Feature flags and plan features (used by @RequiresFeature)
-- ----------------------------------------------------------------------------
INSERT INTO feature_flags (slug, name, description, enabled, rollout_percentage) VALUES
  ('notifications', 'Notifications', 'In-app notifications',     true, 100),
  ('api-access',    'API access',    'Programmatic API access',  true, 100),
  ('audit-logs',    'Audit logs',    'Organization audit log',   true, 100)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO plan_features (plan_slug, feature_slug)
SELECT p.plan_slug, p.feature_slug
FROM (VALUES
  ('trial', 'notifications'),
  ('starter', 'notifications'), ('starter', 'api-access'),
  ('pro', 'notifications'), ('pro', 'api-access'), ('pro', 'audit-logs'),
  ('enterprise', 'notifications'), ('enterprise', 'api-access'), ('enterprise', 'audit-logs')
) AS p(plan_slug, feature_slug)
WHERE NOT EXISTS (
  SELECT 1 FROM plan_features f
  WHERE f.plan_slug = p.plan_slug AND f.feature_slug = p.feature_slug
);
