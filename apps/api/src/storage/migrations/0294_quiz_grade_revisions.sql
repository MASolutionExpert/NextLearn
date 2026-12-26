CREATE TABLE IF NOT EXISTS "quiz_grade_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid DEFAULT current_setting('app.tenant_id', true)::uuid NOT NULL,
	"attempt_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"editor_id" uuid NOT NULL,
	"editor_name" text NOT NULL,
	"original_percentage" numeric(5, 2) NOT NULL,
	"previous_percentage" numeric(5, 2) NOT NULL,
	"grade" numeric(12, 2) NOT NULL,
	"total_grade" integer NOT NULL,
	"reason" text,
	"created_at" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "quiz_grade_revisions" ADD CONSTRAINT "quiz_grade_revisions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "quiz_grade_revisions" ADD CONSTRAINT "quiz_grade_revisions_attempt_id_assessment_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."assessment_attempts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quiz_grade_revisions_tenant_id_idx" ON "quiz_grade_revisions" USING btree ("tenant_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "quiz_grade_revision_sequence" ON "quiz_grade_revisions" USING btree ("attempt_id","revision");
--> statement-breakpoint
ALTER TABLE quiz_grade_revisions ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY quiz_grade_tenant_isolation ON quiz_grade_revisions
USING (tenant_id=current_setting('app.tenant_id',true)::uuid)
WITH CHECK (tenant_id=current_setting('app.tenant_id',true)::uuid);
--> statement-breakpoint
CREATE POLICY quiz_grade_append_only ON quiz_grade_revisions AS RESTRICTIVE FOR UPDATE USING (false);
--> statement-breakpoint
CREATE POLICY quiz_grade_no_direct_delete ON quiz_grade_revisions AS RESTRICTIVE FOR DELETE USING (false);

--> statement-breakpoint
ALTER TABLE quiz_grade_revisions ADD CONSTRAINT quiz_grade_revision_bounds CHECK (grade >= 0 AND grade <= total_grade AND total_grade > 0 AND revision > 0);
