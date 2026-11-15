import type { LucideIcon } from "lucide-react";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import type { KpiMetric } from "@/types/dashboard";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";

const TONE_CLASSES = {
  primary: "bg-primary/10 text-primary",
  danger: "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400",
  warning: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400",
  success:
    "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400",
} as const;

function formatValue(metric: KpiMetric): string {
  if (metric.format === "percent") return formatPercent(metric.value, 1);
  if (metric.format === "currency") return formatCurrency(metric.value, true);
  return formatNumber(metric.value);
}

export function KpiCard({
  metric,
  icon: Icon,
  tone = "primary",
}: {
  metric: KpiMetric;
  icon: LucideIcon;
  tone?: keyof typeof TONE_CLASSES;
}) {
  const isGood =
    metric.change === null
      ? null
      : (metric.trend === "up" && metric.positiveIsGood) ||
        (metric.trend === "down" && !metric.positiveIsGood);

  const TrendIcon =
    metric.trend === "up" ? TrendingUp : metric.trend === "down" ? TrendingDown : Minus;

  return (
    <Card className="gap-0 transition-shadow hover:shadow-sm">
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-muted-foreground">{metric.label}</p>
          <div
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg",
              TONE_CLASSES[tone]
            )}
          >
            <Icon className="size-4" />
          </div>
        </div>
        <div className="flex items-end justify-between gap-2">
          <p className="text-2xl font-semibold tracking-tight tabular-nums">
            {formatValue(metric)}
          </p>
          {metric.change !== null ? (
            <span
              className={cn(
                "flex items-center gap-1 text-xs font-medium",
                isGood === null
                  ? "text-muted-foreground"
                  : isGood
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
              )}
            >
              <TrendIcon className="size-3.5" />
              {metric.change > 0 ? "+" : ""}
              {metric.change}
            </span>
          ) : null}
        </div>
        <div className="space-y-1">
          {metric.change !== null ? (
            <p className="text-xs text-muted-foreground">{metric.changeLabel}</p>
          ) : null}
          <p className="line-clamp-2 text-xs text-muted-foreground/80">{metric.hint}</p>
        </div>
      </CardContent>
    </Card>
  );
}
