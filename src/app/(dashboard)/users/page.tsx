"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  UserX,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SearchInput } from "@/components/common/search-input";
import { FilterSelect } from "@/components/common/filter-select";
import { DataTable } from "@/components/common/data-table";
import { ExportButton } from "@/components/common/export-button";
import { PageHeader } from "@/components/common/page-header";
import { DatabaseBadge } from "@/components/common/demo-badge";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { ErrorState } from "@/components/common/error-state";
import { TableSkeleton } from "@/components/common/loading-state";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { useAuth } from "@/lib/auth";
import { toasts } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { formatRelative, initials } from "@/lib/format";
import {
  useCreateUser,
  useUsers,
  useUpdateUser,
  useToggleUserStatus,
} from "@/hooks/use-users";
import { ROLE_LABELS } from "@/constants/roles";
import {
  USER_ROLES,
  USER_STATUSES,
  USER_STATUS_CLASSES,
} from "@/constants/options";
import type { SelectOption } from "@/types/common";
import type { AppUser, UserRole, UserStatus } from "@/types/user";

const PAGE_SIZE = 10;

const ROLE_OPTIONS: SelectOption[] = USER_ROLES.map((role: UserRole) => ({
  label: ROLE_LABELS[role],
  value: role,
}));

const STATUS_OPTIONS: SelectOption[] = [
  { label: "All statuses", value: "all" },
  ...USER_STATUSES.map((status: UserStatus) => ({ label: status, value: status })),
];

export default function UsersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { can } = useAuth();
  const canManage = can("users.manage");

  const [search, setSearch] = React.useState(searchParams.get("search") ?? "");
  const [roleFilter, setRoleFilter] = React.useState(
    searchParams.get("role") ?? "all"
  );
  const [statusFilter, setStatusFilter] = React.useState(
    searchParams.get("status") ?? "all"
  );
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(PAGE_SIZE);

  React.useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (search) params.set("search", search);
    else params.delete("search");
    if (roleFilter !== "all") params.set("role", roleFilter);
    else params.delete("role");
    if (statusFilter !== "all") params.set("status", statusFilter);
    else params.delete("status");
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    const next = params.toString();
    if (next !== searchParams.toString()) {
      router.replace(`?${next}`, { scroll: false });
    }
  }, [search, roleFilter, statusFilter, page, pageSize, router, searchParams]);

  const query = {
    search: search || undefined,
    role: roleFilter === "all" ? undefined : (roleFilter as UserRole),
    status: statusFilter === "all" ? undefined : (statusFilter as UserStatus),
  };

  const usersQuery = useUsers(query);
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const toggleUserStatus = useToggleUserStatus();

  const data = usersQuery.data ?? [];
  const isLoading = usersQuery.isLoading;
  const isError = usersQuery.isError;

  const total = data.length;
  const start = (page - 1) * pageSize;
  const rows = data.slice(start, start + pageSize);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const activeCount = data.filter((u) => u.status === "active").length;
  const invitedCount = data.filter((u) => u.status === "invited").length;
  const inactiveCount = data.filter((u) => u.status === "inactive").length;
  const mfaCount = data.filter((u) => u.mfaEnabled).length;

  const [editUser, setEditUser] = React.useState<AppUser | null>(null);
  const [editRole, setEditRole] = React.useState<UserRole>("admin");
  const [deactivateUser, setDeactivateUser] = React.useState<AppUser | null>(
    null
  );
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [createdCredentials, setCreatedCredentials] = React.useState<{
    email: string;
    password: string;
  } | null>(null);
  const [newUser, setNewUser] = React.useState({
    name: "",
    email: "",
    role: "viewer" as UserRole,
    team: "",
    phone: "",
  });

  function handleCreateUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createUser.mutate(
      { ...newUser, sendInvite: false },
      {
        onSuccess: (user) => {
          if (!user.initialPassword) {
            toasts.error(
              "The account was created without a temporary password.",
              "Set the password through your configured account recovery process."
            );
            setCreateDialogOpen(false);
            return;
          }
          setCreatedCredentials({
            email: user.email,
            password: user.initialPassword,
          });
          setNewUser({
            name: "",
            email: "",
            role: "viewer",
            team: "",
            phone: "",
          });
          setCreateDialogOpen(false);
        },
      }
    );
  }

  async function copyInitialPassword() {
    if (!createdCredentials) return;
    try {
      await navigator.clipboard.writeText(createdCredentials.password);
      toasts.success("Temporary password copied.");
    } catch (error) {
      toasts.error(
        "Could not copy the password",
        error instanceof Error ? error.message : "Clipboard access was denied."
      );
    }
  }

  function handleRoleChange(user: AppUser, nextRole: UserRole) {
    updateUser.mutate({ id: user.id, patch: { role: nextRole } });
    setEditUser(null);
  }

  function handleToggle(user: AppUser) {
    toggleUserStatus.mutate(user.id);
  }

  const columns = [
    {
      key: "name",
      header: "Name",
      cell: (row: AppUser) => (
        <div className="flex items-center gap-3">
          <div className="flex shrink-0 items-center justify-center rounded-full bg-muted p-0.5 text-xs font-medium">
            {initials(row.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-foreground">
              {row.name}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              {row.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "email",
      header: "Email",
      className: "text-[11px] text-muted-foreground",
      hideable: true,
      cell: (row: AppUser) => row.email,
    },
    {
      key: "role",
      header: "Role",
      cell: (row: AppUser) => (
        <Badge variant="outline" className="text-[11px]">
          {ROLE_LABELS[row.role]}
        </Badge>
      ),
    },
    {
      key: "team",
      header: "Team",
      className: "text-[11px] text-muted-foreground",
      hideable: true,
      cell: (row: AppUser) => row.team,
    },
    {
      key: "status",
      header: "Status",
      cell: (row: AppUser) => (
        <Badge variant="outline" className={USER_STATUS_CLASSES[row.status]}>
          {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
        </Badge>
      ),
    },
    {
      key: "mfa",
      header: "MFA",
      className: "text-center w-16",
      cell: (row: AppUser) => (
        <div className="flex items-center justify-center gap-1.5">
          {row.mfaEnabled ? (
            <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <X className="size-3.5 text-muted-foreground" />
          )}
          <span className="text-[11px] font-medium">
            {row.mfaEnabled ? "Enabled" : "Disabled"}
          </span>
        </div>
      ),
    },
    {
      key: "lastActive",
      header: "Last active",
      className: "text-right tabular-nums w-24",
      cell: (row: AppUser) => formatRelative(row.lastActiveAt),
    },
    {
      key: "actions",
      header: "",
      className: "w-32",
      cell: (row: AppUser) => {
        if (!canManage) return null;
        const isPending = updateUser.isPending || toggleUserStatus.isPending;
        return (
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              disabled={isPending}
              onClick={() => {
                setEditUser(row);
                setEditRole(row.role);
              }}
            >
              Edit role
            </Button>
            <Button
              variant="outline"
              size="xs"
              disabled={isPending}
              onClick={() => setDeactivateUser(row)}
            >
              {row.status === "active" ? "Deactivate" : "Activate"}
            </Button>
          </div>
        );
      },
    },
  ];

  if (isError) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="User Management"
          description="Manage platform users, roles and access."
          badges={<DatabaseBadge />}
        />
        <ErrorState onRetry={() => usersQuery.refetch()} />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="User Management"
        description="Manage platform users, roles and access."
        badges={<DatabaseBadge />}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => usersQuery.refetch()}
              disabled={usersQuery.isFetching}
            >
              <RefreshCw
                className={cn("size-3.5", usersQuery.isFetching && "animate-spin")}
              />
              Refresh
            </Button>
            {canManage ? (
              <Button
                size="sm"
                onClick={() => setCreateDialogOpen(true)}
              >
                Add user
              </Button>
            ) : null}
            <ExportButton
              filename="churnguard-users"
              columns={[
                { header: "Name", key: "name" },
                { header: "Email", key: "email" },
                { header: "Role", key: "role" },
                { header: "Team", key: "team" },
                { header: "Status", key: "status" },
                { header: "MFA", key: "mfa" },
                { header: "Last active", key: "lastActive" },
              ]}
              rows={data.map((row) => ({
                name: row.name,
                email: row.email,
                role: ROLE_LABELS[row.role],
                team: row.team,
                status: row.status,
                mfa: row.mfaEnabled ? "Enabled" : "Disabled",
                lastActive: formatRelative(row.lastActiveAt),
              }))}
              permission="users.manage"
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
            id: "total-users",
            label: "Total users",
            value: data.length,
            format: "number",
            change: null,
            changeLabel: "",
            trend: "flat",
            positiveIsGood: true,
            hint: "All platform users",
          }}
          icon={User}
          tone="primary"
        />
        <KpiCard
          metric={{
            id: "active",
            label: "Active",
            value: activeCount,
            format: "number",
            change: null,
            changeLabel: "",
            trend: "flat",
            positiveIsGood: true,
            hint: "Active accounts",
          }}
          icon={CheckCircle2}
          tone="success"
        />
        <KpiCard
          metric={{
            id: "invited",
            label: "Invited",
            value: invitedCount,
            format: "number",
            change: null,
            changeLabel: "",
            trend: "flat",
            positiveIsGood: true,
            hint: "Pending invitations",
          }}
          icon={Mail}
          tone="warning"
        />
        <KpiCard
          metric={{
            id: "inactive",
            label: "Inactive",
            value: inactiveCount,
            format: "number",
            change: null,
            changeLabel: "",
            trend: "flat",
            positiveIsGood: true,
            hint: "Deactivated accounts",
          }}
          icon={UserX}
          tone="primary"
        />
        <KpiCard
          metric={{
            id: "mfa-enabled",
            label: "MFA enabled",
            value: mfaCount,
            format: "number",
            change: null,
            changeLabel: "",
            trend: "flat",
            positiveIsGood: true,
            hint: "Multi-factor authentication",
          }}
          icon={ShieldCheck}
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
                placeholder="Search users…"
              />
            </div>
            <div className="flex min-w-0 gap-2">
              <FilterSelect
                value={roleFilter}
                onChange={setRoleFilter}
                options={ROLE_OPTIONS}
                label="Role"
              />
              <FilterSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_OPTIONS}
                label="Status"
              />
            </div>
          </div>
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            isLoading={isLoading}
            error={isError ? new Error("Failed to load users") : undefined}
            onRetry={() => usersQuery.refetch()}
            pagination={{
              page,
              pageSize,
              total,
              totalPages,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
            emptyTitle="No users match your filters"
            emptyDescription="Try adjusting your search or filters."
          />
        </div>
      </div>

      <Dialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create user account</DialogTitle>
            <DialogDescription>
              The new account is saved to PostgreSQL. Its temporary password is shown once.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateUser} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-user-name">Name</Label>
              <Input
                id="new-user-name"
                required
                maxLength={160}
                value={newUser.name}
                onChange={(event) =>
                  setNewUser((current) => ({ ...current, name: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-user-email">Email</Label>
              <Input
                id="new-user-email"
                type="email"
                required
                maxLength={320}
                value={newUser.email}
                onChange={(event) =>
                  setNewUser((current) => ({ ...current, email: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-user-role">Role</Label>
              <Select
                value={newUser.role}
                onValueChange={(value) =>
                  setNewUser((current) => ({ ...current, role: value as UserRole }))
                }
              >
                <SelectTrigger id="new-user-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-user-team">Team</Label>
              <Input
                id="new-user-team"
                required
                maxLength={160}
                value={newUser.team}
                onChange={(event) =>
                  setNewUser((current) => ({ ...current, team: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-user-phone">Phone (optional)</Label>
              <Input
                id="new-user-phone"
                maxLength={80}
                value={newUser.phone}
                onChange={(event) =>
                  setNewUser((current) => ({ ...current, phone: event.target.value }))
                }
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createUser.isPending}>
                {createUser.isPending ? "Creating…" : "Create account"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(createdCredentials)}
        onOpenChange={(open) => {
          if (!open) setCreatedCredentials(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Account created</DialogTitle>
            <DialogDescription>
              Share this temporary password with {createdCredentials?.email}. It cannot be retrieved after closing this dialog.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border bg-muted/40 p-3 font-mono text-sm select-all">
            {createdCredentials?.password}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreatedCredentials(null)}>
              Close
            </Button>
            <Button onClick={() => void copyInitialPassword()}>
              Copy password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!editUser}
        onOpenChange={(open) => {
          if (!open) setEditUser(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change role</DialogTitle>
            <DialogDescription>
              Assign a new role to {editUser?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 p-4">
            <Label>Role</Label>
            <div className="w-full">
              <Select
                value={editRole}
                onValueChange={(value) => setEditRole(value as UserRole)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUser(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => editUser && handleRoleChange(editUser, editRole)}
              disabled={updateUser.isPending}
            >
              Save role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deactivateUser}
        onOpenChange={(open) => {
          if (!open) setDeactivateUser(null);
        }}
        title="Deactivate user"
        description={
          deactivateUser
            ? `Deactivate ${deactivateUser.name}? They will lose access to the platform.`
            : ""
        }
        confirmLabel="Deactivate"
        variant="destructive"
        onConfirm={() => {
          if (deactivateUser) {
            handleToggle(deactivateUser);
            setDeactivateUser(null);
          }
        }}
      />
    </>
  );
}
