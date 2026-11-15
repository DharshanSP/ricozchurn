import type { RiskLevel } from "@/types/common";
import type { RiskThresholds } from "@/types/risk";

export const DEFAULT_RISK_THRESHOLDS: RiskThresholds = {
  high: 0.7,
  medium: 0.4,
};

export interface RiskConfigEntry {
  label: string;
  shortLabel: string;
  description: string;
  hex: string;
  dotClass: string;
  badgeClass: string;
  textClass: string;
  softBgClass: string;
  barClass: string;
}

export const RISK_CONFIG: Record<RiskLevel, RiskConfigEntry> = {
  high: {
    label: "High risk",
    shortLabel: "High",
    description: "Churn probability above the high-risk threshold",
    hex: "#dc2626",
    dotClass: "bg-red-500",
    badgeClass:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
    textClass: "text-red-600 dark:text-red-400",
    softBgClass: "bg-red-50 dark:bg-red-950/40",
    barClass: "bg-red-500",
  },
  medium: {
    label: "Medium risk",
    shortLabel: "Medium",
    description: "Churn probability between the medium and high thresholds",
    hex: "#d97706",
    dotClass: "bg-amber-500",
    badgeClass:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
    textClass: "text-amber-600 dark:text-amber-400",
    softBgClass: "bg-amber-50 dark:bg-amber-950/40",
    barClass: "bg-amber-500",
  },
  low: {
    label: "Low risk",
    shortLabel: "Low",
    description: "Churn probability below the medium-risk threshold",
    hex: "#059669",
    dotClass: "bg-emerald-500",
    badgeClass:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
    textClass: "text-emerald-600 dark:text-emerald-400",
    softBgClass: "bg-emerald-50 dark:bg-emerald-950/40",
    barClass: "bg-emerald-500",
  },
};

export const RISK_LEVELS: RiskLevel[] = ["high", "medium", "low"];

export const RISK_ORDER: Record<RiskLevel, number> = {
  high: 0,
  medium: 1,
  low: 2,
};
