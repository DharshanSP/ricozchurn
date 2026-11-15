import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  CreateInterventionInput,
  InterventionOutcome,
  InterventionQuery,
  InterventionStatus,
} from "@/types/intervention";
import {
  addInterventionNote,
  createIntervention,
  getIntervention,
  getInterventions,
  updateInterventionStatus,
} from "@/services/api/interventions";
import { toasts } from "@/lib/toast";

export const interventionKeys = {
  all: ["interventions"] as const,
  list: (query: InterventionQuery) => ["interventions", "list", query] as const,
  detail: (id: string) => ["interventions", "detail", id] as const,
};

export function useInterventions(query: InterventionQuery) {
  return useQuery({
    queryKey: interventionKeys.list(query),
    queryFn: () => getInterventions(query),
  });
}

export function useIntervention(id: string) {
  return useQuery({
    queryKey: interventionKeys.detail(id),
    queryFn: () => getIntervention(id),
    enabled: Boolean(id),
  });
}

export function useCreateIntervention() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateInterventionInput) => createIntervention(input),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: interventionKeys.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toasts.demoSaved(`Intervention ${created.id} created in the demo store.`);
    },
  });
}

export function useUpdateInterventionStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      outcome,
    }: {
      id: string;
      status: InterventionStatus;
      outcome?: InterventionOutcome;
    }) => updateInterventionStatus(id, status, outcome),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: interventionKeys.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toasts.demoSaved(`Intervention ${updated.id} marked ${updated.status}.`);
    },
  });
}

export function useAddInterventionNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      addInterventionNote(id, note),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: interventionKeys.all });
      queryClient.invalidateQueries({
        queryKey: interventionKeys.detail(variables.id),
      });
      toasts.demoSaved("Note added to the demo timeline.");
    },
  });
}
