import "server-only";

import type { Customer, CustomerActivitySummary, CustomerHealth, UsagePoint } from "@/types/customer";
import type { AccountStatus, CustomerSegment, PlanTier } from "@/types/customer";
import type { Prediction } from "@/types/prediction";
import type { Intervention, InterventionEvent } from "@/types/intervention";
import type { AlertRecord, AlertCategory, AlertSeverity, AlertStatus } from "@/types/alert";
import type { AppUser, UserRole, UserStatus } from "@/types/user";
import type { AuditLog, AuditCategory, AuditResult } from "@/types/audit";
import type { Dataset, ImportRecord, ImportStatus } from "@/types/dataset";
import { customers } from "@/db/schema";
import { dateToIso } from "./shared";

type CustomerDbRow = typeof customers.$inferSelect;

const interventionTypes = {
  Customer_follow_up: "Customer follow-up",
  Renewal_discussion: "Renewal discussion",
  Technical_assistance: "Technical assistance",
  Discount_retention_offer: "Discount / retention offer",
  Customer_training: "Customer training",
  Account_review: "Account review",
} as const;

export function mapCustomer(row: CustomerDbRow): Customer {
  return {
    id: row.id,
    name: row.name,
    contactName: row.contactName,
    email: row.email,
    industry: row.industry,
    segment: row.segment as CustomerSegment,
    plan: row.plan as PlanTier,
    mrr: Number(row.mrr),
    tenureMonths: row.tenureMonths,
    accountStatus: (row.accountStatus?.replace("_", " ") ?? "Active") as AccountStatus,
    riskLevel: row.riskLevel ?? "low",
    churnProbability: Number(row.churnProbability),
    assignedCsm: row.assignedCsm,
    lastActivityAt: dateToIso(row.lastActivityAt),
    createdAt: dateToIso(row.createdAt),
    country: row.country,
    seats: row.seats,
    activeSeats: row.activeSeats,
  };
}

export function mapPrediction(row: {
  id: string;
  customerId: string;
  customerName: string;
  segment: string;
  probability: string;
  riskLevel: "high" | "medium" | "low";
  modelVersion: string;
  predictedAt: Date | null;
  reviewStatus: "pending" | "reviewed" | "flagged" | null;
  reviewer: string | null;
  actualOutcome: string | null;
}): Prediction {
  return {
    id: row.id,
    customerId: row.customerId,
    customerName: row.customerName,
    segment: row.segment as CustomerSegment,
    probability: Number(row.probability),
    riskLevel: row.riskLevel,
    modelVersion: row.modelVersion,
    predictedAt: dateToIso(row.predictedAt),
    reviewStatus: row.reviewStatus ?? "pending",
    reviewer: row.reviewer,
    actualOutcome:
      row.actualOutcome === "churned" || row.actualOutcome === "retained"
        ? row.actualOutcome
        : "pending",
  };
}

export function mapIntervention(row: {
  id: string;
  customerId: string;
  customerName: string;
  customerSegment: string;
  type: string;
  priority: "critical" | "high" | "medium" | "low";
  owner: string;
  dueDate: Date;
  status: "planned" | "in_progress" | "completed" | "cancelled" | null;
  description: string;
  notes: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  completedAt: Date | null;
  outcome: "retained" | "churned" | "extended" | "pending" | "unknown" | null;
}): Intervention {
  const type = interventionTypes[row.type as keyof typeof interventionTypes];
  if (!type) throw new Error(`Unknown intervention type: ${row.type}`);
  return {
    id: row.id,
    customerId: row.customerId,
    customerName: row.customerName,
    customerSegment: row.customerSegment as CustomerSegment,
    type,
    priority: row.priority,
    owner: row.owner,
    dueDate: dateToIso(row.dueDate),
    status: (row.status ?? "planned").replace("_", "-") as Intervention["status"],
    description: row.description,
    notes: row.notes ?? "",
    createdAt: dateToIso(row.createdAt),
    updatedAt: dateToIso(row.updatedAt),
    completedAt: row.completedAt?.toISOString() ?? null,
    outcome: row.outcome === "unknown" ? null : row.outcome,
  };
}

export function mapInterventionEvent(row: {
  id: string;
  type: string;
  description: string;
  actor: string;
  at: Date | null;
}): InterventionEvent {
  return {
    id: row.id,
    type: row.type as InterventionEvent["type"],
    description: row.description,
    actor: row.actor,
    at: dateToIso(row.at),
  };
}

export function mapAlert(row: {
  id: string;
  title: string;
  description: string;
  severity: string;
  category: string;
  status: string | null;
  createdAt: Date | null;
  relatedCustomerId: string | null;
  relatedModule: string | null;
  assignee: string | null;
  acknowledgedAt: Date | null;
  resolvedAt: Date | null;
}): AlertRecord {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    severity: row.severity as AlertSeverity,
    category: row.category.replaceAll("_", "-") as AlertCategory,
    status: (row.status ?? "open") as AlertStatus,
    createdAt: dateToIso(row.createdAt),
    relatedCustomerId: row.relatedCustomerId,
    relatedModule: row.relatedModule,
    assignee: row.assignee,
    acknowledgedAt: row.acknowledgedAt?.toISOString() ?? null,
    resolvedAt: row.resolvedAt?.toISOString() ?? null,
  };
}

export function mapAppUser(row: {
  id: string;
  name: string;
  email: string;
  role: string | null;
  status: string | null;
  team: string | null;
  phone: string | null;
  mfaEnabled: boolean | null;
  lastActiveAt: Date | null;
  createdAt: Date | null;
}): AppUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: (row.role ?? "viewer").replace("_", "-") as UserRole,
    status: (row.status ?? "inactive") as UserStatus,
    team: row.team ?? "",
    phone: row.phone ?? "",
    mfaEnabled: row.mfaEnabled ?? false,
    lastActiveAt: dateToIso(row.lastActiveAt),
    createdAt: dateToIso(row.createdAt),
  };
}

export function mapAuditLog(row: {
  id: string;
  actor: string;
  actorEmail: string;
  action: string;
  target: string;
  category: string;
  result: string;
  at: Date | null;
  details: string | null;
  ip: string | null;
}): AuditLog {
  let metadata: Record<string, string> = {};
  if (row.details) {
    try {
      const parsed: unknown = JSON.parse(row.details);
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        metadata = Object.fromEntries(
          Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === "string")
        );
      }
    } catch (error) {
      throw new Error(`Invalid audit metadata for record ${row.id}.`, { cause: error });
    }
  }
  if (row.ip) metadata.ip = row.ip;
  return {
    id: row.id,
    actor: row.actor,
    actorEmail: row.actorEmail,
    action: row.action,
    target: row.target,
    category: row.category as AuditCategory,
    result: row.result as AuditResult,
    at: dateToIso(row.at),
    metadata,
  };
}

export function mapDataset(row: {
  id: string;
  name: string;
  description: string | null;
  source: string;
  type: string;
  rows: number;
  size: string;
  lastImported: Date | null;
  status: string | null;
}): Dataset {
  const lastImportedAt = dateToIso(row.lastImported);
  const freshnessDays = Math.max(
    0,
    Math.floor((Date.now() - new Date(lastImportedAt).getTime()) / 86_400_000)
  );
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    source: row.source,
    recordCount: row.rows,
    lastImportedAt,
    freshnessDays,
  };
}

export function mapImport(row: {
  id: string;
  datasetName: string;
  fileName: string;
  uploadedBy: string;
  records: number;
  accepted: number;
  rejected: number;
  status: string | null;
  errorSummary: string | null;
  durationSeconds: number | null;
  startedAt: Date | null;
}): ImportRecord {
  return {
    id: row.id,
    datasetName: row.datasetName,
    fileName: row.fileName,
    uploadedBy: row.uploadedBy,
    uploadedAt: dateToIso(row.startedAt),
    totalRecords: row.records,
    successfulRecords: row.accepted,
    rejectedRecords: row.rejected,
    status: (row.status ?? "queued") as ImportStatus,
    errorSummary: row.errorSummary,
    durationSeconds: row.durationSeconds ?? 0,
  };
}

export function mapCustomerHealth(row: {
  score: number;
  riskLevel: "high" | "medium" | "low";
  churnProbability: string;
  previousProbability: string | null;
  predictedAt: Date | null;
  modelVersion: string;
  trend: "up" | "down" | "flat";
}): CustomerHealth {
  return {
    score: row.score,
    riskLevel: row.riskLevel,
    churnProbability: Number(row.churnProbability),
    previousProbability: row.previousProbability === null ? null : Number(row.previousProbability),
    predictedAt: dateToIso(row.predictedAt),
    modelVersion: row.modelVersion,
    trend: row.trend,
  };
}

export function mapCustomerActivity(row: {
  loginsLast30d: number;
  loginFrequencyPerWeek: string;
  featuresAdopted: number;
  totalFeatures: number;
  supportTicketsLast90d: number;
  avgResolutionHours: string;
  nps: number | null;
}): CustomerActivitySummary {
  return {
    loginsLast30d: row.loginsLast30d,
    loginFrequencyPerWeek: Number(row.loginFrequencyPerWeek),
    featuresAdopted: row.featuresAdopted,
    totalFeatures: row.totalFeatures,
    supportTicketsLast90d: row.supportTicketsLast90d,
    avgResolutionHours: Number(row.avgResolutionHours),
    nps: row.nps,
  };
}

export function mapUsagePoint(row: {
  month: string;
  logins: number;
  activeUsers: number;
  featureAdoption: number;
  supportTickets: number;
  nps: number;
}): UsagePoint {
  return {
    month: row.month,
    logins: row.logins,
    activeUsers: row.activeUsers,
    featureAdoption: row.featureAdoption,
    supportTickets: row.supportTickets,
    nps: row.nps,
  };
}
