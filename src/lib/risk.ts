import type { RiskLevel } from "@/types/common";
import type { RiskThresholds } from "@/types/risk";
import { DEFAULT_RISK_THRESHOLDS } from "@/constants/risk";

export function classifyRisk(
  probability: number,
  thresholds: RiskThresholds = DEFAULT_RISK_THRESHOLDS
): RiskLevel {
  if (probability >= thresholds.high) return "high";
  if (probability >= thresholds.medium) return "medium";
  return "low";
}
