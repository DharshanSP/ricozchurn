import type { Intervention, InterventionEvent } from "@/types/intervention";
import type { AlertRecord } from "@/types/alert";
import type { AppUser } from "@/types/user";
import type { ImportRecord } from "@/types/dataset";
import type { AppSettings } from "@/types/settings";
import {
  INITIAL_INTERVENTIONS,
  INITIAL_INTERVENTION_TIMELINES,
} from "./interventions";
import { INITIAL_ALERTS } from "./alerts";
import { INITIAL_USERS } from "./users";
import { INITIAL_IMPORTS } from "./datasets";
import { DEFAULT_RISK_THRESHOLDS } from "@/constants/risk";
import { daysAgo } from "./seed";

/**
 * In-memory demo database.
 *
 * Mutations performed through the service layer update this store so the UI is
 * interactive during demos. Nothing here is persisted and no production write
 * occurs. Replace the services in `src/services/api` with real HTTP calls when
 * a backend is available.
 */
export const demoDb = {
  interventions: INITIAL_INTERVENTIONS.map((item) => ({ ...item })) as Intervention[],
  timelines: Object.fromEntries(
    Object.entries(INITIAL_INTERVENTION_TIMELINES).map(([key, value]) => [
      key,
      value.map((event) => ({ ...event })),
    ])
  ) as Record<string, InterventionEvent[]>,
  alerts: INITIAL_ALERTS.map((item) => ({ ...item })) as AlertRecord[],
  users: INITIAL_USERS.map((item) => ({ ...item })) as AppUser[],
  imports: INITIAL_IMPORTS.map((item) => ({ ...item })) as ImportRecord[],
  settings: {
    organization: {
      name: "Northstar Customer Success",
      domain: "northstar.example",
      industry: "B2B SaaS",
      timezone: "Europe/London",
      dateFormat: "DD MMM YYYY",
      currency: "USD",
    },
    risk: {
      thresholds: { ...DEFAULT_RISK_THRESHOLDS },
      updatedAt: daysAgo(12, 4),
      updatedBy: "Amara Okafor",
    },
    notifications: {
      emailAlerts: true,
      criticalOnly: false,
      highRiskDigest: true,
      interventionReminders: true,
      importFailures: true,
      modelWarnings: true,
      digestFrequency: "daily",
    },
    imports: {
      allowedFormats: ["CSV", "XLSX"],
      maxFileMb: 50,
      duplicateStrategy: "review",
      requireMappingReview: true,
      autoRefresh: true,
    },
    security: {
      ssoEnabled: true,
      mfaRequired: true,
      sessionTimeoutMinutes: 60,
      ipAllowlist: ["82.14.0.0/16", "203.0.113.0/24"],
    },
    model: {
      activeModelName: "churn-xgb-classifier",
      activeVersion: "v2.4.0",
      scoringCadence: "daily",
      predictionHorizonDays: 90,
      autoRetrain: false,
      minTrainingRecords: 10000,
    },
  } as AppSettings,
};

let sequences: Record<string, number> = {
  intervention: 2000,
  alert: 4000,
  user: 100,
};

export function nextId(prefix: string, kind: keyof typeof sequences): string {
  sequences[kind] += 1;
  return `${prefix}-${sequences[kind]}`;
}
