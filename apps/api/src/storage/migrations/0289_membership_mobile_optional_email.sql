DROP INDEX IF EXISTS "users_tenant_id_email_unique_idx";--> statement-breakpoint
ALTER TABLE "user_national_ids" ADD COLUMN "phone" varchar(11);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "membership_phone_unique" ON "user_national_ids" USING btree ("tenant_id","phone");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "users_tenant_email_present" ON "users" USING btree ("tenant_id","email") WHERE "users"."email" <> '';