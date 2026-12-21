-- No tenant has direct access to the global registry or can enumerate other memberships.
ALTER TABLE national_persons ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE FUNCTION ensure_person_key() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp AS $$
BEGIN
 IF NEW.national_id IS NOT NULL THEN
   IF NOT public.valid_iranian_id(NEW.national_id) THEN RAISE EXCEPTION 'invalid national ID' USING ERRCODE='23514'; END IF;
   INSERT INTO public.national_persons(national_id) VALUES(NEW.national_id)
   ON CONFLICT(national_id) DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION ensure_person_key() FROM PUBLIC;
--> statement-breakpoint
CREATE TRIGGER ensure_person_key BEFORE INSERT OR UPDATE OF national_id ON user_national_ids
FOR EACH ROW EXECUTE FUNCTION ensure_person_key();
