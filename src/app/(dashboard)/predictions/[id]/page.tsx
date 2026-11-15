"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { usePredictionDetail } from "@/hooks/use-predictions";
import { useAuth } from "@/lib/auth";
import {
  formatDateTime,
  formatPercent,
  formatRelative,
  formatShortDate,
} from "@/lib/format";
import { toasts } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { RISK_CONFIG } from "@/constants/risk";
import { REVIEW_STATUS_LABELS, REVIEW_STATUS_CLASSES } from "@/constants/options";
import { PREDICTION_DISCLAIMER } from "@/constants/app";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/common/page-header";
import { DemoBadge } from "@/components/common/demo-badge";
import { ErrorState } from "@/components/common/error-state";
import { InfoNote } from "@/components/common/info-note";
import { StatusBadge } from "@/components/common/status-badge";
import { ChartTooltipContent } from "@/components/charts/chart-tooltip";
import { ChartLegend } from "@/components/charts/chart-tooltip";
import type { PredictionDetail } from "@/types/prediction";

function MetricCard({
  title,
  value,
  subtitle,
  badge,
}: {
  title: string;
  value: React.ReactNode;
  subtitle?: string;
  badge?: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tabular-nums text-foreground">
            {value}
          </span>
          {badge}
        </div>
        {subtitle ? (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default async function PredictionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { can } = useAuth();
  const query = usePredictionDetail(id);

  if (query.isError) {
    return (
      <div className="space-y-4">
        <PageHeader title="Prediction detail" />
        <ErrorState
          title="Prediction not found"
          description={`No prediction with ID "${id}" exists in the demo store.`}
          onRetry={() => query.refetch()}
        />
      </div>
    );
  }

  if (query.isLoading || !query.data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Prediction detail" />
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((index) => (
            <Card key={index}>
              <CardContent className="space-y-3">
                <span className="h-4 w-24 animate-pulse rounded-full bg-muted" />
                <span className="h-8 w-32 animate-pulse rounded-full bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardContent>
              <div className="h-64 w-full animate-pulse rounded-xl bg-muted" />
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <div className="h-64 w-full animate-pulse rounded-xl bg-muted" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const detail = query.data as PredictionDetail;
  const config = RISK_CONFIG[detail.riskLevel];
  const previous = detail.previous[0];
  const previousProbability = previous?.probability ?? detail.probability;
  const changePoints =
    (detail.probability - previousProbability) * 100;
  const changeLabel =
    changePoints > 0
      ? `Up ${changePoints.toFixed(1)} points since previous prediction`
      : changePoints < 0
        ? `Down ${Math.abs(changePoints).toFixed(1)} points since previous prediction`
        : "Unchanged since previous prediction";

  const factors = detail.factors ?? [];
  const trendPoints = detail.previous.map((point) => ({
    label: formatShortDate(point.predictedAt),
    probability: point.probability * 100,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title={detail.customerName}
        description={detail.customerEmail}
        badges={
          <>
            <Badge variant="outline" className={config.badgeClass}>
              {config.label}
            </Badge>
            <StatusBadge
              label={REVIEW_STATUS_LABELS[detail.reviewStatus]}
              className={REVIEW_STATUS_CLASSES[detail.reviewStatus]}
            />
            <DemoBadge />
          </>
        }
        actions={
          <>
            <Link
              href={`/customers/${detail.customerId}`}
              className="flex gap-1 items-center text-[11px] font-medium text-primary hover:underline"
            >
              View customer <ArrowRight className="size-3" />
            </Link>
            <Button
              size="sm"
              onClick={() =>
                toasts.notConnected("Prediction review workflow")
              }
              disabled={!can("predictions.view")}
            >
              Request review
            </Button>
          </>
        }
      />

      <section aria-label="Prediction summary" className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <MetricCard
          title="Current probability"
          value={formatPercent(detail.probability * 100, 1)}
          badge={
            <Badge variant="outline" className={config.badgeClass}>
              {config.shortLabel}
            </Badge>
          }
          subtitle={
            `${detail.modelVersion} · ${formatRelative(detail.predictedAt)}`
          }
        />
        <MetricCard
          title="Previous probability"
          value={formatPercent(previousProbability * 100, 1)}
          subtitle={previous ? formatRelative(previous.predictedAt) : "—"}
        />
        <MetricCard
          title="Change"
          value={
            <span
              className={cn(
                "font-semibold tabular-nums",
                changePoints > 0
                  ? "text-red-600 dark:text-red-400"
                  : changePoints < 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground"
              )}
            >
              {changePoints > 0 ? "+" : ""}{changePoints.toFixed(1)} pts
            </span>
          }
          subtitle={changeLabel}
        />
        <MetricCard title="Model version" value={detail.modelVersion} />
        <MetricCard
          title="Predicted at"
          value={formatRelative(detail.predictedAt)}
          subtitle={formatDateTime(detail.predictedAt)}
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Explanation factors</CardTitle>
            <CardDescription>
              What drove this prediction, ranked by impact
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-1">
            <div className="h-[300px] w-full">
              {!detail.explanationsAvailable || factors.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                  No explanation factors available for this prediction.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={factors}
                    margin={{ top: 12, right: 16, left: 150, bottom: 8 }}
                  >
                    <CartesianGrid vertical={false} className="stroke-border" />
                    <XAxis
                      type="number"
                      dataKey="impact"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value) =>
                        `${(value * 100).toFixed(0)}%`
                      }
                    />
                    <YAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      width={150}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip content={<ChartTooltipContent />} />
                    <Bar
                      dataKey="impact"
                      radius={[2, 2, 0, 0]}
                      maxBarSize={24}
                    >
                      {factors.map((factor) => (
                        <Cell
                          key={factor.id}
                          fill={
                            factor.direction === "decreases"
                              ? "#059669"
                              : "#dc2626"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
          <div className="border-t px-4 pt-3">
            <ChartLegend
              items={[
                {
                  label: "Increases churn risk",
                  color: "#dc2626",
                },
                {
                  label: "Decreases churn risk",
                  color: "#059669",
                },
              ]}
            />
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Probability trend</CardTitle>
            <CardDescription>
              Churn probability over recent predictions
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-1">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={trendPoints}
                  margin={{ top: 8, right: 8, left: 32, bottom: 0 }}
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
                    domain={[0, 100]}
                    tickFormatter={(value) => `${value}%`}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip content={<ChartTooltipContent valueSuffix="%" />} />
                  <Line
                    type="monotone"
                    dataKey="probability"
                    name="Probability"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-medium">Review</CardTitle>
            <CardDescription>
              Review decision and history for this prediction
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge
              label={REVIEW_STATUS_LABELS[detail.reviewStatus]}
              className={REVIEW_STATUS_CLASSES[detail.reviewStatus]}
            />
            {detail.reviewer && (
              <span className="text-xs text-muted-foreground">
                {detail.reviewer}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {detail.reviewStatus === "pending" ? (
            <Button
              size="sm"
              onClick={() => toasts.notConnected("Review submission")}
              disabled={!can("predictions.view")}
            >
              Submit review
            </Button>
          ) : null}
          <div className="rounded-xl border border-border/80 bg-card">
            <table className="w-full text-sm divide-y">
              <thead>
                <tr>
                  <th className="text-left px-6 py-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Reviewer
                  </th>
                  <th className="text-left px-6 py-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Status
                  </th>
                  <th className="text-left px-6 py-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Note
                  </th>
                  <th className="text-right px-6 py-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground w-32">
                    At
                  </th>
                </tr>
              </thead>
              <tbody>
                {detail.reviewHistory.length > 0 ? (
                  detail.reviewHistory.map((review) => (
                    <tr key={review.id}>
                      <td className="px-6 py-3 font-medium">
                        {review.reviewer}
                      </td>
                      <td className="px-6 py-3">
                        <StatusBadge
                          label={REVIEW_STATUS_LABELS[review.status]}
                          className={REVIEW_STATUS_CLASSES[review.status]}
                        />
                      </td>
                      <td className="px-6 py-3 text-muted-foreground line-clamp-1">
                        {review.note}
                      </td>
                      <td className="px-6 py-3 text-right text-muted-foreground">
                        {formatRelative(review.at)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-xs text-muted-foreground">
                      No review history yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <InfoNote tone="demo" title="Decision-support disclaimer">
        {PREDICTION_DISCLAIMER}
      </InfoNote>
    </div>
  );
}
