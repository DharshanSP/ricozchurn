import type {
  AccountStatus,
  CustomerSegment,
  PlanTier,
} from "@/types/customer";
import type {
  InterventionPriority,
  InterventionStatus,
  InterventionType,
} from "@/types/intervention";
import type { PredictionReviewStatus } from "@/types/prediction";
import type { UserRole, UserStatus } from "@/types/user";
import type { AlertCategory, AlertSeverity, AlertStatus } from "@/types/alert";
import type { AuditCategory } from "@/types/audit";
import type { ImportStatus } from "@/types/dataset";
import type { SelectOption } from "@/types/common";

export const CUSTOMER_SEGMENTS: CustomerSegment[] = [
  "Enterprise",
  "Mid-Market",
  "SMB",
  "Startup",
];

export const PLAN_TIERS: PlanTier[] = ["Basic", "Pro", "Business", "Enterprise"];

export const ACCOUNT_STATUSES: AccountStatus[] = [
  "Active",
  "Trial",
  "Past Due",
  "Churned",
];

export const INTERVENTION_TYPES: InterventionType[] = [
  "Customer follow-up",
  "Renewal discussion",
  "Technical assistance",
  "Discount / retention offer",
  "Customer training",
  "Account review",
];

export const INTERVENTION_STATUSES: InterventionStatus[] = [
  "planned",
  "in-progress",
  "completed",
  "cancelled",
];

export const INTERVENTION_PRIORITIES: InterventionPriority[] = [
  "critical",
  "high",
  "medium",
  "low",
];

export const CSM_OWNERS = [
  "Amara Okafor",
  "Liam Carter",
  "Priya Nair",
  "Daniel Kim",
  "Sofia Alvarez",
  "Noah Fischer",
];

export const REVIEW_STATUSES: PredictionReviewStatus[] = [
  "pending",
  "reviewed",
  "flagged",
];

export const MODEL_VERSIONS = [
  "v2.4.0",
  "v2.3.1",
  "v2.3.0",
  "v2.2.0",
];

export const USER_ROLES: UserRole[] = [
  "super-admin",
  "admin",
  "analyst",
  "csm",
  "viewer",
];

export const USER_STATUSES: UserStatus[] = ["active", "invited", "inactive"];

export const ALERT_SEVERITIES: AlertSeverity[] = [
  "critical",
  "high",
  "medium",
  "low",
  "info",
];

export const ALERT_STATUSES: AlertStatus[] = [
  "open",
  "acknowledged",
  "resolved",
];

export const ALERT_CATEGORIES: AlertCategory[] = [
  "high-churn-risk",
  "new-high-risk",
  "overdue-intervention",
  "failed-import",
  "stale-predictions",
  "model-performance",
  "data-drift",
];

export const AUDIT_CATEGORIES: AuditCategory[] = [
  "authentication",
  "user-management",
  "data-import",
  "prediction",
  "intervention",
  "export",
  "configuration",
];

export const IMPORT_STATUSES: ImportStatus[] = [
  "completed",
  "completed-with-errors",
  "processing",
  "failed",
  "queued",
];

export const TEAMS = [
  "Customer Success — EMEA",
  "Customer Success — Americas",
  "Data & Analytics",
  "Platform Engineering",
  "Revenue Operations",
];

export const INDUSTRIES = [
  "SaaS",
  "Fintech",
  "Healthcare",
  "E-commerce",
  "Logistics",
  "Education",
  "Manufacturing",
  "Media",
];

export const DATE_RANGE_OPTIONS: SelectOption[] = [
  { label: "Last 7 days", value: "7d" },
  { label: "Last 30 days", value: "30d" },
  { label: "Last 90 days", value: "90d" },
  { label: "Last 6 months", value: "6m" },
  { label: "Last 12 months", value: "12m" },
];

export const INTERVENTION_STATUS_LABELS: Record<InterventionStatus, string> = {
  planned: "Planned",
  "in-progress": "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const INTERVENTION_STATUS_CLASSES: Record<InterventionStatus, string> = {
  planned:
    "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  "in-progress":
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300",
  completed:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
  cancelled:
    "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400",
};

export const PRIORITY_LABELS: Record<InterventionPriority, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const PRIORITY_CLASSES: Record<InterventionPriority, string> = {
  critical:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
  high: "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/50 dark:text-orange-300",
  medium:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
  low: "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

export const ACCOUNT_STATUS_CLASSES: Record<AccountStatus, string> = {
  Active:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
  Trial:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300",
  "Past Due":
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
  Churned:
    "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

export const REVIEW_STATUS_LABELS: Record<PredictionReviewStatus, string> = {
  pending: "Pending review",
  reviewed: "Reviewed",
  flagged: "Flagged",
};

export const REVIEW_STATUS_CLASSES: Record<PredictionReviewStatus, string> = {
  pending:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
  reviewed:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
  flagged:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
};

export const USER_STATUS_CLASSES: Record<UserStatus, string> = {
  active:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
  invited:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300",
  inactive:
    "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

export const IMPORT_STATUS_LABELS: Record<ImportStatus, string> = {
  completed: "Completed",
  "completed-with-errors": "Completed with errors",
  processing: "Processing",
  failed: "Failed",
  queued: "Queued",
};

export const IMPORT_STATUS_CLASSES: Record<ImportStatus, string> = {
  completed:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
  "completed-with-errors":
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
  processing:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300",
  failed:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
  queued:
    "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

export const ALERT_SEVERITY_LABELS: Record<AlertSeverity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
  info: "Info",
};

export const ALERT_SEVERITY_CLASSES: Record<AlertSeverity, string> = {
  critical:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
  high: "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/50 dark:text-orange-300",
  medium:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
  low: "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  info: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300",
};

export const ALERT_STATUS_LABELS: Record<AlertStatus, string> = {
  open: "Open",
  acknowledged: "Acknowledged",
  resolved: "Resolved",
};

export const ALERT_STATUS_CLASSES: Record<AlertStatus, string> = {
  open: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
  acknowledged:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300",
  resolved:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
};

export const ALERT_CATEGORY_LABELS: Record<AlertCategory, string> = {
  "high-churn-risk": "High churn risk",
  "new-high-risk": "New high-risk customer",
  "overdue-intervention": "Overdue intervention",
  "failed-import": "Failed data import",
  "stale-predictions": "Stale prediction data",
  "model-performance": "Model performance warning",
  "data-drift": "Data drift warning",
};

export const AUDIT_CATEGORY_LABELS: Record<AuditCategory, string> = {
  authentication: "Authentication",
  "user-management": "User management",
  "data-import": "Data import",
  prediction: "Prediction",
  intervention: "Intervention",
  export: "Export",
  configuration: "Configuration",
};

export const OUTCOME_LABELS: Record<string, string> = {
  retained: "Retained",
  churned: "Churned",
  extended: "Extended",
  pending: "Pending",
  unknown: "Unknown",
};

export const OUTCOME_CLASSES: Record<string, string> = {
  retained:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
  churned:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
  extended:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300",
  pending:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
  unknown:
    "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
};
