export type ReportCategory = "churn" | "risk" | "intervention" | "model" | "data";

export type ExportFormat = "csv" | "pdf";

export interface ReportDefinition {
  id: string;
  title: string;
  description: string;
  category: ReportCategory;
  supportedFormats: ExportFormat[];
}

export interface ReportSeriesPoint {
  label: string;
  value: number;
  secondary?: number;
}

export interface ReportSummaryStat {
  label: string;
  value: string;
  change?: number | null;
}

export interface ReportPayload {
  reportId: string;
  series: ReportSeriesPoint[];
  summary: ReportSummaryStat[];
  columns: string[];
  rows: Record<string, string | number>[];
  generatedAt: string;
  sample: boolean;
}
