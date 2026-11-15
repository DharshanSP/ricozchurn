export type ModelStatus = "production" | "staging" | "archived" | "failed";

export interface ModelInfo {
  name: string;
  version: string;
  status: ModelStatus;
  algorithm: string;
  lastTrainedAt: string;
  lastEvaluatedAt: string;
  lastPredictionAt: string;
  datasetVersion: string;
  owner: string;
}

export interface ConfusionMatrix {
  truePositive: number;
  falsePositive: number;
  trueNegative: number;
  falseNegative: number;
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  rocAuc: number;
  threshold: number;
  confusionMatrix: ConfusionMatrix;
}

export interface ModelVersion {
  version: string;
  trainedAt: string;
  evaluatedAt: string;
  deployedAt: string | null;
  status: ModelStatus;
  metrics: ModelMetrics;
  notes: string;
}

export interface MonitoringPoint {
  date: string;
  predictions: number;
  avgProbability: number;
  driftScore: number;
  accuracy: number;
}

export interface DriftIndicator {
  feature: string;
  baseline: number;
  current: number;
  driftScore: number;
  status: "stable" | "watch" | "drift";
}

export interface ModelMonitoringSummary {
  lastCheckAt: string;
  predictionVolume24h: number;
  stalePredictions: number;
  highRiskShare: number;
  driftStatus: "stable" | "watch" | "drift";
  warnings: string[];
}
