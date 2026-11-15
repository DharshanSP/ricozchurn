"use client";

import Link from "next/link";
import { ArrowRight, Bell, BellOff, CheckCheck } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAlertCounts, useAlerts } from "@/hooks/use-alerts";
import { formatRelative } from "@/lib/format";
import { ALERT_SEVERITY_LABELS } from "@/constants/options";
import type { AlertSeverity } from "@/types/alert";

const SEVERITY_DOT: Record<AlertSeverity, string> = {
  critical: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-amber-500",
  low: "bg-slate-400",
  info: "bg-blue-500",
};

export function NotificationPanel() {
  const countsQuery = useAlertCounts();
  const alertsQuery = useAlerts({ status: "open" });
  const alerts = (alertsQuery.data ?? []).slice(0, 5);
  const openCount = countsQuery.data?.open ?? 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`Notifications${openCount ? `, ${openCount} open` : ""}`}
        >
          <Bell className="size-4" />
          {openCount > 0 ? (
            <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-semibold text-white ring-2 ring-background">
              {openCount > 9 ? "9+" : openCount}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2.5">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold">Notifications</p>
            {openCount > 0 ? (
              <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                {openCount} open
              </Badge>
            ) : null}
          </div>
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <CheckCheck className="size-3" />
            Demo feed
          </span>
        </div>

        {alertsQuery.isLoading ? (
          <div className="space-y-2 p-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex gap-2.5">
                <Skeleton className="mt-1 size-2 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-4/5" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <div className="flex flex-col items-center gap-1.5 px-4 py-8 text-center">
            <BellOff className="size-5 text-muted-foreground" />
            <p className="text-sm font-medium">You&apos;re all caught up</p>
            <p className="text-xs text-muted-foreground">
              No open alerts right now.
            </p>
          </div>
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {alerts.map((alert) => (
              <li key={alert.id}>
                <Link
                  href={
                    alert.relatedCustomerId
                      ? `/customers/${alert.relatedCustomerId}`
                      : "/alerts"
                  }
                  className="flex gap-2.5 px-3 py-2.5 transition-colors hover:bg-muted/60"
                >
                  <span
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${SEVERITY_DOT[alert.severity]}`}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium leading-snug">
                      {alert.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {ALERT_SEVERITY_LABELS[alert.severity]} ·{" "}
                      {formatRelative(alert.createdAt)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="border-t p-2">
          <Button variant="ghost" size="sm" className="w-full justify-between" asChild>
            <Link href="/alerts">
              View all alerts
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
