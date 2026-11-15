import type { AuditCategory, AuditLog, AuditResult } from "@/types/audit";
import { createRng, daysAgo } from "./seed";

interface Actor {
  name: string;
  email: string;
}

const ACTORS: Actor[] = [
  { name: "Amara Okafor", email: "amara.okafor@churnguard.example" },
  { name: "Liam Carter", email: "liam.carter@churnguard.example" },
  { name: "Priya Nair", email: "priya.nair@churnguard.example" },
  { name: "Daniel Kim", email: "daniel.kim@churnguard.example" },
  { name: "Sofia Alvarez", email: "sofia.alvarez@churnguard.example" },
  { name: "Marcus Chen", email: "marcus.chen@churnguard.example" },
  { name: "Jamal Robinson", email: "jamal.robinson@churnguard.example" },
];

const EVENTS: {
  action: string;
  target: string;
  category: AuditCategory;
  result: AuditResult;
  metadata: Record<string, string>;
}[] = [
  {
    action: "User signed in",
    target: "Admin console",
    category: "authentication",
    result: "success",
    metadata: { method: "SSO", ip: "82.14.20.51" },
  },
  {
    action: "Failed sign-in attempt",
    target: "Admin console",
    category: "authentication",
    result: "failure",
    metadata: { method: "Password", reason: "Invalid credentials", ip: "45.12.88.10" },
  },
  {
    action: "Created user",
    target: "Anika Sharma",
    category: "user-management",
    result: "success",
    metadata: { role: "viewer", team: "Revenue Operations" },
  },
  {
    action: "Updated role",
    target: "Grace Thompson",
    category: "user-management",
    result: "success",
    metadata: { from: "analyst", to: "viewer" },
  },
  {
    action: "Deactivated user",
    target: "Lars Andersen",
    category: "user-management",
    result: "success",
    metadata: { reason: "Offboarded" },
  },
  {
    action: "Imported dataset",
    target: "Product usage events",
    category: "data-import",
    result: "success",
    metadata: { importId: "IMP-2013", records: "96008", rejected: "412" },
  },
  {
    action: "Dataset import failed",
    target: "Customer accounts",
    category: "data-import",
    result: "failure",
    metadata: { importId: "IMP-2009", reason: "Schema validation failed" },
  },
  {
    action: "Generated predictions",
    target: "Model v2.4.0",
    category: "prediction",
    result: "success",
    metadata: { accounts: "48", durationSeconds: "46" },
  },
  {
    action: "Reviewed prediction",
    target: "PRD-2007",
    category: "prediction",
    result: "success",
    metadata: { decision: "confirmed", previousRole: "pending" },
  },
  {
    action: "Flagged prediction",
    target: "PRD-2011",
    category: "prediction",
    result: "success",
    metadata: { reason: "Requires CSM validation" },
  },
  {
    action: "Created intervention",
    target: "INT-1022",
    category: "intervention",
    result: "success",
    metadata: { type: "Renewal discussion", owner: "Liam Carter" },
  },
  {
    action: "Updated intervention status",
    target: "INT-1018",
    category: "intervention",
    result: "success",
    metadata: { from: "planned", to: "in-progress" },
  },
  {
    action: "Completed intervention",
    target: "INT-1009",
    category: "intervention",
    result: "success",
    metadata: { outcome: "retained" },
  },
  {
    action: "Exported report",
    target: "High-risk customers",
    category: "export",
    result: "success",
    metadata: { format: "csv", rows: "12" },
  },
  {
    action: "Exported report",
    target: "Intervention effectiveness",
    category: "export",
    result: "failure",
    metadata: { format: "pdf", reason: "Export permission missing" },
  },
  {
    action: "Updated risk thresholds",
    target: "Organisation settings",
    category: "configuration",
    result: "success",
    metadata: { high: "0.70", medium: "0.40" },
  },
  {
    action: "Updated notification settings",
    target: "Alert routing",
    category: "configuration",
    result: "success",
    metadata: { channel: "email", severity: "critical" },
  },
  {
    action: "Acknowledged alert",
    target: "ALT-3003",
    category: "configuration",
    result: "success",
    metadata: { assignee: "Liam Carter" },
  },
  {
    action: "Resolved alert",
    target: "ALT-3008",
    category: "configuration",
    result: "success",
    metadata: { resolution: "Intervention created" },
  },
  {
    action: "User signed out",
    target: "Admin console",
    category: "authentication",
    result: "success",
    metadata: { method: "Manual" },
  },
];

function buildAuditLogs(): AuditLog[] {
  const next = createRng(5150);
  return Array.from({ length: 64 }, (_, index) => {
    const actor = ACTORS[index % ACTORS.length];
    const event = EVENTS[index % EVENTS.length];
    return {
      id: `AUD-${8001 + index}`,
      actor: actor.name,
      actorEmail: actor.email,
      action: event.action,
      target: event.target,
      category: event.category,
      result: event.result,
      at: daysAgo(Math.floor(index / 3), Math.round(next() * 23)),
      metadata: event.metadata,
    };
  }).sort((a, b) => (a.at < b.at ? 1 : -1));
}

export const AUDIT_LOGS: AuditLog[] = buildAuditLogs();
