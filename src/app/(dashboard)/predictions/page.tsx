"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw, ArrowRight } from "lucide-react";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePredictions, useReviewPrediction } from "@/hooks/use-predictions";
import { useCustomerOptions } from "@/hooks/use-customers";
import { useAuth } from "@/lib/auth";
import { formatPercent, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { RISK_CONFIG, RISK_LEVELS } from "@/constants/risk";
import {
  CUSTOMER_SEGMENTS,
  REVIEW_STATUSES,
  REVIEW_STATUS_CLASSES,
  REVIEW_STATUS_LABELS,
} from "@/constants/options";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/common/data-table";
import { ExportButton } from "@/components/common/export-button";
import { FilterSelect } from "@/components/common/filter-select";
import { PageHeader } from "@/components/common/page-header";
import { DatabaseBadge } from "@/components/common/demo-badge";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { SearchInput } from "@/components/common/search-input";
import { StatusBadge } from "@/components/common/status-badge";
import { RiskBadge } from "@/components/common/risk-badge";
import type { RiskLevel } from "@/types/common";
import type { CustomerSegment } from "@/types/customer";
import type {
  Prediction,
  PredictionReviewStatus,
} from "@/types/prediction";
import type { CustomerOption } from "@/services/api/customers";

const RISK_FILTER_OPTIONS: { label: string; value: string }[] = [
  { label: "All risk levels", value: "all" },
  ...RISK_LEVELS.map((level) => ({
    label: RISK_CONFIG[level].label,
    value: level,
  })),
];

const REVIEW_FILTER_OPTIONS: { label: string; value: string }[] = [
  { label: "All review statuses", value: "all" },
  ...REVIEW_STATUSES.map((status) => ({
    label: REVIEW_STATUS_LABELS[status],
    value: status,
  })),
];

const SEGMENT_FILTER_OPTIONS: { label: string; value: string }[] =
  CUSTOMER_SEGMENTS.map((segment) => ({ label: segment, value: segment }));

function predictionExportRows(
  rows: Prediction[],
  customers: Map<string, CustomerOption>
): Record<string, string | number>[] {
  return rows.map((row) => {
    const customer = customers.get(row.customerId);
    return {
      id: row.id,
      customer: row.customerName,
      segment: row.segment,
      plan: customer?.plan ?? "—",
      probability: formatPercent(row.probability * 100, 1),
      modelVersion: row.modelVersion,
      predictedAt: formatRelative(row.predictedAt),
      reviewStatus: REVIEW_STATUS_LABELS[row.reviewStatus],
    };
  });
}

export default function PredictionsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { can } = useAuth();
  const customerOptionsQuery = useCustomerOptions();
  const customerById = React.useMemo(
    () =>
      new Map(
        (customerOptionsQuery.data ?? []).map((customer) => [customer.id, customer])
      ),
    [customerOptionsQuery.data]
  );

  const [search, setSearch] = React.useState(searchParams.get("search") ?? "");
  const [riskLevel, setRiskLevel] = React.useState(
    searchParams.get("risk") ?? "all"
  );
  const [reviewStatus, setReviewStatus] = React.useState(
    searchParams.get("review") ?? "all"
  );
  const [segment, setSegment] = React.useState(
    searchParams.get("segment") ?? "all"
  );
  const [page, setPage] = React.useState(Number(searchParams.get("page") ?? 1));
  const [pageSize, setPageSize] = React.useState(
    Number(searchParams.get("pageSize") ?? 10)
  );
  const [sortKey, setSortKey] = React.useState<keyof Prediction | undefined>(
    ((searchParams.get("sort") as keyof Prediction | undefined) ??
      "probability") as keyof Prediction | undefined
  );
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">(
    ((searchParams.get("dir") as "asc" | "desc" | undefined) ?? "desc") as
      | "asc"
      | "desc"
  );

  const debouncedSearch = useDebouncedValue(search, 300);

  React.useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (search) params.set("search", search);
    else params.delete("search");
    if (riskLevel !== "all") params.set("risk", riskLevel);
    else params.delete("risk");
    if (reviewStatus !== "all") params.set("review", reviewStatus);
    else params.delete("review");
    if (segment !== "all") params.set("segment", segment);
    else params.delete("segment");
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    params.set("sort", String(sortKey ?? "probability"));
    params.set("dir", sortDirection);
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [
    search,
    riskLevel,
    reviewStatus,
    segment,
    page,
    pageSize,
    sortKey,
    sortDirection,
    router,
    searchParams,
  ]);

  const query = {
    search: debouncedSearch || undefined,
    riskLevel:
      riskLevel === "all" ? undefined : (riskLevel as RiskLevel | "all"),
    segment:
      segment === "all"
        ? undefined
        : (segment as CustomerSegment | "all"),
    reviewStatus:
      reviewStatus === "all"
        ? undefined
        : (reviewStatus as PredictionReviewStatus | "all"),
    page,
    pageSize,
    sortKey,
    sortDirection,
  };

  const predictionsQuery = usePredictions(query);
  const reviewMutation = useReviewPrediction();
  const [reviewRow, setReviewRow] = React.useState<Prediction | null>(null);

  function handleReviewMark(row: Prediction) {
    if (!can("predictions.view")) return;
    setReviewRow(row);
  }

  function confirmReview() {
    if (!reviewRow) return;
    reviewMutation.mutate(
      { id: reviewRow.id, status: "reviewed" },
      { onSuccess: () => setReviewRow(null) }
    );
  }

  const columns: DataTableColumn<Prediction>[] = [
    {
      key: "customer",
      header: "Customer",
      sortable: true,
      cell: (row: Prediction) => {
        const customer = customerById.get(row.customerId);
        const email = customer?.email ?? row.customerId;
        return (
          <Link
            href={`/customers/${row.customerId}`}
            className="flex flex-col gap-0.5"
          >
            <span className="text-[13px] font-medium text-foreground">
              {row.customerName}
            </span>
            <span className="text-[11px] text-muted-foreground">{email}</span>
          </Link>
        );
      },
    },
    {
      key: "segment",
      header: "Segment",
      sortable: true,
      cell: (row: Prediction) => (
        <Badge variant="outline">{row.segment}</Badge>
      ),
    },
    {
      key: "plan",
      header: "Plan",
      sortable: true,
      className: "text-center",
      cell: (row: Prediction) => {
        const customer = customerById.get(row.customerId);
        return <span>{customer?.plan ?? "—"}</span>;
      },
    },
    {
      key: "probability",
      header: "Probability",
      sortable: true,
      className: "w-48",
      cell: (row: Prediction) => {
        const config = RISK_CONFIG[row.riskLevel];
        return (
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline gap-2">
              <span className="text-[13px] font-semibold tabular-nums text-foreground">
                {formatPercent(row.probability * 100, 1)}
              </span>
              <RiskBadge level={row.riskLevel} className="text-[11px] leading-none" />
            </div>
            <div className="w-full h-1.5 rounded-full bg-muted">
              <div
                className={cn("h-1.5 rounded-full", config.barClass)}
                style={{ width: `${Math.round(row.probability * 100)}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: "modelVersion",
      header: "Model version",
      sortable: true,
      cell: (row: Prediction) => row.modelVersion,
    },
    {
      key: "predictedAt",
      header: "Predicted",
      sortable: true,
      cell: (row: Prediction) => formatRelative(row.predictedAt),
    },
    {
      key: "reviewStatus",
      header: "Review status",
      sortable: true,
      cell: (row: Prediction) => (
        <StatusBadge
          label={REVIEW_STATUS_LABELS[row.reviewStatus]}
          className={REVIEW_STATUS_CLASSES[row.reviewStatus]}
        />
      ),
    },
    {
      key: "actions",
      header: "",
      className: "w-20",
      cell: (row: Prediction) => (
        <div className="flex items-center gap-1">
          <Link
            href={`/predictions/${row.id}`}
            className="flex gap-1 items-center text-[11px] font-medium text-primary hover:underline"
          >
            View <ArrowRight className="size-3" />
          </Link>
          {row.reviewStatus === "pending" && can("predictions.view") && (
            <Button
              size="xs"
              variant="outline"
              onClick={(event) => {
                event.stopPropagation();
                handleReviewMark(row);
              }}
            >
              Review
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Churn Predictions"
        description="Model-generated churn risk scores for every account, ranked by probability."
        badges={<DatabaseBadge />}
        actions={
          <>
            <ExportButton
              filename="churnguard-predictions"
              columns={[
                { header: "ID", key: "id" },
                { header: "Customer", key: "customer" },
                { header: "Segment", key: "segment" },
                { header: "Plan", key: "plan" },
                { header: "Probability", key: "probability" },
                { header: "Model version", key: "modelVersion" },
                { header: "Predicted at", key: "predictedAt" },
                { header: "Review status", key: "reviewStatus" },
              ]}
              rows={predictionExportRows(
                predictionsQuery.data?.data ?? [],
                customerById
              )}
              permission="predictions.view"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => predictionsQuery.refetch()}
              disabled={predictionsQuery.isFetching}
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  predictionsQuery.isFetching && "animate-spin"
                )}
              />
              Refresh
            </Button>
          </>
        }
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">
          <div className="flex min-w-0 flex-col gap-1">
            <CardTitle className="text-sm font-medium">Filters</CardTitle>
            <p className="text-[11px] text-muted-foreground">
              Filters are shared in the URL so you can bookmark this view.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:flex-row">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Name, email or ID…"
              className="w-64"
            />
            <FilterSelect
              value={riskLevel}
              onChange={(value) => {
                setRiskLevel(value);
                setPage(1);
              }}
              options={RISK_FILTER_OPTIONS}
              label="Risk level"
            />
            <FilterSelect
              value={reviewStatus}
              onChange={(value) => {
                setReviewStatus(value);
                setPage(1);
              }}
              options={REVIEW_FILTER_OPTIONS}
              label="Review status"
            />
            <FilterSelect
              value={segment}
              onChange={(value) => {
                setSegment(value);
                setPage(1);
              }}
              options={SEGMENT_FILTER_OPTIONS}
              label="Segment"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => predictionsQuery.refetch()}
              disabled={predictionsQuery.isFetching}
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  predictionsQuery.isFetching && "animate-spin"
                )}
              />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={columns}
            rows={predictionsQuery.data?.data ?? []}
            rowKey={(row) => row.id}
            isLoading={predictionsQuery.isLoading}
            error={predictionsQuery.error}
            onRetry={() => predictionsQuery.refetch()}
            sort={{
              key: sortKey ?? "probability",
              direction: sortDirection,
            }}
            onSortChange={(sort) => {
              setSortKey(sort.key as keyof Prediction);
              setSortDirection(sort.direction);
              setPage(1);
            }}
            pagination={{
              page,
              pageSize,
              total: predictionsQuery.data?.total ?? 0,
              totalPages: predictionsQuery.data?.totalPages ?? 0,
              onPageChange: setPage,
              onPageSizeChange: (next) => {
                setPageSize(next);
                setPage(1);
              },
            }}
            emptyTitle="No predictions match your filters"
            emptyDescription={
              "Try adjusting the search, risk level, segment or review status filters."
            }
            columnVisibility
            onRowClick={(row) => router.push(`/predictions/${row.id}`)}
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(reviewRow)}
        onOpenChange={(open) => {
          if (!open) setReviewRow(null);
        }}
        title="Mark prediction as reviewed"
        description={
          reviewRow
            ? `Mark "${reviewRow.customerName}" as reviewed? This action will be saved to the database.`
            : ""
        }
        confirmLabel="Mark reviewed"
        onConfirm={confirmReview}
        loading={reviewMutation.isPending}
      />
    </div>
  );
}
