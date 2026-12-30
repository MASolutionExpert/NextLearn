CREATE TABLE course_operators(tenant_id uuid NOT NULL DEFAULT current_setting('app.tenant_id')::uuid,course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(course_id,user_id));
--> statement-breakpoint
ALTER TABLE course_operators ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY course_operators_tenant ON course_operators USING (tenant_id=current_setting('app.tenant_id',true)::uuid) WITH CHECK (tenant_id=current_setting('app.tenant_id',true)::uuid);
--> statement-breakpoint
CREATE INDEX course_operators_user ON course_operators(tenant_id,user_id);
