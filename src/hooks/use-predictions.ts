import { useQuery } from "@tanstack/react-query";
import type { PredictionQuery } from "@/types/prediction";
import {
  getPredictionDetail,
  getPredictions,
} from "@/services/api/predictions";

export const predictionKeys = {
  all: ["predictions"] as const,
  list: (query: PredictionQuery) => ["predictions", "list", query] as const,
  detail: (id: string) => ["predictions", "detail", id] as const,
};

export function usePredictions(query: PredictionQuery) {
  return useQuery({
    queryKey: predictionKeys.list(query),
    queryFn: () => getPredictions(query),
  });
}

export function usePredictionDetail(id: string) {
  return useQuery({
    queryKey: predictionKeys.detail(id),
    queryFn: () => getPredictionDetail(id),
    enabled: Boolean(id),
  });
}
