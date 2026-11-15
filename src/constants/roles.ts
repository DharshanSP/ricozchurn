import type { Permission, UserRole } from "@/types/user";

export const ROLE_LABELS: Record<UserRole, string> = {
  "super-admin": "Super Admin",
  admin: "Admin",
  analyst: "Analyst",
  csm: "Customer Success Manager",
  viewer: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  "super-admin": "Full platform administration, security and configuration access.",
  admin: "Operational management of customers, interventions and data.",
  analyst: "Dataset, analytics and model monitoring access.",
  csm: "Customer review and intervention management.",
  viewer: "Read-only access to permitted reports and dashboards.",
};

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  "super-admin": [
    "customers.view",
    "customers.export",
    "predictions.view",
    "interventions.view",
    "interventions.manage",
    "data.view",
    "data.manage",
    "models.view",
    "models.manage",
    "analytics.view",
    "analytics.export",
    "alerts.manage",
    "users.manage",
    "audit.view",
    "settings.manage",
  ],
  admin: [
    "customers.view",
    "customers.export",
    "predictions.view",
    "interventions.view",
    "interventions.manage",
    "data.view",
    "data.manage",
    "models.view",
    "models.manage",
    "analytics.view",
    "analytics.export",
    "alerts.manage",
    "users.manage",
    "audit.view",
    "settings.manage",
  ],
  analyst: [
    "customers.view",
    "predictions.view",
    "data.view",
    "data.manage",
    "models.view",
    "models.manage",
    "analytics.view",
    "analytics.export",
    "audit.view",
  ],
  csm: [
    "customers.view",
    "predictions.view",
    "interventions.view",
    "interventions.manage",
    "alerts.manage",
    "analytics.view",
  ],
  viewer: [
    "customers.view",
    "predictions.view",
    "interventions.view",
    "analytics.view",
  ],
};

export const PERMISSION_LABELS: Record<Permission, string> = {
  "customers.view": "View customers",
  "customers.export": "Export customer data",
  "predictions.view": "View churn predictions",
  "interventions.view": "View interventions",
  "interventions.manage": "Create and update interventions",
  "data.view": "View datasets and imports",
  "data.manage": "Upload and manage datasets",
  "models.view": "View model monitoring",
  "models.manage": "Activate model versions",
  "analytics.view": "View analytics and reports",
  "analytics.export": "Export reports",
  "alerts.manage": "Acknowledge and resolve alerts",
  "users.manage": "Manage users and roles",
  "audit.view": "View audit logs",
  "settings.manage": "Manage organisation settings",
};

export function roleHasPermission(
  role: UserRole,
  permission: Permission
): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
