import type {
  ActivityItem,
  ChurnTrendSeriesPoint,
  InterventionStatusCount,
  KpiMetric,
} from "@/types/dashboard";
import { CUSTOMERS } from "./customers";
import { INITIAL_INTERVENTIONS } from "./interventions";
import { INITIAL_ALERTS } from "./alerts";
import { round } from "./seed";

const totalCustomers = CUSTOMERS.length;
const highRisk = CUSTOMERS.filter((c) => c.riskLevel === "high").length;
const mediumRisk = CUSTOMERS.filter((c) => c.riskLevel === "medium").length;
const lowRisk = CUSTOMERS.filter((c) => c.riskLevel === "low").length;
const churned = CUSTOMERS.filter((c) => c.accountStatus === "Churned").length;
const churnRate = round((churned / totalCustomers) * 100, 1);

const activeInterventions = INITIAL_INTERVENTIONS.filter(
  (item) => item.status === "in-progress"
).length;
const completedInterventions = INITIAL_INTERVENTIONS.filter(
  (item) => item.status === "completed"
).length;
const retainedCustomers = new Set(
  INITIAL_INTERVENTIONS.filter(
    (item) => item.status === "completed" && item.outcome === "retained"
  ).map((item) => item.customerId)
).size;

export function getDashboardKpis(): KpiMetric[] {
  return [
    {
      id: "total-customers",
      label: "Total customers",
      value: totalCustomers,
      format: "number",
      change: 6.7,
      changeLabel: "vs previous 30 days",
      trend: "up",
      positiveIsGood: true,
      hint: "Active accounts in the monitored book of business",
    },
    {
      id: "high-risk",
      label: "High-risk customers",
      value: highRisk,
      format: "number",
      change: 2,
      changeLabel: "vs previous 30 days",
      trend: "up",
      positiveIsGood: false,
      hint: "Accounts above the high-risk probability threshold",
    },
    {
      id: "medium-risk",
      label: "Medium-risk customers",
      value: mediumRisk,
      format: "number",
      change: -1,
      changeLabel: "vs previous 30 days",
      trend: "down",
      positiveIsGood: true,
      hint: "Accounts between the medium and high thresholds",
    },
    {
      id: "low-risk",
      label: "Low-risk customers",
      value: lowRisk,
      format: "number",
      change: 3,
      changeLabel: "vs previous 30 days",
      trend: "up",
      positiveIsGood: true,
      hint: "Accounts below the medium-risk threshold",
    },
    {
      id: "churn-rate",
      label: "Overall churn rate",
      value: churnRate,
      format: "percent",
      change: -1.2,
      changeLabel: "pts vs previous 30 days",
      trend: "down",
      positiveIsGood: true,
      hint: "Churned accounts as a share of the monitored book",
    },
    {
      id: "active-interventions",
      label: "Active interventions",
      value: activeInterventions,
      format: "number",
      change: 4,
      changeLabel: "vs previous 30 days",
      trend: "up",
      positiveIsGood: true,
      hint: "Retention interventions currently in progress",
    },
    {
      id: "completed-interventions",
      label: "Completed interventions",
      value: completedInterventions,
      format: "number",
      change: 5,
      changeLabel: "vs previous 30 days",
      trend: "up",
      positiveIsGood: true,
      hint: "Interventions completed with an outcome recorded",
    },
    {
      id: "retained-customers",
      label: "Retained customers",
      value: retainedCustomers,
      format: "number",
      change: 2,
      changeLabel: "vs previous 30 days",
      trend: "up",
      positiveIsGood: true,
      hint: "Customers retained after a completed intervention",
    },
  ];
}

export const DASHBOARD_KPIS = getDashboardKpis();

export const CHURN_TREND: ChurnTrendSeriesPoint[] = [
  { label: "Dec", churnRate: 7.9, previousChurnRate: 8.4 },
  { label: "Jan", churnRate: 7.6, previousChurnRate: 8.1 },
  { label: "Feb", churnRate: 7.8, previousChurnRate: 8.0 },
  { label: "Mar", churnRate: 7.2, previousChurnRate: 7.9 },
  { label: "Apr", churnRate: 7.0, previousChurnRate: 7.6 },
  { label: "May", churnRate: 6.9, previousChurnRate: 7.5 },
  { label: "Jun", churnRate: 7.1, previousChurnRate: 7.4 },
  { label: "Jul", churnRate: 6.6, previousChurnRate: 7.2 },
  { label: "Aug", churnRate: 6.4, previousChurnRate: 7.0 },
  { label: "Sep", churnRate: 6.5, previousChurnRate: 6.9 },
  { label: "Oct", churnRate: 6.4, previousChurnRate: 6.8 },
  { label: "Nov", churnRate: 6.3, previousChurnRate: 6.7 },
];

export const INTERVENTION_PERFORMANCE: InterventionStatusCount[] = [
  { status: "Jun", planned: 4, inProgress: 3, completed: 5, cancelled: 1 },
  { status: "Jul", planned: 5, inProgress: 4, completed: 6, cancelled: 0 },
  { status: "Aug", planned: 3, inProgress: 5, completed: 7, cancelled: 1 },
  { status: "Sep", planned: 6, inProgress: 4, completed: 6, cancelled: 2 },
  { status: "Oct", planned: 4, inProgress: 6, completed: 8, cancelled: 1 },
  { status: "Nov", planned: 5, inProgress: 9, completed: 9, cancelled: 1 },
];

export const ACTIVITY_FEED: ActivityItem[] = [
  {
    id: "act-1",
    type: "new-high-risk",
    title: "Quantum Labs moved to high risk",
    description: "Churn probability rose to 91% after a 34% drop in usage.",
    at: "2026-11-14T09:42:00.000Z",
    href: "/customers/CUS-1013",
  },
  {
    id: "act-2",
    type: "intervention-completed",
    title: "Renewal discussion completed",
    description: "Acme Health renewed for 12 months after a retention offer.",
    at: "2026-11-14T08:15:00.000Z",
    href: "/interventions",
  },
  {
    id: "act-3",
    type: "prediction",
    title: "Model v2.4.0 scored 48 accounts",
    description: "Scheduled scoring run completed in 46 seconds.",
    at: "2026-11-14T06:00:00.000Z",
    href: "/model-monitoring",
  },
  {
    id: "act-4",
    type: "import",
    title: "Product usage events imported",
    description: "96,008 records accepted, 412 rejected. Review validation report.",
    at: "2026-11-14T05:20:00.000Z",
    href: "/data-management",
  },
  {
    id: "act-5",
    type: "intervention-assigned",
    title: "Intervention assigned to Sofia Alvarez",
    description: "Technical assistance for Nimbus Networks due in 5 days.",
    at: "2026-11-13T16:05:00.000Z",
    href: "/interventions",
  },
  {
    id: "act-6",
    type: "new-high-risk",
    title: "Beacon Bio flagged during CSM review",
    description: "Prediction flagged after an executive sponsor change.",
    at: "2026-11-13T14:30:00.000Z",
    href: "/predictions",
  },
  {
    id: "act-7",
    type: "model-update",
    title: "Candidate model v2.4.1 passed evaluation",
    description: "ROC-AUC 0.934 on the latest holdout window.",
    at: "2026-11-12T11:10:00.000Z",
    href: "/model-monitoring",
  },
  {
    id: "act-8",
    type: "intervention-completed",
    title: "Customer training session delivered",
    description: "12 users from Lark Mobility completed onboarding.",
    at: "2026-11-11T15:45:00.000Z",
    href: "/interventions",
  },
  {
    id: "act-9",
    type: "prediction",
    title: "Prediction review queue updated",
    description: "8 predictions reviewed, 3 flagged for CSM validation.",
    at: "2026-11-11T09:25:00.000Z",
    href: "/predictions",
  },
  {
    id: "act-10",
    type: "import",
    title: "Support interactions import completed",
    description: "22,108 records accepted, 32 duplicates rejected.",
    at: "2026-11-10T07:50:00.000Z",
    href: "/data-management",
  },
];

export const CRITICAL_ALERTS = INITIAL_ALERTS.filter(
  (alert) =>
    (alert.severity === "critical" || alert.severity === "high") &&
    alert.status === "open"
).slice(0, 5);
