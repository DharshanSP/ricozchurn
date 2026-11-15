"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, formatPercent } from "@/lib/format";
import { initials } from "@/lib/format";
import { RISK_CONFIG, RISK_LEVELS } from "@/constants/risk";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { DataTable, type DataTableColumn } from "@/components/common/data-table";
import { PageHeader } from "@/components/common/page-header";
import { DatabaseBadge } from "@/components/common/demo-badge";
import { ErrorState } from "@/components/common/error-state";
import { ChartTooltipContent, ChartLegend } from "@/components/charts/chart-tooltip";
import { useRiskAnalysis } from "@/hooks/use-analytics";
import type { Customer } from "@/types/customer";

const riskColumns: DataTableColumn<Customer>[] = [
  {
    key: "customer",
    header: "Customer",
    cell: (row: Customer) => (
      <Link
        href={`/customers/${row.id}`}
        className="flex flex-col gap-0.5"
      >
        <div className="flex items-center gap-2">
          <Avatar className="size-6">
            <AvatarFallback className="bg-red-50 text-[10px] font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-300">
              {initials(row.name)}
            </AvatarFallback>
          </Avatar>
          <span className="text-[13px] font-medium text-foreground">
            {row.name}
          </span>
        </div>
        <span className="text-[11px] text-muted-foreground">
          {row.assignedCsm}
        </span>
      </Link>
    ),
  },
  {
    key: "segment",
    header: "Segment",
    cell: (row: Customer) => <Badge variant="outline">{row.segment}</Badge>,
  },
  {
    key: "probability",
    header: "Probability",
    className: "w-48",
    cell: (row: Customer) => {
      const config = RISK_CONFIG[row.riskLevel];
      return (
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline gap-2">
            <span className="text-[13px] font-semibold tabular-nums text-foreground">
              {formatPercent(row.churnProbability * 100, 1)}
            </span>
            <Badge variant="outline" className={cn("text-[11px] leading-none", config.badgeClass)}>
              {config.shortLabel}
            </Badge>
          </div>
          <div className="w-full h-1.5 rounded-full bg-muted">
            <div
              className={cn("h-1.5 rounded-full", config.barClass)}
              style={{ width: `${Math.round(row.churnProbability * 100)}%` }}
            />
          </div>
        </div>
      );
    },
  },
  {
    key: "csm",
    header: "CSM",
    cell: (row: Customer) => row.assignedCsm,
    hideable: true,
  },
  {
    key: "mrr",
    header: "MRR",
    cell: (row: Customer) => formatCurrency(row.mrr, true),
    hideable: true,
  },
  {
    key: "actions",
    header: "",
    className: "w-20",
    cell: (row: Customer) => (
      <Link
        href={`/customers/${row.id}`}
        className="flex gap-1 items-center text-[11px] font-medium text-primary hover:underline"
      >
        View profile <ArrowRight className="size-3" />
      </Link>
    ),
  },
];

export default function RiskAnalysisPage() {
  const riskQuery = useRiskAnalysis();
  const distribution = riskQuery.data?.distribution ?? [];
  const trend = riskQuery.data?.trend ?? [];
  const segments = riskQuery.data?.segments ?? [];
  const activity = riskQuery.data?.activity ?? [];
  const highRiskCustomers = riskQuery.data?.highRiskCustomers ?? [];
  const totalCustomers = distribution.reduce(
    (sum, slice) => sum + slice.count,
    0
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Risk Analysis"
        description="Churn risk distribution, trends and segment breakdown across the customer base."
        badges={<DatabaseBadge />}
      />

      {riskQuery.isError ? (
        <ErrorState
          title="Risk analysis could not be loaded"
          description={riskQuery.error.message}
          onRetry={() => void riskQuery.refetch()}
        />
      ) : (
      <>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Risk distribution</CardTitle>
            <CardDescription>
              Share of accounts by current churn risk
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-1">
            <div className="flex flex-col items-center gap-4">
              <div className="relative h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distribution}
                      dataKey="count"
                      nameKey="label"
                      innerRadius={58}
                      outerRadius={82}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {distribution.map((slice) => (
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
                  <p className="text-2xl font-semibold tabular-nums text-foreground">
                    {totalCustomers}
                  </p>
                  <p className="text-[11px] text-muted-foreground">customers</p>
                </div>
              </div>
              <div className="w-full space-y-1.5">
                {distribution.map((slice) => (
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
                        · {formatPercent(slice.percentage, 0)}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Risk trend</CardTitle>
            <CardDescription>
              High, medium and low risk accounts over time
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-1">
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 8, right: 20, left: 32, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={32}
                    allowDecimals={false}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip content={<ChartTooltipContent />} />
                  {RISK_LEVELS.map((level) => (
                    <Line
                      key={level}
                      type="monotone"
                      dataKey={level}
                      name={RISK_CONFIG[level].label}
                      stroke={RISK_CONFIG[level].hex}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 3 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
          <div className="border-t px-4 pt-3">
            <ChartLegend
              items={RISK_LEVELS.map((level) => ({
                label: RISK_CONFIG[level].label,
                color: RISK_CONFIG[level].hex,
              }))}
            />
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Segment risk</CardTitle>
            <CardDescription>
              Churn risk breakdown by customer segment
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-1">
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={segments}
                  margin={{ top: 8, right: 20, left: -12, bottom: 0 }}
                  barGap={4}
                  maxBarSize={30}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="segment"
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
                  <Bar
                    dataKey="high"
                    name="High"
                    fill={RISK_CONFIG.high.hex}
                    radius={[2, 2, 0, 0]}
                  />
                  <Bar
                    dataKey="medium"
                    name="Medium"
                    fill={RISK_CONFIG.medium.hex}
                    radius={[2, 2, 0, 0]}
                  />
                  <Bar
                    dataKey="low"
                    name="Low"
                    fill={RISK_CONFIG.low.hex}
                    radius={[2, 2, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
          <div className="border-t px-4 pt-3">
            <ChartLegend
              items={RISK_LEVELS.map((level) => ({
                label: RISK_CONFIG[level].label,
                color: RISK_CONFIG[level].hex,
              }))}
            />
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Activity risk</CardTitle>
            <CardDescription>
              Average churn probability by login bucket
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-1">
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activity}
                  margin={{ top: 8, right: 20, left: 32, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="bucket"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={32}
                    tickFormatter={(value) => `${value}%`}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip content={<ChartTooltipContent valueSuffix="%" />} />
                  <Bar
                    dataKey="avgChurnProbability"
                    name="Avg churn probability"
                    fill="#2563eb"
                    radius={[2, 2, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-medium">High-risk customers</CardTitle>
            <CardDescription>
              Accounts ranked by churn probability
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={riskColumns}
            rows={highRiskCustomers}
            rowKey={(row) => row.id}
            isLoading={riskQuery.isLoading}
            emptyTitle="No high-risk customers"
            emptyDescription="All accounts are currently below the high-risk threshold."
            columnVisibility
          />
        </CardContent>
      </Card>
      </>
      )}
    </div>
  );
}
