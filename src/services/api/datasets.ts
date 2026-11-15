import type {
  DataSummary,
  Dataset,
  ImportRecord,
  ImportValidationReport,
} from "@/types/dataset";
import {
  DATASETS,
  VALIDATION_REPORT,
  buildDataSummary,
} from "@/mock-data/datasets";
import { demoDb, nextId } from "@/mock-data/store";
import { daysAgo } from "@/mock-data/seed";
import { ApiError, simulateLatency } from "./client";

export async function getDatasets(): Promise<Dataset[]> {
  await simulateLatency(180);
  return DATASETS;
}

export async function getImports(): Promise<ImportRecord[]> {
  await simulateLatency();
  return [...demoDb.imports].sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : -1));
}

export async function getDataSummary(): Promise<DataSummary> {
  await simulateLatency(160);
  return buildDataSummary(demoDb.imports);
}

export async function getValidationReport(
  importId: string
): Promise<ImportValidationReport> {
  await simulateLatency(200);
  if (importId !== VALIDATION_REPORT.importId) {
    const record = demoDb.imports.find((item) => item.id === importId);
    if (!record) {
      throw new ApiError(`Import ${importId} was not found.`, 404);
    }
    return {
      ...VALIDATION_REPORT,
      importId,
      issues: VALIDATION_REPORT.issues.slice(0, 3),
    };
  }
  return VALIDATION_REPORT;
}

export async function createImport(input: {
  fileName: string;
  datasetName: string;
}): Promise<ImportRecord> {
  await simulateLatency(650);
  const id = nextId("IMP", "alert");
  const totalRecords = 18240;
  const record: ImportRecord = {
    id,
    datasetName: input.datasetName,
    fileName: input.fileName,
    uploadedBy: "Amara Okafor",
    uploadedAt: daysAgo(0),
    totalRecords,
    successfulRecords: 0,
    rejectedRecords: 0,
    status: "processing",
    errorSummary: null,
    durationSeconds: 0,
  };
  demoDb.imports = [record, ...demoDb.imports];
  return record;
}
