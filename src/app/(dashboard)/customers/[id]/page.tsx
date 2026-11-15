"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  DollarSign,
  Monitor,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { formatCurrency, formatPercent, formatRelative } from "@/lib/format";
import { initials } from "@/lib/format";
import { toasts } from "@/lib/toast";
import { useCustomerProfile } from "@/hooks/use-customers";
import { RISK_CONFIG } from "@/constants/risk";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { ChartTooltipContent } from "@/components/charts/chart-tooltip";
import { PageHeader } from "@/components/common/page-header";
import { DatabaseBadge } from "@/components/common/demo-badge";
import { ErrorState } from "@/components/common/error-state";
import type { CustomerDetail } from "@/types/customer";

function probabilityTone(probability: number) {
  if (probability >= 0.7) return "danger";
  if (probability >= 0.4) return "warning";
  return "success";
}

export default function CustomerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  const query = useCustomerProfile(id);

  const customer = query.data?.customer;
  if (query.isError) {
    return (
      <div className="space-y-4">
        <PageHeader title="Customer profile" />
        <ErrorState onRetry={() => query.refetch()} />
      </div>
    );
  }
  if (query.isLoading || !customer) {
    return (
      <div className="space-y-4">
        <PageHeader title="Customer profile" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3 w-40" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const { health, activity, usage } = customer;
  const tone = probabilityTone(health.churnProbability);
  const config = RISK_CONFIG[health.riskLevel];

  return (
    <div className="space-y-5">
      <PageHeader
        title={customer.name}
        description={`${customer.email} · ${customer.industry} · ${customer.country}`}
        badges={
          <>
            <Badge variant="outline" className={config.badgeClass}>
              {config.label}
            </Badge>
            <Badge
              variant="outline"
              className={
                customer.accountStatus === "Churned"
                  ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-400"
                  : "border-border bg-muted text-muted-foreground dark:border-input dark:bg-input/30"
              }
            >
              {customer.accountStatus}
            </Badge>
            <DatabaseBadge />
          </>
        }
        actions={
          <Button
            size="sm"
            onClick={() =>
              toasts.notConnected("Customer detail editing")
            }
          >
            Edit customer <ArrowRight className="size-3.5" />
          </Button>
        }
      />

      <section aria-label="Customer overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Churn probability</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-semibold tabular-nums text-foreground">
                {formatPercent(health.churnProbability * 100, 1)}
              </span>
              <Badge variant="outline" className={config.badgeClass}>
                {config.label}
              </Badge>
            </div>
            <Progress value={health.churnProbability * 100} className="h-2" />
              <p className="text-xs text-muted-foreground">
                Model: {health.modelVersion} · predicted {formatRelative(
                  health.predictedAt
                )}
              </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Monthly recurring revenue</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-semibold tabular-nums text-foreground">
                {formatCurrency(customer.mrr)}
              </span>
              <span className="text-xs text-muted-foreground">/month</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {customer.seats} seats · {customer.activeSeats} active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Account details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid gap-2 text-xs">
              <div>
                <p className="text-muted-foreground/80">Segment</p>
                <p className="text-foreground">{customer.segment}</p>
              </div>
              <div>
                <p className="text-muted-foreground/80">Plan</p>
                <p className="text-foreground">{customer.plan}</p>
              </div>
              <div>
                <p className="text-muted-foreground/80">Status</p>
                <p className="text-foreground">{customer.accountStatus}</p>
              </div>
              <div>
                <p className="text-muted-foreground/80">CSM</p>
                <p className="text-foreground">{customer.assignedCsm}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Engagement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-semibold tabular-nums text-foreground">
                {activity.loginsLast30d}
              </span>
              <span className="text-xs text-muted-foreground">logins / 30d</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Last active {formatRelative(customer.lastActivityAt)}
            </p>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-medium">Usage trend</CardTitle>
              <CardDescription>
                Logins over the last 12 months
              </CardDescription>
            </div>
            <Badge variant="outline">Last 12 months</Badge>
          </CardHeader>
          <CardContent className="pt-1">
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={usage}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                  <YAxis tickLine={false} axisLine={false} width={32} tick={{ fontSize: 11 }} />
                  <Tooltip content={<ChartTooltipContent />} />
                  <Line
                    type="monotone"
                    dataKey="logins"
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

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Customer health</CardTitle>
            <CardDescription>
              Latest health assessment from the churn model
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 text-xs">
              <div className="flex items-center justify-between border-b pb-1">
                <span className="text-muted-foreground">Health score</span>
                <span className="font-medium">{health.score}</span>
              </div>
              <div className="flex items-center justify-between border-b pb-1">
                <span className="text-muted-foreground">Previous probability</span>
                <span className="font-medium">
                  {health.previousProbability === null ? "—" : formatPercent(health.previousProbability * 100, 1)}
                </span>
              </div>
              <div className="flex items-center justify-between border-b pb-1">
                <span className="text-muted-foreground">Trend</span>
                <span className={`font-medium ${health.trend === "up" ? "text-red-600" : health.trend === "down" ? "text-emerald-600" : "text-muted-foreground"}`}>
                  {health.trend.charAt(0).toUpperCase() + health.trend.slice(1)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">NPS</span>
                <span className="font-medium">
                  {activity.nps === null ? "—" : activity.nps}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">Predictions</CardTitle>
            <CardAction>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/predictions">View all predictions</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-2">
            {query.data?.predictions.map((prediction) => (
              <div key={prediction.id} className="rounded-lg border p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12px] font-medium">{prediction.modelVersion}</p>
                  <span className="text-[10px] text-muted-foreground">
                    {formatRelative(prediction.predictedAt)}
                  </span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-semibold tabular-nums">
                    {formatPercent(prediction.probability * 100, 1)}
                  </span>
                  <Badge variant="outline" className={RISK_CONFIG[prediction.riskLevel].badgeClass}>
                    {RISK_CONFIG[prediction.riskLevel].shortLabel}
                  </Badge>
                </div>
                <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                  {prediction.factors?.[0]?.description ?? "Model-based assessment."}
                </p>
                <span className="text-[10px] text-muted-foreground">
                  {prediction.modelVersion} · {formatRelative(prediction.predictedAt)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">Interventions</CardTitle>
            <CardAction>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/interventions">View all interventions</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-2">
            {query.data?.interventions.map((intervention) => (
              <div key={intervention.id} className="rounded-lg border p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12px] font-medium">{intervention.type}</p>
                  <Badge variant="outline">{intervention.status}</Badge>
                </div>
                <div className="mt-1.5 flex items-baseline gap-1">
                  <span className="text-[12px] font-medium text-muted-foreground">
                    {intervention.priority} priority
                  </span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {formatRelative(intervention.dueDate)}
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">
                  {intervention.description}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
