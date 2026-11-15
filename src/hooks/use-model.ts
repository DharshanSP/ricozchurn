import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getDriftIndicators,
  getModelOverview,
  getModelVersions,
  activateModelVersion,
  getMonitoringSeries,
  getMonitoringSummary,
} from "@/services/api/models";
import { toasts } from "@/lib/toast";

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

export function useActivateModelVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: activateModelVersion,
    onSuccess: (version) => {
      queryClient.invalidateQueries({ queryKey: modelKeys.all });
      toasts.success(`Model version ${version.version} activated.`);
    },
    onError: (error: Error) => {
      toasts.error("Could not activate model version", error.message);
    },
  });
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
