-- Validate the final state so user creation and membership upserts remain atomic.
CREATE FUNCTION check_membership_mobile() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS (SELECT FROM user_national_ids n WHERE n.user_id=NEW.user_id
 AND ((n.phone IS NULL AND NOT n.bootstrap) OR n.phone !~ '^09[0-9]{9}$')) THEN
 RAISE EXCEPTION 'membership mobile required' USING ERRCODE='23514';
 END IF;
 RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER check_membership_mobile AFTER INSERT OR UPDATE ON user_national_ids
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_membership_mobile();
