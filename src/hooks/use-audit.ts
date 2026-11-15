import { useQuery } from "@tanstack/react-query";
import type { AuditQuery } from "@/services/api/audit";
import { getAuditLogs } from "@/services/api/audit";

export const auditKeys = {
  all: ["audit"] as const,
  list: (query: AuditQuery) => ["audit", "list", query] as const,
};

export function useAuditLogs(query: AuditQuery = {}) {
  return useQuery({
    queryKey: auditKeys.list(query),
    queryFn: () => getAuditLogs(query),
  });
}
