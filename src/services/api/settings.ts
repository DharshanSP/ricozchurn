import type { AppSettings } from "@/types/settings";
import type { RiskThresholds } from "@/types/risk";
import { demoDb } from "@/mock-data/store";
import { daysAgo } from "@/mock-data/seed";
import { simulateLatency } from "./client";

export async function getSettings(): Promise<AppSettings> {
  await simulateLatency(180);
  return structuredClone(demoDb.settings);
}

export async function updateRiskThresholds(
  thresholds: RiskThresholds
): Promise<AppSettings> {
  await simulateLatency(320);
  demoDb.settings.risk = {
    thresholds,
    updatedAt: daysAgo(0),
    updatedBy: "Amara Okafor",
  };
  return structuredClone(demoDb.settings);
}

export async function updateSettings(
  patch: Partial<AppSettings>
): Promise<AppSettings> {
  await simulateLatency(320);
  demoDb.settings = {
    ...demoDb.settings,
    ...patch,
    organization: {
      ...demoDb.settings.organization,
      ...(patch.organization ?? {}),
    },
    notifications: {
      ...demoDb.settings.notifications,
      ...(patch.notifications ?? {}),
    },
    imports: { ...demoDb.settings.imports, ...(patch.imports ?? {}) },
    security: { ...demoDb.settings.security, ...(patch.security ?? {}) },
    model: { ...demoDb.settings.model, ...(patch.model ?? {}) },
    risk: demoDb.settings.risk,
  };
  return structuredClone(demoDb.settings);
}
