import type {
  DriftIndicator,
  ModelInfo,
  ModelMonitoringSummary,
  ModelVersion,
  MonitoringPoint,
} from "@/types/model";
import {
  DRIFT_INDICATORS,
  MODEL_INFO,
  MODEL_MONITORING_SUMMARY,
  MODEL_VERSIONS,
  MONITORING_SERIES,
} from "@/mock-data/model";
import { simulateLatency } from "./client";

export async function getModelOverview(): Promise<ModelInfo> {
  await simulateLatency(180);
  return MODEL_INFO;
}

export async function getModelVersions(): Promise<ModelVersion[]> {
  await simulateLatency(200);
  return MODEL_VERSIONS;
}

export async function getMonitoringSeries(): Promise<MonitoringPoint[]> {
  await simulateLatency(220);
  return MONITORING_SERIES;
}

export async function getDriftIndicators(): Promise<DriftIndicator[]> {
  await simulateLatency(200);
  return DRIFT_INDICATORS;
}

export async function getMonitoringSummary(): Promise<ModelMonitoringSummary> {
  await simulateLatency(160);
  return MODEL_MONITORING_SUMMARY;
}
