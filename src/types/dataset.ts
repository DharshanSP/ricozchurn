export type ImportStatus =
  | "completed"
  | "processing"
  | "failed"
  | "queued"
  | "completed-with-errors";

export interface Dataset {
  id: string;
  name: string;
  description: string;
  source: string;
  recordCount: number;
  lastImportedAt: string;
  freshnessDays: number;
}

export interface ImportRecord {
  id: string;
  datasetName: string;
  fileName: string;
  uploadedBy: string;
  uploadedAt: string;
  totalRecords: number;
  successfulRecords: number;
  rejectedRecords: number;
  status: ImportStatus;
  errorSummary: string | null;
  durationSeconds: number;
}

export type ValidationIssueType =
  | "missing"
  | "invalid-type"
  | "duplicate"
  | "out-of-range";

export interface ValidationIssue {
  row: number;
  column: string;
  type: ValidationIssueType;
  message: string;
  severity: "error" | "warning";
}

export interface ColumnMapping {
  sourceColumn: string;
  targetField: string;
  required: boolean;
  sampleValue: string;
}

export interface ImportValidationReport {
  importId: string;
  issues: ValidationIssue[];
  missingValues: Record<string, number>;
  duplicates: number;
  totalRecords: number;
  validRecords: number;
}

export interface DataSummary {
  totalDatasets: number;
  successfulImports: number;
  failedImports: number;
  lastImportAt: string;
  freshnessDays: number;
  totalRecords: number;
}
