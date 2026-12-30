-- Keep direct assignments separate so unlinking a course never leaves stale grants.
CREATE VIEW effective_training_hosts WITH (security_invoker=true) AS
SELECT h.tenant_id,h.live_training_id,h.user_id,'host'::text AS role,
       min(h.display_order) AS display_order, bool_or(h.inherited) AS inherited,
       bool_or(NOT h.inherited) AS direct
FROM (
 SELECT tenant_id,live_training_id,user_id,display_order,false AS inherited FROM live_training_members
 UNION ALL
 SELECT l.tenant_id,l.live_training_id,t.user_id,NULL,true
 FROM live_training_links l
 JOIN courses c ON c.id=l.entity_id AND c.tenant_id=l.tenant_id
 CROSS JOIN LATERAL (
   SELECT c.author_id AS user_id,NULL::text AS slug
   UNION ALL SELECT user_id,'trainer' FROM course_faculty WHERE tenant_id=c.tenant_id AND course_id=c.id AND NOT c.is_archived
   UNION ALL SELECT user_id,'content_creator' FROM course_operators WHERE tenant_id=c.tenant_id AND course_id=c.id AND NOT c.is_archived
 ) t
 JOIN users u ON u.id=t.user_id AND u.tenant_id=c.tenant_id AND NOT u.archived AND u.deleted_at IS NULL
 WHERE l.entity_type='course' AND (t.slug IS NULL OR EXISTS (
   SELECT 1 FROM permission_user_roles ur JOIN permission_roles r ON r.id=ur.role_id AND r.tenant_id=ur.tenant_id
   WHERE ur.tenant_id=c.tenant_id AND ur.user_id=t.user_id AND r.slug=t.slug
 ))
) h GROUP BY h.tenant_id,h.live_training_id,h.user_id;
