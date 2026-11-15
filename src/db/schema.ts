import { pgTable, text, varchar, integer, numeric, timestamp, boolean, jsonb, serial, pgEnum, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const userRoleEnum = pgEnum("user_role", ["super_admin", "admin", "analyst", "csm", "viewer"]);
export const userStatusEnum = pgEnum("user_status", ["active", "invited", "inactive"]);
export const accountStatusEnum = pgEnum("account_status", ["Active", "Trial", "Past_Due", "Churned"]);
export const riskLevelEnum = pgEnum("risk_level", ["high", "medium", "low"]);
export const reviewStatusEnum = pgEnum("review_status", ["pending", "reviewed", "flagged"]);
export const directionEnum = pgEnum("direction", ["increases", "decreases"]);
export const interventionStatusEnum = pgEnum("intervention_status", ["planned", "in_progress", "completed", "cancelled"]);
export const interventionPriorityEnum = pgEnum("intervention_priority", ["critical", "high", "medium", "low"]);
export const interventionTypeEnum = pgEnum("intervention_type", ["Customer_follow_up", "Renewal_discussion", "Technical_assistance", "Discount_retention_offer", "Customer_training", "Account_review"]);
export const interventionOutcomeEnum = pgEnum("intervention_outcome", ["retained", "churned", "extended", "pending", "unknown"]);
export const alertSeverityEnum = pgEnum("alert_severity", ["critical", "high", "medium", "low", "info"]);
export const alertStatusEnum = pgEnum("alert_status", ["open", "acknowledged", "resolved"]);
export const alertCategoryEnum = pgEnum("alert_category", ["high_churn_risk", "new_high_risk", "overdue_intervention", "failed_import", "stale_predictions", "model_performance", "data_drift"]);
export const auditCategoryEnum = pgEnum("audit_category", ["authentication", "user-management", "data-import", "prediction", "intervention", "export", "configuration"]);
export const trendDirectionEnum = pgEnum("trend_direction", ["up", "down", "flat"]);

export const users = pgTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  role: userRoleEnum("role").default("viewer"),
  status: userStatusEnum("status").default("active"),
  team: text("team"),
  phone: text("phone"),
  mfaEnabled: boolean("mfa_enabled").default(false),
  lastActiveAt: timestamp("last_active_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const customers = pgTable("customers", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull().unique(),
  industry: text("industry").notNull(),
  segment: text("segment").notNull(),
  plan: text("plan").notNull(),
  mrr: numeric("mrr", { precision: 12, scale: 2 }).notNull().default("0"),
  tenureMonths: integer("tenure_months").notNull().default(0),
  accountStatus: accountStatusEnum("account_status").default("Active"),
  riskLevel: riskLevelEnum("risk_level").default("low"),
  churnProbability: numeric("churn_probability", { precision: 5, scale: 4 }).notNull().default("0"),
  assignedCsm: text("assigned_csm").notNull(),
  lastActivityAt: timestamp("last_activity_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  country: text("country").notNull(),
  seats: integer("seats").notNull().default(1),
  activeSeats: integer("active_seats").notNull().default(1),
});

export const customerHealth = pgTable("customer_health", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  customerId: text("customer_id").notNull().unique().references(() => customers.id, { onDelete: "cascade" }),
  score: integer("score").notNull(),
  riskLevel: riskLevelEnum("risk_level").notNull(),
  churnProbability: numeric("churn_probability", { precision: 5, scale: 4 }).notNull(),
  previousProbability: numeric("previous_probability", { precision: 5, scale: 4 }),
  predictedAt: timestamp("predicted_at").defaultNow(),
  modelVersion: text("model_version").notNull(),
  trend: trendDirectionEnum("trend").notNull(),
});

export const customerActivitySummary = pgTable("customer_activity_summary", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  customerId: text("customer_id").notNull().unique().references(() => customers.id, { onDelete: "cascade" }),
  loginsLast30d: integer("logins_last_30d").notNull(),
  loginFrequencyPerWeek: numeric("login_frequency_per_week", { precision: 5, scale: 2 }).notNull(),
  featuresAdopted: integer("features_adopted").notNull(),
  totalFeatures: integer("total_features").notNull(),
  supportTicketsLast90d: integer("support_tickets_last_90d").notNull(),
  avgResolutionHours: numeric("avg_resolution_hours", { precision: 6, scale: 2 }).notNull(),
  nps: integer("nps"),
});

export const usagePoints = pgTable("usage_points", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  month: text("month").notNull(),
  logins: integer("logins").notNull(),
  activeUsers: integer("active_users").notNull(),
  featureAdoption: integer("feature_adoption").notNull(),
  supportTickets: integer("support_tickets").notNull(),
  nps: integer("nps").notNull(),
});

export const predictions = pgTable("predictions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  customerName: text("customer_name").notNull(),
  segment: text("segment").notNull(),
  probability: numeric("probability", { precision: 5, scale: 4 }).notNull(),
  riskLevel: riskLevelEnum("risk_level").notNull(),
  modelVersion: text("model_version").notNull(),
  predictedAt: timestamp("predicted_at").defaultNow(),
  reviewStatus: reviewStatusEnum("review_status").default("pending"),
  reviewer: text("reviewer"),
  actualOutcome: text("actual_outcome"),
});

export const explanationFactors = pgTable("explanation_factors", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  predictionId: text("prediction_id").notNull().references(() => predictions.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  direction: directionEnum("direction").notNull(),
  impact: numeric("impact", { precision: 5, scale: 4 }).notNull(),
  description: text("description").notNull(),
});

export const predictionReviews = pgTable("prediction_reviews", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  predictionId: text("prediction_id").notNull().references(() => predictions.id, { onDelete: "cascade" }),
  status: reviewStatusEnum("status").notNull(),
  reviewer: text("reviewer").notNull(),
  note: text("note").notNull(),
  at: timestamp("at").defaultNow(),
});

export const interventions = pgTable("interventions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  customerName: text("customer_name").notNull(),
  customerSegment: text("customer_segment").notNull(),
  type: interventionTypeEnum("type").notNull(),
  priority: interventionPriorityEnum("priority").notNull(),
  owner: text("owner").notNull(),
  dueDate: timestamp("due_date").notNull(),
  status: interventionStatusEnum("status").default("planned"),
  description: text("description").notNull(),
  notes: text("notes").default(""),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  outcome: interventionOutcomeEnum("outcome").default("unknown"),
});

export const interventionEvents = pgTable("intervention_events", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  interventionId: text("intervention_id").notNull().references(() => interventions.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  description: text("description").notNull(),
  actor: text("actor").notNull(),
  at: timestamp("at").defaultNow(),
});

export const alerts = pgTable("alerts", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: text("title").notNull(),
  description: text("description").notNull(),
  severity: alertSeverityEnum("severity").notNull(),
  category: alertCategoryEnum("category").notNull(),
  status: alertStatusEnum("status").default("open"),
  createdAt: timestamp("created_at").defaultNow(),
  relatedCustomerId: text("related_customer_id").references(() => customers.id, { onDelete: "set null" }),
  relatedModule: text("related_module"),
  assignee: text("assignee"),
  acknowledgedAt: timestamp("acknowledged_at"),
  resolvedAt: timestamp("resolved_at"),
});

export const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  actor: text("actor").notNull(),
  actorEmail: text("actor_email").notNull().default(""),
  action: text("action").notNull(),
  category: auditCategoryEnum("category").notNull(),
  result: text("result").notNull().default("success"),
  target: text("target").notNull(),
  at: timestamp("at").defaultNow(),
  details: text("details"),
  ip: text("ip"),
});

export const datasets = pgTable("datasets", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  description: text("description"),
  source: text("source").notNull(),
  type: text("type").notNull(),
  rows: integer("rows").notNull(),
  size: text("size").notNull(),
  lastImported: timestamp("last_imported"),
  status: text("status").default("ready"),
});

export const imports = pgTable("imports", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  datasetName: text("dataset_name").notNull(),
  fileName: text("file_name").notNull(),
  uploadedBy: text("uploaded_by").notNull(),
  records: integer("records").notNull(),
  accepted: integer("accepted").notNull(),
  rejected: integer("rejected").notNull(),
  status: text("status").default("pending"),
  errorSummary: text("error_summary"),
  durationSeconds: integer("duration_seconds"),
  startedAt: timestamp("started_at").defaultNow(),
});

export const modelVersions = pgTable("model_versions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  version: text("version").notNull().unique(),
  stage: text("stage").default("development"),
  accuracy: numeric("accuracy", { precision: 5, scale: 4 }),
  precision: numeric("precision", { precision: 5, scale: 4 }),
  recall: numeric("recall", { precision: 5, scale: 4 }),
  f1: numeric("f1", { precision: 5, scale: 4 }),
  rocAuc: numeric("roc_auc", { precision: 5, scale: 4 }),
  threshold: numeric("threshold", { precision: 5, scale: 4 }),
  trainedAt: timestamp("trained_at"),
  evaluatedAt: timestamp("evaluated_at"),
  deployedAt: timestamp("deployed_at"),
  deployedBy: text("deployed_by"),
  status: text("status").default("inactive"),
  metrics: jsonb("metrics"),
  notes: text("notes"),
});

export const monitoringPoints = pgTable("monitoring_points", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  modelVersion: text("model_version").notNull(),
  metric: text("metric").notNull(),
  value: numeric("value", { precision: 10, scale: 4 }).notNull(),
  recordedAt: timestamp("recorded_at").defaultNow(),
});

export const driftMetrics = pgTable("drift_metrics", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  feature: text("feature").notNull(),
  baseline: numeric("baseline", { precision: 10, scale: 4 }),
  current: numeric("current", { precision: 10, scale: 4 }),
  driftScore: numeric("drift_score", { precision: 5, scale: 4 }).notNull(),
  status: text("status").default("stable"),
  severity: text("severity").default("low"),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
});

// Relations

export const usersRelations = relations(users, ({ many }) => ({
  interventions: many(interventions),
  predictions: many(predictions),
  auditLogs: many(auditLogs),
  alerts: many(alerts),
}));

export const customersRelations = relations(customers, ({ many, one }) => ({
  predictions: many(predictions),
  interventions: many(interventions),
  health: one(customerHealth, { fields: [customers.id], references: [customerHealth.customerId] }),
  activity: one(customerActivitySummary, { fields: [customers.id], references: [customerActivitySummary.customerId] }),
  usage: many(usagePoints),
  alerts: many(alerts),
}));

export const customerHealthRelations = relations(customerHealth, ({ one }) => ({
  customer: one(customers, { fields: [customerHealth.customerId], references: [customers.id] }),
}));

export const customerActivitySummaryRelations = relations(customerActivitySummary, ({ one }) => ({
  customer: one(customers, { fields: [customerActivitySummary.customerId], references: [customers.id] }),
}));

export const usagePointsRelations = relations(usagePoints, ({ one }) => ({
  customer: one(customers, { fields: [usagePoints.customerId], references: [customers.id] }),
}));

export const predictionsRelations = relations(predictions, ({ one, many }) => ({
  customer: one(customers, { fields: [predictions.customerId], references: [customers.id] }),
  factors: many(explanationFactors),
  reviews: many(predictionReviews),
}));

export const explanationFactorsRelations = relations(explanationFactors, ({ one }) => ({
  prediction: one(predictions, { fields: [explanationFactors.predictionId], references: [predictions.id] }),
}));

export const predictionReviewsRelations = relations(predictionReviews, ({ one }) => ({
  prediction: one(predictions, { fields: [predictionReviews.predictionId], references: [predictions.id] }),
}));

export const interventionsRelations = relations(interventions, ({ one, many }) => ({
  customer: one(customers, { fields: [interventions.customerId], references: [customers.id] }),
  timeline: many(interventionEvents),
}));

export const interventionEventsRelations = relations(interventionEvents, ({ one }) => ({
  intervention: one(interventions, { fields: [interventionEvents.interventionId], references: [interventions.id] }),
}));

export const alertsRelations = relations(alerts, ({ one }) => ({
  customer: one(customers, { fields: [alerts.relatedCustomerId], references: [customers.id] }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, { fields: [auditLogs.actor], references: [users.id] }),
}));
