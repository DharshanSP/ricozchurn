export interface ActivityItem {
  id: string;
  type:
    | "new-high-risk"
    | "prediction"
    | "intervention-assigned"
    | "intervention-completed"
    | "import"
    | "model-update";
  title: string;
  description: string;
  at: string;
  href?: string;
}

export interface KpiMetric {
  id: string;
  label: string;
  value: number;
  format: "number" | "percent" | "currency";
  change: number | null;
  changeLabel: string;
  trend: "up" | "down" | "flat";
  positiveIsGood: boolean;
  hint: string;
}

export interface InterventionStatusCount {
  status: string;
  planned: number;
  inProgress: number;
  completed: number;
  cancelled: number;
}

export interface ChurnTrendSeriesPoint {
  label: string;
  churnRate: number;
  previousChurnRate?: number;
}
