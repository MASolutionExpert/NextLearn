ALTER TABLE "assessments" ADD COLUMN "total_grade" integer DEFAULT 20 NOT NULL;--> statement-breakpoint
ALTER TABLE "assessments" ADD COLUMN "show_grade" boolean DEFAULT true NOT NULL;