import type { Customer, CustomerDetail } from "@/types/customer";
import type { RiskLevel } from "@/types/common";
import type {
  ActivityRiskRow,
  RiskDistributionSlice,
  RiskTrendPoint,
  SegmentRiskRow,
  TenureRiskRow,
} from "@/types/risk";
import { CUSTOMERS, CUSTOMER_DETAILS } from "./customers";
import { CUSTOMER_SEGMENTS } from "@/constants/options";
import { round } from "./seed";

const LEVELS: RiskLevel[] = ["high", "medium", "low"];
export const RISK_LABELS: Record<RiskLevel, string> = {
  high: "High risk",
  medium: "Medium risk",
  low: "Low risk",
};

export function buildRiskDistribution(
  customers: Customer[] = CUSTOMERS
): RiskDistributionSlice[] {
  const total = customers.length;
  return LEVELS.map((level) => {
    const count = customers.filter((customer) => customer.riskLevel === level).length;
    return {
      level,
      label: RISK_LABELS[level],
      count,
      percentage: total === 0 ? 0 : round((count / total) * 100, 1),
    };
  });
}

export const RISK_DISTRIBUTION = buildRiskDistribution();

export function buildSegmentRisk(
  customers: Customer[] = CUSTOMERS
): SegmentRiskRow[] {
  return CUSTOMER_SEGMENTS.map((segment) => {
    const rows = customers.filter((customer) => customer.segment === segment);
    const high = rows.filter((customer) => customer.riskLevel === "high").length;
    const medium = rows.filter((customer) => customer.riskLevel === "medium").length;
    const low = rows.filter((customer) => customer.riskLevel === "low").length;
    return {
      segment,
      high,
      medium,
      low,
      total: rows.length,
      churnRate: rows.length === 0 ? 0 : round((high / rows.length) * 100, 1),
    };
  }).filter((row) => row.total > 0);
}

export const SEGMENT_RISK = buildSegmentRisk();

const TENURE_BUCKETS: { label: string; min: number; max: number }[] = [
  { label: "0–6 mo", min: 0, max: 6 },
  { label: "6–12 mo", min: 6, max: 12 },
  { label: "1–2 yr", min: 12, max: 24 },
  { label: "2–4 yr", min: 24, max: 48 },
  { label: "4+ yr", min: 48, max: 999 },
];

export function buildTenureRisk(
  customers: Customer[] = CUSTOMERS
): TenureRiskRow[] {
  return TENURE_BUCKETS.map((bucket) => {
    const rows = customers.filter(
      (customer) =>
        customer.tenureMonths >= bucket.min && customer.tenureMonths < bucket.max
    );
    const highRisk = rows.filter((customer) => customer.riskLevel === "high").length;
    return {
      bucket: bucket.label,
      customers: rows.length,
      highRisk,
      churnRate: rows.length === 0 ? 0 : round((highRisk / rows.length) * 100, 1),
    };
  });
}

export const TENURE_RISK = buildTenureRisk();

const ACTIVITY_BUCKETS: { label: string; min: number; max: number }[] = [
  { label: "< 50 logins", min: 0, max: 50 },
  { label: "50–150", min: 50, max: 150 },
  { label: "150–400", min: 150, max: 400 },
  { label: "400–1k", min: 400, max: 1000 },
  { label: "1k+", min: 1000, max: Number.MAX_SAFE_INTEGER },
];

export function buildActivityRisk(
  customers: CustomerDetail[] = CUSTOMER_DETAILS
): ActivityRiskRow[] {
  return ACTIVITY_BUCKETS.map((bucket) => {
    const rows = customers.filter((customer) => {
      const logins = customer.activity.loginsLast30d;
      return logins >= bucket.min && logins < bucket.max;
    });
    const avg =
      rows.length === 0
        ? 0
        : rows.reduce((sum, customer) => sum + customer.churnProbability, 0) /
          rows.length;
    return {
      bucket: bucket.label,
      customers: rows.length,
      avgChurnProbability: round(avg * 100, 1),
    };
  }).filter((row) => row.customers > 0);
}

export const ACTIVITY_RISK = buildActivityRisk();

export const RISK_TREND: RiskTrendPoint[] = [
  { month: "Dec", high: 6, medium: 11, low: 31 },
  { month: "Jan", high: 8, medium: 12, low: 28 },
  { month: "Feb", high: 9, medium: 13, low: 26 },
  { month: "Mar", high: 8, medium: 14, low: 26 },
  { month: "Apr", high: 10, medium: 14, low: 24 },
  { month: "May", high: 11, medium: 13, low: 24 },
  { month: "Jun", high: 13, medium: 12, low: 23 },
  { month: "Jul", high: 12, medium: 14, low: 22 },
  { month: "Aug", high: 14, medium: 15, low: 19 },
  { month: "Sep", high: 13, medium: 16, low: 19 },
  { month: "Oct", high: 12, medium: 17, low: 19 },
  { month: "Nov", high: 12, medium: 18, low: 18 },
];

export const HIGH_RISK_CUSTOMERS = CUSTOMERS.filter(
  (customer) => customer.riskLevel === "high"
).sort((a, b) => b.churnProbability - a.churnProbability);
