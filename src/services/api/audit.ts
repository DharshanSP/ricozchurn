import type { AuditCategory, AuditLog, AuditResult } from "@/types/audit";
import { apiRequest } from "./client";

export interface AuditQuery {
  search?: string;
  category?: AuditCategory | "all";
  result?: AuditResult | "all";
  sortDirection?: "asc" | "desc";
}

export function getAuditLogs(query: AuditQuery = {}): Promise<AuditLog[]> {
  return apiRequest("audit.list", query);
}
