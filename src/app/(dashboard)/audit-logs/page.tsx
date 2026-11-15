"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw, User, Clock } from "lucide-react";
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
import { useAuth } from "@/lib/auth";
import { toasts } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { formatRelative } from "@/lib/format";
import { useAuditLogs } from "@/hooks/use-audit";
import { AUDIT_CATEGORIES, AUDIT_CATEGORY_LABELS } from "@/constants/options";
import type { SelectOption } from "@/types/common";
import type { AuditCategory, AuditLog } from "@/types/audit";

const PAGE_SIZE = 10;

const CATEGORY_OPTIONS: SelectOption[] = [
  { label: "All categories", value: "all" },
  ...AUDIT_CATEGORIES.map((category) => ({
    label: AUDIT_CATEGORY_LABELS[category],
    value: category,
  })),
];

export default function AuditLogsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { can } = useAuth();

  const [search, setSearch] = React.useState(searchParams.get("search") ?? "");
  const [category, setCategory] = React.useState(
    searchParams.get("category") ?? "all"
  );
  const [actor, setActor] = React.useState(searchParams.get("actor") ?? "");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(PAGE_SIZE);

  React.useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (search) params.set("search", search);
    else params.delete("search");
    if (category !== "all") params.set("category", category);
    else params.delete("category");
    if (actor) params.set("actor", actor);
    else params.delete("actor");
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    const next = params.toString();
    if (next !== searchParams.toString()) {
      router.replace(`?${next}`, { scroll: false });
    }
  }, [search, category, actor, page, pageSize, router, searchParams]);

  const query = {
    search: search || undefined,
    category: category === "all" ? undefined : (category as AuditCategory),
  };

  const auditQuery = useAuditLogs(query);

  const data = auditQuery.data ?? [];
  const isLoading = auditQuery.isLoading;
  const isError = auditQuery.isError;

  // The audit API matches `search` across actor/action/target. The dedicated
  // actor filter is applied client-side so the general search stays free-form.
  const actorFiltered = actor
    ? data.filter((row) =>
        row.actor.toLowerCase().includes(actor.toLowerCase())
      )
    : data;

  const total = actorFiltered.length;
  const start = (page - 1) * pageSize;
  const rows = actorFiltered.slice(start, start + pageSize);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const columns = [
    {
      key: "at",
      header: "Time",
      className: "text-right tabular-nums w-24",
      cell: (row: AuditLog) => formatRelative(row.at),
    },
    {
      key: "actor",
      header: "Actor",
      cell: (row: AuditLog) => (
        <div className="flex flex-col gap-0.5">
          <p className="text-[13px] font-medium text-foreground">
            {row.actor}
          </p>
          <p className="text-[11px] text-muted-foreground truncate">
            {row.actorEmail}
          </p>
        </div>
      ),
    },
    {
      key: "action",
      header: "Action",
      cell: (row: AuditLog) => row.action,
    },
    {
      key: "category",
      header: "Category",
      cell: (row: AuditLog) => (
        <Badge variant="outline" className="text-[11px]">
          {AUDIT_CATEGORY_LABELS[row.category]}
        </Badge>
      ),
    },
    {
      key: "target",
      header: "Target",
      className: "text-[11px] text-muted-foreground truncate",
      hideable: true,
      cell: (row: AuditLog) => row.target,
    },
    {
      key: "details",
      header: "Details",
      hideable: true,
      cell: (row: AuditLog) => {
        const entries = Object.entries(row.metadata).filter(
          ([key]) => key !== "ip"
        );
        if (entries.length === 0) {
          return <span className="text-[11px] text-muted-foreground">—</span>;
        }
        return (
          <span className="text-[11px] text-muted-foreground truncate md:max-w-[220px]">
            {entries.map(([key, value]) => `${key}: ${value}`).join(" · ")}
          </span>
        );
      },
    },
    {
      key: "ip",
      header: "IP",
      className: "text-right tabular-nums text-[11px] text-muted-foreground w-24",
      hideable: true,
      cell: (row: AuditLog) => row.metadata.ip ?? "—",
    },
  ];

  if (isError) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Audit Logs"
          description="Append-only record of platform actions and changes."
          badges={<DatabaseBadge />}
        />
        <ErrorState onRetry={() => auditQuery.refetch()} />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Audit Logs"
        description="Append-only record of platform actions and changes."
        badges={<DatabaseBadge />}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => auditQuery.refetch()}
              disabled={auditQuery.isFetching}
            >
              <RefreshCw
                className={cn("size-3.5", auditQuery.isFetching && "animate-spin")}
              />
              Refresh
            </Button>
            <ExportButton
              filename="churnguard-audit-logs"
              columns={[
                { header: "Time", key: "at" },
                { header: "Actor", key: "actor" },
                { header: "Action", key: "action" },
                { header: "Category", key: "category" },
                { header: "Target", key: "target" },
                { header: "Details", key: "details" },
                { header: "IP", key: "ip" },
              ]}
              rows={data.map((row) => ({
                at: formatRelative(row.at),
                actor: row.actor,
                action: row.action,
                category: AUDIT_CATEGORY_LABELS[row.category],
                target: row.target,
                details: Object.entries(row.metadata)
                  .filter(([key]) => key !== "ip")
                  .map(([key, value]) => `${key}: ${value}`)
                  .join(" · ") || "—",
                ip: row.metadata.ip ?? "",
              }))}
              permission="audit.view"
            />
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex min-w-0 gap-2 sm:w-[360px]">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search audit logs…"
              />
            </div>
            <div className="flex min-w-0 gap-2 sm:w-[220px]">
              <FilterSelect
                value={category}
                onChange={setCategory}
                options={CATEGORY_OPTIONS}
                label="Category"
              />
            </div>
            <div className="flex min-w-0 gap-2 w-full">
              <SearchInput
                value={actor}
                onChange={setActor}
                placeholder="Filter by actor…"
                inputClassName="w-full"
              />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground mb-2">
            Audit logs are append-only; no mutation actions are available.
          </p>
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            isLoading={isLoading}
            error={isError ? new Error("Failed to load audit logs") : undefined}
            onRetry={() => auditQuery.refetch()}
            pagination={{
              page,
              pageSize,
              total,
              totalPages,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
            emptyTitle="No audit logs match your filters"
            emptyDescription="Try adjusting your search or filters."
          />
        </div>
      </div>
    </>
  );
}
