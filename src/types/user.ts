export type UserRole = "super-admin" | "admin" | "analyst" | "csm" | "viewer";

export type UserStatus = "active" | "inactive" | "invited";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  team: string;
  phone: string;
  mfaEnabled: boolean;
  lastActiveAt: string;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  team: string;
}

export type Permission =
  | "customers.view"
  | "customers.export"
  | "predictions.view"
  | "interventions.view"
  | "interventions.manage"
  | "data.view"
  | "data.manage"
  | "models.view"
  | "models.manage"
  | "analytics.view"
  | "analytics.export"
  | "alerts.manage"
  | "users.manage"
  | "audit.view"
  | "settings.manage";
