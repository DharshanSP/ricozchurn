import "server-only";

import { randomBytes, randomUUID } from "node:crypto";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  or,
  type SQL,
} from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import { createPasswordHash } from "@/db/auth";
import {
  alertCategoryEnum,
  auditCategoryEnum,
  alerts,
  auditLogs,
  customers,
  datasets,
  imports,
  settings,
  userRoleEnum,
  users,
} from "@/db/schema";
import type { AlertRecord, AlertStatus } from "@/types/alert";
import type { AppUser, SessionUser } from "@/types/user";
import type { AuditCategory, AuditLog, AuditResult } from "@/types/audit";
import type { AppSettings } from "@/types/settings";
import type {
  DataSummary,
  Dataset,
  ImportRecord,
  ImportValidationReport,
} from "@/types/dataset";
import { DataApiError, asRecord } from "./shared";
import { mapAlert, mapAppUser, mapAuditLog, mapDataset, mapImport } from "./serializers";

export async function listAlerts(input: unknown): Promise<AlertRecord[]> {
  const query = z.object({
    search: z.string().max(200).optional(),
    status: z.enum(["open", "acknowledged", "resolved", "all"]).optional(),
    severity: z.enum(["critical", "high", "medium", "low", "info", "all"]).optional(),
    category: z.enum([
      "high-churn-risk",
      "new-high-risk",
      "overdue-intervention",
      "failed-import",
      "stale-predictions",
      "model-performance",
      "data-drift",
      "all",
    ]).optional(),
  }).parse(input ?? {});
  const conditions: SQL[] = [];
  if (query.search) {
    const search = `%${query.search.trim()}%`;
    const matches = or(
      ilike(alerts.id, search),
      ilike(alerts.title, search),
      ilike(alerts.description, search)
    );
    if (matches) conditions.push(matches);
  }
  if (query.status && query.status !== "all") conditions.push(eq(alerts.status, query.status));
  if (query.severity && query.severity !== "all") {
    conditions.push(eq(alerts.severity, query.severity));
  }
  if (query.category && query.category !== "all") {
    conditions.push(eq(alerts.category, query.category.replaceAll("-", "_") as (typeof alertCategoryEnum.enumValues)[number]));
  }

  const rows = await getDb()
    .select()
    .from(alerts)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(alerts.createdAt));
  return rows.map(mapAlert);
}

export async function getAlertCounts() {
  const counts = await getDb()
    .select({ status: alerts.status, count: count() })
    .from(alerts)
    .groupBy(alerts.status);
  const result = { open: 0, acknowledged: 0, resolved: 0 };
  for (const row of counts) {
    if (row.status) result[row.status] = Number(row.count);
  }
  return { ...result, unread: result.open + result.acknowledged };
}

export async function updateAlert(input: unknown): Promise<AlertRecord> {
  const values = z.object({
    id: z.string().min(1).max(200),
    patch: z.object({
      status: z.enum(["open", "acknowledged", "resolved"]).optional(),
      assignee: z.string().max(200).nullable().optional(),
    }),
  }).parse(asRecord(input));
  const [current] = await getDb()
    .select()
    .from(alerts)
    .where(eq(alerts.id, values.id))
    .limit(1);
  if (!current) throw new DataApiError(`Alert ${values.id} was not found.`, 404);
  const now = new Date();
  const [updated] = await getDb()
    .update(alerts)
    .set({
      ...values.patch,
      acknowledgedAt:
        values.patch.status === "acknowledged" && !current.acknowledgedAt
          ? now
          : current.acknowledgedAt,
      resolvedAt: values.patch.status === "resolved" ? now : current.resolvedAt,
    })
    .where(eq(alerts.id, values.id))
    .returning();
  return mapAlert(updated);
}

export async function acknowledgeOpenAlerts(): Promise<number> {
  const updated = await getDb()
    .update(alerts)
    .set({ status: "acknowledged", acknowledgedAt: new Date() })
    .where(eq(alerts.status, "open"))
    .returning({ id: alerts.id });
  return updated.length;
}

export async function listUsers(input: unknown): Promise<AppUser[]> {
  const query = z.object({
    search: z.string().max(200).optional(),
    role: z.enum(["super-admin", "admin", "analyst", "csm", "viewer", "all"]).optional(),
    status: z.enum(["active", "inactive", "invited", "all"]).optional(),
  }).parse(input ?? {});
  const conditions: SQL[] = [];
  if (query.search) {
    const search = `%${query.search.trim()}%`;
    const matches = or(
      ilike(users.name, search),
      ilike(users.email, search),
      ilike(users.team, search)
    );
    if (matches) conditions.push(matches);
  }
  if (query.role && query.role !== "all") {
    conditions.push(eq(users.role, query.role.replace("-", "_") as (typeof userRoleEnum.enumValues)[number]));
  }
  if (query.status && query.status !== "all") conditions.push(eq(users.status, query.status));
  const rows = await getDb()
    .select()
    .from(users)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(users.name));
  return rows.map(mapAppUser);
}

export async function createUser(input: unknown): Promise<AppUser & { initialPassword?: string }> {
  const values = z.object({
    name: z.string().trim().min(1).max(160),
    email: z.string().trim().email().max(320),
    role: z.enum(["super-admin", "admin", "analyst", "csm", "viewer"]),
    team: z.string().trim().max(160),
    phone: z.string().trim().max(80),
    sendInvite: z.boolean(),
  }).parse(asRecord(input));
  const database = getDb();
  const email = values.email.toLowerCase();
  const [existing] = await database.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) throw new DataApiError("A user with this email already exists.", 409);

  const initialPassword = values.sendInvite ? undefined : randomBytes(18).toString("base64url");
  const [created] = await database.insert(users).values({
    id: `USR-${randomUUID()}`,
    name: values.name,
    email,
    role: values.role.replace("-", "_") as (typeof userRoleEnum.enumValues)[number],
    status: values.sendInvite ? "invited" : "active",
    passwordHash: initialPassword ? createPasswordHash(initialPassword) : null,
    team: values.team,
    phone: values.phone,
    mfaEnabled: false,
  }).returning();
  if (!created) throw new Error("The new user record was not returned by the database.");
  return {
    ...mapAppUser(created),
    ...(initialPassword ? { initialPassword } : {}),
  };
}

export async function updateUser(input: unknown): Promise<AppUser> {
  const values = z.object({
    id: z.string().min(1).max(200),
    patch: z.object({
      role: z.enum(["super-admin", "admin", "analyst", "csm", "viewer"]).optional(),
      status: z.enum(["active", "inactive", "invited"]).optional(),
      team: z.string().max(160).optional(),
      name: z.string().trim().min(1).max(160).optional(),
    }),
  }).parse(asRecord(input));
  const patch = {
    ...(values.patch.name !== undefined ? { name: values.patch.name } : {}),
    ...(values.patch.team !== undefined ? { team: values.patch.team } : {}),
    ...(values.patch.status !== undefined ? { status: values.patch.status } : {}),
    ...(values.patch.role
      ? {
          role: values.patch.role.replace("-", "_") as
            (typeof userRoleEnum.enumValues)[number],
        }
      : {}),
  };
  const [updated] = await getDb()
    .update(users)
    .set(patch)
    .where(eq(users.id, values.id))
    .returning();
  if (!updated) throw new DataApiError(`User ${values.id} was not found.`, 404);
  return mapAppUser(updated);
}

export async function toggleUserStatus(input: unknown): Promise<AppUser> {
  const { id } = z.object({ id: z.string().min(1).max(200) }).parse(asRecord(input));
  const [current] = await getDb().select().from(users).where(eq(users.id, id)).limit(1);
  if (!current) throw new DataApiError(`User ${id} was not found.`, 404);
  const status = current.status === "active" ? "inactive" : "active";
  return updateUser({ id, patch: { status } });
}

export async function listAuditLogs(input: unknown): Promise<AuditLog[]> {
  const query = z.object({
    search: z.string().max(200).optional(),
    category: z.enum([
      "authentication",
      "user-management",
      "data-import",
      "prediction",
      "intervention",
      "export",
      "configuration",
      "all",
    ]).optional(),
    result: z.enum(["success", "failure", "all"]).optional(),
    sortDirection: z.enum(["asc", "desc"]).optional(),
  }).parse(input ?? {});
  const conditions: SQL[] = [];
  if (query.search) {
    const search = `%${query.search.trim()}%`;
    const matches = or(
      ilike(auditLogs.actor, search),
      ilike(auditLogs.actorEmail, search),
      ilike(auditLogs.action, search),
      ilike(auditLogs.target, search),
      ilike(auditLogs.id, search)
    );
    if (matches) conditions.push(matches);
  }
  if (query.category && query.category !== "all") {
    conditions.push(eq(auditLogs.category, query.category as (typeof auditCategoryEnum.enumValues)[number]));
  }
  if (query.result && query.result !== "all") conditions.push(eq(auditLogs.result, query.result));
  const rows = await getDb()
    .select()
    .from(auditLogs)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(query.sortDirection === "asc" ? asc(auditLogs.at) : desc(auditLogs.at));
  return rows.map(mapAuditLog);
}

export async function listDatasets(): Promise<Dataset[]> {
  const rows = await getDb().select().from(datasets).orderBy(asc(datasets.name));
  return rows.map(mapDataset);
}

export async function listImports(): Promise<ImportRecord[]> {
  const rows = await getDb().select().from(imports).orderBy(desc(imports.startedAt));
  return rows.map(mapImport);
}

export async function getDataSummary(): Promise<DataSummary> {
  const [datasetRows, importRows] = await Promise.all([
    getDb().select().from(datasets),
    getDb().select().from(imports),
  ]);
  const lastImported = importRows
    .map((item) => item.startedAt)
    .filter((date): date is Date => date !== null)
    .sort((a, b) => b.getTime() - a.getTime())[0];
  const successfulImports = importRows.filter((item) =>
    item.status === "completed" || item.status === "completed-with-errors"
  ).length;
  const failedImports = importRows.filter((item) => item.status === "failed").length;
  const freshnessDays = lastImported
    ? Math.max(0, Math.floor((Date.now() - lastImported.getTime()) / 86_400_000))
    : 0;
  return {
    totalDatasets: datasetRows.length,
    successfulImports,
    failedImports,
    lastImportAt: lastImported?.toISOString() ?? "",
    freshnessDays,
    totalRecords: datasetRows.reduce((total, item) => total + item.rows, 0),
  };
}

export async function getValidationReport(input: unknown): Promise<ImportValidationReport> {
  const { importId } = z.object({ importId: z.string().min(1).max(200) }).parse(asRecord(input));
  const [record] = await getDb().select().from(imports).where(eq(imports.id, importId)).limit(1);
  if (!record) throw new DataApiError(`Import ${importId} was not found.`, 404);
  const issues = record.errorSummary
    ? [{ row: 0, column: "record", type: "missing" as const, message: record.errorSummary, severity: "error" as const }]
    : [];
  return {
    importId,
    issues,
    missingValues: {},
    duplicates: 0,
    totalRecords: record.records,
    validRecords: record.accepted,
  };
}

export async function createImport(input: unknown, actor: SessionUser): Promise<ImportRecord> {
  const values = z.object({
    fileName: z.string().trim().min(1).max(255),
    datasetName: z.string().trim().min(1).max(200),
  }).parse(asRecord(input));
  const database = getDb();
  const [dataset] = await database.select().from(datasets).where(eq(datasets.name, values.datasetName)).limit(1);
  if (!dataset) throw new DataApiError(`Dataset ${values.datasetName} was not found.`, 404);
  const [record] = await database.insert(imports).values({
    id: `IMP-${randomUUID()}`,
    datasetName: dataset.name,
    fileName: values.fileName,
    uploadedBy: actor.name,
    records: 0,
    accepted: 0,
    rejected: 0,
    status: "queued",
    startedAt: new Date(),
  }).returning();
  if (!record) throw new Error("The new import record was not returned by the database.");
  return mapImport(record);
}

export async function getSettings(): Promise<AppSettings> {
  const [row] = await getDb().select({ value: settings.value }).from(settings).where(eq(settings.key, "app_settings")).limit(1);
  if (!row) {
    throw new DataApiError("Application settings are not initialized. Run the database seed command.", 503);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.value);
  } catch (error) {
    throw new DataApiError(`Application settings contain invalid JSON: ${String(error)}`, 500);
  }
  return validateSettings(parsed);
}

export async function updateRiskThresholds(input: unknown, actor: SessionUser): Promise<AppSettings> {
  const thresholds = z.object({
    high: z.number().min(0).max(1),
    medium: z.number().min(0).max(1),
  }).refine((value) => value.high > value.medium, "High-risk threshold must be greater than medium-risk threshold.")
    .parse(input);
  const current = await getSettings();
  const updated: AppSettings = {
    ...current,
    risk: { thresholds, updatedAt: new Date().toISOString(), updatedBy: actor.name },
  };
  await saveSettings(updated);
  return updated;
}

export async function updateSettings(input: unknown, actor: SessionUser): Promise<AppSettings> {
  const patch = asRecord(input) as Partial<AppSettings>;
  const current = await getSettings();
  const updated: AppSettings = {
    ...current,
    ...patch,
    organization: { ...current.organization, ...(patch.organization ?? {}) },
    notifications: { ...current.notifications, ...(patch.notifications ?? {}) },
    imports: { ...current.imports, ...(patch.imports ?? {}) },
    security: { ...current.security, ...(patch.security ?? {}) },
    model: { ...current.model, ...(patch.model ?? {}) },
    risk: current.risk,
  };
  const validated = validateSettings(updated);
  await saveSettings(validated);
  return validated;
}

async function saveSettings(value: AppSettings): Promise<void> {
  await getDb()
    .insert(settings)
    .values({ key: "app_settings", value: JSON.stringify(value) })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value: JSON.stringify(value) },
    });
}

function validateSettings(value: unknown): AppSettings {
  return z.object({
    organization: z.object({
      name: z.string(),
      domain: z.string(),
      industry: z.string(),
      timezone: z.string(),
      dateFormat: z.string(),
      currency: z.string(),
    }),
    risk: z.object({
      thresholds: z.object({ high: z.number(), medium: z.number() }),
      updatedAt: z.string(),
      updatedBy: z.string(),
    }),
    notifications: z.object({
      emailAlerts: z.boolean(),
      criticalOnly: z.boolean(),
      highRiskDigest: z.boolean(),
      interventionReminders: z.boolean(),
      importFailures: z.boolean(),
      modelWarnings: z.boolean(),
      digestFrequency: z.enum(["daily", "weekly", "never"]),
    }),
    imports: z.object({
      allowedFormats: z.array(z.string()),
      maxFileMb: z.number(),
      duplicateStrategy: z.enum(["skip", "overwrite", "review"]),
      requireMappingReview: z.boolean(),
      autoRefresh: z.boolean(),
    }),
    security: z.object({
      ssoEnabled: z.boolean(),
      mfaRequired: z.boolean(),
      sessionTimeoutMinutes: z.number(),
      ipAllowlist: z.array(z.string()),
    }),
    model: z.object({
      activeModelName: z.string(),
      activeVersion: z.string(),
      scoringCadence: z.enum(["hourly", "daily", "weekly"]),
      predictionHorizonDays: z.number(),
      autoRetrain: z.boolean(),
      minTrainingRecords: z.number(),
    }),
  }).parse(value);
}

export async function appendAuditRecord(
  actor: SessionUser,
  action: string,
  category: AuditCategory,
  target: string,
  result: AuditResult = "success"
): Promise<void> {
  await getDb().insert(auditLogs).values({
    id: randomUUID(),
    actor: actor.name,
    actorEmail: actor.email,
    action,
    category,
    target,
    result,
    at: new Date(),
    details: null,
  });
}
