"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useIntervention, useUpdateInterventionStatus } from "@/hooks/use-interventions";
import { useAuth } from "@/lib/auth";
import { DEMO_BASE_DATE } from "@/mock-data/seed";
import { formatDate, formatRelative } from "@/lib/format";
import { initials } from "@/lib/format";
import { toasts } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  INTERVENTION_STATUS_LABELS,
  INTERVENTION_STATUS_CLASSES,
  PRIORITY_LABELS,
  PRIORITY_CLASSES,
  OUTCOME_LABELS,
  OUTCOME_CLASSES,
} from "@/constants/options";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/common/page-header";
import { DemoBadge } from "@/components/common/demo-badge";
import { ErrorState } from "@/components/common/error-state";
import { InfoNote } from "@/components/common/info-note";
import type { InterventionOutcome } from "@/types/intervention";

const OUTCOME_CHOICES: InterventionOutcome[] = ["retained", "churned", "extended"];

export default async function InterventionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { can } = useAuth();
  const query = useIntervention(id);
  const updateMutation = useUpdateInterventionStatus();
  const [recordDialogOpen, setRecordDialogOpen] = React.useState(false);
  const [outcome, setOutcome] = React.useState<InterventionOutcome>("retained");

  const intervention = query.data;

  if (query.isError) {
    return (
      <div className="space-y-4">
        <PageHeader title="Intervention" />
        <ErrorState onRetry={() => query.refetch()} />
      </div>
    );
  }

  if (query.isLoading || !intervention) {
    return (
      <div className="space-y-4">
        <PageHeader title="Intervention" />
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

  const overdue =
    new Date(intervention.dueDate) < DEMO_BASE_DATE &&
    intervention.status !== "completed" &&
    intervention.status !== "cancelled";

  const timeline = [...intervention.timeline].sort(
    (a, b) => (a.at < b.at ? -1 : 1)
  );

  function handleRecordOutcome() {
    updateMutation.mutate(
      { id, status: "completed", outcome },
      {
        onSuccess: () => {
          toasts.demoSaved("Outcome recorded in the demo store.");
          setRecordDialogOpen(false);
        },
      }
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${intervention.type} — ${intervention.customerName}`}
        description={`${intervention.customerSegment} · ${intervention.owner} · ${formatDate(intervention.createdAt)}`}
        badges={
          <>
            <Badge
              variant="outline"
              className={INTERVENTION_STATUS_CLASSES[intervention.status]}
            >
              {INTERVENTION_STATUS_LABELS[intervention.status]}
            </Badge>
            <Badge
              variant="outline"
              className={PRIORITY_CLASSES[intervention.priority]}
            >
              {PRIORITY_LABELS[intervention.priority]}
            </Badge>
            <DemoBadge />
          </>
        }
        actions={
          <>
            <Button
              size="sm"
              onClick={() => toasts.notConnected("Intervention detail editing")}
            >
              Edit <ArrowRight className="size-3" />
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (can("interventions.manage")) {
                  setRecordDialogOpen(true);
                } else {
                  toasts.notConnected("Outcome recording");
                }
              }}
            >
              Mark complete <CheckCircle2 className="ml-1 size-3.5" />
            </Button>
          </>
        }
      />

      <section aria-label="Intervention details" className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Customer</CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href={`/customers/${intervention.customerId}`}
              className="text-[13px] font-medium text-foreground hover:underline"
            >
              {intervention.customerName}
            </Link>
            <p className="text-[11px] text-muted-foreground">
              {intervention.customerSegment}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Owner</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Avatar className="size-6">
                <AvatarFallback className="text-[10px]">
                  {initials(intervention.owner)}
                </AvatarFallback>
              </Avatar>
              <span className="text-[13px] font-medium">{intervention.owner}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Priority</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="outline" className={PRIORITY_CLASSES[intervention.priority]}>
              {PRIORITY_LABELS[intervention.priority]}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Due date</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <span
              className={cn(
                "text-[13px] font-medium tabular-nums",
                overdue ? "text-destructive" : "text-foreground"
              )}
            >
              {formatRelative(intervention.dueDate)}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {formatDate(intervention.dueDate)}
              {overdue ? " · overdue" : null}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge
              variant="outline"
              className={INTERVENTION_STATUS_CLASSES[intervention.status]}
            >
              {INTERVENTION_STATUS_LABELS[intervention.status]}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Outcome</CardTitle>
          </CardHeader>
          <CardContent>
            {intervention.status === "completed" ? (
              <Badge
                variant="outline"
                className={OUTCOME_CLASSES[intervention.outcome ?? "unknown"]}
              >
                {OUTCOME_LABELS[intervention.outcome ?? "unknown"]}
              </Badge>
            ) : (
              <span className="text-[11px] text-muted-foreground">—</span>
            )}
          </CardContent>
        </Card>
      </section>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
          <CardDescription>
            {intervention.timeline.length} events, oldest first
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/80">
            {timeline.map((event) => (
              <div key={event.id} className="flex gap-3 px-6 py-3">
                <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted">
                  <Avatar className="size-5">
                    <AvatarFallback className="bg-primary text-primary-foreground text-[10px]">
                      {initials(event.actor)}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium">
                    {event.description}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {event.actor} · {formatRelative(event.at)}
                  </p>
                </div>
              </div>
            ))}
            {timeline.length === 0 && (
              <p className="px-6 py-4 text-xs text-muted-foreground text-center">
                No events yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Outcome</CardTitle>
        </CardHeader>
        <CardContent>
          {intervention.status === "completed" ? (
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className={OUTCOME_CLASSES[intervention.outcome ?? "unknown"]}
              >
                {OUTCOME_LABELS[intervention.outcome ?? "unknown"]}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Recorded {formatRelative(intervention.completedAt!)}
              </span>
            </div>
          ) : (
            <Button
              size="sm"
              onClick={() => {
                if (can("interventions.manage")) {
                  setRecordDialogOpen(true);
                } else {
                  toasts.notConnected("Outcome recording");
                }
              }}
            >
              Record outcome
            </Button>
          )}
        </CardContent>
      </Card>

      <Dialog open={recordDialogOpen} onOpenChange={setRecordDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record outcome</DialogTitle>
            <DialogDescription>
              Mark the intervention as completed and record the customer outcome.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRecordOutcome} className="space-y-4">
            <div className="space-y-2">
              <Label>Outcome</Label>
              <Select
                value={outcome}
                onValueChange={(value) => setOutcome(value as InterventionOutcome)}
              >
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="Select an outcome" />
                </SelectTrigger>
                <SelectContent>
                  {OUTCOME_CHOICES.map((choice) => (
                    <SelectItem key={choice} value={choice}>
                      {OUTCOME_LABELS[choice]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </form>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRecordDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              Record outcome
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <InfoNote tone="demo">
        Interventions and outcomes are stored in the demo memory store only;
        nothing is written to a production system.
      </InfoNote>

      <div className="flex gap-2">
        <Link
          href="/interventions"
          className="text-[12px] text-muted-foreground hover:underline"
        >
          ← Back to interventions
        </Link>
      </div>
    </div>
  );
}
