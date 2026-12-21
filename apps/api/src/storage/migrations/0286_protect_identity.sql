-- Drizzle Kit 0.22 omits CHECK constraints. Validate all writers here.
CREATE FUNCTION valid_iranian_id(code text) RETURNS boolean LANGUAGE plpgsql IMMUTABLE STRICT AS $$
DECLARE total int := 0;
BEGIN
  IF code !~ '^[0-9]{10}$' OR code = repeat(left(code,1),10) THEN RETURN false; END IF;
  FOR i IN 1..9 LOOP
    total := total + substr(code,i,1)::int * (11-i);
  END LOOP;
  total := total % 11;
  RETURN right(code,1)::int = CASE WHEN total < 2 THEN total ELSE 11-total END;
END $$;
--> statement-breakpoint
ALTER TABLE user_national_ids ADD CONSTRAINT national_id_valid CHECK (
  (national_id IS NULL AND bootstrap) OR (national_id IS NOT NULL AND valid_iranian_id(national_id))
);
--> statement-breakpoint
INSERT INTO user_national_ids(user_id,tenant_id,bootstrap)
SELECT u.id,u.tenant_id,true FROM users u JOIN tenants t ON t.id=u.tenant_id
JOIN permission_user_roles ur ON ur.user_id=u.id JOIN permission_roles r ON r.id=ur.role_id
WHERE t.is_managing AND r.slug='admin' AND u.deleted_at IS NULL
ORDER BY u.created_at,u.id LIMIT 1;
--> statement-breakpoint
ALTER TABLE user_national_ids ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY user_national_ids_tenant_isolation ON user_national_ids
USING (tenant_id=current_setting('app.tenant_id',true)::uuid)
WITH CHECK (tenant_id=current_setting('app.tenant_id',true)::uuid);
--> statement-breakpoint
CREATE FUNCTION require_user_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS (SELECT FROM users WHERE id=NEW.id) THEN RETURN NULL; END IF;
 IF NOT EXISTS (SELECT FROM user_national_ids n WHERE n.user_id=NEW.id AND n.tenant_id=NEW.tenant_id
 AND (n.national_id IS NOT NULL OR (n.bootstrap AND EXISTS (
 SELECT FROM permission_user_roles ur JOIN permission_roles r ON ur.role_id=r.id
 JOIN tenants t ON t.id=ur.tenant_id WHERE ur.user_id=NEW.id AND t.is_managing AND r.slug='admin'
 ) AND NOT EXISTS (SELECT FROM users WHERE id<>NEW.id)))) THEN
 RAISE EXCEPTION 'user identity required' USING ERRCODE='23514';
 END IF;
 RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER require_user_identity AFTER INSERT ON users
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION require_user_identity();
--> statement-breakpoint
CREATE FUNCTION guard_identity_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  IF EXISTS (SELECT FROM users WHERE id=OLD.user_id) THEN RAISE EXCEPTION 'identity required'; END IF;
  RETURN OLD;
 END IF;
 IF NEW.bootstrap<>OLD.bootstrap OR NEW.user_id<>OLD.user_id OR NEW.tenant_id<>OLD.tenant_id OR NEW.national_id IS NULL
 THEN RAISE EXCEPTION 'invalid identity change'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER guard_identity_change BEFORE UPDATE OR DELETE ON user_national_ids
FOR EACH ROW EXECUTE FUNCTION guard_identity_change();
