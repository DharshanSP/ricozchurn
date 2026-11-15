import type { RiskLevel } from "@/types/common";
import type { CustomerSegment } from "@/types/customer";

export type InterventionStatus = "planned" | "in-progress" | "completed" | "cancelled";

export type InterventionPriority = "critical" | "high" | "medium" | "low";

export type InterventionType =
  | "Customer follow-up"
  | "Renewal discussion"
  | "Technical assistance"
  | "Discount / retention offer"
  | "Customer training"
  | "Account review";

export type InterventionOutcome = "retained" | "churned" | "extended" | "pending" | "unknown";

export interface Intervention {
  id: string;
  customerId: string;
  customerName: string;
  customerSegment: CustomerSegment;
  type: InterventionType;
  priority: InterventionPriority;
  owner: string;
  dueDate: string;
  status: InterventionStatus;
  description: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  outcome: InterventionOutcome | null;
}

export interface InterventionEvent {
  id: string;
  type:
    | "created"
    | "status-change"
    | "note"
    | "assigned"
    | "completed"
    | "outcome";
  description: string;
  actor: string;
  at: string;
}

export interface InterventionDetail extends Intervention {
  riskLevel: RiskLevel;
  churnProbability: number;
  timeline: InterventionEvent[];
}

export interface InterventionQuery {
  search?: string;
  status?: InterventionStatus | "all";
  priority?: InterventionPriority | "all";
  type?: InterventionType | "all";
  owner?: string | "all";
  page?: number;
  pageSize?: number;
  sortKey?: keyof Intervention;
  sortDirection?: "asc" | "desc";
}

export interface CreateInterventionInput {
  customerId: string;
  type: InterventionType;
  priority: InterventionPriority;
  owner: string;
  dueDate: string;
  description: string;
  notes: string;
}
