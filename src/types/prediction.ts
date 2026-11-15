import type { RiskLevel } from "@/types/common";
import type { CustomerSegment } from "@/types/customer";

export type PredictionReviewStatus = "pending" | "reviewed" | "flagged";

export type FactorDirection = "increases" | "decreases";

export interface ExplanationFactor {
  id: string;
  label: string;
  direction: FactorDirection;
  impact: number;
  description: string;
}

export interface Prediction {
  id: string;
  customerId: string;
  customerName: string;
  segment: CustomerSegment;
  probability: number;
  riskLevel: RiskLevel;
  modelVersion: string;
  predictedAt: string;
  reviewStatus: PredictionReviewStatus;
  reviewer: string | null;
  actualOutcome: "churned" | "retained" | "pending";
}

export interface PredictionReview {
  id: string;
  status: PredictionReviewStatus;
  reviewer: string;
  note: string;
  at: string;
}

export interface PredictionDetail extends Prediction {
  customerEmail: string;
  factors: ExplanationFactor[];
  explanationsAvailable: boolean;
  previous: Prediction[];
  reviewHistory: PredictionReview[];
}

export interface PredictionQuery {
  search?: string;
  riskLevel?: RiskLevel | "all";
  segment?: CustomerSegment | "all";
  modelVersion?: string | "all";
  reviewStatus?: PredictionReviewStatus | "all";
  probabilityMin?: number;
  probabilityMax?: number;
  page?: number;
  pageSize?: number;
  sortKey?: keyof Prediction;
  sortDirection?: "asc" | "desc";
}
