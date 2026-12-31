-- The trainer roster is scoped to the assigned course, never the tenant directory.
DELETE FROM permission_rule_set_permissions p
USING permission_rule_sets s
WHERE p.rule_set_id=s.id AND p.tenant_id=s.tenant_id
  AND s.slug='trainer-default' AND p.permission='user.directory_read'
  AND NOT EXISTS (
    SELECT 1 FROM permission_role_rule_sets link
    JOIN permission_roles r ON r.id=link.role_id AND r.tenant_id=link.tenant_id
    WHERE link.rule_set_id=s.id AND r.slug<>'trainer'
  );
--> statement-breakpoint
-- Provider callbacks use the owner connection before a tenant is resolved.
ALTER TABLE hosted_videos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY hosted_videos_tenant ON hosted_videos
 USING (tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid)
 WITH CHECK (tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid);
