import { randomBytes } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { closeDb, getDb } from "@/db/client";
import { createPasswordHash } from "@/db/auth";
import {
  accountStatusEnum,
  alertCategoryEnum,
  alertSeverityEnum,
  auditCategoryEnum,
  directionEnum,
  interventionOutcomeEnum,
  interventionPriorityEnum,
  interventionStatusEnum,
  interventionTypeEnum,
  users,
  customers,
  customerHealth,
  customerActivitySummary,
  usagePoints,
  predictions,
  explanationFactors,
  predictionReviews,
  interventions,
  interventionEvents,
  alerts,
  auditLogs,
  datasets,
  imports,
  modelVersions,
  monitoringPoints,
  driftMetrics,
  settings,
  reviewStatusEnum,
  riskLevelEnum,
  trendDirectionEnum,
  userRoleEnum,
} from "@/db/schema";
import { CUSTOMER_DETAILS } from "@/mock-data/customers";
import { INITIAL_USERS } from "@/mock-data/users";
import { PREDICTION_DETAILS } from "@/mock-data/predictions";
import { INITIAL_INTERVENTIONS, INITIAL_INTERVENTION_TIMELINES } from "@/mock-data/interventions";
import { INITIAL_ALERTS } from "@/mock-data/alerts";
import { AUDIT_LOGS } from "@/mock-data/audit";
import { MODEL_VERSIONS, MONITORING_SERIES, DRIFT_INDICATORS } from "@/mock-data/model";
import { DATASETS, INITIAL_IMPORTS } from "@/mock-data/datasets";
import { demoDb } from "@/mock-data/store";

loadEnvConfig(process.cwd());

function toId(value: string) {
  return value.replace(/-/g, "_").replace(/\s+/g, "_");
}

function toDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  return new Date(iso);
}

function toDecimal(value: number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return String(value);
}

async function seed() {
  const db = getDb();
  console.log("Seeding ChurnGuard database without deleting existing data...");

  // ---------- Users ----------
  const initialPasswords = new Map<string, string>();
  const userRows: (typeof users.$inferInsert)[] = INITIAL_USERS.map((u) => {
    const password = randomBytes(24).toString("base64url");
    initialPasswords.set(u.email, password);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      passwordHash: createPasswordHash(password),
      role: toId(u.role) as (typeof userRoleEnum.enumValues)[number],
      status: u.status,
      team: u.team ?? null,
      phone: u.phone ?? null,
      mfaEnabled: u.mfaEnabled,
      lastActiveAt: toDate(u.lastActiveAt) ?? new Date(),
      createdAt: toDate(u.createdAt) ?? new Date(),
    };
  });
  const createdUsers = await db
    .insert(users)
    .values(userRows)
    .onConflictDoNothing()
    .returning({ id: users.id, email: users.email });
  if (createdUsers.length) {
    console.info("Initial account credentials (shown only for newly created users):");
    for (const user of createdUsers) {
      const password = initialPasswords.get(user.email);
      if (password) console.info(`${user.email}\t${password}`);
    }
  } else {
    console.info("Initial accounts already exist; their passwords were not changed.");
  }
  console.log(`users created: ${createdUsers.length}`);

  // ---------- Customers + nested health / activity / usage ----------
  const customerRows: (typeof customers.$inferInsert)[] = [];
  const healthRows: (typeof customerHealth.$inferInsert)[] = [];
  const activityRows: (typeof customerActivitySummary.$inferInsert)[] = [];
  const usageRows: (typeof usagePoints.$inferInsert)[] = [];

  for (const c of CUSTOMER_DETAILS) {
    customerRows.push({
      id: c.id,
      name: c.name,
      contactName: c.contactName,
      email: c.email,
      industry: c.industry,
      segment: c.segment,
      plan: c.plan,
      mrr: String(c.mrr),
      tenureMonths: c.tenureMonths,
      accountStatus: c.accountStatus.replace(" ", "_") as (typeof accountStatusEnum.enumValues)[number],
      riskLevel: c.riskLevel as (typeof riskLevelEnum.enumValues)[number],
      churnProbability: String(c.churnProbability),
      assignedCsm: c.assignedCsm,
      lastActivityAt: toDate(c.lastActivityAt) ?? new Date(),
      createdAt: toDate(c.createdAt) ?? new Date(),
      country: c.country,
      seats: c.seats,
      activeSeats: c.activeSeats,
    });

    healthRows.push({
      id: `HLTH-${c.id}`,
      customerId: c.id,
      score: c.health.score,
      riskLevel: c.health.riskLevel as (typeof riskLevelEnum.enumValues)[number],
      churnProbability: String(c.health.churnProbability),
      previousProbability: toDecimal(c.health.previousProbability),
      predictedAt: toDate(c.health.predictedAt) ?? new Date(),
      modelVersion: c.health.modelVersion,
      trend: c.health.trend as (typeof trendDirectionEnum.enumValues)[number],
    });

    activityRows.push({
      id: `ACT-${c.id}`,
      customerId: c.id,
      loginsLast30d: c.activity.loginsLast30d,
      loginFrequencyPerWeek: String(c.activity.loginFrequencyPerWeek),
      featuresAdopted: c.activity.featuresAdopted,
      totalFeatures: c.activity.totalFeatures,
      supportTicketsLast90d: c.activity.supportTicketsLast90d,
      avgResolutionHours: String(c.activity.avgResolutionHours),
      nps: c.activity.nps ?? null,
    });

    for (const u of c.usage) {
      usageRows.push({
        id: `USG-${c.id}-${u.month}`,
        customerId: c.id,
        month: u.month,
        logins: u.logins,
        activeUsers: u.activeUsers,
        featureAdoption: u.featureAdoption,
        supportTickets: u.supportTickets,
        nps: u.nps,
      });
    }
  }

  await db.insert(customers).values(customerRows).onConflictDoNothing();
  await db.insert(customerHealth).values(healthRows).onConflictDoNothing();
  await db.insert(customerActivitySummary).values(activityRows).onConflictDoNothing();
  await db.insert(usagePoints).values(usageRows).onConflictDoNothing();
  console.log(`customers: ${customerRows.length}`);
  console.log(`usage_points: ${usageRows.length}`);

  // ---------- Predictions + factors + reviews + previous ----------
  const predictionRows: (typeof predictions.$inferInsert)[] = [];
  const factorRows: (typeof explanationFactors.$inferInsert)[] = [];
  const reviewRows: (typeof predictionReviews.$inferInsert)[] = [];

  for (const p of PREDICTION_DETAILS) {
    predictionRows.push({
      id: p.id,
      customerId: p.customerId,
      customerName: p.customerName,
      segment: p.segment,
      probability: String(p.probability),
      riskLevel: p.riskLevel as (typeof riskLevelEnum.enumValues)[number],
      modelVersion: p.modelVersion,
      predictedAt: toDate(p.predictedAt) ?? new Date(),
      reviewStatus: p.reviewStatus as (typeof reviewStatusEnum.enumValues)[number],
      reviewer: p.reviewer ?? null,
      actualOutcome: p.actualOutcome ?? null,
    });

    for (const f of (p.factors ?? [])) {
      factorRows.push({
        id: `FAC-${p.id}-${f.id}`,
        predictionId: p.id,
        label: f.label,
        direction: f.direction as (typeof directionEnum.enumValues)[number],
        impact: String(f.impact),
        description: f.description,
      });
    }

    for (const r of (p.reviewHistory ?? [])) {
      reviewRows.push({
        id: r.id,
        predictionId: p.id,
        status: r.status as (typeof reviewStatusEnum.enumValues)[number],
        reviewer: r.reviewer,
        note: r.note,
        at: toDate(r.at) ?? new Date(),
      });
    }

    // previous predictions (base Prediction shape)
    for (const prev of (p.previous ?? [])) {
      predictionRows.push({
        id: prev.id,
        customerId: prev.customerId,
        customerName: prev.customerName,
        segment: prev.segment,
        probability: String(prev.probability),
        riskLevel: prev.riskLevel as (typeof riskLevelEnum.enumValues)[number],
        modelVersion: prev.modelVersion,
        predictedAt: toDate(prev.predictedAt) ?? new Date(),
        reviewStatus: prev.reviewStatus as (typeof reviewStatusEnum.enumValues)[number],
        reviewer: prev.reviewer ?? null,
        actualOutcome: prev.actualOutcome ?? null,
      });
    }
  }

  await db.insert(predictions).values(predictionRows).onConflictDoNothing();
  await db.insert(explanationFactors).values(factorRows).onConflictDoNothing();
  await db.insert(predictionReviews).values(reviewRows).onConflictDoNothing();
  console.log(`predictions: ${predictionRows.length}`);
  console.log(`explanation_factors: ${factorRows.length}`);
  console.log(`prediction_reviews: ${reviewRows.length}`);

  // ---------- Interventions + timelines ----------
  const interventionRows: (typeof interventions.$inferInsert)[] = [];
  const eventRows: (typeof interventionEvents.$inferInsert)[] = [];

  for (const iv of INITIAL_INTERVENTIONS) {
    interventionRows.push({
      id: iv.id,
      customerId: iv.customerId,
      customerName: iv.customerName,
      customerSegment: iv.customerSegment,
      type: interventionTypeValue(iv.type),
      priority: iv.priority as (typeof interventionPriorityEnum.enumValues)[number],
      owner: iv.owner,
      dueDate: toDate(iv.dueDate) ?? new Date(),
      status: toId(iv.status) as (typeof interventionStatusEnum.enumValues)[number],
      description: iv.description,
      notes: iv.notes,
      createdAt: toDate(iv.createdAt) ?? new Date(),
      updatedAt: toDate(iv.updatedAt) ?? new Date(),
      completedAt: toDate(iv.completedAt),
      outcome: (iv.outcome ?? "unknown") as (typeof interventionOutcomeEnum.enumValues)[number],
    });

    const timeline = INITIAL_INTERVENTION_TIMELINES[iv.id] ?? [];
    for (const ev of timeline) {
      eventRows.push({
        id: ev.id,
        interventionId: iv.id,
        type: ev.type,
        description: ev.description,
        actor: ev.actor,
        at: toDate(ev.at) ?? new Date(),
      });
    }
  }

  await db.insert(interventions).values(interventionRows).onConflictDoNothing();
  await db.insert(interventionEvents).values(eventRows).onConflictDoNothing();
  console.log(`interventions: ${interventionRows.length}`);
  console.log(`intervention_events: ${eventRows.length}`);

  // ---------- Alerts ----------
  const alertRows = INITIAL_ALERTS.map((a) => ({
    id: a.id,
    title: a.title,
    description: a.description,
    severity: a.severity as (typeof alertSeverityEnum.enumValues)[number],
    category: toId(a.category) as (typeof alertCategoryEnum.enumValues)[number],
    status: a.status,
    createdAt: toDate(a.createdAt) ?? new Date(),
    relatedCustomerId: a.relatedCustomerId ?? null,
    relatedModule: a.relatedModule ?? null,
    assignee: a.assignee ?? null,
    acknowledgedAt: toDate(a.acknowledgedAt),
    resolvedAt: toDate(a.resolvedAt),
  }));
  await db.insert(alerts).values(alertRows).onConflictDoNothing();
  console.log(`alerts: ${alertRows.length}`);

  // ---------- Audit logs ----------
  const auditRows = AUDIT_LOGS.map((a) => ({
    id: a.id,
    actor: a.actor,
    actorEmail: a.actorEmail,
    action: a.action,
    category: a.category as (typeof auditCategoryEnum.enumValues)[number],
    result: a.result,
    target: a.target,
    at: toDate(a.at) ?? new Date(),
    details: a.metadata ? JSON.stringify(a.metadata) : null,
    ip: a.metadata?.ip ?? null,
  }));
  await db.insert(auditLogs).values(auditRows).onConflictDoNothing();
  console.log(`audit_logs: ${auditRows.length}`);

  // ---------- Model versions ----------
  const modelRows = MODEL_VERSIONS.map((m) => ({
    id: `MOD-${m.version}`,
    version: m.version,
    stage: m.status,
    accuracy: String(m.metrics.accuracy),
    precision: String(m.metrics.precision),
    recall: String(m.metrics.recall),
    f1: String(m.metrics.f1),
    rocAuc: String(m.metrics.rocAuc),
    threshold: String(m.metrics.threshold),
    trainedAt: toDate(m.trainedAt),
    evaluatedAt: toDate(m.evaluatedAt),
    deployedAt: toDate(m.deployedAt),
    deployedBy: null,
    status: m.status,
    metrics: m.metrics,
    notes: m.notes,
  }));
  await db.insert(modelVersions).values(modelRows).onConflictDoNothing();
  console.log(`model_versions: ${modelRows.length}`);

  // ---------- Monitoring series (normalized: one row per metric/date) ----------
  const monitoringRows: (typeof monitoringPoints.$inferInsert)[] = [];
  for (const pt of MONITORING_SERIES) {
    for (const [metric, value] of [
      ["predictions", pt.predictions],
      ["avg_probability", pt.avgProbability],
      ["drift_score", pt.driftScore],
      ["accuracy", pt.accuracy],
    ] as const) {
      monitoringRows.push({
        id: `MON-${pt.date}-${metric}`,
        modelVersion: "v2.4.0",
        metric,
        value: String(value),
        recordedAt: toDate(pt.date) ?? new Date(),
      });
    }
  }
  await db.insert(monitoringPoints).values(monitoringRows).onConflictDoNothing();
  console.log(`monitoring_points: ${monitoringRows.length}`);

  // ---------- Drift metrics ----------
  const driftRows = DRIFT_INDICATORS.map((d) => ({
    id: `DRIFT-${d.feature}`,
    feature: d.feature,
    baseline: String(d.baseline),
    current: String(d.current),
    driftScore: String(d.driftScore),
    status: d.status,
    severity: d.status === "watch" ? "medium" : "low",
  }));
  await db.insert(driftMetrics).values(driftRows).onConflictDoNothing();
  console.log(`drift_metrics: ${driftRows.length}`);

  // ---------- Datasets ----------
  const datasetRows = DATASETS.map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description ?? null,
    source: d.source,
    type: d.source,
    rows: d.recordCount,
    size: `${Math.round(d.recordCount / 1000)}K`,
    lastImported: toDate(d.lastImportedAt),
    status: "ready",
  }));
  await db.insert(datasets).values(datasetRows).onConflictDoNothing();
  console.log(`datasets: ${datasetRows.length}`);

  // ---------- Imports ----------
  const importRows = INITIAL_IMPORTS.map((imp) => ({
    id: imp.id,
    datasetName: imp.datasetName,
    fileName: imp.fileName,
    uploadedBy: imp.uploadedBy,
    records: imp.totalRecords,
    accepted: imp.successfulRecords,
    rejected: imp.rejectedRecords,
    status: imp.status,
    errorSummary: imp.errorSummary ?? null,
    durationSeconds: imp.durationSeconds,
    startedAt: toDate(imp.uploadedAt) ?? new Date(),
  }));
  await db.insert(imports).values(importRows).onConflictDoNothing();
  console.log(`imports: ${importRows.length}`);

  // ---------- Settings ----------
  await db.insert(settings).values([
    { key: "app_settings", value: JSON.stringify(demoDb.settings) },
    { key: "org_name", value: "ChurnGuard" },
    { key: "plan_tier", value: "Enterprise" },
    { key: "support_email", value: "support@churnguard.example" },
    { key: "risk_threshold_high", value: "0.7" },
    { key: "risk_threshold_medium", value: "0.4" },
    { key: "notifications_email", value: "true" },
    { key: "notifications_slack", value: "false" },
    { key: "notifications_webhook", value: "false" },
  ]).onConflictDoNothing();
  console.log("settings: 9");

  console.log("Seed complete.");
}

export { seed };

if (require.main === module) {
  seed()
    .then(async () => {
      await closeDb();
    })
    .catch(async (err: unknown) => {
      console.error(err);
      await closeDb();
      process.exitCode = 1;
    });
}

function interventionTypeValue(value: (typeof INITIAL_INTERVENTIONS)[number]["type"]) {
  const values = {
    "Customer follow-up": "Customer_follow_up",
    "Renewal discussion": "Renewal_discussion",
    "Technical assistance": "Technical_assistance",
    "Discount / retention offer": "Discount_retention_offer",
    "Customer training": "Customer_training",
    "Account review": "Account_review",
  } as const;
  return values[value] as (typeof interventionTypeEnum.enumValues)[number];
}
