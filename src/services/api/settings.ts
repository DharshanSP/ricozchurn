import type { RiskThresholds } from "@/types/risk";
import type { AppSettings } from "@/types/settings";
import { apiRequest } from "./client";

export function getSettings(): Promise<AppSettings> {
  return apiRequest("settings.get");
}

export function updateRiskThresholds(
  thresholds: RiskThresholds
): Promise<AppSettings> {
  return apiRequest("settings.update-risk", thresholds);
}

export function updateSettings(
  patch: Partial<AppSettings>
): Promise<AppSettings> {
  return apiRequest("settings.update", patch);
}
