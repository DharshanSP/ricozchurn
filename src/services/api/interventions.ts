import type {
  CreateInterventionInput,
  Intervention,
  InterventionDetail,
  InterventionEvent,
  InterventionOutcome,
  InterventionQuery,
  InterventionStatus,
} from "@/types/intervention";
import { CUSTOMERS } from "@/mock-data/customers";
import { demoDb, nextId } from "@/mock-data/store";
import { daysAgo } from "@/mock-data/seed";
import { matchesSearch, paginate, sortRows } from "@/lib/query";
import { ApiError, simulateLatency } from "./client";

export async function getInterventions(
  query: InterventionQuery = {}
): Promise<{
  data: Intervention[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}> {
  await simulateLatency();

  let rows = [...demoDb.interventions];

  if (query.status && query.status !== "all") {
    rows = rows.filter((row) => row.status === query.status);
  }
  if (query.priority && query.priority !== "all") {
    rows = rows.filter((row) => row.priority === query.priority);
  }
  if (query.type && query.type !== "all") {
    rows = rows.filter((row) => row.type === query.type);
  }
  if (query.owner && query.owner !== "all") {
    rows = rows.filter((row) => row.owner === query.owner);
  }

  rows = rows.filter((row) =>
    matchesSearch(query.search, [
      row.id,
      row.customerName,
      row.owner,
      row.type,
      row.description,
    ])
  );

  rows = sortRows(rows, query.sortKey, query.sortDirection ?? "desc");

  return paginate(rows, query.page, query.pageSize);
}

export async function getIntervention(
  id: string
): Promise<InterventionDetail> {
  await simulateLatency();
  const intervention = demoDb.interventions.find((item) => item.id === id);
  if (!intervention) {
    throw new ApiError(`Intervention ${id} was not found.`, 404);
  }
  const customer = CUSTOMERS.find((item) => item.id === intervention.customerId);
  return {
    ...intervention,
    riskLevel: customer?.riskLevel ?? "medium",
    churnProbability: customer?.churnProbability ?? 0,
    timeline: demoDb.timelines[id] ?? [],
  };
}

export async function createIntervention(
  input: CreateInterventionInput
): Promise<InterventionDetail> {
  await simulateLatency(420);
  const customer = CUSTOMERS.find((item) => item.id === input.customerId);
  if (!customer) {
    throw new ApiError("Select a valid customer before saving.", 422);
  }

  const now = daysAgo(0);
  const id = nextId("INT", "intervention");
  const intervention: Intervention = {
    id,
    customerId: customer.id,
    customerName: customer.name,
    customerSegment: customer.segment,
    type: input.type,
    priority: input.priority,
    owner: input.owner,
    dueDate: new Date(input.dueDate).toISOString(),
    status: "planned",
    description: input.description,
    notes: input.notes,
    createdAt: now,
    updatedAt: now,
    completedAt: null,
    outcome: null,
  };

  demoDb.interventions = [intervention, ...demoDb.interventions];
  demoDb.timelines[id] = [
    {
      id: `${id}-created`,
      type: "created",
      description: `Intervention created for ${customer.name}.`,
      actor: "Amara Okafor",
      at: now,
    },
  ];

  return {
    ...intervention,
    riskLevel: customer.riskLevel,
    churnProbability: customer.churnProbability,
    timeline: demoDb.timelines[id],
  };
}

function appendEvent(id: string, event: Omit<InterventionEvent, "id">) {
  const timeline = demoDb.timelines[id] ?? [];
  demoDb.timelines[id] = [
    {
      ...event,
      id: `${id}-evt-${timeline.length + 1}`,
    },
    ...timeline,
  ];
}

export async function updateInterventionStatus(
  id: string,
  status: InterventionStatus,
  outcome?: InterventionOutcome
): Promise<InterventionDetail> {
  await simulateLatency(320);
  const index = demoDb.interventions.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new ApiError(`Intervention ${id} was not found.`, 404);
  }
  const current = demoDb.interventions[index];
  const now = daysAgo(0);

  const updated: Intervention = {
    ...current,
    status,
    outcome: status === "completed" ? (outcome ?? current.outcome ?? "pending") : current.outcome,
    completedAt: status === "completed" ? now : current.completedAt,
    updatedAt: now,
  };

  demoDb.interventions = demoDb.interventions.map((item, i) =>
    i === index ? updated : item
  );

  appendEvent(id, {
    type: status === "completed" ? "completed" : "status-change",
    description:
      status === "completed"
        ? `Intervention completed with outcome: ${updated.outcome}.`
        : `Status changed from ${current.status} to ${status}.`,
    actor: "Amara Okafor",
    at: now,
  });

  const customer = CUSTOMERS.find((item) => item.id === updated.customerId);
  return {
    ...updated,
    riskLevel: customer?.riskLevel ?? "medium",
    churnProbability: customer?.churnProbability ?? 0,
    timeline: demoDb.timelines[id] ?? [],
  };
}

export async function addInterventionNote(
  id: string,
  note: string
): Promise<void> {
  await simulateLatency(200);
  const index = demoDb.interventions.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new ApiError(`Intervention ${id} was not found.`, 404);
  }
  demoDb.interventions = demoDb.interventions.map((item, i) =>
    i === index
      ? {
          ...item,
          notes: item.notes ? `${item.notes}\n${note}` : note,
          updatedAt: daysAgo(0),
        }
      : item
  );
  appendEvent(id, {
    type: "note",
    description: note,
    actor: "Amara Okafor",
    at: daysAgo(0),
  });
}
