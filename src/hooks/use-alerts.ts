import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AlertStatus } from "@/types/alert";
import {
  getAlertCounts,
  getAlerts,
  updateAlert,
  type AlertQuery,
} from "@/services/api/alerts";
import { toasts } from "@/lib/toast";

export const alertKeys = {
  all: ["alerts"] as const,
  list: (query: AlertQuery) => ["alerts", "list", query] as const,
  counts: ["alerts", "counts"] as const,
};

export function useAlerts(query: AlertQuery = {}) {
  return useQuery({
    queryKey: alertKeys.list(query),
    queryFn: () => getAlerts(query),
  });
}

export function useAlertCounts() {
  return useQuery({ queryKey: alertKeys.counts, queryFn: getAlertCounts });
}

export function useUpdateAlert() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      id: string;
      status?: AlertStatus;
      assignee?: string | null;
    }) => updateAlert(input.id, { status: input.status, assignee: input.assignee }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: alertKeys.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toasts.demoSaved(`Alert ${updated.id} updated in the demo store.`);
    },
  });
}
