-- Only retire an unused connection. Never discard historical course provenance.
DO $$
BEGIN
  IF to_regclass('public.content_marketplace_course_lineages') IS NULL THEN
    RETURN;
  END IF;
  LOCK TABLE public.content_marketplace_course_lineages IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM content_marketplace_course_lineages)
     OR EXISTS (SELECT 1 FROM secrets WHERE secret_name = 'CONTENT_MARKETPLACE_API_KEY')
     OR EXISTS (SELECT 1 FROM automation_runs r JOIN automations a ON a.id = r.automation_id
                 WHERE a.built_in_key = 'content_marketplace_course_update')
     OR EXISTS (SELECT 1 FROM automation_steps s JOIN automations a ON a.id = s.automation_id
                 WHERE s.configuration::text LIKE '%content_marketplace_course_update%'
                   AND a.built_in_key IS DISTINCT FROM 'content_marketplace_course_update')
  THEN
    RAISE EXCEPTION 'Archive active catalog connections, lineage or automation history before upgrading';
  END IF;
  DELETE FROM permission_rule_set_permissions WHERE permission = 'content_marketplace.browse';
  DELETE FROM automations WHERE built_in_key = 'content_marketplace_course_update';
  DROP TABLE public.content_marketplace_course_lineages;
END $$;
