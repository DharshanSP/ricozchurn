import type { ReportDefinition, ReportPayload } from "@/types/analytics";
import type { RiskAnalysis } from "@/types/risk";
import { apiRequest } from "./client";

export function getReports(): Promise<ReportDefinition[]> {
  return apiRequest("analytics.reports");
}

export function getReportPayload(reportId: string): Promise<ReportPayload> {
  return apiRequest("analytics.report", { reportId });
}

export function getRiskAnalysis(): Promise<RiskAnalysis> {
  return apiRequest("risk.analysis");
}
