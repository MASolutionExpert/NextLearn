-- Run with psql as the database owner. Aggregate results only, no personal data.
\set ON_ERROR_STOP on
BEGIN READ ONLY;
WITH grants AS (
  SELECT DISTINCT r.tenant_id, r.slug, p.permission
  FROM permission_roles r
  JOIN permission_role_rule_sets l ON l.role_id=r.id AND l.tenant_id=r.tenant_id
  JOIN permission_rule_set_permissions p ON p.rule_set_id=l.rule_set_id AND p.tenant_id=r.tenant_id
)
SELECT slug, count(*) AS stored_grants,
 count(*) FILTER (WHERE slug<>'admin' AND permission IN
 ('tenant.manage','user.manage','env.manage','settings.manage','course.update','course.delete')) AS unexpected_admin_grants,
 count(*) FILTER (WHERE slug NOT IN ('admin','content_creator') AND permission='user.directory_read') AS unexpected_directory_grants
FROM grants GROUP BY slug ORDER BY slug;

SELECT count(*) AS inconsistent_role_tenants
 FROM permission_user_roles ur JOIN users u ON u.id=ur.user_id
 JOIN permission_roles r ON r.id=ur.role_id
 WHERE ur.tenant_id<>u.tenant_id OR r.tenant_id<>ur.tenant_id;
SELECT count(*) AS inconsistent_rules
 FROM permission_role_rule_sets l JOIN permission_roles r ON l.role_id=r.id
 JOIN permission_rule_sets s ON l.rule_set_id=s.id
 WHERE l.tenant_id<>s.tenant_id OR l.tenant_id<>r.tenant_id;
SELECT count(*) AS active_accounts_without_role FROM users u
 WHERE u.deleted_at IS NULL AND NOT u.archived
 AND NOT EXISTS (SELECT FROM permission_user_roles ur WHERE ur.user_id=u.id AND ur.tenant_id=u.tenant_id);
WITH assignments AS (
 SELECT tenant_id,course_id,user_id,'trainer' AS slug FROM course_faculty
 UNION ALL SELECT tenant_id,course_id,user_id,'content_creator' FROM course_operators
)
SELECT count(*) AS inactive_or_mismatched_course_assignments
 FROM assignments a
 WHERE NOT EXISTS (SELECT FROM users u JOIN courses c ON c.tenant_id=u.tenant_id
 JOIN permission_user_roles ur ON ur.user_id=u.id AND ur.tenant_id=u.tenant_id
 JOIN permission_roles r ON r.id=ur.role_id AND r.tenant_id=u.tenant_id
 WHERE u.id=a.user_id AND c.id=a.course_id AND a.tenant_id=u.tenant_id
 AND u.deleted_at IS NULL AND NOT u.archived AND r.slug=a.slug);
SELECT count(*) AS tenant_tables,
 count(*) FILTER (WHERE NOT c.relrowsecurity) AS without_rls,
 count(*) FILTER (WHERE NOT EXISTS(SELECT FROM pg_policy p WHERE p.polrelid=c.oid)) AS without_policy
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname='tenant_id' AND NOT a.attisdropped
 WHERE n.nspname='public' AND c.relkind='r';
ROLLBACK;
