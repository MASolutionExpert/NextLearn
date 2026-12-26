ALTER TABLE "assessment_attempts" ADD COLUMN "forward_only" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "assessments" ADD COLUMN "forward_only" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "assessment_attempts" DROP CONSTRAINT "assessment_attempts_in_progress_expires_check";--> statement-breakpoint
ALTER TABLE "assessment_attempts" ADD CONSTRAINT "assessment_attempts_open_deadline_check" CHECK ("submission_status" <> 'in_progress' OR "expires_at" IS NOT NULL OR "forward_only");
