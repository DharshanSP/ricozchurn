"use client";

import * as React from "react";
import { Activity, BarChart3, Bot, Clock, RefreshCw, ShieldAlert, Target, Zap, type LucideIcon } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from "recharts";
import {
  useActivateModelVersion,
  useDriftIndicators,
  useModelOverview,
  useModelVersions,
  useMonitoringSeries,
  useMonitoringSummary,
} from "@/hooks/use-model";
import { useAuth } from "@/lib/auth";
import { formatDate, formatNumber, formatPercent, formatRelative } from "@/lib/format";
import { toasts } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { KpiMetric } from "@/types/dashboard";
import type { DriftIndicator, ModelMetrics, ModelVersion } from "@/types/model";
import type { DataTableColumn } from "@/components/common/data-table";
import { PageHeader } from "@/components/common/page-header";
import { DatabaseBadge } from "@/components/common/demo-badge";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { StatusBadge } from "@/components/common/status-badge";
import { DataTable } from "@/components/common/data-table";
import { ExportButton } from "@/components/common/export-button";
import { ErrorState } from "@/components/common/error-state";
import { EmptyState } from "@/components/common/empty-state";
import { PageSkeleton, ChartSkeleton } from "@/components/common/loading-state";
import { ChartCard } from "@/components/charts/chart-card";
import { ChartLegend, ChartTooltipContent } from "@/components/charts/chart-tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const DRIFT_STATUS_LABELS: Record<DriftIndicator["status"], string> = {
  stable: "Stable",
  watch: "Watch",
  drift: "Drifted",
};

const DRIFT_STATUS_CLASSES: Record<DriftIndicator["status"], string> = {
  stable: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
  watch: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
  drift: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
};

const DRIFT_SEVERITY_CLASSES: Record<string, string> = {
  High: "text-red-600 dark:text-red-400 font-medium",
  Medium: "text-amber-600 dark:text-amber-400 font-medium",
  Low: "text-emerald-600 dark:text-emerald-400 font-medium",
};

const MODEL_STATUS_CLASSES: Record<ModelVersion["status"], string> = {
  production: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
  staging: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300",
  archived: "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400",
  failed: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
};

function trendOf(change: number | null): "up" | "down" | "flat" {
  if (change === null) return "flat";
  return change > 0 ? "up" : change < 0 ? "down" : "flat";
}

function changeSign(change: number | null): string {
  if (change === null) return "";
  return change > 0 ? "+" : change < 0 ? "-" : "";
}

function StatCard({
  label,
  value,
  icon: Icon,
  description,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  description?: string;
}) {
  return (
    <Card className="gap-0 transition-shadow hover:shadow-sm">
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-4" />
          </div>
        </div>
        <div className="text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
        {description ? (
          <p className="line-clamp-1 text-xs text-muted-foreground/80">{description}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function ModelMonitoringPage() {
  const overview = useModelOverview();
  const versions = useModelVersions();
  const monitoring = useMonitoringSeries();
  const drift = useDriftIndicators();
  const summary = useMonitoringSummary();
  const { can } = useAuth();
  const activateVersion = useActivateModelVersion();
  const canActivate = can("models.manage");

  const isLoading =
    overview.isLoading ||
    versions.isLoading ||
    monitoring.isLoading ||
    drift.isLoading ||
    summary.isLoading;
  const isError =
    overview.isError ||
    versions.isError ||
    monitoring.isError ||
    drift.isError ||
    summary.isError;

  function onRetry() {
    overview.refetch();
    versions.refetch();
    monitoring.refetch();
    drift.refetch();
    summary.refetch();
  }

  const modelInfo = overview.data;
  const modelVersions = versions.data ?? [];
  const monitoringSeries = monitoring.data ?? [];
  const driftIndicators = drift.data ?? [];
  const monitoringSummary = summary.data;

  const productionVersion =
    modelVersions.find((v) => v.status === "production") ?? modelVersions[0];
  const candidateVersion = modelVersions.find((v) => v.status === "staging");

  if (!modelInfo || !productionVersion) {
    return (
      <>
        <PageHeader
          title="Model Monitoring"
          description="Track model performance, prediction volume, and feature drift for the churn prediction models."
          badges={<DatabaseBadge />}
        />
        <EmptyState
          icon={ShieldAlert}
          title="No model data available"
          description="Unable to load model versions and monitoring metrics."
        />
      </>
    );
  }

  if (isLoading) {
    return (
      <>
        <PageHeader
          title="Model Monitoring"
          description="Track model performance, prediction volume, and feature drift for the churn prediction models."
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
          title="Model Monitoring"
          description="Track model performance, prediction volume, and feature drift for the churn prediction models."
          badges={<DatabaseBadge />}
        />
        <ErrorState onRetry={onRetry} />
      </>
    );
  }

  function metricChange(
    pick: (metrics: ModelMetrics) => number,
  ): number | null {
    if (!candidateVersion) return null;
    return (pick(productionVersion.metrics) - pick(candidateVersion.metrics)) * 100;
  }

  const changeRocAuc = metricChange((m) => m.rocAuc);
  const changePrecision = metricChange((m) => m.precision);
  const changeRecall = metricChange((m) => m.recall);
  const changeF1 = metricChange((m) => m.f1);
  const changeAccuracy = metricChange((m) => m.accuracy);

  const latestDriftScore =
    driftIndicators.reduce((max, d) => Math.max(max, d.driftScore), 0) * 100;

  const candidateLabel = candidateVersion
    ? `vs staging candidate ${candidateVersion.version}`
    : "no staging candidate";

  const kpis: KpiMetric[] = [
    {
      id: "roc-auc",
      label: "ROC-AUC",
      value: productionVersion.metrics.rocAuc * 100,
      format: "percent" as const,
      change: changeRocAuc,
      changeLabel: candidateLabel,
      trend: trendOf(changeRocAuc),
      positiveIsGood: true,
      hint: "Discrimination across the holdout window",
    },
    {
      id: "precision",
      label: "Precision",
      value: productionVersion.metrics.precision * 100,
      format: "percent" as const,
      change: changePrecision,
      changeLabel: candidateLabel,
      trend: trendOf(changePrecision),
      positiveIsGood: true,
      hint: "Share of predicted churners that actually churned",
    },
    {
      id: "recall",
      label: "Recall",
      value: productionVersion.metrics.recall * 100,
      format: "percent" as const,
      change: changeRecall,
      changeLabel: candidateLabel,
      trend: trendOf(changeRecall),
      positiveIsGood: true,
      hint: productionVersion.metrics.recall < 0.8 ? "Below 0.80 monitoring floor" : "Within monitoring floor",
    },
    {
      id: "f1",
      label: "F1 score",
      value: productionVersion.metrics.f1 * 100,
      format: "percent" as const,
      change: changeF1,
      changeLabel: candidateLabel,
      trend: trendOf(changeF1),
      positiveIsGood: true,
      hint: "Harmonic mean of precision and recall",
    },
    {
      id: "drift-score",
      label: "Drift score",
      value: latestDriftScore,
      format: "percent" as const,
      change: null,
      changeLabel: "",
      trend: "flat",
      positiveIsGood: false,
      hint: `Highest PSI across ${driftIndicators.length} monitored features`,
    },
    {
      id: "predictions-served",
      label: "Predictions served",
      value: monitoringSummary?.predictionVolume24h ?? 0,
      format: "number" as const,
      change: null,
      changeLabel: "",
      trend: "flat",
      positiveIsGood: true,
      hint: "Last 24 hours",
    },
  ];

  const KPI_META: Record<
    string,
    { icon: LucideIcon; tone: "primary" | "danger" | "warning" | "success" }
  > = {
    "roc-auc": { icon: Activity, tone: "primary" },
    "precision": { icon: Target, tone: "primary" },
    "recall": { icon: Clock, tone: "primary" },
    "f1": { icon: Zap, tone: "primary" },
    "drift-score": { icon: ShieldAlert, tone: "warning" },
    "predictions-served": { icon: BarChart3, tone: "primary" },
  };

  const metricChip = (
    label: string,
    value: string,
    change: number | null,
  ) => (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground text-[10px] uppercase">{label}</span>
      <div className="flex items-center gap-1">
        <span className="font-medium tabular-nums">{value}</span>
        {change !== null ? (
          <span
            className={cn(
              "text-[10px] font-medium tabular-nums",
              change > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400",
            )}
          >
            {changeSign(change)}{change.toFixed(1)} pts
          </span>
        ) : null}
      </div>
    </div>
  );



  const exportColumns = [
    { header: "Version", key: "version" },
    { header: "Stage", key: "stage" },
    { header: "Accuracy (%)", key: "accuracy" },
    { header: "Trained at", key: "trainedAt" },
    { header: "Deployed at", key: "deployedAt" },
  ];

  const exportRows = modelVersions.map((v) => ({
    version: v.version,
    stage: v.status,
    accuracy: formatPercent(v.metrics.accuracy * 100),
    trainedAt: formatDate(v.trainedAt),
    deployedAt: v.deployedAt ? formatDate(v.deployedAt) : "—",
  }));

  const versionColumns: DataTableColumn<ModelVersion>[] = [
    {
      key: "version",
      header: "Version",
      cell: (row) => <span className="font-medium tabular-nums">{row.version}</span>,
    },
    {
      key: "stage",
      header: "Stage",
      cell: (row) => <StatusBadge label={row.status} />,
    },
    {
      key: "accuracy",
      header: "Accuracy",
      cell: (row) => formatPercent(row.metrics.accuracy * 100),
    },
    {
      key: "trainedAt",
      header: "Trained at",
      cell: (row) => formatDate(row.trainedAt),
    },
    {
      key: "deployedAt",
      header: "Deployed at",
      cell: (row) =>
        row.deployedAt ? (
          <span>{formatDate(row.deployedAt)}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <StatusBadge
          label={row.status}
          className={MODEL_STATUS_CLASSES[row.status]}
        />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (row) =>
        canActivate ? (
          <Button
            size="sm"
            onClick={() => activateVersion.mutate(row.version)}
            disabled={row.status === "production" || activateVersion.isPending}
          >
            {row.status === "production" ? "Active" : "Set active"}
          </Button>
        ) : null,
    },
  ];

  const driftColumns: DataTableColumn<DriftIndicator>[] = [
    {
      key: "feature",
      header: "Feature",
      cell: (row) => <span className="font-medium">{row.feature}</span>,
    },
    {
      key: "baseline",
      header: "Baseline",
      cell: (row) => formatNumber(row.baseline),
    },
    {
      key: "current",
      header: "Current",
      cell: (row) => formatNumber(row.current),
    },
    {
      key: "driftScore",
      header: "Drift score",
      cell: (row) => formatPercent(row.driftScore * 100),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <StatusBadge
          label={DRIFT_STATUS_LABELS[row.status]}
          className={DRIFT_STATUS_CLASSES[row.status]}
        />
      ),
    },
    {
      key: "severity",
      header: "Severity",
      cell: (row) => {
        const score = row.driftScore;
        const severity = score >= 0.15 ? "High" : score >= 0.08 ? "Medium" : "Low";
        return (
          <span className={DRIFT_SEVERITY_CLASSES[severity]}>{severity}</span>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="Model Monitoring"
        description="Model performance, prediction volume, and drift metrics for the churn prediction models."
        badges={<DatabaseBadge />}
      />

      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Active model version"
          value={modelInfo.version}
          icon={Bot}
          description={modelInfo.owner}
        />
        {kpis.map((kpi) => {
          const meta = KPI_META[kpi.id];
          return (
            <KpiCard
              key={kpi.id}
              metric={kpi}
              icon={meta?.icon ?? Activity}
              tone={meta?.tone ?? "primary"}
            />
          );
        })}
        <StatCard
          label="Last scoring run"
          value={formatRelative(modelInfo.lastPredictionAt)}
          icon={Clock}
          description="Most recent prediction timestamp"
        />
      </section>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Active model version</CardTitle>
            <CardDescription>
              {modelInfo.name} • {modelInfo.version}
            </CardDescription>
          </div>
          <CardAction>
            <Button
              variant="outline"
              size="sm"
              onClick={() => toasts.notConnected("Model comparison")}
            >
              Compare versions
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="flex items-center justify-between border-b pb-1 text-sm">
              <span className="text-muted-foreground">Status</span>
              <StatusBadge
                label={productionVersion.status}
                className={MODEL_STATUS_CLASSES[productionVersion.status]}
              />
            </div>
            <div className="flex items-center justify-between border-b pb-1 text-sm">
              <span className="text-muted-foreground">Trained at</span>
              <span className="font-medium">{formatDate(productionVersion.trainedAt)}</span>
            </div>
            <div className="flex items-center justify-between border-b pb-1 text-sm">
              <span className="text-muted-foreground">Deployed at</span>
              <span className="font-medium">
                {productionVersion.deployedAt
                  ? formatDate(productionVersion.deployedAt)
                  : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between border-b pb-1 text-sm">
              <span className="text-muted-foreground">Threshold</span>
              <span className="font-medium tabular-nums">
                {productionVersion.metrics.threshold}
              </span>
            </div>
          </div>
          <Separator />
          <div className="grid gap-4 sm:grid-cols-5 text-xs">
            {metricChip(
              "Accuracy",
              formatPercent(productionVersion.metrics.accuracy * 100),
              changeAccuracy,
            )}
            {metricChip(
              "Precision",
              formatPercent(productionVersion.metrics.precision * 100),
              changePrecision,
            )}
            {metricChip(
              "Recall",
              formatPercent(productionVersion.metrics.recall * 100),
              changeRecall,
            )}
            {metricChip(
              "F1",
              formatPercent(productionVersion.metrics.f1 * 100),
              changeF1,
            )}
            {metricChip(
              "ROC-AUC",
              formatPercent(productionVersion.metrics.rocAuc * 100),
              changeRocAuc,
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Prediction volume"
          description="Model predictions served over the last 30 days"
          actions={<Badge variant="outline">Last 30 days</Badge>}
          footer={
            <ChartLegend items={[{ label: "Predictions", color: "#2563eb" }]} />
          }
        >
          <div className="h-[300px] w-full">
            {monitoring.isLoading ? (
              <ChartSkeleton />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={monitoringSeries}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="predFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={40}
                    tickFormatter={(value: number) => formatNumber(value)}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip content={<ChartTooltipContent />} />
                  <Line
                    type="monotone"
                    dataKey="predictions"
                    name="Predictions"
                    stroke="#2563eb"
                    strokeWidth={2}
                    fill="url(#predFill)"
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Feature drift</CardTitle>
              <CardDescription>
                Population stability index (PSI) vs baseline distribution
              </CardDescription>
            </div>
            <CardAction>
              <Button
                onClick={() => toasts.notConnected("Retraining pipeline")}
              >
                Retrain model
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            <div className="overflow-auto">
              <DataTable
                columns={driftColumns}
                rows={driftIndicators}
                rowKey={(row) => row.feature}
                isLoading={drift.isLoading}
                emptyTitle="No drift indicators"
                emptyDescription="Feature drift metrics are not available."
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader
          className="flex flex-row items-center justify-between"
        >
          <div>
            <CardTitle>Model versions</CardTitle>
            <CardDescription>
              Registered model versions and their promotion stage.
            </CardDescription>
          </div>
          <CardAction>
            <ExportButton
              filename="model-versions"
              columns={exportColumns}
              rows={exportRows}
              permission="models.view"
              size="sm"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              disabled={versions.isFetching}
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  versions.isFetching && "animate-spin",
                )}
              />
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          <DataTable
            columns={versionColumns}
            rows={modelVersions}
            rowKey={(row) => row.version}
            isLoading={versions.isLoading}
            error={versions.error}
            onRetry={() => versions.refetch()}
            emptyTitle="No model versions"
            emptyDescription="Model versions are not available."
          />
        </CardContent>
      </Card>
    </>
  );
}
