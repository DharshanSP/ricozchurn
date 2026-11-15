import type {
  DriftIndicator,
  ModelInfo,
  ModelMonitoringSummary,
  ModelVersion,
  MonitoringPoint,
} from "@/types/model";
import { apiRequest } from "./client";

export function getModelOverview(): Promise<ModelInfo> {
  return apiRequest("models.overview");
}

export function getModelVersions(): Promise<ModelVersion[]> {
  return apiRequest("models.versions");
}

export function activateModelVersion(version: string): Promise<ModelVersion> {
  return apiRequest("models.activate", { version });
}

export function getMonitoringSeries(): Promise<MonitoringPoint[]> {
  return apiRequest("models.monitoring");
}

export function getDriftIndicators(): Promise<DriftIndicator[]> {
  return apiRequest("models.drift");
}

export function getMonitoringSummary(): Promise<ModelMonitoringSummary> {
  return apiRequest("models.summary");
}
