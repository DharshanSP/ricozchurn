import { useQuery } from "@tanstack/react-query";
import { getReportPayload, getReports } from "@/services/api/analytics";

export const analyticsKeys = {
  all: ["analytics"] as const,
  reports: ["analytics", "reports"] as const,
  payload: (reportId: string) => ["analytics", "payload", reportId] as const,
};

export function useReports() {
  return useQuery({ queryKey: analyticsKeys.reports, queryFn: getReports });
}

export function useReportPayload(reportId: string | null) {
  return useQuery({
    queryKey: analyticsKeys.payload(reportId ?? "none"),
    queryFn: () => getReportPayload(reportId as string),
    enabled: Boolean(reportId),
  });
}
