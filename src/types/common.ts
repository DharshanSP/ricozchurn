export type RiskLevel = "high" | "medium" | "low";

export type SortDirection = "asc" | "desc";

export interface SortState {
  key: string;
  direction: SortDirection;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface DateRange {
  from: string;
  to: string;
  label: string;
}

export interface TrendPoint {
  label: string;
  value: number;
  previous?: number;
}

export interface SelectOption {
  label: string;
  value: string;
}

export type TrendDirection = "up" | "down" | "flat";

export interface MetricChange {
  value: number | null;
  label: string;
}
