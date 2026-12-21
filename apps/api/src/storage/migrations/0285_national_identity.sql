CREATE TABLE IF NOT EXISTS "user_national_ids" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid DEFAULT current_setting('app.tenant_id', true)::uuid NOT NULL,
	"national_id" varchar(10),
	"bootstrap" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "user_national_ids" ADD CONSTRAINT "user_national_ids_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "user_national_ids" ADD CONSTRAINT "user_national_ids_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "national_id_membership" ON "user_national_ids" USING btree ("tenant_id","national_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "one_bootstrap_account" ON "user_national_ids" USING btree ("bootstrap") WHERE "user_national_ids"."bootstrap";