import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AppSettings } from "@/types/settings";
import type { RiskThresholds } from "@/types/risk";
import {
  getSettings,
  updateRiskThresholds,
  updateSettings,
} from "@/services/api/settings";
import { toasts } from "@/lib/toast";

export const settingsKeys = {
  all: ["settings"] as const,
};

export function useSettings() {
  return useQuery({ queryKey: settingsKeys.all, queryFn: getSettings });
}

export function useUpdateRiskThresholds() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (thresholds: RiskThresholds) => updateRiskThresholds(thresholds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.all });
      toasts.demoSaved(
        "Risk thresholds updated in the demo store. Existing predictions keep their stored classification."
      );
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<AppSettings>) => updateSettings(patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.all });
      toasts.demoSaved("Settings updated in the demo store.");
    },
  });
}
