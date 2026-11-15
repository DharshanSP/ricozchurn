import { cookies } from "next/headers";
import { ZodError } from "zod";
import { getSessionUser } from "@/db/auth";
import { appendAuditRecord, DataApiError, runDatabaseAction } from "@/db/api";
import { roleHasPermission } from "@/constants/roles";
import type { Permission } from "@/types/user";
import type { AuditCategory } from "@/types/audit";

const SESSION_COOKIE = "churnguard_session";

const actionPermissions: Record<string, Permission> = {
  "customers.list": "customers.view",
  "customers.profile": "customers.view",
  "customers.options": "customers.view",
  "predictions.list": "predictions.view",
  "predictions.detail": "predictions.view",
  "predictions.all-details": "predictions.view",
  "predictions.review": "predictions.view",
  "interventions.list": "interventions.view",
  "interventions.get": "interventions.view",
  "interventions.create": "interventions.manage",
  "interventions.update-status": "interventions.manage",
  "interventions.add-note": "interventions.manage",
  "alerts.list": "alerts.manage",
  "alerts.counts": "alerts.manage",
  "alerts.update": "alerts.manage",
  "alerts.acknowledge-open": "alerts.manage",
  "users.list": "users.manage",
  "users.create": "users.manage",
  "users.update": "users.manage",
  "users.toggle-status": "users.manage",
  "audit.list": "audit.view",
  "datasets.list": "data.view",
  "datasets.imports": "data.view",
  "datasets.summary": "data.view",
  "datasets.validation": "data.view",
  "datasets.create-import": "data.manage",
  "settings.get": "settings.manage",
  "settings.update-risk": "settings.manage",
  "settings.update": "settings.manage",
  "dashboard.get": "analytics.view",
  "analytics.reports": "analytics.view",
  "analytics.report": "analytics.view",
  "models.overview": "models.view",
  "models.versions": "models.view",
  "models.monitoring": "models.view",
  "models.drift": "models.view",
  "models.summary": "models.view",
  "models.activate": "models.manage",
  "risk.analysis": "customers.view",
};

const auditActions: Record<string, { category: AuditCategory; target: string }> = {
  "interventions.create": { category: "intervention", target: "intervention" },
  "interventions.update-status": { category: "intervention", target: "intervention" },
  "interventions.add-note": { category: "intervention", target: "intervention" },
  "alerts.update": { category: "configuration", target: "alert" },
  "alerts.acknowledge-open": { category: "configuration", target: "open alerts" },
  "users.create": { category: "user-management", target: "user" },
  "users.update": { category: "user-management", target: "user" },
  "users.toggle-status": { category: "user-management", target: "user" },
  "datasets.create-import": { category: "data-import", target: "import" },
  "predictions.review": { category: "prediction", target: "prediction" },
  "settings.update-risk": { category: "configuration", target: "risk thresholds" },
  "settings.update": { category: "configuration", target: "application settings" },
  "models.activate": { category: "configuration", target: "model version" },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: "Cross-origin requests are not allowed." }, { status: 403 });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return Response.json({ error: "Sign in to continue." }, { status: 401 });

  let actor;
  try {
    actor = await getSessionUser(token);
  } catch (error) {
    console.error("Could not validate the database session.", error);
    return Response.json({ error: "Unable to validate your database session." }, { status: 503 });
  }
  if (!actor) return Response.json({ error: "Your session has expired. Sign in again." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!isRecord(body) || typeof body.action !== "string") {
    return Response.json({ error: "Request must include an API action." }, { status: 400 });
  }
  const permission = actionPermissions[body.action];
  if (!permission) {
    return Response.json({ error: `Unsupported API action: ${body.action}` }, { status: 404 });
  }
  if (!roleHasPermission(actor.role, permission)) {
    return Response.json({ error: "You do not have permission to perform this action." }, { status: 403 });
  }

  try {
    const data = await runDatabaseAction(body.action, body.input, actor);
    const audit = auditActions[body.action];
    if (audit) {
      const input = isRecord(body.input) ? body.input : {};
      const target =
        typeof input.id === "string"
          ? input.id
          : typeof input.version === "string"
            ? input.version
            : audit.target;
      await appendAuditRecord(actor, body.action, audit.category, target);
    }
    return Response.json({ data });
  } catch (error) {
    if (error instanceof DataApiError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof ZodError) {
      return Response.json(
        { error: error.issues[0]?.message ?? "Invalid request input." },
        { status: 400 }
      );
    }
    console.error(`Database API action "${body.action}" failed.`, error);
    return Response.json({ error: "The database operation failed." }, { status: 500 });
  }
}
