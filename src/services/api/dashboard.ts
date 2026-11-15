import type {
  ActivityItem,
  ChurnTrendSeriesPoint,
  InterventionStatusCount,
  KpiMetric,
} from "@/types/dashboard";
import type { RiskDistributionSlice, SegmentRiskRow } from "@/types/risk";
import type { AlertRecord } from "@/types/alert";
import { apiRequest } from "./client";

export interface DashboardPayload {
  kpis: KpiMetric[];
  churnTrend: ChurnTrendSeriesPoint[];
  riskDistribution: RiskDistributionSlice[];
  segmentRisk: SegmentRiskRow[];
  interventionPerformance: InterventionStatusCount[];
  activity: ActivityItem[];
  criticalAlerts: AlertRecord[];
}

export function getDashboard(): Promise<DashboardPayload> {
  return apiRequest("dashboard.get");
}
