import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createImport,
  getDataSummary,
  getDatasets,
  getImports,
  getValidationReport,
} from "@/services/api/datasets";
import { toasts } from "@/lib/toast";

export const dataKeys = {
  all: ["data"] as const,
  datasets: ["data", "datasets"] as const,
  imports: ["data", "imports"] as const,
  summary: ["data", "summary"] as const,
  validation: (id: string) => ["data", "validation", id] as const,
};

export function useDatasets() {
  return useQuery({ queryKey: dataKeys.datasets, queryFn: getDatasets });
}

export function useImports() {
  return useQuery({ queryKey: dataKeys.imports, queryFn: getImports });
}

export function useDataSummary() {
  return useQuery({ queryKey: dataKeys.summary, queryFn: getDataSummary });
}

export function useValidationReport(importId: string | null) {
  return useQuery({
    queryKey: dataKeys.validation(importId ?? "none"),
    queryFn: () => getValidationReport(importId as string),
    enabled: Boolean(importId),
  });
}

export function useCreateImport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { fileName: string; datasetName: string }) =>
      createImport(input),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: dataKeys.imports });
      queryClient.invalidateQueries({ queryKey: dataKeys.summary });
      toasts.demoSaved(`Import ${record.id} queued in the demo store.`);
    },
  });
}
