CREATE TABLE IF NOT EXISTS "quiz_drafts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"tenant_id" uuid DEFAULT current_setting('app.tenant_id', true)::uuid NOT NULL,
	"chapter_id" uuid NOT NULL,
	"owner_id" uuid NOT NULL,
	"content" jsonb NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "quiz_drafts" ADD CONSTRAINT "quiz_drafts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "quiz_drafts" ADD CONSTRAINT "quiz_drafts_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "quiz_drafts" ADD CONSTRAINT "quiz_drafts_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quiz_drafts_tenant_id_idx" ON "quiz_drafts" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quiz_drafts_owner_idx" ON "quiz_drafts" USING btree ("owner_id","chapter_id");
--> statement-breakpoint
ALTER TABLE quiz_drafts ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY quiz_drafts_tenant_isolation ON quiz_drafts
USING (tenant_id=current_setting('app.tenant_id',true)::uuid)
WITH CHECK (tenant_id=current_setting('app.tenant_id',true)::uuid);
