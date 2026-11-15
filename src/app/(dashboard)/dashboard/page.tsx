"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Database,
  HeartHandshake,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Target,
  TrendingDown,
  Users,
} from "lucide-react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import { useDashboard } from "@/hooks/use-dashboard";
import { useCustomers } from "@/hooks/use-customers";
import { useAuth } from "@/lib/auth";
import { useUpdateAlert } from "@/hooks/use-alerts";
import { formatCurrency, formatPercent, formatRelative } from "@/lib/format";
import { RISK_CONFIG } from "@/constants/risk";
import {
  ALERT_CATEGORY_LABELS,
  ALERT_SEVERITY_CLASSES,
  ALERT_SEVERITY_LABELS,
} from "@/constants/options";
import type { AlertSeverity } from "@/types/alert";
import type { KpiMetric } from "@/types/dashboard";
import type { ActivityItem } from "@/types/dashboard";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/common/page-header";
import { DatabaseBadge } from "@/components/common/demo-badge";
import { ExportButton } from "@/components/common/export-button";
import { ErrorState } from "@/components/common/error-state";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { ChartCard } from "@/components/charts/chart-card";
import { ChartLegend, ChartTooltipContent } from "@/components/charts/chart-tooltip";
import { initials } from "@/lib/format";

const KPI_META: Record<
  string,
  { icon: typeof Users; tone: "primary" | "danger" | "warning" | "success" }
> = {
  "total-customers": { icon: Users, tone: "primary" },
  "high-risk": { icon: ShieldAlert, tone: "danger" },
  "medium-risk": { icon: AlertTriangle, tone: "warning" },
  "low-risk": { icon: ShieldCheck, tone: "success" },
  "churn-rate": { icon: TrendingDown, tone: "warning" },
  "active-interventions": { icon: Target, tone: "primary" },
  "completed-interventions": { icon: CheckCircle2, tone: "success" },
  "retained-customers": { icon: HeartHandshake, tone: "success" },
};

const ACTIVITY_ICONS: Record<ActivityItem["type"], typeof Activity> = {
  "new-high-risk": ShieldAlert,
  prediction: BrainCircuit,
  "intervention-assigned": Target,
  "intervention-completed": CheckCircle2,
  import: Database,
  "model-update": Activity,
};

const ACTIVITY_TONES: Record<ActivityItem["type"], string> = {
  "new-high-risk": "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400",
  prediction: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400",
  "intervention-assigned":
    "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400",
  "intervention-completed":
    "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400",
  import: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  "model-update":
    "bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400",
};

const INTERVENTION_SERIES = [
  { key: "planned", label: "Planned", color: "#94a3b8" },
  { key: "inProgress", label: "In progress", color: "#2563eb" },
  { key: "completed", label: "Completed", color: "#059669" },
  { key: "cancelled", label: "Cancelled", color: "#f43f5e" },
] as const;

function kpiExportRows(kpis: KpiMetric[]): Record<string, string | number>[] {
  return kpis.map((metric) => ({
    metric: metric.label,
    value:
      metric.format === "percent"
        ? formatPercent(metric.value, 1)
        : metric.format === "currency"
          ? formatCurrency(metric.value)
          : metric.value,
    change: metric.change ?? 0,
    changeLabel: metric.changeLabel,
  }));
}

export default function DashboardPage() {
  const dashboardQuery = useDashboard();
  const highRiskQuery = useCustomers({
    riskLevel: "high",
    page: 1,
    pageSize: 5,
    sortKey: "churnProbability",
    sortDirection: "desc",
  });
  const updateAlert = useUpdateAlert();
  const { can } = useAuth();

  const data = dashboardQuery.data;

  if (dashboardQuery.isError) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Overview"
          description="Customer health and churn risk at a glance."
        />
        <ErrorState onRetry={() => dashboardQuery.refetch()} />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Overview"
        description="Monitor churn risk, retention activity and customer health across the book of business."
        badges={<DatabaseBadge />}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => dashboardQuery.refetch()}
              disabled={dashboardQuery.isFetching}
            >
              <RefreshCw
                className={cn("size-3.5", dashboardQuery.isFetching && "animate-spin")}
              />
              Refresh
            </Button>
            <ExportButton
              filename="churnguard-overview-kpis"
              columns={[
                { header: "Metric", key: "metric" },
                { header: "Value", key: "value" },
                { header: "Change", key: "change" },
                { header: "Period", key: "changeLabel" },
              ]}
              rows={kpiExportRows(data?.kpis ?? [])}
              permission="customers.export"
            />
            <Button size="sm" asChild>
              <Link href="/customers?risk=high">
                Review high-risk
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </>
        }
      />

      <section
        aria-label="Key performance indicators"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {dashboardQuery.isLoading
          ? Array.from({ length: 8 }).map((_, index) => (
              <Card key={index}>
                <CardContent className="space-y-3">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="h-3 w-36" />
                </CardContent>
              </Card>
            ))
          : data?.kpis.map((metric) => {
              const meta = KPI_META[metric.id] ?? {
                icon: Users,
                tone: "primary" as const,
              };
              return (
                <KpiCard
                  key={metric.id}
                  metric={metric}
                  icon={meta.icon}
                  tone={meta.tone}
                />
              );
            })}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Churn rate trend"
          description="Monthly churn rate compared with the previous period"
          actions={<Badge variant="outline">Last 12 months</Badge>}
          footer={
            <ChartLegend
              items={[
                { label: "Current period", color: "#2563eb" },
                { label: "Previous period", color: "#94a3b8" },
              ]}
            />
          }
        >
          <div className="h-[280px] w-full">
            {dashboardQuery.isLoading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={data?.churnTrend}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="churnFill" x1="0" y1="0" x2="0" y2="1">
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
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={44}
                    domain={[4, 10]}
                    tickFormatter={(value: number) => `${value}%`}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip content={<ChartTooltipContent valueSuffix="%" />} />
                  <Area
                    type="monotone"
                    dataKey="churnRate"
                    name="Churn rate"
                    stroke="#2563eb"
                    strokeWidth={2}
                    fill="url(#churnFill)"
                    activeDot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="previousChurnRate"
                    name="Previous period"
                    stroke="#94a3b8"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>

        <ChartCard
          title="Risk distribution"
          description="Share of accounts by current churn risk"
        >
          {dashboardQuery.isLoading ? (
            <Skeleton className="h-[280px] w-full" />
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="relative h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.riskDistribution}
                      dataKey="count"
                      nameKey="label"
                      innerRadius={58}
                      outerRadius={82}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {data?.riskDistribution.map((slice) => (
                        <Cell
                          key={slice.level}
                          fill={RISK_CONFIG[slice.level].hex}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltipContent />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-2xl font-semibold tabular-nums">
                    {data?.riskDistribution.reduce(
                      (sum, slice) => sum + slice.count,
                      0
                    ) ?? 0}
                  </p>
                  <p className="text-[11px] text-muted-foreground">customers</p>
                </div>
              </div>
              <div className="w-full space-y-2">
                {data?.riskDistribution.map((slice) => (
                  <div
                    key={slice.level}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: RISK_CONFIG[slice.level].hex }}
                      />
                      {slice.label}
                    </span>
                    <span className="tabular-nums">
                      <span className="font-medium text-foreground">
                        {slice.count}
                      </span>
                      <span className="text-muted-foreground">
                        {" "}
                        · {formatPercent(slice.percentage, 0)}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>High-risk accounts</CardTitle>
            <CardDescription>
              Ranked by current churn probability
            </CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/customers?risk=high">
                  View all
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            {highRiskQuery.isLoading ? (
              <div className="space-y-3 px-6">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-11 w-full" />
                ))}
              </div>
            ) : (
              <div className="divide-y border-t">
                {highRiskQuery.data?.data.map((customer) => (
                  <Link
                    key={customer.id}
                    href={`/customers/${customer.id}`}
                    className="flex items-center gap-3 px-6 py-2.5 transition-colors hover:bg-muted/50"
                  >
                    <Avatar className="size-7">
                      <AvatarFallback className="bg-red-50 text-[10px] font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-300">
                        {initials(customer.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">
                        {customer.name}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {customer.segment} · {customer.assignedCsm}
                      </p>
                    </div>
                    <div className="hidden w-24 sm:block">
                      <Progress
                        value={customer.churnProbability * 100}
                        className="h-1.5"
                      />
                    </div>
                    <span className="w-11 text-right text-[13px] font-semibold tabular-nums text-red-600 dark:text-red-400">
                      {formatPercent(customer.churnProbability * 100, 0)}
                    </span>
                    <span className="hidden w-20 text-right text-[11px] text-muted-foreground md:block">
                      {formatCurrency(customer.mrr, true)} MRR
                    </span>
                    <ArrowRight className="size-3.5 text-muted-foreground/60" />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Critical alerts</CardTitle>
            <CardDescription>Open high and critical severity</CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/alerts">Open queue</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboardQuery.isLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-16 w-full" />
              ))
            ) : data && data.criticalAlerts.length > 0 ? (
              data.criticalAlerts.slice(0, 4).map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-lg border border-border/70 p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 px-1.5 text-[10px]",
                        ALERT_SEVERITY_CLASSES[alert.severity as AlertSeverity]
                      )}
                    >
                      {ALERT_SEVERITY_LABELS[alert.severity as AlertSeverity]}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">
                      {formatRelative(alert.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-[13px] font-medium">
                    {alert.title}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                    {ALERT_CATEGORY_LABELS[alert.category]} ·{" "}
                    {alert.relatedCustomerId ?? "Platform"}
                  </p>
                  {can("alerts.manage") ? (
                    <Button
                      variant="outline"
                      size="xs"
                      className="mt-2 h-6"
                      disabled={updateAlert.isPending}
                      onClick={() =>
                        updateAlert.mutate({
                          id: alert.id,
                          status: "acknowledged",
                        })
                      }
                    >
                      <CheckCircle2 className="size-3" />
                      Acknowledge
                    </Button>
                  ) : null}
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No critical alerts. The queue is clear.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Interventions by month"
          description="Retention activity volume and outcomes"
          footer={
            <ChartLegend
              items={INTERVENTION_SERIES.map((series) => ({
                label: series.label,
                color: series.color,
              }))}
            />
          }
        >
          <div className="h-[250px] w-full">
            {dashboardQuery.isLoading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data?.interventionPerformance}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                  barGap={2}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="status"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={40}
                    allowDecimals={false}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip content={<ChartTooltipContent />} />
                  {INTERVENTION_SERIES.map((series) => (
                    <Bar
                      key={series.key}
                      dataKey={series.key}
                      name={series.label}
                      fill={series.color}
                      radius={[2, 2, 0, 0]}
                      maxBarSize={14}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Latest signals across the workspace</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            {dashboardQuery.isLoading
              ? Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))
              : data?.activity.slice(0, 6).map((item) => {
                  const Icon = ACTIVITY_ICONS[item.type];
                  const content = (
                    <div className="flex gap-2.5 rounded-lg px-1 py-1.5 transition-colors hover:bg-muted/50">
                      <span
                        className={cn(
                          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
                          ACTIVITY_TONES[item.type]
                        )}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-[13px] font-medium">
                          {item.title}
                        </p>
                        <p className="line-clamp-1 text-[11px] text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatRelative(item.at)}
                      </span>
                    </div>
                  );
                  return item.href ? (
                    <Link key={item.id} href={item.href} className="block">
                      {content}
                    </Link>
                  ) : (
                    <div key={item.id}>{content}</div>
                  );
                })}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
