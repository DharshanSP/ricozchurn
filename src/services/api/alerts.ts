import type { AlertRecord, AlertStatus } from "@/types/alert";
import { demoDb } from "@/mock-data/store";
import { daysAgo } from "@/mock-data/seed";
import { matchesSearch } from "@/lib/query";
import { ApiError, simulateLatency } from "./client";

export interface AlertQuery {
  search?: string;
  status?: AlertStatus | "all";
  severity?: string;
  category?: string;
}

export async function getAlerts(query: AlertQuery = {}): Promise<AlertRecord[]> {
  await simulateLatency();

  let rows = [...demoDb.alerts];

  if (query.status && query.status !== "all") {
    rows = rows.filter((row) => row.status === query.status);
  }
  if (query.severity && query.severity !== "all") {
    rows = rows.filter((row) => row.severity === query.severity);
  }
  if (query.category && query.category !== "all") {
    rows = rows.filter((row) => row.category === query.category);
  }
  rows = rows.filter((row) =>
    matchesSearch(query.search, [
      row.id,
      row.title,
      row.description,
      String(row.relatedModule ?? ""),
    ])
  );

  return rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function getAlertCounts(): Promise<{
  open: number;
  acknowledged: number;
  resolved: number;
  unread: number;
}> {
  await simulateLatency(100);
  const open = demoDb.alerts.filter((item) => item.status === "open").length;
  const acknowledged = demoDb.alerts.filter(
    (item) => item.status === "acknowledged"
  ).length;
  const resolved = demoDb.alerts.filter(
    (item) => item.status === "resolved"
  ).length;
  return { open, acknowledged, resolved, unread: open + acknowledged };
}

export async function updateAlert(
  id: string,
  patch: { status?: AlertStatus; assignee?: string | null }
): Promise<AlertRecord> {
  await simulateLatency(240);
  const index = demoDb.alerts.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new ApiError(`Alert ${id} was not found.`, 404);
  }
  const current = demoDb.alerts[index];
  const updated: AlertRecord = {
    ...current,
    ...patch,
    acknowledgedAt:
      patch.status === "acknowledged" && !current.acknowledgedAt
        ? daysAgo(0)
        : current.acknowledgedAt,
    resolvedAt: patch.status === "resolved" ? daysAgo(0) : current.resolvedAt,
  };
  demoDb.alerts = demoDb.alerts.map((item, i) => (i === index ? updated : item));
  return updated;
}
