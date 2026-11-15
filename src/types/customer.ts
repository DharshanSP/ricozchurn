import type { RiskLevel, TrendDirection } from "@/types/common";

export type CustomerSegment = "Enterprise" | "Mid-Market" | "SMB" | "Startup";

export type PlanTier = "Basic" | "Pro" | "Business" | "Enterprise";

export type AccountStatus = "Active" | "Trial" | "Past Due" | "Churned";

export interface Customer {
  id: string;
  name: string;
  contactName: string;
  email: string;
  industry: string;
  segment: CustomerSegment;
  plan: PlanTier;
  mrr: number;
  tenureMonths: number;
  accountStatus: AccountStatus;
  riskLevel: RiskLevel;
  churnProbability: number;
  assignedCsm: string;
  lastActivityAt: string;
  createdAt: string;
  country: string;
  seats: number;
  activeSeats: number;
}

export interface UsagePoint {
  month: string;
  logins: number;
  activeUsers: number;
  featureAdoption: number;
  supportTickets: number;
  nps: number;
}

export interface CustomerActivitySummary {
  loginsLast30d: number;
  loginFrequencyPerWeek: number;
  featuresAdopted: number;
  totalFeatures: number;
  supportTicketsLast90d: number;
  avgResolutionHours: number;
  nps: number | null;
}

export interface CustomerHealth {
  score: number;
  riskLevel: RiskLevel;
  churnProbability: number;
  previousProbability: number | null;
  predictedAt: string;
  modelVersion: string;
  trend: TrendDirection;
}

export interface CustomerDetail extends Customer {
  health: CustomerHealth;
  activity: CustomerActivitySummary;
  usage: UsagePoint[];
}

export interface CustomerQuery {
  search?: string;
  riskLevel?: RiskLevel | "all";
  segment?: CustomerSegment | "all";
  accountStatus?: AccountStatus | "all";
  page?: number;
  pageSize?: number;
  sortKey?: keyof Customer;
  sortDirection?: "asc" | "desc";
}
