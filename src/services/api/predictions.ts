import type {
  Prediction,
  PredictionDetail,
  PredictionQuery,
} from "@/types/prediction";
import {
  PREDICTION_DETAILS,
  PREDICTIONS,
  findPredictionDetail,
} from "@/mock-data/predictions";
import { matchesSearch, paginate, sortRows } from "@/lib/query";
import { ApiError, simulateLatency } from "./client";

export async function getPredictions(
  query: PredictionQuery = {}
): Promise<{
  data: Prediction[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}> {
  await simulateLatency();

  let rows = [...PREDICTIONS];

  if (query.riskLevel && query.riskLevel !== "all") {
    rows = rows.filter((row) => row.riskLevel === query.riskLevel);
  }
  if (query.segment && query.segment !== "all") {
    rows = rows.filter((row) => row.segment === query.segment);
  }
  if (query.modelVersion && query.modelVersion !== "all") {
    rows = rows.filter((row) => row.modelVersion === query.modelVersion);
  }
  if (query.reviewStatus && query.reviewStatus !== "all") {
    rows = rows.filter((row) => row.reviewStatus === query.reviewStatus);
  }
  if (typeof query.probabilityMin === "number") {
    rows = rows.filter((row) => row.probability * 100 >= query.probabilityMin!);
  }
  if (typeof query.probabilityMax === "number") {
    rows = rows.filter((row) => row.probability * 100 <= query.probabilityMax!);
  }

  rows = rows.filter((row) =>
    matchesSearch(query.search, [row.id, row.customerId, row.customerName])
  );

  rows = sortRows(rows, query.sortKey, query.sortDirection ?? "asc");

  return paginate(rows, query.page, query.pageSize);
}

export async function getPredictionDetail(
  id: string
): Promise<PredictionDetail> {
  await simulateLatency();
  const detail = findPredictionDetail(id);
  if (!detail) {
    throw new ApiError(`Prediction ${id} was not found.`, 404);
  }
  return detail;
}

export async function getAllPredictionDetails(): Promise<PredictionDetail[]> {
  await simulateLatency(150);
  return PREDICTION_DETAILS;
}
