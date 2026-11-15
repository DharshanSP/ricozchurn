export type AuditCategory =
  | "authentication"
  | "user-management"
  | "data-import"
  | "prediction"
  | "intervention"
  | "export"
  | "configuration";

export type AuditResult = "success" | "failure";

export interface AuditLog {
  id: string;
  actor: string;
  actorEmail: string;
  action: string;
  target: string;
  category: AuditCategory;
  result: AuditResult;
  at: string;
  metadata: Record<string, string>;
}
