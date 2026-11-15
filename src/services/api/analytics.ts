import type { ReportDefinition, ReportPayload } from "@/types/analytics";
import { REPORTS, buildReportPayload } from "@/mock-data/analytics";
import { simulateLatency } from "./client";

export async function getReports(): Promise<ReportDefinition[]> {
  await simulateLatency(160);
  return REPORTS;
}

export async function getReportPayload(reportId: string): Promise<ReportPayload> {
  await simulateLatency(520);
  return buildReportPayload(reportId);
}
