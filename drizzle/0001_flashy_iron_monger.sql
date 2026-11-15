ALTER TABLE "drift_metrics" ALTER COLUMN "baseline" SET DATA TYPE numeric(10, 4);--> statement-breakpoint
ALTER TABLE "drift_metrics" ALTER COLUMN "current" SET DATA TYPE numeric(10, 4);