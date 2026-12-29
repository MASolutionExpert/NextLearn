CREATE TABLE course_faculty(tenant_id uuid NOT NULL DEFAULT current_setting('app.tenant_id')::uuid,course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(course_id,user_id));
--> statement-breakpoint
ALTER TABLE course_faculty ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY course_faculty_tenant ON course_faculty USING (tenant_id=current_setting('app.tenant_id',true)::uuid) WITH CHECK (tenant_id=current_setting('app.tenant_id',true)::uuid);
--> statement-breakpoint
CREATE TABLE meeting_invites(tenant_id uuid NOT NULL DEFAULT current_setting('app.tenant_id')::uuid,training_id uuid PRIMARY KEY REFERENCES live_trainings(id) ON DELETE CASCADE,token uuid UNIQUE NOT NULL DEFAULT gen_random_uuid());
--> statement-breakpoint
ALTER TABLE meeting_invites ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY meeting_invites_tenant ON meeting_invites USING (tenant_id=current_setting('app.tenant_id',true)::uuid) WITH CHECK (tenant_id=current_setting('app.tenant_id',true)::uuid);
--> statement-breakpoint
CREATE TABLE meeting_visits(tenant_id uuid NOT NULL DEFAULT current_setting('app.tenant_id')::uuid,session_id uuid NOT NULL REFERENCES live_training_sessions(id) ON DELETE CASCADE,identity text NOT NULL, name text NOT NULL, joined timestamptz, departed timestamptz, PRIMARY KEY(session_id,identity));
--> statement-breakpoint
ALTER TABLE meeting_visits ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY meeting_visits_tenant ON meeting_visits USING (tenant_id=current_setting('app.tenant_id',true)::uuid) WITH CHECK (tenant_id=current_setting('app.tenant_id',true)::uuid);
--> statement-breakpoint
CREATE INDEX faculty_user_idx ON course_faculty(tenant_id,user_id);
--> statement-breakpoint
CREATE FUNCTION retire_meeting_invite() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 DELETE FROM meeting_invites WHERE training_id=NEW.live_training_id AND tenant_id=NEW.tenant_id;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER retire_guest_access AFTER INSERT OR UPDATE OF live_training_id ON live_training_links FOR EACH ROW EXECUTE FUNCTION retire_meeting_invite();
