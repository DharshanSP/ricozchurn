"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Bell, CheckCircle2, Clock, RefreshCw, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchInput } from "@/components/common/search-input";
import { FilterSelect } from "@/components/common/filter-select";
import { DataTable } from "@/components/common/data-table";
import { ExportButton } from "@/components/common/export-button";
import { PageHeader } from "@/components/common/page-header";
import { DatabaseBadge } from "@/components/common/demo-badge";
import { ErrorState } from "@/components/common/error-state";
import { TableSkeleton } from "@/components/common/loading-state";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { formatRelative } from "@/lib/format";
import {
  useAcknowledgeOpenAlerts,
  useAlerts,
  useAlertCounts,
  useUpdateAlert,
} from "@/hooks/use-alerts";
import {
  ALERT_SEVERITIES,
  ALERT_STATUSES,
  ALERT_CATEGORIES,
  ALERT_SEVERITY_LABELS,
  ALERT_SEVERITY_CLASSES,
  ALERT_STATUS_LABELS,
  ALERT_STATUS_CLASSES,
  ALERT_CATEGORY_LABELS,
} from "@/constants/options";
import type { SelectOption } from "@/types/common";
import type { AlertRecord, AlertStatus } from "@/types/alert";

const PAGE_SIZE = 10;

const STATUS_OPTIONS: SelectOption[] = [
  { label: "All statuses", value: "all" },
  ...ALERT_STATUSES.map((status) => ({
    label: ALERT_STATUS_LABELS[status],
    value: status,
  })),
];

const SEVERITY_OPTIONS: SelectOption[] = [
  { label: "All severities", value: "all" },
  ...ALERT_SEVERITIES.map((severity) => ({
    label: ALERT_SEVERITY_LABELS[severity],
    value: severity,
  })),
];

const CATEGORY_OPTIONS: SelectOption[] = [
  { label: "All categories", value: "all" },
  ...ALERT_CATEGORIES.map((category) => ({
    label: ALERT_CATEGORY_LABELS[category],
    value: category,
  })),
];

export default function AlertsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { can } = useAuth();
  const canManage = can("alerts.manage");

  const [search, setSearch] = React.useState(searchParams.get("search") ?? "");
  const [status, setStatus] = React.useState(searchParams.get("status") ?? "open");
  const [severity, setSeverity] = React.useState(
    searchParams.get("severity") ?? "all"
  );
  const [category, setCategory] = React.useState(
    searchParams.get("category") ?? "all"
  );
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(PAGE_SIZE);

  React.useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (search) params.set("search", search);
    else params.delete("search");
    if (status !== "all") params.set("status", status);
    else params.delete("status");
    if (severity !== "all") params.set("severity", severity);
    else params.delete("severity");
    if (category !== "all") params.set("category", category);
    else params.delete("category");
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    const next = params.toString();
    if (next !== searchParams.toString()) {
      router.replace(`?${next}`, { scroll: false });
    }
  }, [
    search,
    status,
    severity,
    category,
    page,
    pageSize,
    router,
    searchParams,
  ]);

  const query = {
    search: search || undefined,
    status: status === "all" ? undefined : (status as AlertStatus),
    severity: severity === "all" ? undefined : severity,
    category: category === "all" ? undefined : category,
  };

  const alertsQuery = useAlerts(query);
  const countsQuery = useAlertCounts();
  const updateAlert = useUpdateAlert();
  const acknowledgeAll = useAcknowledgeOpenAlerts();

  const data = alertsQuery.data ?? [];
  const counts = countsQuery.data ?? {
    open: 0,
    acknowledged: 0,
    resolved: 0,
    unread: 0,
  };
  const isLoading = alertsQuery.isLoading || countsQuery.isLoading;
  const isError = alertsQuery.isError || countsQuery.isError;

  const total = data.length;
  const start = (page - 1) * pageSize;
  const rows = data.slice(start, start + pageSize);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function handleAcknowledge(id: string) {
    updateAlert.mutate({ id, status: "acknowledged" });
  }

  function handleResolve(id: string) {
    updateAlert.mutate({ id, status: "resolved" });
  }

  function handleAcknowledgeAll() {
    acknowledgeAll.mutate();
  }

  const columns = [
    {
      key: "severity",
      header: "Severity",
      className: "w-20",
      cell: (row: AlertRecord) => (
        <Badge variant="outline" className={ALERT_SEVERITY_CLASSES[row.severity]}>
          <span className="mr-1.5 size-1.5 rounded-full bg-current opacity-70" />
          {ALERT_SEVERITY_LABELS[row.severity]}
        </Badge>
      ),
    },
    {
      key: "title",
      header: "Title",
      cell: (row: AlertRecord) => (
        <div className="flex flex-col gap-0.5">
          <p className="text-[13px] font-medium text-foreground">
            {row.title}
          </p>
          <p className="text-[11px] text-muted-foreground line-clamp-1">
            {row.description}
          </p>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      cell: (row: AlertRecord) => (
        <Badge variant="outline" className="text-[11px]">
          {ALERT_CATEGORY_LABELS[row.category]}
        </Badge>
      ),
      hideable: true,
    },
    {
      key: "customer",
      header: "Customer",
      cell: (row: AlertRecord) => {
        if (!row.relatedCustomerId) {
          return <span className="text-[11px] text-muted-foreground">—</span>;
        }
        return (
          <Link
            href={`/customers/${row.relatedCustomerId}`}
            className="text-[11px] font-medium text-primary hover:underline"
          >
            Customer {row.relatedCustomerId}
          </Link>
        );
      },
      hideable: true,
    },
    {
      key: "assignee",
      header: "Assignee",
      cell: (row: AlertRecord) => (
        <div className="flex items-center gap-1.5">
          <User className="size-3.5 text-muted-foreground" />
          <span className="text-[11px]">{row.assignee ?? "Unassigned"}</span>
        </div>
      ),
      hideable: true,
    },
    {
      key: "status",
      header: "Status",
      cell: (row: AlertRecord) => (
        <Badge variant="outline" className={ALERT_STATUS_CLASSES[row.status]}>
          {ALERT_STATUS_LABELS[row.status]}
        </Badge>
      ),
    },
    {
      key: "createdAt",
      header: "Created",
      className: "text-right tabular-nums w-24",
      cell: (row: AlertRecord) => formatRelative(row.createdAt),
    },
    {
      key: "actions",
      header: "",
      className: "w-28",
      cell: (row: AlertRecord) => {
        if (!canManage) return null;
        const isPending = updateAlert.isPending;
        return (
          <div className="flex items-center gap-1.5">
            {row.status === "open" ? (
              <>
                <Button
                  variant="outline"
                  size="xs"
                  disabled={isPending}
                  onClick={() => handleAcknowledge(row.id)}
                >
                  <CheckCircle2 className="size-3" />
                  Acknowledge
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  disabled={isPending}
                  onClick={() => handleResolve(row.id)}
                >
                  Resolve
                </Button>
              </>
            ) : row.status === "acknowledged" ? (
              <Button
                variant="outline"
                size="xs"
                disabled={isPending}
                onClick={() => handleResolve(row.id)}
              >
                Resolve
              </Button>
            ) : null}
          </div>
        );
      },
    },
  ];

  if (isError) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Alerts"
          description="Review and triage churn risk alerts."
          badges={<DatabaseBadge />}
        />
        <ErrorState onRetry={() => alertsQuery.refetch()} />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Alerts"
        description="Alert queue for churn risk signals and platform events."
        badges={<DatabaseBadge />}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => alertsQuery.refetch()}
              disabled={alertsQuery.isFetching}
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  alertsQuery.isFetching && "animate-spin"
                )}
              />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAcknowledgeAll}
              disabled={!canManage || counts.open === 0 || acknowledgeAll.isPending}
            >
              Acknowledge all
            </Button>
            <ExportButton
              filename="churnguard-alerts"
              columns={[
                { header: "ID", key: "id" },
                { header: "Title", key: "title" },
                { header: "Severity", key: "severity" },
                { header: "Category", key: "category" },
                { header: "Status", key: "status" },
                { header: "Assignee", key: "assignee" },
                { header: "Created", key: "createdAt" },
              ]}
              rows={data.map((row) => ({
                id: row.id,
                title: row.title,
                severity: ALERT_SEVERITY_LABELS[row.severity],
                category: ALERT_CATEGORY_LABELS[row.category],
                status: ALERT_STATUS_LABELS[row.status],
                assignee: row.assignee ?? "",
                createdAt: formatRelative(row.createdAt),
              }))}
              permission="alerts.manage"
            />
          </>
        }
      />

      <section
        aria-label="Key performance indicators"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          metric={{
            id: "open",
            label: "Open alerts",
            value: counts.open,
            format: "number",
            change: null,
            changeLabel: "",
            trend: "flat",
            positiveIsGood: true,
            hint: "Requires attention",
          }}
          icon={AlertTriangle}
          tone="danger"
        />
        <KpiCard
          metric={{
            id: "acknowledged",
            label: "Acknowledged",
            value: counts.acknowledged,
            format: "number",
            change: null,
            changeLabel: "",
            trend: "flat",
            positiveIsGood: true,
            hint: "In progress",
          }}
          icon={Clock}
          tone="warning"
        />
        <KpiCard
          metric={{
            id: "resolved",
            label: "Resolved",
            value: counts.resolved,
            format: "number",
            change: null,
            changeLabel: "",
            trend: "flat",
            positiveIsGood: true,
            hint: "No further action",
          }}
          icon={CheckCircle2}
          tone="success"
        />
        <KpiCard
          metric={{
            id: "unread",
            label: "Unread",
            value: counts.unread,
            format: "number",
            change: null,
            changeLabel: "",
            trend: "flat",
            positiveIsGood: true,
            hint: "Open + acknowledged",
          }}
          icon={Bell}
          tone="primary"
        />
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex min-w-0 gap-2 sm:w-[320px]">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search alerts…"
              />
            </div>
            <div className="flex min-w-0 gap-2">
              <FilterSelect
                value={status}
                onChange={setStatus}
                options={STATUS_OPTIONS}
                label="Status"
              />
              <FilterSelect
                value={severity}
                onChange={setSeverity}
                options={SEVERITY_OPTIONS}
                label="Severity"
              />
              <FilterSelect
                value={category}
                onChange={setCategory}
                options={CATEGORY_OPTIONS}
                label="Category"
              />
            </div>
          </div>
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            isLoading={isLoading}
            error={isError ? new Error("Failed to load alerts") : undefined}
            onRetry={() => alertsQuery.refetch()}
            pagination={{
              page,
              pageSize,
              total,
              totalPages,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
            emptyTitle="No alerts match your filters"
            emptyDescription="Try adjusting your search or filters."
          />
        </div>
      </div>
    </>
  );
}
