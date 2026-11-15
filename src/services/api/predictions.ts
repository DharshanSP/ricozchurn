import type {
  Prediction,
  PredictionDetail,
  PredictionQuery,
} from "@/types/prediction";
import type { PaginatedResponse } from "@/types/common";
import { apiRequest } from "./client";

export function getPredictions(
  query: PredictionQuery = {}
): Promise<PaginatedResponse<Prediction>> {
  return apiRequest("predictions.list", query);
}

export function getPredictionDetail(
  id: string
): Promise<PredictionDetail> {
  return apiRequest("predictions.detail", { id });
}

export function getAllPredictionDetails(): Promise<PredictionDetail[]> {
  return apiRequest("predictions.all-details");
}

export function reviewPrediction(
  id: string,
  status: "reviewed" | "flagged",
  note?: string
): Promise<Prediction> {
  return apiRequest("predictions.review", { id, status, note });
}
