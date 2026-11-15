import "server-only";

import { and, asc, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import {
  customerActivitySummary,
  customerHealth,
  customers,
  explanationFactors,
  interventions,
  predictionReviews,
  predictions,
  usagePoints,
} from "@/db/schema";
import type { Customer, CustomerDetail } from "@/types/customer";
import type { Intervention } from "@/types/intervention";
import type { PredictionDetail } from "@/types/prediction";
import { DataApiError, asRecord, dateToIso } from "./shared";
import {
  mapCustomer,
  mapCustomerActivity,
  mapCustomerHealth,
  mapIntervention,
  mapPrediction,
  mapUsagePoint,
} from "./serializers";

const querySchema = z.object({
  search: z.string().max(200).optional(),
  riskLevel: z.enum(["high", "medium", "low", "all"]).optional(),
  segment: z.string().max(80).optional(),
  accountStatus: z.enum(["Active", "Trial", "Past Due", "Churned", "all"]).optional(),
  page: z.number().int().positive().optional(),
  pageSize: z.number().int().positive().max(100).optional(),
  sortKey: z.enum([
    "name",
    "email",
    "segment",
    "plan",
    "mrr",
    "churnProbability",
    "accountStatus",
    "riskLevel",
    "createdAt",
  ]).optional(),
  sortDirection: z.enum(["asc", "desc"]).optional(),
});

const sortColumns = {
  name: customers.name,
  email: customers.email,
  segment: customers.segment,
  plan: customers.plan,
  mrr: customers.mrr,
  churnProbability: customers.churnProbability,
  accountStatus: customers.accountStatus,
  riskLevel: customers.riskLevel,
  createdAt: customers.createdAt,
};

export async function listCustomers(input: unknown) {
  const query = querySchema.parse(input ?? {});
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 10;
  const conditions: SQL[] = [];

  if (query.search) {
    const search = `%${query.search.trim()}%`;
    const matches = or(
      ilike(customers.id, search),
      ilike(customers.name, search),
      ilike(customers.contactName, search),
      ilike(customers.email, search),
      ilike(customers.assignedCsm, search)
    );
    if (matches) conditions.push(matches);
  }
  if (query.riskLevel && query.riskLevel !== "all") {
    conditions.push(eq(customers.riskLevel, query.riskLevel));
  }
  if (query.segment && query.segment !== "all") {
    conditions.push(eq(customers.segment, query.segment));
  }
  if (query.accountStatus && query.accountStatus !== "all") {
    const status = query.accountStatus.replace(" ", "_") as
      | "Active"
      | "Trial"
      | "Past_Due"
      | "Churned";
    conditions.push(eq(customers.accountStatus, status));
  }

  const where = conditions.length ? and(...conditions) : undefined;
  const database = getDb();
  const [countRows, rows] = await Promise.all([
    database.select({ total: count() }).from(customers).where(where),
    database
      .select()
      .from(customers)
      .where(where)
      .orderBy(
        query.sortDirection === "desc"
          ? desc(sortColumns[query.sortKey ?? "name"])
          : asc(sortColumns[query.sortKey ?? "name"])
      )
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);
  const total = Number(countRows[0]?.total ?? 0);
  return {
    data: rows.map(mapCustomer),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getCustomerProfile(input: unknown) {
  const id = z.object({ id: z.string().min(1).max(200) }).parse(asRecord(input)).id;
  const database = getDb();
  const [row] = await database.select().from(customers).where(eq(customers.id, id)).limit(1);
  if (!row) throw new DataApiError(`Customer ${id} was not found.`, 404);

  const [[health], [activity], usageRows, predictionRows, interventionRows] =
    await Promise.all([
      database.select().from(customerHealth).where(eq(customerHealth.customerId, id)).limit(1),
      database.select().from(customerActivitySummary).where(eq(customerActivitySummary.customerId, id)).limit(1),
      database.select().from(usagePoints).where(eq(usagePoints.customerId, id)).orderBy(asc(usagePoints.month)),
      database.select().from(predictions).where(eq(predictions.customerId, id)).orderBy(desc(predictions.predictedAt)),
      database.select().from(interventions).where(eq(interventions.customerId, id)).orderBy(desc(interventions.createdAt)),
    ]);

  if (!health || !activity) {
    throw new DataApiError(`Customer ${id} is missing health or activity data.`, 500);
  }
  const customer: CustomerDetail = {
    ...mapCustomer(row),
    health: mapCustomerHealth(health),
    activity: mapCustomerActivity(activity),
    usage: usageRows.map(mapUsagePoint),
  };

  const profilePredictions: PredictionDetail[] = await Promise.all(
    predictionRows.map(async (prediction) => {
      const details = await getPredictionParts(prediction.id);
      return {
        ...mapPrediction(prediction),
        customerEmail: row.email,
        factors: details.factors,
        explanationsAvailable: details.factors.length > 0,
        previous: predictionRows
          .filter((previous) => previous.customerId === prediction.customerId && previous.id !== prediction.id)
          .slice(0, 5)
          .map(mapPrediction),
        reviewHistory: details.reviewHistory,
      };
    })
  );
  const profileInterventions: Intervention[] = interventionRows.map(mapIntervention);
  return { customer, predictions: profilePredictions, interventions: profileInterventions };
}

export async function getCustomerOptions(): Promise<
  {
    id: string;
    name: string;
    email: string;
    plan: Customer["plan"];
    riskLevel: Customer["riskLevel"];
    segment: Customer["segment"];
  }[]
> {
  const rows = await getDb()
    .select({
      id: customers.id,
      name: customers.name,
      email: customers.email,
      plan: customers.plan,
      riskLevel: customers.riskLevel,
      segment: customers.segment,
    })
    .from(customers)
    .orderBy(asc(customers.name));
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    plan: row.plan as Customer["plan"],
    riskLevel: row.riskLevel ?? "low",
    segment: row.segment as Customer["segment"],
  }));
}

async function getPredictionParts(predictionId: string) {
  const database = getDb();
  const [factors, reviews] = await Promise.all([
    database
      .select()
      .from(explanationFactors)
      .where(eq(explanationFactors.predictionId, predictionId)),
    database
      .select()
      .from(predictionReviews)
      .where(eq(predictionReviews.predictionId, predictionId))
      .orderBy(desc(predictionReviews.at)),
  ]);
  return {
    factors: factors.map((factor) => ({
      id: factor.id,
      label: factor.label,
      direction: factor.direction,
      impact: Number(factor.impact),
      description: factor.description,
    })),
    reviewHistory: reviews.map((review) => ({
      id: review.id,
      status: review.status,
      reviewer: review.reviewer,
      note: review.note,
      at: dateToIso(review.at),
    })),
  };
}
