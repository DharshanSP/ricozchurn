import type {
  CreateInterventionInput,
  Intervention,
  InterventionDetail,
  InterventionOutcome,
  InterventionQuery,
  InterventionStatus,
} from "@/types/intervention";
import type { PaginatedResponse } from "@/types/common";
import { apiRequest } from "./client";

export function getInterventions(
  query: InterventionQuery = {}
): Promise<PaginatedResponse<Intervention>> {
  return apiRequest("interventions.list", query);
}

export function getIntervention(id: string): Promise<InterventionDetail> {
  return apiRequest("interventions.get", { id });
}

export function createIntervention(
  input: CreateInterventionInput
): Promise<InterventionDetail> {
  return apiRequest("interventions.create", input);
}

export function updateInterventionStatus(
  id: string,
  status: InterventionStatus,
  outcome?: InterventionOutcome
): Promise<InterventionDetail> {
  return apiRequest("interventions.update-status", { id, status, outcome });
}

export function addInterventionNote(id: string, note: string): Promise<void> {
  return apiRequest("interventions.add-note", { id, note });
}
