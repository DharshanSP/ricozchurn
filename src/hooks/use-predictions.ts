import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PredictionQuery } from "@/types/prediction";
import {
  getPredictionDetail,
  getPredictions,
  reviewPrediction,
} from "@/services/api/predictions";
import { toasts } from "@/lib/toast";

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

export function useReviewPrediction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      id: string;
      status: "reviewed" | "flagged";
      note?: string;
    }) => reviewPrediction(input.id, input.status, input.note),
    onSuccess: (prediction) => {
      queryClient.invalidateQueries({ queryKey: predictionKeys.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toasts.success(`Prediction ${prediction.id} marked ${prediction.reviewStatus}.`);
    },
    onError: (error: Error) => {
      toasts.error("Could not update prediction review", error.message);
    },
  });
}
