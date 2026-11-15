import type {
  ActivityItem,
  ChurnTrendSeriesPoint,
  InterventionStatusCount,
  KpiMetric,
} from "@/types/dashboard";
import type { RiskDistributionSlice, SegmentRiskRow } from "@/types/risk";
import type { AlertRecord } from "@/types/alert";
import {
  ACTIVITY_FEED,
  CHURN_TREND,
  CRITICAL_ALERTS,
  DASHBOARD_KPIS,
  INTERVENTION_PERFORMANCE,
} from "@/mock-data/dashboard";
import { RISK_DISTRIBUTION, SEGMENT_RISK } from "@/mock-data/risk";
import { simulateLatency } from "./client";

export interface DashboardPayload {
  kpis: KpiMetric[];
  churnTrend: ChurnTrendSeriesPoint[];
  riskDistribution: RiskDistributionSlice[];
  segmentRisk: SegmentRiskRow[];
  interventionPerformance: InterventionStatusCount[];
  activity: ActivityItem[];
  criticalAlerts: AlertRecord[];
}

export async function getDashboard(): Promise<DashboardPayload> {
  await simulateLatency(300);
  return {
    kpis: DASHBOARD_KPIS,
    churnTrend: CHURN_TREND,
    riskDistribution: RISK_DISTRIBUTION,
    segmentRisk: SEGMENT_RISK,
    interventionPerformance: INTERVENTION_PERFORMANCE,
    activity: ACTIVITY_FEED,
    criticalAlerts: CRITICAL_ALERTS,
  };
}
