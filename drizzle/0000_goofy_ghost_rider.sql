CREATE TYPE "public"."account_status" AS ENUM('Active', 'Trial', 'Past_Due', 'Churned');--> statement-breakpoint
CREATE TYPE "public"."alert_category" AS ENUM('high_churn_risk', 'new_high_risk', 'overdue_intervention', 'failed_import', 'stale_predictions', 'model_performance', 'data_drift');--> statement-breakpoint
CREATE TYPE "public"."alert_severity" AS ENUM('critical', 'high', 'medium', 'low', 'info');--> statement-breakpoint
CREATE TYPE "public"."alert_status" AS ENUM('open', 'acknowledged', 'resolved');--> statement-breakpoint
CREATE TYPE "public"."audit_category" AS ENUM('authentication', 'user-management', 'data-import', 'prediction', 'intervention', 'export', 'configuration');--> statement-breakpoint
CREATE TYPE "public"."direction" AS ENUM('increases', 'decreases');--> statement-breakpoint
CREATE TYPE "public"."intervention_outcome" AS ENUM('retained', 'churned', 'extended', 'pending', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."intervention_priority" AS ENUM('critical', 'high', 'medium', 'low');--> statement-breakpoint
CREATE TYPE "public"."intervention_status" AS ENUM('planned', 'in_progress', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."intervention_type" AS ENUM('Customer_follow_up', 'Renewal_discussion', 'Technical_assistance', 'Discount_retention_offer', 'Customer_training', 'Account_review');--> statement-breakpoint
CREATE TYPE "public"."review_status" AS ENUM('pending', 'reviewed', 'flagged');--> statement-breakpoint
CREATE TYPE "public"."risk_level" AS ENUM('high', 'medium', 'low');--> statement-breakpoint
CREATE TYPE "public"."trend_direction" AS ENUM('up', 'down', 'flat');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('super_admin', 'admin', 'analyst', 'csm', 'viewer');--> statement-breakpoint
CREATE TYPE "public"."user_status" AS ENUM('active', 'invited', 'inactive');--> statement-breakpoint
CREATE TABLE "alerts" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"severity" "alert_severity" NOT NULL,
	"category" "alert_category" NOT NULL,
	"status" "alert_status" DEFAULT 'open',
	"created_at" timestamp DEFAULT now(),
	"related_customer_id" text,
	"related_module" text,
	"assignee" text,
	"acknowledged_at" timestamp,
	"resolved_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"actor" text NOT NULL,
	"actor_email" text DEFAULT '' NOT NULL,
	"action" text NOT NULL,
	"category" "audit_category" NOT NULL,
	"result" text DEFAULT 'success' NOT NULL,
	"target" text NOT NULL,
	"at" timestamp DEFAULT now(),
	"details" text,
	"ip" text
);
--> statement-breakpoint
CREATE TABLE "customer_activity_summary" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"logins_last_30d" integer NOT NULL,
	"login_frequency_per_week" numeric(5, 2) NOT NULL,
	"features_adopted" integer NOT NULL,
	"total_features" integer NOT NULL,
	"support_tickets_last_90d" integer NOT NULL,
	"avg_resolution_hours" numeric(6, 2) NOT NULL,
	"nps" integer,
	CONSTRAINT "customer_activity_summary_customer_id_unique" UNIQUE("customer_id")
);
--> statement-breakpoint
CREATE TABLE "customer_health" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"score" integer NOT NULL,
	"risk_level" "risk_level" NOT NULL,
	"churn_probability" numeric(5, 4) NOT NULL,
	"previous_probability" numeric(5, 4),
	"predicted_at" timestamp DEFAULT now(),
	"model_version" text NOT NULL,
	"trend" "trend_direction" NOT NULL,
	CONSTRAINT "customer_health_customer_id_unique" UNIQUE("customer_id")
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"contact_name" text NOT NULL,
	"email" text NOT NULL,
	"industry" text NOT NULL,
	"segment" text NOT NULL,
	"plan" text NOT NULL,
	"mrr" numeric(12, 2) DEFAULT '0' NOT NULL,
	"tenure_months" integer DEFAULT 0 NOT NULL,
	"account_status" "account_status" DEFAULT 'Active',
	"risk_level" "risk_level" DEFAULT 'low',
	"churn_probability" numeric(5, 4) DEFAULT '0' NOT NULL,
	"assigned_csm" text NOT NULL,
	"last_activity_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now(),
	"country" text NOT NULL,
	"seats" integer DEFAULT 1 NOT NULL,
	"active_seats" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "customers_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "datasets" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"source" text NOT NULL,
	"type" text NOT NULL,
	"rows" integer NOT NULL,
	"size" text NOT NULL,
	"last_imported" timestamp,
	"status" text DEFAULT 'ready'
);
--> statement-breakpoint
CREATE TABLE "drift_metrics" (
	"id" text PRIMARY KEY NOT NULL,
	"feature" text NOT NULL,
	"baseline" numeric(6, 4),
	"current" numeric(6, 4),
	"drift_score" numeric(5, 4) NOT NULL,
	"status" text DEFAULT 'stable',
	"severity" text DEFAULT 'low'
);
--> statement-breakpoint
CREATE TABLE "explanation_factors" (
	"id" text PRIMARY KEY NOT NULL,
	"prediction_id" text NOT NULL,
	"label" text NOT NULL,
	"direction" "direction" NOT NULL,
	"impact" numeric(5, 4) NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "imports" (
	"id" text PRIMARY KEY NOT NULL,
	"dataset_name" text NOT NULL,
	"file_name" text NOT NULL,
	"uploaded_by" text NOT NULL,
	"records" integer NOT NULL,
	"accepted" integer NOT NULL,
	"rejected" integer NOT NULL,
	"status" text DEFAULT 'pending',
	"error_summary" text,
	"duration_seconds" integer,
	"started_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "intervention_events" (
	"id" text PRIMARY KEY NOT NULL,
	"intervention_id" text NOT NULL,
	"type" text NOT NULL,
	"description" text NOT NULL,
	"actor" text NOT NULL,
	"at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "interventions" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"customer_name" text NOT NULL,
	"customer_segment" text NOT NULL,
	"type" "intervention_type" NOT NULL,
	"priority" "intervention_priority" NOT NULL,
	"owner" text NOT NULL,
	"due_date" timestamp NOT NULL,
	"status" "intervention_status" DEFAULT 'planned',
	"description" text NOT NULL,
	"notes" text DEFAULT '',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"completed_at" timestamp,
	"outcome" "intervention_outcome" DEFAULT 'unknown'
);
--> statement-breakpoint
CREATE TABLE "model_versions" (
	"id" text PRIMARY KEY NOT NULL,
	"version" text NOT NULL,
	"stage" text DEFAULT 'development',
	"accuracy" numeric(5, 4),
	"precision" numeric(5, 4),
	"recall" numeric(5, 4),
	"f1" numeric(5, 4),
	"roc_auc" numeric(5, 4),
	"threshold" numeric(5, 4),
	"trained_at" timestamp,
	"evaluated_at" timestamp,
	"deployed_at" timestamp,
	"deployed_by" text,
	"status" text DEFAULT 'inactive',
	"metrics" jsonb,
	"notes" text,
	CONSTRAINT "model_versions_version_unique" UNIQUE("version")
);
--> statement-breakpoint
CREATE TABLE "monitoring_points" (
	"id" text PRIMARY KEY NOT NULL,
	"model_version" text NOT NULL,
	"metric" text NOT NULL,
	"value" numeric(10, 4) NOT NULL,
	"recorded_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "prediction_reviews" (
	"id" text PRIMARY KEY NOT NULL,
	"prediction_id" text NOT NULL,
	"status" "review_status" NOT NULL,
	"reviewer" text NOT NULL,
	"note" text NOT NULL,
	"at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "predictions" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"customer_name" text NOT NULL,
	"segment" text NOT NULL,
	"probability" numeric(5, 4) NOT NULL,
	"risk_level" "risk_level" NOT NULL,
	"model_version" text NOT NULL,
	"predicted_at" timestamp DEFAULT now(),
	"review_status" "review_status" DEFAULT 'pending',
	"reviewer" text,
	"actual_outcome" text
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usage_points" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"month" text NOT NULL,
	"logins" integer NOT NULL,
	"active_users" integer NOT NULL,
	"feature_adoption" integer NOT NULL,
	"support_tickets" integer NOT NULL,
	"nps" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text,
	"role" "user_role" DEFAULT 'viewer',
	"status" "user_status" DEFAULT 'active',
	"team" text,
	"phone" text,
	"mfa_enabled" boolean DEFAULT false,
	"last_active_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_related_customer_id_customers_id_fk" FOREIGN KEY ("related_customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_activity_summary" ADD CONSTRAINT "customer_activity_summary_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_health" ADD CONSTRAINT "customer_health_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "explanation_factors" ADD CONSTRAINT "explanation_factors_prediction_id_predictions_id_fk" FOREIGN KEY ("prediction_id") REFERENCES "public"."predictions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intervention_events" ADD CONSTRAINT "intervention_events_intervention_id_interventions_id_fk" FOREIGN KEY ("intervention_id") REFERENCES "public"."interventions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interventions" ADD CONSTRAINT "interventions_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prediction_reviews" ADD CONSTRAINT "prediction_reviews_prediction_id_predictions_id_fk" FOREIGN KEY ("prediction_id") REFERENCES "public"."predictions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usage_points" ADD CONSTRAINT "usage_points_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;