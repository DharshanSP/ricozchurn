import type {
  Intervention,
  InterventionEvent,
  InterventionOutcome,
  InterventionPriority,
  InterventionStatus,
  InterventionType,
} from "@/types/intervention";
import type { Customer } from "@/types/customer";
import { CUSTOMERS } from "./customers";
import { createRng, daysAgo, daysFromNow, round } from "./seed";
import { CSM_OWNERS } from "@/constants/options";

const TYPE_DESCRIPTIONS: Record<InterventionType, string> = {
  "Customer follow-up":
    "Schedule a check-in to review account health, open risks and next steps.",
  "Renewal discussion":
    "Discuss renewal terms, confirm budget owners and agree a timeline.",
  "Technical assistance":
    "Resolve open technical issues and validate integration data flow.",
  "Discount / retention offer":
    "Prepare a retention offer within the approved discount policy.",
  "Customer training":
    "Run an enablement session for administrators and power users.",
  "Account review":
    "Complete a structured account review with key stakeholders.",
};

const TYPE_NOTES: Record<InterventionType, string> = {
  "Customer follow-up":
    "Account has shown declining usage. Confirm whether priorities changed.",
  "Renewal discussion":
    "Procurement contact confirmed. Legal review may add two weeks.",
  "Technical assistance":
    "Engineering ticket linked. Follow up after the next sync completes.",
  "Discount / retention offer":
    "Requires finance approval before the offer is shared with the customer.",
  "Customer training":
    "Two admin users are new. Share the enablement recording afterwards.",
  "Account review":
    "Include the latest usage trend and open support themes in the deck.",
};

const STATUS_PATTERN: InterventionStatus[] = [
  "planned",
  "in-progress",
  "completed",
  "planned",
  "in-progress",
  "completed",
  "planned",
  "cancelled",
  "completed",
  "in-progress",
];

const PRIORITY_PATTERN: InterventionPriority[] = [
  "critical",
  "high",
  "medium",
  "high",
  "medium",
  "low",
  "critical",
  "low",
  "medium",
  "high",
];

const OUTCOMES: InterventionOutcome[] = [
  "retained",
  "retained",
  "extended",
  "retained",
  "churned",
  "unknown",
];

function buildInterventions(): {
  interventions: Intervention[];
  timelines: Record<string, InterventionEvent[]>;
} {
  const next = createRng(778899);
  const candidates = CUSTOMERS.filter((customer) => customer.riskLevel !== "low");
  const interventions: Intervention[] = [];
  const timelines: Record<string, InterventionEvent[]> = {};

  for (let i = 0; i < 34; i += 1) {
    const customer: Customer =
      i % 5 === 4
        ? CUSTOMERS[(i * 7) % CUSTOMERS.length]
        : candidates[i % candidates.length];

    const type = (
      [
        "Customer follow-up",
        "Renewal discussion",
        "Technical assistance",
        "Discount / retention offer",
        "Customer training",
        "Account review",
      ] as InterventionType[]
    )[i % 6];
    const status = STATUS_PATTERN[i % STATUS_PATTERN.length];
    const priority = PRIORITY_PATTERN[i % PRIORITY_PATTERN.length];
    const owner = CSM_OWNERS[i % CSM_OWNERS.length];
    const createdAt = daysAgo(Math.round(14 + next() * 80), Math.round(next() * 12));
    const dueOffset = Math.round(-8 + next() * 40);
    const dueDate =
      status === "completed" || status === "cancelled"
        ? daysAgo(Math.round(2 + next() * 30))
        : daysFromNow(dueOffset);

    const outcome: InterventionOutcome | null =
      status === "completed" ? OUTCOMES[i % OUTCOMES.length] : null;

    const intervention: Intervention = {
      id: `INT-${1001 + i}`,
      customerId: customer.id,
      customerName: customer.name,
      customerSegment: customer.segment,
      type,
      priority,
      owner,
      dueDate,
      status,
      description: TYPE_DESCRIPTIONS[type],
      notes: TYPE_NOTES[type],
      createdAt,
      updatedAt: daysAgo(Math.round(next() * 6), 2),
      completedAt:
        status === "completed" ? daysAgo(Math.round(1 + next() * 25)) : null,
      outcome,
    };

    const events: InterventionEvent[] = [
      {
        id: `${intervention.id}-e1`,
        type: "created",
        description: `Intervention created for ${customer.name} (churn probability ${round(customer.churnProbability * 100, 0)}%).`,
        actor: owner,
        at: createdAt,
      },
      {
        id: `${intervention.id}-e2`,
        type: "assigned",
        description: `Assigned to ${owner}.`,
        actor: "Amara Okafor",
        at: daysAgo(Math.round(next() * 10), 4),
      },
    ];

    if (status === "in-progress" || status === "completed") {
      events.push({
        id: `${intervention.id}-e3`,
        type: "status-change",
        description: "Status changed from Planned to In progress.",
        actor: owner,
        at: daysAgo(Math.round(3 + next() * 12), 6),
      });
      events.push({
        id: `${intervention.id}-e4`,
        type: "note",
        description:
          "Customer responded and agreed to a follow-up session with their team.",
        actor: owner,
        at: daysAgo(Math.round(2 + next() * 8), 3),
      });
    }

    if (status === "completed") {
      events.push({
        id: `${intervention.id}-e5`,
        type: "completed",
        description: "Intervention completed and outcome recorded.",
        actor: owner,
        at: intervention.completedAt ?? daysAgo(3),
      });
    }

    if (status === "cancelled") {
      events.push({
        id: `${intervention.id}-e5`,
        type: "status-change",
        description:
          "Intervention cancelled — customer confirmed renewal before outreach.",
        actor: owner,
        at: daysAgo(Math.round(2 + next() * 10)),
      });
    }

    events.sort((a, b) => (a.at < b.at ? 1 : -1));

    interventions.push(intervention);
    timelines[intervention.id] = events;
  }

  return { interventions, timelines };
}

const built = buildInterventions();

export const INITIAL_INTERVENTIONS = built.interventions;
export const INITIAL_INTERVENTION_TIMELINES = built.timelines;

export function getInterventionTimeline(id: string): InterventionEvent[] {
  return INITIAL_INTERVENTION_TIMELINES[id] ?? [];
}
