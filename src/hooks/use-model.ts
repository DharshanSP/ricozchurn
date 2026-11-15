import { useQuery } from "@tanstack/react-query";
import {
  getDriftIndicators,
  getModelOverview,
  getModelVersions,
  getMonitoringSeries,
  getMonitoringSummary,
} from "@/services/api/models";

export const modelKeys = {
  all: ["model"] as const,
  overview: ["model", "overview"] as const,
  versions: ["model", "versions"] as const,
  monitoring: ["model", "monitoring"] as const,
  drift: ["model", "drift"] as const,
  summary: ["model", "summary"] as const,
};

export function useModelOverview() {
  return useQuery({ queryKey: modelKeys.overview, queryFn: getModelOverview });
}

export function useModelVersions() {
  return useQuery({ queryKey: modelKeys.versions, queryFn: getModelVersions });
}

export function useMonitoringSeries() {
  return useQuery({ queryKey: modelKeys.monitoring, queryFn: getMonitoringSeries });
}

export function useDriftIndicators() {
  return useQuery({ queryKey: modelKeys.drift, queryFn: getDriftIndicators });
}

export function useMonitoringSummary() {
  return useQuery({ queryKey: modelKeys.summary, queryFn: getMonitoringSummary });
}
