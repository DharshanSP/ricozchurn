export type AlertSeverity = "critical" | "high" | "medium" | "low" | "info";

export type AlertStatus = "open" | "acknowledged" | "resolved";

export type AlertCategory =
  | "high-churn-risk"
  | "new-high-risk"
  | "overdue-intervention"
  | "failed-import"
  | "stale-predictions"
  | "model-performance"
  | "data-drift";

export interface AlertRecord {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  category: AlertCategory;
  status: AlertStatus;
  createdAt: string;
  relatedCustomerId: string | null;
  relatedModule: string | null;
  assignee: string | null;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
}
