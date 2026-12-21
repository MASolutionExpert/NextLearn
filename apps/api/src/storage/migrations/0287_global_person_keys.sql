CREATE TABLE IF NOT EXISTS "national_persons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"national_id" varchar(10) NOT NULL,
	CONSTRAINT "national_persons_national_id_unique" UNIQUE("national_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "user_national_ids" ADD CONSTRAINT "user_national_ids_national_id_national_persons_national_id_fk" FOREIGN KEY ("national_id") REFERENCES "public"."national_persons"("national_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
