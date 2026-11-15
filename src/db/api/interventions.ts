import "server-only";

import { randomUUID } from "node:crypto";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  or,
  type SQL,
} from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import {
  customers,
  interventionEvents,
  interventions,
} from "@/db/schema";
import type {
  CreateInterventionInput,
  InterventionDetail,
} from "@/types/intervention";
import type { SessionUser } from "@/types/user";
import { DataApiError, asRecord } from "./shared";
import { mapIntervention, mapInterventionEvent } from "./serializers";

const typeToDb = {
  "Customer follow-up": "Customer_follow_up",
  "Renewal discussion": "Renewal_discussion",
  "Technical assistance": "Technical_assistance",
  "Discount / retention offer": "Discount_retention_offer",
  "Customer training": "Customer_training",
  "Account review": "Account_review",
} as const;

const statusToDb = {
  planned: "planned",
  "in-progress": "in_progress",
  completed: "completed",
  cancelled: "cancelled",
} as const;

const querySchema = z.object({
  search: z.string().max(200).optional(),
  status: z.enum(["planned", "in-progress", "completed", "cancelled", "all"]).optional(),
  priority: z.enum(["critical", "high", "medium", "low", "all"]).optional(),
  type: z.enum([
    "Customer follow-up",
    "Renewal discussion",
    "Technical assistance",
    "Discount / retention offer",
    "Customer training",
    "Account review",
    "all",
  ]).optional(),
  owner: z.string().max(200).optional(),
  page: z.number().int().positive().optional(),
  pageSize: z.number().int().positive().max(100).optional(),
  sortKey: z.enum(["customerName", "dueDate", "priority", "status", "createdAt"]).optional(),
  sortDirection: z.enum(["asc", "desc"]).optional(),
});

const sortColumns = {
  customerName: interventions.customerName,
  dueDate: interventions.dueDate,
  priority: interventions.priority,
  status: interventions.status,
  createdAt: interventions.createdAt,
};

export async function listInterventions(input: unknown) {
  const query = querySchema.parse(input ?? {});
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 10;
  const conditions: SQL[] = [];

  if (query.search) {
    const search = `%${query.search.trim()}%`;
    const matches = or(
      ilike(interventions.id, search),
      ilike(interventions.customerName, search),
      ilike(interventions.owner, search),
      ilike(interventions.description, search)
    );
    if (matches) conditions.push(matches);
  }
  if (query.status && query.status !== "all") {
    conditions.push(eq(interventions.status, statusToDb[query.status]));
  }
  if (query.priority && query.priority !== "all") {
    conditions.push(eq(interventions.priority, query.priority));
  }
  if (query.type && query.type !== "all") {
    conditions.push(eq(interventions.type, typeToDb[query.type]));
  }
  if (query.owner && query.owner !== "all") {
    conditions.push(eq(interventions.owner, query.owner));
  }

  const where = conditions.length ? and(...conditions) : undefined;
  const database = getDb();
  const [counts, rows] = await Promise.all([
    database.select({ total: count() }).from(interventions).where(where),
    database
      .select()
      .from(interventions)
      .where(where)
      .orderBy(
        query.sortDirection === "asc"
          ? asc(sortColumns[query.sortKey ?? "createdAt"])
          : desc(sortColumns[query.sortKey ?? "createdAt"])
      )
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);
  const total = Number(counts[0]?.total ?? 0);
  return {
    data: rows.map(mapIntervention),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getIntervention(input: unknown): Promise<InterventionDetail> {
  const id = z.object({ id: z.string().min(1).max(200) }).parse(asRecord(input)).id;
  return getInterventionDetail(id);
}

export async function createIntervention(
  input: unknown,
  actor: SessionUser
): Promise<InterventionDetail> {
  const values = z.object({
    customerId: z.string().min(1).max(200),
    type: z.enum([
      "Customer follow-up",
      "Renewal discussion",
      "Technical assistance",
      "Discount / retention offer",
      "Customer training",
      "Account review",
    ]),
    priority: z.enum(["critical", "high", "medium", "low"]),
    owner: z.string().trim().min(1).max(200),
    dueDate: z.string().datetime(),
    description: z.string().trim().min(1).max(5000),
    notes: z.string().max(5000),
  }).parse(asRecord(input)) as CreateInterventionInput;

  const database = getDb();
  const [customer] = await database
    .select()
    .from(customers)
    .where(eq(customers.id, values.customerId))
    .limit(1);
  if (!customer) throw new DataApiError("Select a valid customer before saving.", 422);

  const id = `INT-${randomUUID()}`;
  const now = new Date();
  await database.transaction(async (transaction) => {
    await transaction.insert(interventions).values({
      id,
      customerId: customer.id,
      customerName: customer.name,
      customerSegment: customer.segment,
      type: typeToDb[values.type],
      priority: values.priority,
      owner: values.owner,
      dueDate: new Date(values.dueDate),
      status: "planned",
      description: values.description,
      notes: values.notes,
      createdAt: now,
      updatedAt: now,
      outcome: "unknown",
    });
    await transaction.insert(interventionEvents).values({
      id: randomUUID(),
      interventionId: id,
      type: "created",
      description: `Intervention created for ${customer.name}.`,
      actor: actor.name,
      at: now,
    });
  });
  return getInterventionDetail(id);
}

export async function updateInterventionStatus(
  input: unknown,
  actor: SessionUser
): Promise<InterventionDetail> {
  const values = z.object({
    id: z.string().min(1).max(200),
    status: z.enum(["planned", "in-progress", "completed", "cancelled"]),
    outcome: z.enum(["retained", "churned", "extended", "pending", "unknown"]).optional(),
  }).parse(asRecord(input));
  const database = getDb();
  const [current] = await database
    .select()
    .from(interventions)
    .where(eq(interventions.id, values.id))
    .limit(1);
  if (!current) throw new DataApiError(`Intervention ${values.id} was not found.`, 404);

  const now = new Date();
  const nextStatus = statusToDb[values.status];
  const nextOutcome = values.status === "completed"
    ? values.outcome ?? current.outcome ?? "pending"
    : current.outcome;
  await database.transaction(async (transaction) => {
    await transaction
      .update(interventions)
      .set({
        status: nextStatus,
        outcome: nextOutcome,
        completedAt: values.status === "completed" ? now : null,
        updatedAt: now,
      })
      .where(eq(interventions.id, values.id));
    await transaction.insert(interventionEvents).values({
      id: randomUUID(),
      interventionId: values.id,
      type: values.status === "completed" ? "completed" : "status-change",
      description: values.status === "completed"
        ? `Intervention completed with outcome: ${nextOutcome}.`
        : `Status changed from ${current.status} to ${nextStatus}.`,
      actor: actor.name,
      at: now,
    });
  });
  return getInterventionDetail(values.id);
}

export async function addInterventionNote(
  input: unknown,
  actor: SessionUser
): Promise<void> {
  const values = z.object({
    id: z.string().min(1).max(200),
    note: z.string().trim().min(1).max(5000),
  }).parse(asRecord(input));
  const database = getDb();
  const [current] = await database
    .select()
    .from(interventions)
    .where(eq(interventions.id, values.id))
    .limit(1);
  if (!current) throw new DataApiError(`Intervention ${values.id} was not found.`, 404);

  const now = new Date();
  await database.transaction(async (transaction) => {
    await transaction
      .update(interventions)
      .set({
        notes: current.notes ? `${current.notes}\n${values.note}` : values.note,
        updatedAt: now,
      })
      .where(eq(interventions.id, values.id));
    await transaction.insert(interventionEvents).values({
      id: randomUUID(),
      interventionId: values.id,
      type: "note",
      description: values.note,
      actor: actor.name,
      at: now,
    });
  });
}

async function getInterventionDetail(id: string): Promise<InterventionDetail> {
  const database = getDb();
  const [row] = await database
    .select()
    .from(interventions)
    .where(eq(interventions.id, id))
    .limit(1);
  if (!row) throw new DataApiError(`Intervention ${id} was not found.`, 404);

  const [[customer], events] = await Promise.all([
    database
      .select({
        riskLevel: customers.riskLevel,
        churnProbability: customers.churnProbability,
      })
      .from(customers)
      .where(eq(customers.id, row.customerId))
      .limit(1),
    database
      .select()
      .from(interventionEvents)
      .where(eq(interventionEvents.interventionId, id))
      .orderBy(desc(interventionEvents.at)),
  ]);
  if (!customer) throw new DataApiError(`Customer for intervention ${id} was not found.`, 500);
  return {
    ...mapIntervention(row),
    riskLevel: customer.riskLevel ?? "low",
    churnProbability: Number(customer.churnProbability),
    timeline: events.map(mapInterventionEvent),
  };
}
