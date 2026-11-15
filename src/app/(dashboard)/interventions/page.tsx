"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, Plus, RefreshCw, Search } from "lucide-react";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useInterventions, useCreateIntervention } from "@/hooks/use-interventions";
import { useCustomerOptions } from "@/hooks/use-customers";
import { useAuth } from "@/lib/auth";
import { formatDate, formatRelative, getErrorMessage } from "@/lib/format";
import { toasts } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { DEMO_BASE_DATE } from "@/mock-data/seed";
import { getPresetRange } from "@/components/common/date-range-picker";
import { DEFAULT_PAGE_SIZE } from "@/constants/app";
import {
  INTERVENTION_STATUSES,
  INTERVENTION_PRIORITIES,
  INTERVENTION_TYPES,
  INTERVENTION_STATUS_LABELS,
  INTERVENTION_STATUS_CLASSES,
  PRIORITY_LABELS,
  PRIORITY_CLASSES,
  OUTCOME_LABELS,
  OUTCOME_CLASSES,
} from "@/constants/options";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/common/data-table";
import { ExportButton } from "@/components/common/export-button";
import { PageHeader } from "@/components/common/page-header";
import { DemoBadge } from "@/components/common/demo-badge";
import { SearchInput } from "@/components/common/search-input";
import { DateRangePicker } from "@/components/common/date-range-picker";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import type { DataTableColumn } from "@/components/common/data-table";
import type { Intervention } from "@/types/intervention";
import type {
  InterventionPriority,
  InterventionQuery,
  InterventionStatus,
  InterventionType,
} from "@/types/intervention";
import type { CreateInterventionInput } from "@/types/intervention";
import type { SelectOption } from "@/types/common";

const createInterventionSchema = z.object({
  customerId: z.string().min(1, "Select a customer"),
  type: z.string().min(1, "Select a type"),
  priority: z.string().min(1, "Select a priority"),
  owner: z.string().min(1, "Enter an owner"),
  dueDate: z.string().min(1, "Select a due date"),
  description: z.string().min(1, "Enter a description"),
  notes: z.string().optional(),
});

type CreateInterventionForm = z.infer<typeof createInterventionSchema>;

function statusOptions(): SelectOption[] {
  return [
    { label: "All statuses", value: "all" },
    ...INTERVENTION_STATUSES.map((status) => ({
      label: INTERVENTION_STATUS_LABELS[status],
      value: status,
    })),
  ];
}

function priorityOptions(): SelectOption[] {
  return [
    { label: "All priorities", value: "all" },
    ...INTERVENTION_PRIORITIES.map((priority) => ({
      label: PRIORITY_LABELS[priority],
      value: priority,
    })),
  ];
}

function typeOptions(): SelectOption[] {
  return INTERVENTION_TYPES.map((type) => ({ label: type, value: type }));
}

function interventionExportRows(interventions: Intervention[]) {
  return interventions.map((row) => ({
    id: row.id,
    customer: row.customerName,
    segment: row.customerSegment,
    type: row.type,
    priority: row.priority,
    status: row.status,
    owner: row.owner,
    dueDate: formatDate(row.dueDate),
    outcome: row.outcome ?? "—",
    description: row.description,
  }));
}

export default function InterventionsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { can } = useAuth();

  const [search, setSearch] = React.useState(searchParams.get("search") ?? "");
  const [status, setStatus] = React.useState(searchParams.get("status") ?? "all");
  const [priority, setPriority] = React.useState(
    searchParams.get("priority") ?? "all"
  );
  const [type, setType] = React.useState(searchParams.get("type") ?? "all");
  const [owner, setOwner] = React.useState(searchParams.get("owner") ?? "");
  const urlFrom = searchParams.get("from");
  const urlTo = searchParams.get("to");
  const [dateRange, setDateRange] = React.useState<{
    preset: string;
    from: Date;
    to: Date;
    label: string;
  }>(
    urlFrom && urlTo
      ? {
          preset: "custom",
          from: new Date(urlFrom),
          to: new Date(urlTo),
          label: "Custom range",
        }
      : getPresetRange("30d")
  );
  const [page, setPage] = React.useState(Number(searchParams.get("page") ?? 1));
  const [pageSize, setPageSize] = React.useState(
    Number(searchParams.get("pageSize") ?? DEFAULT_PAGE_SIZE)
  );
  const [sortKey, setSortKey] = React.useState<keyof Intervention>(
    ((searchParams.get("sort") as keyof Intervention | undefined) ??
      "dueDate") as keyof Intervention
  );
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">(
    ((searchParams.get("dir") as "asc" | "desc" | undefined) ?? "asc") as
      | "asc"
      | "desc"
  );
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);

  const debouncedSearch = useDebouncedValue(search, 300);
  const customersQuery = useCustomerOptions();
  const createMutation = useCreateIntervention();

  const form = useForm<CreateInterventionForm>({
    resolver: zodResolver(createInterventionSchema),
    defaultValues: {
      customerId: "",
      type: "",
      priority: "",
      owner: "",
      dueDate: "",
      description: "",
      notes: "",
    },
  });

  React.useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (search) params.set("search", search);
    else params.delete("search");
    if (status !== "all") params.set("status", status);
    else params.delete("status");
    if (priority !== "all") params.set("priority", priority);
    else params.delete("priority");
    if (type !== "all") params.set("type", type);
    else params.delete("type");
    if (owner) params.set("owner", owner);
    else params.delete("owner");
    if (dateRange) {
      params.set("from", dateRange.from.toISOString());
      params.set("to", dateRange.to.toISOString());
    } else {
      params.delete("from");
      params.delete("to");
    }
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    params.set("sort", String(sortKey));
    params.set("dir", sortDirection);
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [
    search,
    status,
    priority,
    type,
    owner,
    dateRange,
    page,
    pageSize,
    sortKey,
    sortDirection,
    router,
    searchParams,
  ]);

  const query: InterventionQuery = {
    search: debouncedSearch || undefined,
    status: status === "all" ? undefined : (status as InterventionStatus),
    priority: priority === "all" ? undefined : (priority as InterventionPriority),
    type: type === "all" ? undefined : (type as InterventionType),
    owner: owner === "all" ? undefined : owner,
    page,
    pageSize,
    sortKey,
    sortDirection,
  };

  const interventionsQuery = useInterventions(query);

  const customerFieldError = form.getFieldState(
    "customerId",
    form.formState
  ).error;
  const dueDateFieldError = form.getFieldState("dueDate", form.formState).error;
  const descriptionFieldError = form.getFieldState(
    "description",
    form.formState
  ).error;

  async function handleSubmit(values: CreateInterventionForm) {
    try {
      await createMutation.mutateAsync(values as CreateInterventionInput);
      setCreateDialogOpen(false);
      form.reset();
    } catch (error) {
      toasts.error(getErrorMessage(error));
    }
  }

  const columns: DataTableColumn<Intervention>[] = [
    {
      key: "customer",
      header: "Customer",
      sortable: true,
      cell: (row: Intervention) => (
        <Link href={`/customers/${row.customerId}`} className="flex flex-col gap-0.5">
          <span className="text-[13px] font-medium text-foreground">
            {row.customerName}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {row.customerSegment}
          </span>
        </Link>
      ),
    },
    {
      key: "type",
      header: "Type",
      sortable: true,
      cell: (row: Intervention) => row.type,
    },
    {
      key: "priority",
      header: "Priority",
      sortable: true,
      cell: (row: Intervention) => (
        <Badge variant="outline" className={PRIORITY_CLASSES[row.priority]}>
          {PRIORITY_LABELS[row.priority]}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      cell: (row: Intervention) => (
        <Badge
          variant="outline"
          className={INTERVENTION_STATUS_CLASSES[row.status]}
        >
          {INTERVENTION_STATUS_LABELS[row.status]}
        </Badge>
      ),
    },
    {
      key: "owner",
      header: "Owner",
      sortable: true,
      hideable: true,
      cell: (row: Intervention) => row.owner,
    },
    {
      key: "dueDate",
      header: "Due date",
      sortable: true,
      cell: (row: Intervention) => {
        const overdue =
          new Date(row.dueDate) < DEMO_BASE_DATE &&
          row.status !== "completed" &&
          row.status !== "cancelled";
        return (
          <div className="flex flex-col gap-0.5">
            <span
              className={cn(
                "text-[12px] font-medium",
                overdue ? "text-destructive" : "text-foreground"
              )}
            >
              {formatRelative(row.dueDate)}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {formatDate(row.dueDate)}
            </span>
            {overdue ? (
              <AlertCircle className="size-3.5 text-destructive" aria-label="Overdue" />
            ) : null}
          </div>
        );
      },
    },
    {
      key: "outcome",
      header: "Outcome",
      sortable: true,
      hideable: true,
      cell: (row: Intervention) => {
        if (!row.outcome) {
          return <span className="text-[11px] text-muted-foreground">—</span>;
        }
        return (
          <Badge variant="outline" className={OUTCOME_CLASSES[row.outcome]}>
            {OUTCOME_LABELS[row.outcome]}
          </Badge>
        );
      },
    },
    {
      key: "actions",
      header: "",
      className: "w-20",
      cell: (row: Intervention) => (
        <Link
          href={`/interventions/${row.id}`}
          className="flex gap-1 items-center text-[11px] font-medium text-primary hover:underline"
        >
          View <ArrowRight className="size-3" />
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interventions"
        description="Plan, track and complete retention interventions for at-risk customers."
        badges={<DemoBadge />}
        actions={
          <>
            <ExportButton
              filename="churnguard-interventions"
              columns={[
                { header: "ID", key: "id" },
                { header: "Customer", key: "customer" },
                { header: "Segment", key: "segment" },
                { header: "Type", key: "type" },
                { header: "Priority", key: "priority" },
                { header: "Status", key: "status" },
                { header: "Owner", key: "owner" },
                { header: "Due date", key: "dueDate" },
                { header: "Outcome", key: "outcome" },
                { header: "Description", key: "description" },
              ]}
              rows={interventionExportRows(
                interventionsQuery.data?.data ?? []
              )}
              permission="interventions.view"
            />
            <Button
              size="sm"
              onClick={() => {
                if (can("interventions.manage")) {
                  setCreateDialogOpen(true);
                } else {
                  toasts.notConnected("Intervention creation");
                }
              }}
            >
              <Plus className="mr-1.5 size-3.5" /> Log intervention
            </Button>
          </>
        }
      />
      <Card>
        <CardHeader
          className="flex flex-row items-center justify-between gap-3 pb-2"
        >
          <div className="flex min-w-0 flex-col gap-1">
            <CardTitle className="text-sm font-medium">Filters</CardTitle>
            <p className="text-[11px] text-muted-foreground">
              Filters are shared in the URL so you can bookmark this view.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:flex-row">
            <div className="relative w-48">
              <Search
                className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Interventions, customers, owners…"
                className="w-full"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label className="sr-only">Status</Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 min-w-[120px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions().map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Label className="sr-only">Priority</Label>
              <Select
                value={priority}
                onValueChange={(value) => {
                  setPriority(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 min-w-[120px]">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  {priorityOptions().map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Label className="sr-only">Type</Label>
              <Select
                value={type}
                onValueChange={(value) => {
                  setType(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 min-w-[120px]">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  {typeOptions().map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="relative w-40">
                <Label className="sr-only">Owner</Label>
                <Input
                  value={owner}
                  onChange={(event) => {
                    setOwner(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Owner"
                  className="h-8 pl-3 pr-2 text-sm"
                />
              </div>
              <DateRangePicker
                value={dateRange}
                onChange={(next) => {
                  setDateRange(next);
                  setPage(1);
                }}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.refresh()}
                disabled={interventionsQuery.isFetching}
              >
                <RefreshCw
                  className={cn(
                    "size-3.5",
                    interventionsQuery.isFetching && "animate-spin"
                  )}
                />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={columns}
            rows={interventionsQuery.data?.data ?? []}
            rowKey={(row) => row.id}
            isLoading={interventionsQuery.isLoading}
            error={interventionsQuery.error}
            onRetry={() => interventionsQuery.refetch()}
            sort={{ key: sortKey, direction: sortDirection }}
            onSortChange={(sort) => {
              setSortKey(sort.key as keyof Intervention);
              setSortDirection(sort.direction);
              setPage(1);
            }}
            pagination={{
              page,
              pageSize,
              total: interventionsQuery.data?.total ?? 0,
              totalPages: interventionsQuery.data?.totalPages ?? 0,
              onPageChange: setPage,
              onPageSizeChange: (next) => {
                setPageSize(next);
                setPage(1);
              },
            }}
            emptyTitle="No interventions match your filters"
            emptyDescription="Try adjusting the search, status, priority, type, owner or date range filters."
            columnVisibility
            onRowClick={(row) => router.push(`/interventions/${row.id}`)}
          />
        </CardContent>
      </Card>
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log a new intervention</DialogTitle>
            <DialogDescription>
              Create a retention intervention in the demo store.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Customer</Label>
                <Controller
                  name="customerId"
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      onValueChange={field.onChange}
                      value={field.value ?? ""}
                    >
                      <SelectTrigger className="h-8">
                        <SelectValue placeholder="Select customer" />
                      </SelectTrigger>
                      <SelectContent>
                        {customersQuery.data?.map((customer) => (
                          <SelectItem key={customer.id} value={customer.id}>
                            {customer.name} · {customer.segment}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {customerFieldError && (
                  <p className="text-[11px] text-destructive">
                    {customerFieldError.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Controller
                  name="type"
                  control={form.control}
                  render={({ field }) => (
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value ?? ""}
                    >
                      {typeOptions().map((option) => (
                        <React.Fragment key={option.value}>
                          <RadioGroupItem
                            value={option.value}
                            id={`type-${option.value}`}
                          />
                          <Label
                            htmlFor={`type-${option.value}`}
                            className="text-[12px] flex items-center gap-2"
                          >
                            {option.label}
                          </Label>
                        </React.Fragment>
                      ))}
                    </RadioGroup>
                  )}
                />
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Controller
                  name="priority"
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      onValueChange={field.onChange}
                      value={field.value ?? ""}
                    >
                      <SelectTrigger className="h-8">
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent>
                        {INTERVENTION_PRIORITIES.map((priority) => (
                          <SelectItem
                            key={priority}
                            value={priority}
                          >
                            {PRIORITY_LABELS[priority]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Owner</Label>
                <Controller
                  name="owner"
                  control={form.control}
                  render={({ field }) => (
                    <Input {...field} placeholder="Owner" />
                  )}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Due date</Label>
                <Controller
                  name="dueDate"
                  control={form.control}
                  render={({ field }) => (
                    <Input type="date" {...field} />
                  )}
                />
                {dueDateFieldError && (
                  <p className="text-[11px] text-destructive">
                    {dueDateFieldError.message}
                  </p>
                )}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Description</Label>
                <Controller
                  name="description"
                  control={form.control}
                  render={({ field }) => (
                    <Textarea {...field} placeholder="What will you do?" />
                  )}
                />
                {descriptionFieldError && (
                  <p className="text-[11px] text-destructive">
                    {descriptionFieldError.message}
                  </p>
                )}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Notes</Label>
                <Controller
                  name="notes"
                  control={form.control}
                  render={({ field }) => (
                    <Textarea {...field} placeholder="Internal notes…" />
                  )}
                />
              </div>
            </div>
          </form>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              Log intervention
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
