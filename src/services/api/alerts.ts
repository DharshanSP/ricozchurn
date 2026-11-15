import type { AlertRecord, AlertStatus } from "@/types/alert";
import { apiRequest } from "./client";

export interface AlertQuery {
  search?: string;
  status?: AlertStatus | "all";
  severity?: string;
  category?: string;
}

export function getAlerts(query: AlertQuery = {}): Promise<AlertRecord[]> {
  return apiRequest("alerts.list", query);
}

export function getAlertCounts(): Promise<{
  open: number;
  acknowledged: number;
  resolved: number;
  unread: number;
}> {
  return apiRequest("alerts.counts");
}

export function updateAlert(
  id: string,
  patch: { status?: AlertStatus; assignee?: string | null }
): Promise<AlertRecord> {
  return apiRequest("alerts.update", { id, patch });
}

export function acknowledgeOpenAlerts(): Promise<number> {
  return apiRequest("alerts.acknowledge-open");
}
