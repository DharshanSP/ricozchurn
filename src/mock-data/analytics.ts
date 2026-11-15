import type {
  ReportDefinition,
  ReportPayload,
  ReportSeriesPoint,
} from "@/types/analytics";
import { CUSTOMERS } from "./customers";
import { INITIAL_INTERVENTIONS } from "./interventions";
import { INITIAL_IMPORTS } from "./datasets";
import { MODEL_VERSIONS } from "./model";
import { CHURN_TREND } from "./dashboard";
import { daysAgo, round } from "./seed";
import { CUSTOMER_SEGMENTS } from "@/constants/options";
import { RISK_DISTRIBUTION } from "./risk";

export const REPORTS: ReportDefinition[] = [
  {
    id: "overall-churn",
    title: "Overall customer churn",
    description:
      "Monthly churn rate for the monitored book of business with prior-period comparison.",
    category: "churn",
    supportedFormats: ["csv", "pdf"],
  },
  {
    id: "churn-by-segment",
    title: "Customer churn by segment",
    description:
      "High-risk concentration and churn rate across Enterprise, Mid-Market, SMB and Startup.",
    category: "churn",
    supportedFormats: ["csv", "pdf"],
  },
  {
    id: "high-risk-customers",
    title: "High-risk customers",
    description:
      "Accounts above the configured high-risk threshold with owner and revenue exposure.",
    category: "risk",
    supportedFormats: ["csv"],
  },
  {
    id: "intervention-effectiveness",
    title: "Intervention effectiveness",
    description:
      "Completion and retention outcomes grouped by intervention type.",
    category: "intervention",
    supportedFormats: ["csv", "pdf"],
  },
  {
    id: "retention-trends",
    title: "Retention trends",
    description:
      "Retention rate trend derived from churn rate over the trailing twelve months.",
    category: "intervention",
    supportedFormats: ["csv"],
  },
  {
    id: "model-performance",
    title: "Model performance",
    description:
      "Evaluation metrics for each model version on the latest holdout window.",
    category: "model",
    supportedFormats: ["csv"],
  },
  {
    id: "data-import-quality",
    title: "Data import quality",
    description:
      "Accepted versus rejected records for recent dataset imports.",
    category: "data",
    supportedFormats: ["csv", "pdf"],
  },
];

export function buildReportPayload(reportId: string): ReportPayload {
  const base = {
    reportId,
    generatedAt: daysAgo(0, 1),
    sample: true,
  };

  switch (reportId) {
    case "overall-churn": {
      const series = CHURN_TREND.map((point) => ({
        label: point.label,
        value: point.churnRate,
        secondary: point.previousChurnRate,
      }));
      const latest = CHURN_TREND[CHURN_TREND.length - 1];
      const previous = CHURN_TREND[CHURN_TREND.length - 2];
      return {
        ...base,
        series,
        summary: [
          { label: "Current churn rate", value: `${latest.churnRate}%`, change: round(latest.churnRate - (latest.previousChurnRate ?? 0), 1) },
          { label: "Previous month", value: `${previous.churnRate}%` },
          { label: "High-risk accounts", value: String(RISK_DISTRIBUTION[0].count) },
        ],
        columns: ["Month", "Churn rate (%)", "Previous period (%)", "Change (pts)"],
        rows: CHURN_TREND.map((point) => ({
          Month: point.label,
          "Churn rate (%)": point.churnRate,
          "Previous period (%)": point.previousChurnRate ?? "",
          "Change (pts)": round(point.churnRate - (point.previousChurnRate ?? 0), 1),
        })),
      };
    }
    case "churn-by-segment": {
      const rows = CUSTOMER_SEGMENTS.map((segment) => {
        const accounts = CUSTOMERS.filter((customer) => customer.segment === segment);
        const high = accounts.filter((customer) => customer.riskLevel === "high").length;
        const mrrAtRisk = accounts
          .filter((customer) => customer.riskLevel === "high")
          .reduce((sum, customer) => sum + customer.mrr, 0);
        return {
          Segment: segment,
          Accounts: accounts.length,
          "High risk": high,
          "Churn rate (%)": accounts.length
            ? round((high / accounts.length) * 100, 1)
            : 0,
          "MRR at risk ($)": mrrAtRisk,
        };
      });
      return {
        ...base,
        series: rows.map((row) => ({
          label: String(row.Segment),
          value: Number(row["Churn rate (%)"]),
        })),
        summary: [
          { label: "Segments reported", value: String(rows.length) },
          {
            label: "Highest churn rate",
            value: String(
              rows.reduce((best, row) =>
                Number(row["Churn rate (%)"]) > Number(best["Churn rate (%)"]) ? row : best
              ).Segment
            ),
          },
          {
            label: "MRR at risk",
            value: `$${rows
              .reduce((sum, row) => sum + Number(row["MRR at risk ($)"]), 0)
              .toLocaleString()}`,
          },
        ],
        columns: Object.keys(rows[0]),
        rows,
      };
    }
    case "high-risk-customers": {
      const rows = CUSTOMERS.filter((customer) => customer.riskLevel === "high")
        .sort((a, b) => b.churnProbability - a.churnProbability)
        .map((customer) => ({
          "Customer ID": customer.id,
          Customer: customer.name,
          Segment: customer.segment,
          "Churn probability (%)": round(customer.churnProbability * 100, 1),
          "MRR ($)": customer.mrr,
          "Assigned CSM": customer.assignedCsm,
        }));
      return {
        ...base,
        series: rows.map((row) => ({
          label: String(row.Customer),
          value: Number(row["Churn probability (%)"]),
        })).slice(0, 8),
        summary: [
          { label: "High-risk accounts", value: String(rows.length) },
          {
            label: "Combined MRR",
            value: `$${rows.reduce((sum, row) => sum + Number(row["MRR ($)"]), 0).toLocaleString()}`,
          },
          { label: "Threshold", value: "≥ 70% probability" },
        ],
        columns: Object.keys(rows[0] ?? {}),
        rows,
      };
    }
    case "intervention-effectiveness": {
      const types = Array.from(
        new Set(INITIAL_INTERVENTIONS.map((item) => item.type))
      );
      const rows = types.map((type) => {
        const items = INITIAL_INTERVENTIONS.filter((item) => item.type === type);
        const completed = items.filter((item) => item.status === "completed");
        const retained = completed.filter((item) => item.outcome === "retained");
        return {
          "Intervention type": type,
          Created: items.length,
          Completed: completed.length,
          Retained: retained.length,
          "Retention rate (%)": completed.length
            ? round((retained.length / completed.length) * 100, 1)
            : 0,
        };
      });
      return {
        ...base,
        series: rows.map((row) => ({
          label: String(row["Intervention type"]),
          value: Number(row["Retention rate (%)"]),
        })),
        summary: [
          {
            label: "Interventions tracked",
            value: String(INITIAL_INTERVENTIONS.length),
          },
          {
            label: "Completed",
            value: String(
              INITIAL_INTERVENTIONS.filter((item) => item.status === "completed")
                .length
            ),
          },
          {
            label: "Average retention rate",
            value: `${round(
              rows.reduce((sum, row) => sum + Number(row["Retention rate (%)"]), 0) /
                Math.max(rows.length, 1),
              1
            )}%`,
          },
        ],
        columns: Object.keys(rows[0] ?? {}),
        rows,
      };
    }
    case "retention-trends": {
      const series: ReportSeriesPoint[] = CHURN_TREND.map((point) => ({
        label: point.label,
        value: round(100 - point.churnRate, 1),
        secondary: round(100 - (point.previousChurnRate ?? point.churnRate), 1),
      }));
      return {
        ...base,
        series,
        summary: [
          { label: "Current retention", value: `${series[series.length - 1].value}%` },
          { label: "Best month", value: `${Math.max(...series.map((point) => point.value))}%` },
          { label: "Trend", value: "Improving" },
        ],
        columns: ["Month", "Retention rate (%)", "Previous period (%)"],
        rows: series.map((point) => ({
          Month: point.label,
          "Retention rate (%)": point.value,
          "Previous period (%)": point.secondary ?? "",
        })),
      };
    }
    case "model-performance": {
      const rows = MODEL_VERSIONS.map((version) => ({
        Version: version.version,
        Status: version.status,
        Accuracy: round(version.metrics.accuracy * 100, 1),
        Precision: round(version.metrics.precision * 100, 1),
        Recall: round(version.metrics.recall * 100, 1),
        "F1 score": round(version.metrics.f1 * 100, 1),
        "ROC-AUC": round(version.metrics.rocAuc * 100, 1),
      }));
      return {
        ...base,
        series: MODEL_VERSIONS.map((version) => ({
          label: version.version,
          value: round(version.metrics.rocAuc * 100, 1),
        })),
        summary: [
          { label: "Versions evaluated", value: String(MODEL_VERSIONS.length) },
          { label: "Production version", value: "v2.4.0" },
          {
            label: "Best ROC-AUC",
            value: `${Math.max(
              ...MODEL_VERSIONS.map((version) => round(version.metrics.rocAuc * 100, 1))
            )}%`,
          },
        ],
        columns: Object.keys(rows[0] ?? {}),
        rows,
      };
    }
    case "data-import-quality":
    default: {
      const rows = INITIAL_IMPORTS.map((item) => ({
        Import: item.id,
        Dataset: item.datasetName,
        Uploaded: item.uploadedAt.slice(0, 10),
        Total: item.totalRecords,
        Accepted: item.successfulRecords,
        Rejected: item.rejectedRecords,
        Status: item.status,
      }));
      const totalRecords = rows.reduce((sum, row) => sum + Number(row.Total), 0);
      const accepted = rows.reduce((sum, row) => sum + Number(row.Accepted), 0);
      return {
        ...base,
        series: rows.slice(0, 8).map((row) => ({
          label: String(row.Import),
          value: Number(row.Total)
            ? round((Number(row.Accepted) / Number(row.Total)) * 100, 1)
            : 0,
        })),
        summary: [
          { label: "Imports", value: String(rows.length) },
          { label: "Records processed", value: totalRecords.toLocaleString() },
          {
            label: "Acceptance rate",
            value: `${round((accepted / Math.max(totalRecords, 1)) * 100, 1)}%`,
          },
        ],
        columns: Object.keys(rows[0] ?? {}),
        rows,
      };
    }
  }
}
