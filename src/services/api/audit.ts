import type { AuditCategory, AuditLog, AuditResult } from "@/types/audit";
import { AUDIT_LOGS } from "@/mock-data/audit";
import { matchesSearch, sortRows } from "@/lib/query";
import { simulateLatency } from "./client";

export interface AuditQuery {
  search?: string;
  category?: AuditCategory | "all";
  result?: AuditResult | "all";
  sortDirection?: "asc" | "desc";
}

export async function getAuditLogs(query: AuditQuery = {}): Promise<AuditLog[]> {
  await simulateLatency();

  let rows = [...AUDIT_LOGS];

  if (query.category && query.category !== "all") {
    rows = rows.filter((row) => row.category === query.category);
  }
  if (query.result && query.result !== "all") {
    rows = rows.filter((row) => row.result === query.result);
  }
  rows = rows.filter((row) =>
    matchesSearch(query.search, [
      row.actor,
      row.actorEmail,
      row.action,
      row.target,
      row.id,
    ])
  );

  return sortRows(rows, "at", query.sortDirection ?? "desc");
}
