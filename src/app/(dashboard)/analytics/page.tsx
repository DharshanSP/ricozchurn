"use client";

import * as React from "react";
import { useState } from "react";
import { z } from "zod";
import { Activity, Download, FileText, LayoutGrid } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";
import { useReportPayload, useReports } from "@/hooks/use-analytics";
import { useAuth } from "@/lib/auth";
import { formatCurrency, formatPercent, titleCase } from "@/lib/format";
import { toasts } from "@/lib/toast";
import { PageHeader } from "@/components/common/page-header";
import { DatabaseBadge } from "@/components/common/demo-badge";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { DataTable } from "@/components/common/data-table";
import { ExportButton } from "@/components/common/export-button";
import { DateRangePicker, getPresetRange } from "@/components/common/date-range-picker";
import { ErrorState } from "@/components/common/error-state";
import { EmptyState } from "@/components/common/empty-state";
import { PageSkeleton, ChartSkeleton } from "@/components/common/loading-state";
import { ChartCard } from "@/components/charts/chart-card";
import { ChartLegend, ChartTooltipContent } from "@/components/charts/chart-tooltip";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { DataTableColumn } from "@/components/common/data-table";
import { getReportPayload } from "@/services/api/analytics";

const CHART_COLORS = ["#2563eb", "#0ea5e9", "#84cc16", "#f59e0b", "#ef4444"];

const REPORT_FORM_SCHEMA = z.object({
  reportId: z.string().min(1),
  format: z.enum(["csv", "pdf"]),
  includeFields: z.array(z.string()).min(1),
});

const INCLUDE_FIELD_OPTIONS = [
  "Customer details",
  "Risk scores",
  "MRR exposure",
  "Timestamps",
  "Assigned owners",
];

const FIELD_COLUMN_PATTERNS: Record<string, RegExp> = {
  "Customer details": /customer|segment|industry|plan|account|country/i,
  "Risk scores": /risk|churn|probability|score|high|medium|low/i,
  "MRR exposure": /mrr|revenue|value/i,
  Timestamps: /date|time|month|at/i,
  "Assigned owners": /owner|csm|assignee|reviewer/i,
};

function downloadReportCsv(
  filename: string,
  columns: { header: string; key: string }[],
  rows: Record<string, unknown>[]
) {
  const escapeCsv = (value: unknown) => {
    const text = String(value ?? "");
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const header = columns.map((column) => escapeCsv(column.header)).join(",");
  const body = rows
    .map((row) => columns.map((column) => escapeCsv(row[column.key])).join(","))
    .join("\n");
  const blob = new Blob([`${header}\n${body}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState(() => getPresetRange("30d"));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<{
    reportId: string;
    format: "csv" | "pdf";
    includeFields: string[];
  }>({
    reportId: "",
    format: "csv",
    includeFields: ["Customer details", "Risk scores"],
  });
  const reportsQuery = useReports();
  const overallChurnPayload = useReportPayload("overall-churn");
  const churnBySegmentPayload = useReportPayload("churn-by-segment");
  const interventionPayload = useReportPayload("intervention-effectiveness");
  const { can } = useAuth();

  const reports = reportsQuery.data ?? [];
  const isLoading =
    reportsQuery.isLoading ||
    overallChurnPayload.isLoading ||
    churnBySegmentPayload.isLoading ||
    interventionPayload.isLoading;
  const isError =
    reportsQuery.isError ||
    overallChurnPayload.isError ||
    churnBySegmentPayload.isError ||
    interventionPayload.isError;

  function onRetry() {
    reportsQuery.refetch();
    overallChurnPayload.refetch();
    churnBySegmentPayload.refetch();
    interventionPayload.refetch();
  }

  if (isLoading) {
    return (
      <>
        <PageHeader
          title="Analytics & Reports"
          description="Churn analytics, report generation, and data export for the monitored book of business."
          badges={<DatabaseBadge />}
        />
        <PageSkeleton />
      </>
    );
  }

  if (isError) {
    return (
      <>
        <PageHeader
          title="Analytics & Reports"
          description="Churn analytics, report generation, and data export for the monitored book of business."
          badges={<DatabaseBadge />}
        />
        <ErrorState onRetry={onRetry} />
      </>
    );
  }

  if (reports.length === 0) {
    return (
      <>
        <PageHeader
          title="Analytics & Reports"
          description="Churn analytics, report generation, and data export for the monitored book of business."
          badges={<DatabaseBadge />}
        />
        <EmptyState
          icon={LayoutGrid}
          title="No reports available"
          description="Report definitions could not be loaded."
        />
      </>
    );
  }

  const csvCount = reports.filter((r) => r.supportedFormats.includes("csv")).length;
  const pdfCount = reports.filter((r) => r.supportedFormats.includes("pdf")).length;
  const categoryCount = new Set(reports.map((r) => r.category)).size;

  const segmentSeries =
    churnBySegmentPayload.data?.series.map((point) => ({
      label: point.label,
      value: point.value,
    })) ?? [];

  const churnSeries =
    overallChurnPayload.data?.series.map((point) => ({
      label: point.label,
      value: point.value ?? null,
      secondary: point.secondary ?? null,
    })) ?? [];

  const interventionSeries =
    interventionPayload.data?.series.map((point) => ({
      label: point.label,
      value: point.value,
    })) ?? [];

  const riskFactorRows =
    churnBySegmentPayload.data?.rows ??
    [];
  const riskFactorSeries = riskFactorRows
    .map((row) => ({
      label: String(row.Segment ?? ""),
      value: Number(row["MRR at risk ($)"] ?? 0),
    }))
    .filter((item) => item.label.length > 0);

  const interventionTotal = interventionSeries.reduce(
    (sum, item) => sum + item.value,
    0,
  );

  const analyticsKpis = [
    {
      id: "total-reports",
      label: "Total reports",
      value: reports.length,
      format: "number" as const,
      change: null,
      changeLabel: "",
      trend: "flat" as const,
      positiveIsGood: true,
      hint: "Report definitions available in this workspace",
      icon: LayoutGrid,
      tone: "primary" as const,
    },
    {
      id: "csv-exports",
      label: "CSV exports",
      value: csvCount,
      format: "number" as const,
      change: null,
      changeLabel: "",
      trend: "flat" as const,
      positiveIsGood: true,
      hint: "Reports supporting CSV delivery",
      icon: Download,
      tone: "success" as const,
    },
    {
      id: "pdf-exports",
      label: "PDF exports",
      value: pdfCount,
      format: "number" as const,
      change: null,
      changeLabel: "",
      trend: "flat" as const,
      positiveIsGood: true,
      hint: "Reports supporting PDF delivery",
      icon: FileText,
      tone: "primary" as const,
    },
    {
      id: "categories",
      label: "Categories",
      value: categoryCount,
      format: "number" as const,
      change: null,
      changeLabel: "",
      trend: "flat" as const,
      positiveIsGood: true,
      hint: "Churn, risk, intervention, model and data categories",
      icon: Activity,
      tone: "primary" as const,
    },
  ];

  const selectedReport =
    reports.find((r) => r.id === form.reportId) ?? reports[0];

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!can("analytics.export")) {
      toasts.error("Report export permission required");
      return;
    }
    const parsed = REPORT_FORM_SCHEMA.parse({
      ...form,
      reportId: form.reportId || reports[0]?.id || "",
    });
    if (parsed.format === "pdf") {
      toasts.notConnected("PDF report export");
      return;
    }
    try {
      const payload = await getReportPayload(parsed.reportId);
      const selectedColumns = payload.columns.filter((column) =>
        parsed.includeFields.some((field) =>
          FIELD_COLUMN_PATTERNS[field]?.test(column)
        )
      );
      const columns = selectedColumns.length ? selectedColumns : payload.columns;
      const rows = payload.rows.map((row) =>
        Object.fromEntries(columns.map((column) => [column, row[column]]))
      );
      downloadReportCsv(
        `churnguard-${parsed.reportId}`,
        columns.map((column) => ({ header: column, key: column })),
        rows
      );
      toasts.exportStarted(
        `Report "${selectedReport?.title ?? parsed.reportId}" downloaded as CSV.`
      );
      setDialogOpen(false);
    } catch (error) {
      toasts.error(
        "Could not generate report",
        error instanceof Error ? error.message : "The report request failed."
      );
    }
  }

  type ReportRow = {
  id: string;
  name: string;
  type: string;
  format: string;
  generatedAt: string;
  status: string;
};

type ReportFormState = {
  reportId: string;
  format: "csv" | "pdf";
  includeFields: string[];
};

function toggleIncludeField(field: string) {
  setForm((current: ReportFormState) => {
    const next = current.includeFields.includes(field)
      ? current.includeFields.filter((item) => item !== field)
      : [...current.includeFields, field];
    return { ...current, includeFields: next };
  });
}

  const exportColumns = [
    { header: "Name", key: "name" },
    { header: "Type", key: "type" },
    { header: "Format", key: "format" },
    { header: "Generated", key: "generatedAt" },
    { header: "Status", key: "status" },
  ];

  const reportRows: ReportRow[] = reports.map((report) => ({
    id: report.id,
    name: report.title,
    type: titleCase(report.category),
    format: report.supportedFormats.map((f) => f.toUpperCase()).join(" + "),
    generatedAt: "—",
    status: "Ready",
  }));

  const versionColumns: DataTableColumn<ReportRow>[] = [
    {
      key: "name",
      header: "Name",
      cell: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: "type",
      header: "Type",
      cell: (row) => <span>{row.type}</span>,
    },
    {
      key: "format",
      header: "Format",
      cell: (row) => <span>{row.format}</span>,
    },
    {
      key: "generatedAt",
      header: "Generated",
      cell: (row) => <span className="text-muted-foreground">{row.generatedAt}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <Badge variant="outline">{row.status}</Badge>,
    },
    {
      key: "actions",
      header: "Actions",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={async () => {
              if (!can("analytics.export")) {
                toasts.error("Report export permission required");
                return;
              }
              try {
                const payload = await getReportPayload(row.id);
                downloadReportCsv(
                  `churnguard-${row.id}`,
                  payload.columns.map((column) => ({ header: column, key: column })),
                  payload.rows
                );
                toasts.exportStarted(`Report "${row.name}" downloaded as CSV.`);
              } catch (error) {
                toasts.error(
                  "Could not generate report",
                  error instanceof Error ? error.message : "The report request failed."
                );
              }
            }}
          >
            Download
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled
            title="Report scheduling is not configured."
          >
            Schedule
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Analytics & Reports"
        description="Churn analytics, report generation, and data export for the monitored book of business."
        badges={<DatabaseBadge />}
        actions={
          <ExportButton
            filename="analytics-reports"
            columns={exportColumns}
            rows={reportRows}
            permission="analytics.export"
            size="sm"
          />
        }
      />

      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {analyticsKpis.map((kpi) => (
          <KpiCard key={kpi.id} metric={kpi} icon={kpi.icon} tone={kpi.tone} />
        ))}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ChartCard
          title="Churn by segment"
          description="Churn rate across customer segments"
          actions={<Badge variant="outline">{dateRange.label}</Badge>}
          footer={
            <ChartLegend
              items={segmentSeries.map((point, index) => ({
                label: point.label,
                color: CHART_COLORS[index % CHART_COLORS.length],
                value: formatPercent(point.value),
              }))}
            />
          }
        >
          <div className="h-[300px] w-full">
            {churnBySegmentPayload.isLoading ? (
              <ChartSkeleton />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={segmentSeries}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  barGap={4}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={32}
                    tickFormatter={(value: number) => `${value}%`}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip content={<ChartTooltipContent valueSuffix="%" />} />
                  <Bar
                    dataKey="value"
                    name="Churn rate"
                    fill="#2563eb"
                    radius={[2, 2, 0, 0]}
                    maxBarSize={14}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>

        <ChartCard
          title="Risk over time"
          description="Churn rate trend compared with the previous period"
          actions={<Badge variant="outline">{dateRange.label}</Badge>}
          footer={
            <ChartLegend
              items={[
                { label: "Current period", color: "#2563eb" },
                { label: "Previous period", color: "#94a3b8" },
              ]}
            />
          }
        >
          <div className="h-[300px] w-full">
            {overallChurnPayload.isLoading ? (
              <ChartSkeleton />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={churnSeries}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={32}
                    tickFormatter={(value: number) => `${value}%`}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip content={<ChartTooltipContent valueSuffix="%" />} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Current period"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="secondary"
                    name="Previous period"
                    stroke="#94a3b8"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>

        <ChartCard
          title="Intervention outcomes"
          description="Retention rate by intervention type"
          actions={<Badge variant="outline">{dateRange.label}</Badge>}
          footer={
            <ChartLegend
              items={interventionSeries.map((point, index) => ({
                label: point.label,
                color: CHART_COLORS[index % CHART_COLORS.length],
                value: formatPercent(point.value),
              }))}
            />
          }
        >
          <div className="flex h-[300px] w-full items-center justify-center">
            <div className="relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={interventionSeries}
                    dataKey="value"
                    nameKey="label"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {interventionSeries.map((point, index) => (
                      <Cell
                        key={point.label}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltipContent />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-sm font-semibold tabular-nums">
                  {interventionTotal.toFixed(0)}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  interventions tracked
                </p>
              </div>
            </div>
          </div>
        </ChartCard>

        <ChartCard
          title="Top risk factors"
          description="MRR at risk by customer segment"
          actions={<Badge variant="outline">{dateRange.label}</Badge>}
          footer={
            <ChartLegend
              items={riskFactorSeries.map((point, index) => ({
                label: point.label,
                color: CHART_COLORS[index % CHART_COLORS.length],
                value: formatCurrency(point.value),
              }))}
            />
          }
        >
          <div className="h-[300px] w-full">
            {churnBySegmentPayload.isLoading ? (
              <ChartSkeleton />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={riskFactorSeries}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  barGap={4}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={32}
                    tickFormatter={(value: number) => formatCurrency(value, true)}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="value"
                    name="MRR at risk"
                    fill="#d97706"
                    radius={[2, 2, 0, 0]}
                    maxBarSize={14}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <DateRangePicker value={dateRange} onChange={setDateRange} />
        <p className="text-xs text-muted-foreground">Reporting period</p>
      </div>

      <Separator className="my-6" />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Available reports</CardTitle>
            <CardDescription>
              Reports are generated from saved database records. Scheduled
              delivery is not configured.
            </CardDescription>
          </div>
          <CardAction>
            <Button onClick={() => {
              setForm((current) => ({
                ...current,
                reportId: current.reportId || reports[0]?.id || "",
              }));
              setDialogOpen(true);
            }}>
              Generate report
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          <DataTable
            columns={versionColumns}
            rows={reportRows}
            rowKey={(row) => row.id}
            emptyTitle="No reports"
            emptyDescription="Report definitions are not available."
          />
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Generate report</DialogTitle>
            <DialogDescription>
              Generate and download a CSV from saved database records. PDF
              export and scheduled delivery are not configured.
            </DialogDescription>
          </DialogHeader>
          <Separator className="my-4" />
          <form onSubmit={handleSubmit} className="space-y-5 pt-1">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Report type</Label>
                <Select
                  value={form.reportId}
                  onValueChange={(value) =>
                    setForm((current) => ({ ...current, reportId: value }))
                  }
                >
                  <SelectTrigger size="sm" className="h-8 min-w-36">
                    <SelectValue placeholder="Select a report" />
                  </SelectTrigger>
                  <SelectContent>
                    {reports.map((report) => (
                      <SelectItem key={report.id} value={report.id}>
                        {report.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Format</Label>
                <Select
                  value={form.format}
                  onValueChange={(value) =>
                    setForm((current: ReportFormState) => ({
                      ...current,
                      format: value as ReportFormState["format"],
                    }))
                  }
                >
                  <SelectTrigger size="sm" className="h-8 min-w-36">
                    <SelectValue placeholder="Select a format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="csv">CSV</SelectItem>
                    <SelectItem value="pdf">PDF</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Include fields</Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {INCLUDE_FIELD_OPTIONS.map((field) => {
                  const checked = form.includeFields.includes(field);
                  return (
                    <Checkbox
                      key={field}
                      checked={checked}
                      onCheckedChange={() => toggleIncludeField(field)}
                    >
                      <Label className="text-sm">{field}</Label>
                    </Checkbox>
                  );
                })}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Sample period</Label>
              <DateRangePicker value={dateRange} onChange={setDateRange} />
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Generate</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
