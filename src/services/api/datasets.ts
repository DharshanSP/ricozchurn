import type {
  DataSummary,
  Dataset,
  ImportRecord,
  ImportValidationReport,
} from "@/types/dataset";
import { apiRequest } from "./client";

export function getDatasets(): Promise<Dataset[]> {
  return apiRequest("datasets.list");
}

export function getImports(): Promise<ImportRecord[]> {
  return apiRequest("datasets.imports");
}

export function getDataSummary(): Promise<DataSummary> {
  return apiRequest("datasets.summary");
}

export function getValidationReport(
  importId: string
): Promise<ImportValidationReport> {
  return apiRequest("datasets.validation", { importId });
}

export function createImport(input: {
  fileName: string;
  datasetName: string;
}): Promise<ImportRecord> {
  return apiRequest("datasets.create-import", input);
}
