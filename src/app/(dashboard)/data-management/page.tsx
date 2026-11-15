"use client";

import * as React from "react";
import { ArrowRight, AlertTriangle, Copy, Database, Inbox, Upload } from "lucide-react";
import { useDataSummary, useDatasets, useImports } from "@/hooks/use-data";
import { formatDate, formatNumber, formatRelative } from "@/lib/format";
import { toasts } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { DataTable } from "@/components/common/data-table";
import { ExportButton } from "@/components/common/export-button";
import { PageHeader } from "@/components/common/page-header";
import { DatabaseBadge } from "@/components/common/demo-badge";
import { ErrorState } from "@/components/common/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { DataTableColumn } from "@/components/common/data-table";
import type { Dataset } from "@/types/dataset";
import type { ImportRecord } from "@/types/dataset";
import type { KpiMetric } from "@/types/dashboard";
import { IMPORT_STATUS_CLASSES, IMPORT_STATUS_LABELS } from "@/constants/options";

function datasetStatus(freshnessDays: number) {
  if (freshnessDays === 0) return { label: "Live", className: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300" };
  if (freshnessDays <= 2) return { label: "Recent", className: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300" };
  return { label: "Stale", className: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300" };
}

function importExportRows(imports: ImportRecord[]) {
  return imports.map((row) => ({
    file: row.fileName,
    dataset: row.datasetName,
    records: row.totalRecords,
    accepted: row.successfulRecords,
    rejected: row.rejectedRecords,
    status: row.status,
    startedAt: formatRelative(row.uploadedAt),
  }));
}

export default function DataManagementPage() {
  const datasetsQuery = useDatasets();
  const importsQuery = useImports();
  const summaryQuery = useDataSummary();

  const loading =
    datasetsQuery.isLoading || importsQuery.isLoading || summaryQuery.isLoading;

  if (datasetsQuery.isError || importsQuery.isError || summaryQuery.isError) {
    return (
      <div className="space-y-4">
        <PageHeader title="Data Management" />
        <div className="flex flex-col items-center justify-center py-12">
          <ErrorState
            onRetry={() => {
              datasetsQuery.refetch();
              importsQuery.refetch();
              summaryQuery.refetch();
            }}
          />
        </div>
      </div>
    );
  }

  const datasets = datasetsQuery.data ?? [];
  const imports = importsQuery.data ?? [];

  const recordsImported = imports.reduce((sum, item) => sum + item.successfulRecords, 0);
  const rejectedRecords = imports.reduce((sum, item) => sum + item.rejectedRecords, 0);

  const kpiMetrics: KpiMetric[] = [
    {
      id: "total-datasets",
      label: "Total datasets",
      value: datasets.length,
      format: "number",
      change: null,
      changeLabel: "",
      trend: "flat",
      positiveIsGood: true,
      hint: "Registered data sources",
    },
    {
      id: "total-imports",
      label: "Total imports",
      value: imports.length,
      format: "number",
      change: null,
      changeLabel: "",
      trend: "flat",
      positiveIsGood: true,
      hint: "Import jobs logged",
    },
    {
      id: "records-imported",
      label: "Records imported",
      value: recordsImported,
      format: "number",
      change: null,
      changeLabel: "",
      trend: "flat",
      positiveIsGood: true,
      hint: "Successfully imported records",
    },
    {
      id: "rejected-records",
      label: "Rejected records",
      value: rejectedRecords,
      format: "number",
      change: null,
      changeLabel: "",
      trend: "flat",
      positiveIsGood: false,
      hint: "Records rejected during import",
    },
  ];

  const datasetColumns: DataTableColumn<Dataset>[] = [
    {
      key: "name",
      header: "Dataset",
      cell: (row: Dataset) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-[13px] font-medium text-foreground">{row.name}</span>
          <span className="text-[11px] text-muted-foreground">{row.source}</span>
        </div>
      ),
    },
    {
      key: "rows",
      header: "Rows",
      className: "text-right tabular-nums",
      cell: (row: Dataset) => formatNumber(row.recordCount),
    },
    {
      key: "size",
      header: "Size",
      className: "text-right tabular-nums",
      cell: (row: Dataset) => `${Math.max(1, Math.round((row.recordCount * 150) / 1024))} KB`,
    },
    {
      key: "lastImported",
      header: "Last imported",
      cell: (row: Dataset) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-[12px] font-medium">{formatRelative(row.lastImportedAt)}</span>
          <span className="text-[11px] text-muted-foreground">{formatDate(row.lastImportedAt)}</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row: Dataset) => {
        const status = datasetStatus(row.freshnessDays);
        return <Badge variant="outline" className={status.className}>{status.label}</Badge>;
      },
    },
    {
      key: "actions",
      header: "",
      className: "w-20",
      cell: () => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => toasts.notConnected("Dataset preview")}
        >
          Preview <ArrowRight className="size-3" />
        </Button>
      ),
    },
  ];

  const importColumns: DataTableColumn<ImportRecord>[] = [
    {
      key: "file",
      header: "File",
      cell: (row: ImportRecord) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-[13px] font-medium text-foreground">{row.fileName}</span>
          <span className="text-[11px] text-muted-foreground">{row.datasetName}</span>
        </div>
      ),
    },
    {
      key: "records",
      header: "Records",
      className: "text-right tabular-nums",
      cell: (row: ImportRecord) => formatNumber(row.totalRecords),
    },
    {
      key: "accepted",
      header: "Accepted",
      className: "text-right tabular-nums",
      cell: (row: ImportRecord) => formatNumber(row.successfulRecords),
    },
    {
      key: "rejected",
      header: "Rejected",
      className: "text-right tabular-nums",
      cell: (row: ImportRecord) => formatNumber(row.rejectedRecords),
    },
    {
      key: "status",
      header: "Status",
      cell: (row: ImportRecord) => (
        <Badge variant="outline" className={IMPORT_STATUS_CLASSES[row.status]}>
          {IMPORT_STATUS_LABELS[row.status]}
        </Badge>
      ),
    },
    {
      key: "startedAt",
      header: "Started",
      cell: (row: ImportRecord) => formatRelative(row.uploadedAt),
    },
    {
      key: "actions",
      header: "",
      className: "w-20",
      cell: () => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => toasts.notConnected("Validation report")}
        >
          Report <ArrowRight className="size-3" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Data Management"
        description="Manage datasets, track import jobs and monitor data quality."
        badges={<DatabaseBadge />}
        actions={
          <>
            <ExportButton
              filename="churnguard-imports"
              columns={[
                { header: "File", key: "file" },
                { header: "Dataset", key: "dataset" },
                { header: "Records", key: "records" },
                { header: "Accepted", key: "accepted" },
                { header: "Rejected", key: "rejected" },
                { header: "Status", key: "status" },
                { header: "Started", key: "startedAt" },
              ]}
              rows={importExportRows(imports)}
              permission="data.view"
            />
            <Button
              size="sm"
              onClick={() => toasts.notConnected("File upload")}
            >
              <Upload className="mr-1.5 size-3.5" /> Upload dataset
            </Button>
          </>
        }
      />

      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, index) => (
              <Card key={index}>
                <CardContent className="space-y-3">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="h-3 w-40" />
                </CardContent>
              </Card>
            ))
          : [
              { metric: kpiMetrics[0], icon: Database, tone: "primary" as const },
              { metric: kpiMetrics[1], icon: Inbox, tone: "primary" as const },
              { metric: kpiMetrics[2], icon: Copy, tone: "success" as const },
              { metric: kpiMetrics[3], icon: AlertTriangle, tone: "danger" as const },
            ].map(({ metric, icon, tone }) => (
              <KpiCard key={metric.id} metric={metric} icon={icon} tone={tone} />
            ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Datasets</CardTitle>
              <CardDescription>
                Registered data sources and their freshness.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <DataTable
              columns={datasetColumns}
              rows={datasets}
              rowKey={(row) => row.id}
              isLoading={datasetsQuery.isLoading}
              error={datasetsQuery.error}
              onRetry={() => datasetsQuery.refetch()}
              emptyTitle="No datasets"
              emptyDescription="No datasets have been registered yet."
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Imports</CardTitle>
              <CardDescription>
                Import jobs, acceptance rates and validation status.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <DataTable
              columns={importColumns}
              rows={imports}
              rowKey={(row) => row.id}
              isLoading={importsQuery.isLoading}
              error={importsQuery.error}
              onRetry={() => importsQuery.refetch()}
              emptyTitle="No imports"
              emptyDescription="No import jobs have been logged yet."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
