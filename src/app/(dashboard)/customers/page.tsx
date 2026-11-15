"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, RefreshCw, ArrowRight } from "lucide-react";
import {
  ACCOUNT_STATUS_CLASSES,
  CUSTOMER_SEGMENTS,
} from "@/constants/options";
import { RISK_CONFIG } from "@/constants/risk";
import { useCustomers } from "@/hooks/use-customers";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { formatCurrency, formatRelative, formatPercent } from "@/lib/format";
import { initials } from "@/lib/format";
import { toasts } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/common/data-table";
import { ExportButton } from "@/components/common/export-button";
import { PageHeader } from "@/components/common/page-header";
import { DatabaseBadge } from "@/components/common/demo-badge";
import type { Customer } from "@/types/customer";

function customerExportRows(customers: Customer[]) {
  return customers.map((customer) => ({
    id: customer.id,
    name: customer.name,
    contact: customer.contactName,
    email: customer.email,
    segment: customer.segment,
    plan: customer.plan,
    mrr: customer.mrr,
    status: customer.accountStatus,
    riskLevel: customer.riskLevel,
    churnProbability: formatPercent(customer.churnProbability * 100, 0),
    csm: customer.assignedCsm,
    tenureMonths: customer.tenureMonths,
    lastActivityAt: formatRelative(customer.lastActivityAt),
  }));
}

export default function CustomersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = React.useState(searchParams.get("search") ?? "");
  const [riskLevel, setRiskLevel] = React.useState(
    searchParams.get("risk") ?? "all"
  );
  const [segment, setSegment] = React.useState(
    searchParams.get("segment") ?? "all"
  );
  const [accountStatus, setAccountStatus] = React.useState(
    searchParams.get("status") ?? "all"
  );
  const [page, setPage] = React.useState(Number(searchParams.get("page") ?? 1));
  const [pageSize, setPageSize] = React.useState(
    Number(searchParams.get("pageSize") ?? 10)
  );
  const [sortKey, setSortKey] = React.useState<keyof Customer | undefined>(
    (searchParams.get("sort") as keyof Customer | undefined) ?? "name"
  );
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">(
    ((searchParams.get("dir") as "asc" | "desc" | undefined) ?? "asc") as
      | "asc"
      | "desc"
  );

  const debouncedSearch = useDebouncedValue(search, 300);

  React.useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (search) params.set("search", search); else params.delete("search");
    if (riskLevel !== "all") params.set("risk", riskLevel); else params.delete("risk");
    if (segment !== "all") params.set("segment", segment); else params.delete("segment");
    if (accountStatus !== "all") params.set("status", accountStatus); else params.delete("status");
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    params.set("sort", String(sortKey ?? "name"));
    params.set("dir", sortDirection);
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [search, riskLevel, segment, accountStatus, page, pageSize, sortKey, sortDirection, router, searchParams]);

  const query = {
    search: debouncedSearch || undefined,
    riskLevel: riskLevel === "all" ? undefined : (riskLevel as Customer["riskLevel"]),
    segment: segment === "all" ? undefined : (segment as Customer["segment"]),
    accountStatus:
      accountStatus === "all"
        ? undefined
        : (accountStatus as Customer["accountStatus"]),
    page,
    pageSize,
    sortKey: sortKey as never,
    sortDirection,
  };

  const customersQuery = useCustomers(query);

  const columns = [
    {
      key: "name",
      header: "Customer",
      sortable: true,
      cell: (row: Customer) => (
        <Link
          href={`/customers/${row.id}`}
          className="flex flex-col gap-0.5"
        >
          <span className="text-[13px] font-medium text-foreground">
            {row.name}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {row.contactName} · {row.email}
          </span>
        </Link>
      ),
    },
    {
      key: "segment",
      header: "Segment",
      sortable: true,
      cell: (row: Customer) => (
        <Badge variant="outline">{row.segment}</Badge>
      ),
    },
    {
      key: "plan",
      header: "Plan",
      sortable: true,
      cell: (row: Customer) => row.plan,
    },
    {
      key: "risk",
      header: "Risk",
      sortable: true,
      cell: (row: Customer) => {
        const config = RISK_CONFIG[row.riskLevel];
        return (
          <Badge variant="outline" className={config.badgeClass}>
            {config.shortLabel}
          </Badge>
        );
      },
    },
    {
      key: "mrr",
      header: "MRR",
      sortable: true,
      cell: (row: Customer) => formatCurrency(row.mrr, true),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      cell: (row: Customer) => (
        <Badge variant="outline" className={ACCOUNT_STATUS_CLASSES[row.accountStatus]}>
          {row.accountStatus}
        </Badge>
      ),
    },
    {
      key: "csm",
      header: "CSM",
      sortable: true,
      cell: (row: Customer) => row.assignedCsm,
      hideable: true,
    },
    {
      key: "tenure",
      header: "Tenure (mo)",
      sortable: true,
      className: "text-right tabular-nums",
      cell: (row: Customer) => row.tenureMonths,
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

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customers"
        description="Browse customer accounts, health signals and churn probabilities."
        badges={<DatabaseBadge />}
        actions={
          <>
            <ExportButton
              filename="churnguard-customers"
              columns={[
                { header: "ID", key: "id" },
                { header: "Name", key: "name" },
                { header: "Contact", key: "contact" },
                { header: "Email", key: "email" },
                { header: "Segment", key: "segment" },
                { header: "Plan", key: "plan" },
                { header: "MRR", key: "mrr" },
                { header: "Status", key: "status" },
                { header: "Risk", key: "riskLevel" },
                { header: "Churn probability", key: "churnProbability" },
                { header: "CSM", key: "csm" },
                { header: "Tenure (months)", key: "tenureMonths" },
              ]}
              rows={customerExportRows(customersQuery.data?.data ?? [])}
              permission="customers.export"
            />
            <Button
              size="sm"
              onClick={() =>
                toasts.notConnected("Customer record creation")
              }
            >
              <Search className="mr-1.5 size-3.5" /> Add customer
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
            <div className="relative w-40">
              <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name, contact, email, ID…"
                className="h-8 pl-8 pr-3 text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label className="sr-only">Risk level</Label>
              <Select
                value={riskLevel}
                onValueChange={(value) => {
                  setRiskLevel(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 min-w-[120px]">
                  <SelectValue placeholder="Risk" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All risk levels</SelectItem>
                  {Object.entries(RISK_CONFIG).map(([level, config]) => (
                    <SelectItem key={level} value={level}>
                      {config.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Label className="sr-only">Segment</Label>
              <Select
                value={segment}
                onValueChange={(value) => {
                  setSegment(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 min-w-[120px]">
                  <SelectValue placeholder="Segment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All segments</SelectItem>
                  {CUSTOMER_SEGMENTS.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Label className="sr-only">Status</Label>
              <Select
                value={accountStatus}
                onValueChange={(value) => {
                  setAccountStatus(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 min-w-[120px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All account statuses</SelectItem>
                  {[
                    "Active",
                    "Trial",
                    "Past Due",
                    "Churned",
                  ].map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => router.refresh()}
              disabled={customersQuery.isFetching}
            >
              <RefreshCw
                className={cn("size-3.5", customersQuery.isFetching && "animate-spin")}
              />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={columns}
            rows={customersQuery.data?.data ?? []}
            rowKey={(row) => row.id}
            sort={{ key: sortKey ?? "name", direction: sortDirection }}
            onSortChange={(sort) => {
              setSortKey(sort.key as keyof Customer);
              setSortDirection(sort.direction);
              setPage(1);
            }}
            pagination={{
              page,
              pageSize,
              total: customersQuery.data?.total ?? 0,
              totalPages: customersQuery.data?.totalPages ?? 0,
              onPageChange: setPage,
              onPageSizeChange: (next) => {
                setPageSize(next);
                setPage(1);
              },
            }}
            emptyTitle="No customers match your filters"
            emptyDescription="Try adjusting the search, risk level, segment or status filters."
            columnVisibility
            onRowClick={(row) => router.push(`/customers/${row.id}`)}
          />
        </CardContent>
      </Card>
    </div>
  );
}
