import type { RiskLevel } from "@/types/common";
import type { Customer } from "@/types/customer";

export interface RiskThresholds {
  high: number;
  medium: number;
}

export interface RiskDistributionSlice {
  level: RiskLevel;
  label: string;
  count: number;
  percentage: number;
}

export interface SegmentRiskRow {
  segment: string;
  high: number;
  medium: number;
  low: number;
  total: number;
  churnRate: number;
}

export interface TenureRiskRow {
  bucket: string;
  customers: number;
  highRisk: number;
  churnRate: number;
}

export interface ActivityRiskRow {
  bucket: string;
  customers: number;
  avgChurnProbability: number;
}

export interface RiskTrendPoint {
  month: string;
  high: number;
  medium: number;
  low: number;
}

export interface RiskFilterState {
  segment: string;
  dateRange: string;
}

export interface RiskAnalysis {
  distribution: RiskDistributionSlice[];
  segments: SegmentRiskRow[];
  tenure: TenureRiskRow[];
  activity: ActivityRiskRow[];
  trend: RiskTrendPoint[];
  highRiskCustomers: Customer[];
}
