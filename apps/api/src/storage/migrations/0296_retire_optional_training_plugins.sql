-- Stop before changing permissions on installations with configured integrations.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM secrets WHERE secret_name IN (
    'PHISHING_BASE_URL','PHISHING_API_KEY','PHISHING_WEBHOOK_SECRET',
    'COMPETENCIES_BASE_URL','COMPETENCIES_API_KEY',
    'TENANT_MOODLE_SOURCE','TENANT_DEFENDER_SOURCE'
  )) THEN
    RAISE EXCEPTION 'Archive and disconnect configured training plugins before upgrading';
  END IF;
  DELETE FROM permission_rule_set_permissions WHERE permission IN
    ('competencies.use','competencies.manage','phishing.manage','phishing.report_read');
END $$;
