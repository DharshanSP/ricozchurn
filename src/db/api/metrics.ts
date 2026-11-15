import "server-only";

import {
  and,
  desc,
  eq,
  gte,
  inArray,
} from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import {
  alerts,
  auditLogs,
  customerActivitySummary,
  customers,
  datasets,
  driftMetrics,
  imports,
  interventions,
  modelVersions,
  monitoringPoints,
  predictions,
} from "@/db/schema";
import type { ActivityItem, ChurnTrendSeriesPoint, KpiMetric } from "@/types/dashboard";
import type { ModelInfo, ModelMetrics, ModelMonitoringSummary, ModelStatus, ModelVersion, MonitoringPoint, DriftIndicator } from "@/types/model";
import type { ReportPayload } from "@/types/analytics";
import type { RiskLevel } from "@/types/common";
import type { RiskDistributionSlice, SegmentRiskRow, TenureRiskRow, ActivityRiskRow, RiskTrendPoint } from "@/types/risk";
import { REPORTS } from "@/mock-data/analytics";
import {
  buildRiskDistribution,
  buildSegmentRisk,
  buildTenureRisk,
} from "@/mock-data/risk";
import { mapCustomer, mapAlert } from "./serializers";
import { asRecord, DataApiError, dateToIso } from "./shared";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function numberValue(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string): string {
  return new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" })
    .format(new Date(`${key}-01T00:00:00.000Z`));
}

function groupByMonth<T>(rows: T[], getDate: (row: T) => Date | null) {
  const grouped = new Map<string, T[]>();
  for (const row of rows) {
    const date = getDate(row);
    if (!date) continue;
    const key = monthKey(date);
    grouped.set(key, [...(grouped.get(key) ?? []), row]);
  }
  return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export async function getRiskAnalysis(): Promise<{
  distribution: RiskDistributionSlice[];
  segments: SegmentRiskRow[];
  tenure: TenureRiskRow[];
  activity: ActivityRiskRow[];
  trend: RiskTrendPoint[];
  highRiskCustomers: ReturnType<typeof mapCustomer>[];
}> {
  const database = getDb();
  const [customerRows, activityRows, predictionRows] = await Promise.all([
    database.select().from(customers),
    database
      .select({
        customerId: customerActivitySummary.customerId,
        logins: customerActivitySummary.loginsLast30d,
      })
      .from(customerActivitySummary),
    database.select().from(predictions).orderBy(desc(predictions.predictedAt)),
  ]);
  const customerDtos = customerRows.map(mapCustomer);
  const buckets = [
    { bucket: "< 50 logins", min: 0, max: 50 },
    { bucket: "50–150", min: 50, max: 150 },
    { bucket: "150–400", min: 150, max: 400 },
    { bucket: "400–1k", min: 400, max: 1000 },
    { bucket: "1k+", min: 1000, max: Number.MAX_SAFE_INTEGER },
  ];
  const activityById = new Map(activityRows.map((row) => [row.customerId, row.logins]));
  const activity = buckets.map((bucket) => {
    const matches = customerDtos.filter((customer) => {
      const logins = activityById.get(customer.id) ?? 0;
      return logins >= bucket.min && logins < bucket.max;
    });
    const avg = matches.length
      ? matches.reduce((total, customer) => total + customer.churnProbability, 0) / matches.length
      : 0;
    return {
      bucket: bucket.bucket,
      customers: matches.length,
      avgChurnProbability: Number((avg * 100).toFixed(1)),
    };
  }).filter((row) => row.customers > 0);

  const grouped = groupByMonth(predictionRows, (row) => row.predictedAt);
  const trend = grouped.slice(-12).map(([month, rows]) => {
    const counts: Record<RiskLevel, number> = { high: 0, medium: 0, low: 0 };
    for (const row of rows) counts[row.riskLevel] += 1;
    return { month: monthLabel(month), ...counts };
  });
  return {
    distribution: buildRiskDistribution(customerDtos),
    segments: buildSegmentRisk(customerDtos),
    tenure: buildTenureRisk(customerDtos),
    activity,
    trend,
    highRiskCustomers: customerDtos
      .filter((customer) => customer.riskLevel === "high")
      .sort((a, b) => b.churnProbability - a.churnProbability),
  };
}

export async function getDashboard() {
  const database = getDb();
  const [customerRows, interventionRows, predictionRows, alertRows, auditRows, risk] =
    await Promise.all([
      database.select().from(customers),
      database.select().from(interventions),
      database.select().from(predictions).orderBy(desc(predictions.predictedAt)),
      database.select().from(alerts)
        .where(and(inArray(alerts.severity, ["critical", "high"]), inArray(alerts.status, ["open", "acknowledged"])))
        .orderBy(desc(alerts.createdAt))
        .limit(6),
      database.select().from(auditLogs).orderBy(desc(auditLogs.at)).limit(8),
      getRiskAnalysis(),
    ]);

  const customerDtos = customerRows.map(mapCustomer);
  const total = customerDtos.length;
  const countRisk = (level: RiskLevel) =>
    customerDtos.filter((customer) => customer.riskLevel === level).length;
  const completed = interventionRows.filter((item) => item.status === "completed");
  const inProgress = interventionRows.filter((item) => item.status === "in_progress").length;
  const retained = new Set(
    completed.filter((item) => item.outcome === "retained").map((item) => item.customerId)
  ).size;
  const churned = customerDtos.filter((customer) => customer.accountStatus === "Churned").length;
  const kpis: KpiMetric[] = [
    kpi("total-customers", "Total customers", total, "number", "Accounts in the database", true),
    kpi("high-risk", "High-risk customers", countRisk("high"), "number", "Accounts currently classified as high risk", false),
    kpi("medium-risk", "Medium-risk customers", countRisk("medium"), "number", "Accounts currently classified as medium risk", true),
    kpi("low-risk", "Low-risk customers", countRisk("low"), "number", "Accounts currently classified as low risk", true),
    kpi("churn-rate", "Overall churn rate", total ? (churned / total) * 100 : 0, "percent", "Churned accounts as a share of the customer base", false),
    kpi("active-interventions", "Active interventions", inProgress, "number", "Retention interventions in progress", true),
    kpi("completed-interventions", "Completed interventions", completed.length, "number", "Interventions completed with an outcome recorded", true),
    kpi("retained-customers", "Retained customers", retained, "number", "Customers retained after completed interventions", true),
  ];
  const churnTrend: ChurnTrendSeriesPoint[] = groupByMonth(
    predictionRows,
    (row) => row.predictedAt
  ).slice(-12).map(([month, rows]) => ({
    label: monthLabel(month),
    churnRate: Number((rows.reduce((sum, row) => sum + Number(row.probability), 0) / rows.length * 100).toFixed(1)),
  }));
  const statusCounts = new Map<string, Record<string, number>>();
  for (const item of interventionRows) {
    const key = item.createdAt ? monthKey(item.createdAt) : monthKey(new Date());
    const row = statusCounts.get(key) ?? { planned: 0, inProgress: 0, completed: 0, cancelled: 0 };
    const field = item.status === "in_progress" ? "inProgress" : item.status ?? "planned";
    row[field] = (row[field] ?? 0) + 1;
    statusCounts.set(key, row);
  }
  const interventionPerformance = [...statusCounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, counts]) => ({ status: monthLabel(month), ...counts }));
  const activity: ActivityItem[] = auditRows.map((row) => {
    const category = row.category;
    const type: ActivityItem["type"] =
      category === "intervention"
        ? row.action.toLowerCase().includes("completed")
          ? "intervention-completed"
          : "intervention-assigned"
        : category === "data-import"
          ? "import"
          : category === "prediction"
            ? "prediction"
            : "model-update";
    return {
      id: row.id,
      type,
      title: row.action,
      description: `${row.actor} · ${row.target}`,
      at: dateToIso(row.at),
      href: category === "intervention" ? "/interventions" : category === "data-import" ? "/data-management" : "/audit-logs",
    };
  });
  return {
    kpis,
    churnTrend,
    riskDistribution: risk.distribution,
    segmentRisk: risk.segments,
    interventionPerformance,
    activity,
    criticalAlerts: alertRows.map(mapAlert),
  };
}

function kpi(
  id: string,
  label: string,
  value: number,
  format: KpiMetric["format"],
  hint: string,
  positiveIsGood: boolean
): KpiMetric {
  return {
    id,
    label,
    value,
    format,
    change: null,
    changeLabel: "",
    trend: "flat",
    positiveIsGood,
    hint,
  };
}

export async function getModelVersions(): Promise<ModelVersion[]> {
  const rows = await getDb().select().from(modelVersions).orderBy(desc(modelVersions.trainedAt));
  return rows.map((row) => mapModelVersion(row));
}

export async function activateModelVersion(
  input: unknown,
  actor: { name: string }
): Promise<ModelVersion> {
  const { version } = z.object({
    version: z.string().min(1).max(80),
  }).parse(asRecord(input));
  const database = getDb();
  return database.transaction(async (transaction) => {
    const [target] = await transaction
      .select()
      .from(modelVersions)
      .where(eq(modelVersions.version, version))
      .limit(1);
    if (!target) throw new DataApiError(`Model version ${version} was not found.`, 404);
    if (target.status === "failed") {
      throw new DataApiError("A failed model version cannot be activated.", 409);
    }

    await transaction
      .update(modelVersions)
      .set({ status: "archived" })
      .where(eq(modelVersions.status, "production"));
    const [activated] = await transaction
      .update(modelVersions)
      .set({
        status: "production",
        stage: "production",
        deployedAt: new Date(),
        deployedBy: actor.name,
      })
      .where(eq(modelVersions.version, version))
      .returning();
    if (!activated) throw new Error(`Could not activate model version ${version}.`);
    return mapModelVersion(activated);
  });
}

function mapModelVersion(row: typeof modelVersions.$inferSelect): ModelVersion {
  const metrics = isRecord(row.metrics) ? row.metrics : {};
  const confusion = isRecord(metrics.confusionMatrix) ? metrics.confusionMatrix : {};
  const values: ModelMetrics = {
    accuracy: numberValue(metrics.accuracy, numberValue(row.accuracy)),
    precision: numberValue(metrics.precision, numberValue(row.precision)),
    recall: numberValue(metrics.recall, numberValue(row.recall)),
    f1: numberValue(metrics.f1, numberValue(row.f1)),
    rocAuc: numberValue(metrics.rocAuc, numberValue(row.rocAuc)),
    threshold: numberValue(metrics.threshold, numberValue(row.threshold)),
    confusionMatrix: {
      truePositive: numberValue(confusion.truePositive),
      falsePositive: numberValue(confusion.falsePositive),
      trueNegative: numberValue(confusion.trueNegative),
      falseNegative: numberValue(confusion.falseNegative),
    },
  };
  return {
    version: row.version,
    trainedAt: row.trainedAt?.toISOString() ?? "",
    evaluatedAt: row.evaluatedAt?.toISOString() ?? "",
    deployedAt: row.deployedAt?.toISOString() ?? null,
    status: (row.status ?? "archived") as ModelStatus,
    metrics: values,
    notes: row.notes ?? "",
  };
}

export async function getModelOverview(): Promise<ModelInfo> {
  const database = getDb();
  const [versions, predictionsRows, datasetRows] = await Promise.all([
    database.select().from(modelVersions).orderBy(desc(modelVersions.deployedAt)),
    database.select({ predictedAt: predictions.predictedAt }).from(predictions).orderBy(desc(predictions.predictedAt)).limit(1),
    database.select({ id: datasets.id }).from(datasets).orderBy(desc(datasets.lastImported)).limit(1),
  ]);
  const current = versions.find((item) => item.status === "production") ?? versions[0];
  if (!current) throw new Error("No model version is configured in the database.");
  return {
    name: "Customer churn model",
    version: current.version,
    status: (current.status ?? "archived") as ModelStatus,
    algorithm: "Model algorithm not recorded",
    lastTrainedAt: current.trainedAt?.toISOString() ?? "",
    lastEvaluatedAt: current.evaluatedAt?.toISOString() ?? "",
    lastPredictionAt: predictionsRows[0]?.predictedAt?.toISOString() ?? "",
    datasetVersion: datasetRows[0]?.id ?? "",
    owner: current.deployedBy ?? "Model operations",
  };
}

export async function getMonitoringSeries(): Promise<MonitoringPoint[]> {
  const rows = await getDb()
    .select()
    .from(monitoringPoints)
    .orderBy(monitoringPoints.recordedAt);
  const grouped = new Map<string, MonitoringPoint>();
  for (const row of rows) {
    const date = dateToIso(row.recordedAt).slice(0, 10);
    const point = grouped.get(date) ?? {
      date,
      predictions: 0,
      avgProbability: 0,
      driftScore: 0,
      accuracy: 0,
    };
    const value = Number(row.value);
    if (row.metric === "predictions") point.predictions = value;
    if (row.metric === "avg_probability") point.avgProbability = value;
    if (row.metric === "drift_score") point.driftScore = value;
    if (row.metric === "accuracy") point.accuracy = value;
    grouped.set(date, point);
  }
  return [...grouped.values()];
}

export async function getDriftIndicators(): Promise<DriftIndicator[]> {
  const rows = await getDb().select().from(driftMetrics).orderBy(desc(driftMetrics.driftScore));
  return rows.map((row) => ({
    feature: row.feature,
    baseline: numberValue(row.baseline),
    current: numberValue(row.current),
    driftScore: Number(row.driftScore),
    status: (row.status ?? "stable") as DriftIndicator["status"],
  }));
}

export async function getMonitoringSummary(): Promise<ModelMonitoringSummary> {
  const database = getDb();
  const since24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const staleBefore = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [predictionRows, driftRows, pointRows] = await Promise.all([
    database.select().from(predictions).where(gte(predictions.predictedAt, since24Hours)),
    database.select().from(driftMetrics),
    database.select({ recordedAt: monitoringPoints.recordedAt }).from(monitoringPoints).orderBy(desc(monitoringPoints.recordedAt)).limit(1),
  ]);
  const allPredictions = await database.select().from(predictions);
  const stalePredictions = allPredictions.filter((row) => !row.predictedAt || row.predictedAt < staleBefore).length;
  const driftStatus = driftRows.some((row) => row.status === "drift")
    ? "drift"
    : driftRows.some((row) => row.status === "watch")
      ? "watch"
      : "stable";
  const highRiskShare = allPredictions.length
    ? allPredictions.filter((row) => row.riskLevel === "high").length / allPredictions.length
    : 0;
  const warnings: string[] = [];
  if (stalePredictions) warnings.push(`${stalePredictions} predictions are more than seven days old.`);
  if (driftStatus !== "stable") warnings.push(`Feature drift status is ${driftStatus}.`);
  return {
    lastCheckAt: pointRows[0]?.recordedAt?.toISOString() ?? "",
    predictionVolume24h: predictionRows.length,
    stalePredictions,
    highRiskShare: Number((highRiskShare * 100).toFixed(1)),
    driftStatus,
    warnings,
  };
}

export async function getReports() {
  return REPORTS;
}

export async function getReportPayload(input: unknown): Promise<ReportPayload> {
  const { reportId } = z.object({ reportId: z.string().min(1).max(100) }).parse(asRecord(input));
  const database = getDb();
  const generatedAt = new Date().toISOString();
  if (!REPORTS.some((report) => report.id === reportId)) {
    throw new DataApiError(`Unknown report: ${reportId}`, 404);
  }
  if (reportId === "high-risk-customers") {
    const rows = await database.select().from(customers).where(eq(customers.riskLevel, "high")).orderBy(desc(customers.churnProbability));
    const data = rows.map(mapCustomer).map((customer) => ({
      "Customer ID": customer.id,
      Customer: customer.name,
      Segment: customer.segment,
      "Churn probability (%)": Number((customer.churnProbability * 100).toFixed(1)),
      "MRR ($)": customer.mrr,
      "Assigned CSM": customer.assignedCsm,
    }));
    return payload(reportId, generatedAt, ["Customer ID", "Customer", "Segment", "Churn probability (%)", "MRR ($)", "Assigned CSM"], data, data.map((item) => ({ label: item.Customer, value: item["Churn probability (%)"] })), [
      { label: "High-risk accounts", value: String(data.length) },
      { label: "Combined MRR", value: `$${data.reduce((sum, item) => sum + item["MRR ($)"], 0).toLocaleString()}` },
      { label: "Source", value: "PostgreSQL customer records" },
    ]);
  }
  if (reportId === "churn-by-segment") {
    const rows = (await database.select().from(customers)).map(mapCustomer);
    const segments = [...new Set(rows.map((customer) => customer.segment))];
    const data = segments.map((segment) => {
      const accounts = rows.filter((customer) => customer.segment === segment);
      const high = accounts.filter((customer) => customer.riskLevel === "high");
      return {
        Segment: segment,
        Accounts: accounts.length,
        "High risk": high.length,
        "Churn rate (%)": accounts.length ? Number(((high.length / accounts.length) * 100).toFixed(1)) : 0,
        "MRR at risk ($)": high.reduce((sum, customer) => sum + customer.mrr, 0),
      };
    });
    return payload(reportId, generatedAt, ["Segment", "Accounts", "High risk", "Churn rate (%)", "MRR at risk ($)"], data, data.map((item) => ({ label: item.Segment, value: item["Churn rate (%)"] })), [
      { label: "Segments reported", value: String(data.length) },
      { label: "Accounts", value: String(rows.length) },
      { label: "Source", value: "PostgreSQL customer records" },
    ]);
  }
  if (reportId === "intervention-effectiveness") {
    const rows = await database.select().from(interventions);
    const types = [...new Set(rows.map((row) => row.type))];
    const data = types.map((type) => {
      const items = rows.filter((row) => row.type === type);
      const completed = items.filter((row) => row.status === "completed");
      const retained = completed.filter((row) => row.outcome === "retained").length;
      return {
        "Intervention type": type.replaceAll("_", " "),
        Created: items.length,
        Completed: completed.length,
        Retained: retained,
        "Retention rate (%)": completed.length ? Number(((retained / completed.length) * 100).toFixed(1)) : 0,
      };
    });
    return payload(reportId, generatedAt, ["Intervention type", "Created", "Completed", "Retained", "Retention rate (%)"], data, data.map((item) => ({ label: item["Intervention type"], value: item["Retention rate (%)"] })), [
      { label: "Interventions tracked", value: String(rows.length) },
      { label: "Completed", value: String(rows.filter((item) => item.status === "completed").length) },
      { label: "Source", value: "PostgreSQL intervention records" },
    ]);
  }
  if (reportId === "model-performance") {
    const versions = await getModelVersions();
    const data = versions.map((item) => ({
      Version: item.version,
      Status: item.status,
      Accuracy: item.metrics.accuracy,
      Precision: item.metrics.precision,
      Recall: item.metrics.recall,
      "ROC AUC": item.metrics.rocAuc,
    }));
    return payload(reportId, generatedAt, ["Version", "Status", "Accuracy", "Precision", "Recall", "ROC AUC"], data, data.map((item) => ({ label: item.Version, value: item.Accuracy * 100 })), [
      { label: "Model versions", value: String(data.length) },
      { label: "Source", value: "PostgreSQL model records" },
    ]);
  }
  if (reportId === "data-import-quality") {
    const rows = await database.select().from(imports).orderBy(desc(imports.startedAt));
    const data = rows.map((item) => ({
      Import: item.id,
      Dataset: item.datasetName,
      File: item.fileName,
      Records: item.records,
      Accepted: item.accepted,
      Rejected: item.rejected,
      Status: item.status ?? "queued",
    }));
    return payload(reportId, generatedAt, ["Import", "Dataset", "File", "Records", "Accepted", "Rejected", "Status"], data, data.map((item) => ({ label: item.Dataset, value: item.Accepted })), [
      { label: "Imports", value: String(data.length) },
      { label: "Records", value: String(data.reduce((sum, item) => sum + item.Records, 0)) },
      { label: "Source", value: "PostgreSQL import records" },
    ]);
  }
  if (reportId === "overall-churn" || reportId === "retention-trends") {
    const rows = await database.select().from(predictions).orderBy(desc(predictions.predictedAt));
    const data = groupByMonth(rows, (row) => row.predictedAt).slice(-12).map(([month, items]) => {
      const average = items.length
        ? Number((items.reduce((sum, item) => sum + Number(item.probability), 0) / items.length * 100).toFixed(1))
        : 0;
      return { Month: monthLabel(month), "Churn rate (%)": average, Predictions: items.length };
    });
    return payload(reportId, generatedAt, ["Month", "Churn rate (%)", "Predictions"], data, data.map((item) => ({ label: item.Month, value: item["Churn rate (%)"] })), [
      { label: "Periods reported", value: String(data.length) },
      { label: "Source", value: "PostgreSQL prediction records" },
    ]);
  }
  throw new Error(`Report ${reportId} is not implemented.`);
}

function payload(
  reportId: string,
  generatedAt: string,
  columns: string[],
  rows: Record<string, string | number>[],
  series: ReportPayload["series"],
  summary: ReportPayload["summary"]
): ReportPayload {
  return { reportId, generatedAt, sample: false, columns, rows, series, summary };
}
