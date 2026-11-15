import type {
  DriftIndicator,
  ModelInfo,
  ModelMonitoringSummary,
  ModelVersion,
  MonitoringPoint,
} from "@/types/model";
import { createRng, daysAgo } from "./seed";

export const MODEL_INFO: ModelInfo = {
  name: "churn-xgb-classifier",
  version: "v2.4.0",
  status: "production",
  algorithm: "Gradient boosted trees (XGBoost)",
  lastTrainedAt: daysAgo(21, 4),
  lastEvaluatedAt: daysAgo(1, 6),
  lastPredictionAt: daysAgo(0, 1),
  datasetVersion: "DS-2026-11-14",
  owner: "Data & Analytics",
};

export const MODEL_VERSIONS: ModelVersion[] = [
  {
    version: "v2.4.1",
    trainedAt: daysAgo(3, 2),
    evaluatedAt: daysAgo(2, 1),
    deployedAt: null,
    status: "staging",
    metrics: {
      accuracy: 0.941,
      precision: 0.847,
      recall: 0.806,
      f1: 0.826,
      rocAuc: 0.934,
      threshold: 0.44,
      confusionMatrix: {
        truePositive: 683,
        falsePositive: 123,
        trueNegative: 3829,
        falseNegative: 165,
      },
    },
    notes: "Candidate model with recalibrated seat-usage features. Awaiting approval.",
  },
  {
    version: "v2.4.0",
    trainedAt: daysAgo(21, 4),
    evaluatedAt: daysAgo(1, 6),
    deployedAt: daysAgo(20, 2),
    status: "production",
    metrics: {
      accuracy: 0.937,
      precision: 0.84,
      recall: 0.795,
      f1: 0.817,
      rocAuc: 0.931,
      threshold: 0.45,
      confusionMatrix: {
        truePositive: 674,
        falsePositive: 128,
        trueNegative: 3824,
        falseNegative: 174,
      },
    },
    notes: "Current production model. Recall sitting just below the 0.80 monitoring floor.",
  },
  {
    version: "v2.3.1",
    trainedAt: daysAgo(64, 3),
    evaluatedAt: daysAgo(50, 2),
    deployedAt: daysAgo(62, 5),
    status: "archived",
    metrics: {
      accuracy: 0.921,
      precision: 0.812,
      recall: 0.768,
      f1: 0.789,
      rocAuc: 0.912,
      threshold: 0.5,
      confusionMatrix: {
        truePositive: 651,
        falsePositive: 151,
        trueNegative: 3801,
        falseNegative: 197,
      },
    },
    notes: "Superseded by v2.4.0. Retained for prediction history only.",
  },
  {
    version: "v2.3.0",
    trainedAt: daysAgo(96, 6),
    evaluatedAt: daysAgo(80, 1),
    deployedAt: daysAgo(94, 3),
    status: "archived",
    metrics: {
      accuracy: 0.908,
      precision: 0.797,
      recall: 0.741,
      f1: 0.768,
      rocAuc: 0.898,
      threshold: 0.5,
      confusionMatrix: {
        truePositive: 628,
        falsePositive: 160,
        trueNegative: 3792,
        falseNegative: 220,
      },
    },
    notes: "First model to include support interaction features.",
  },
];

export const MONITORING_SERIES: MonitoringPoint[] = Array.from(
  { length: 30 },
  (_, index) => {
    const next = createRng(6000 + index * 13);
    return {
      date: daysAgo(29 - index, 1),
      predictions: Math.round(380 + next() * 220),
      avgProbability: 0.34 + next() * 0.1,
      driftScore: 0.02 + next() * 0.09,
      accuracy: 0.918 + next() * 0.023,
    };
  }
);

export const DRIFT_INDICATORS: DriftIndicator[] = [
  {
    feature: "seats_active",
    baseline: 0.612,
    current: 0.548,
    driftScore: 0.18,
    status: "watch",
  },
  {
    feature: "logins_30d",
    baseline: 0.484,
    current: 0.452,
    driftScore: 0.09,
    status: "stable",
  },
  {
    feature: "support_tickets_90d",
    baseline: 0.302,
    current: 0.351,
    driftScore: 0.12,
    status: "watch",
  },
  {
    feature: "feature_adoption",
    baseline: 0.568,
    current: 0.561,
    driftScore: 0.04,
    status: "stable",
  },
  {
    feature: "mrr_change_pct",
    baseline: 0.041,
    current: 0.038,
    driftScore: 0.03,
    status: "stable",
  },
  {
    feature: "renewal_days",
    baseline: 182,
    current: 176,
    driftScore: 0.05,
    status: "stable",
  },
];

export const MODEL_MONITORING_SUMMARY: ModelMonitoringSummary = {
  lastCheckAt: daysAgo(0, 2),
  predictionVolume24h: 486,
  stalePredictions: 14,
  highRiskShare: 0.25,
  driftStatus: "watch",
  warnings: [
    "Recall (0.795) is below the 0.80 monitoring floor for v2.4.0.",
    "Feature drift on seats_active is in watch state (PSI 0.18).",
    "14 accounts have predictions older than 48 hours.",
  ],
};
