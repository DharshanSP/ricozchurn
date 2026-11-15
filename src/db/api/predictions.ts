import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  lte,
  or,
  type SQL,
} from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import {
  customers,
  explanationFactors,
  predictionReviews,
  predictions,
} from "@/db/schema";
import type { PredictionDetail } from "@/types/prediction";
import { DataApiError, asRecord, dateToIso } from "./shared";
import { mapPrediction } from "./serializers";

const querySchema = z.object({
  search: z.string().max(200).optional(),
  riskLevel: z.enum(["high", "medium", "low", "all"]).optional(),
  segment: z.string().max(80).optional(),
  modelVersion: z.string().max(80).optional(),
  reviewStatus: z.enum(["pending", "reviewed", "flagged", "all"]).optional(),
  probabilityMin: z.number().min(0).max(100).optional(),
  probabilityMax: z.number().min(0).max(100).optional(),
  page: z.number().int().positive().optional(),
  pageSize: z.number().int().positive().max(100).optional(),
  sortKey: z.enum(["customerName", "probability", "predictedAt", "riskLevel", "reviewStatus"]).optional(),
  sortDirection: z.enum(["asc", "desc"]).optional(),
});

const sortColumns = {
  customerName: predictions.customerName,
  probability: predictions.probability,
  predictedAt: predictions.predictedAt,
  riskLevel: predictions.riskLevel,
  reviewStatus: predictions.reviewStatus,
};

export async function listPredictions(input: unknown) {
  const query = querySchema.parse(input ?? {});
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 10;
  const conditions: SQL[] = [];

  if (query.search) {
    const search = `%${query.search.trim()}%`;
    const matches = or(
      ilike(predictions.id, search),
      ilike(predictions.customerName, search),
      ilike(predictions.customerId, search)
    );
    if (matches) conditions.push(matches);
  }
  if (query.riskLevel && query.riskLevel !== "all") {
    conditions.push(eq(predictions.riskLevel, query.riskLevel));
  }
  if (query.segment && query.segment !== "all") {
    conditions.push(eq(predictions.segment, query.segment));
  }
  if (query.modelVersion && query.modelVersion !== "all") {
    conditions.push(eq(predictions.modelVersion, query.modelVersion));
  }
  if (query.reviewStatus && query.reviewStatus !== "all") {
    conditions.push(eq(predictions.reviewStatus, query.reviewStatus));
  }
  if (query.probabilityMin !== undefined) {
    conditions.push(gte(predictions.probability, String(query.probabilityMin / 100)));
  }
  if (query.probabilityMax !== undefined) {
    conditions.push(lte(predictions.probability, String(query.probabilityMax / 100)));
  }

  const where = conditions.length ? and(...conditions) : undefined;
  const database = getDb();
  const [counts, rows] = await Promise.all([
    database.select({ total: count() }).from(predictions).where(where),
    database
      .select()
      .from(predictions)
      .where(where)
      .orderBy(
        query.sortDirection === "desc"
          ? desc(sortColumns[query.sortKey ?? "predictedAt"])
          : asc(sortColumns[query.sortKey ?? "predictedAt"])
      )
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);
  const total = Number(counts[0]?.total ?? 0);
  return {
    data: rows.map(mapPrediction),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getPredictionDetail(input: unknown): Promise<PredictionDetail> {
  const id = z.object({ id: z.string().min(1).max(200) }).parse(asRecord(input)).id;
  const database = getDb();
  const [prediction] = await database
    .select()
    .from(predictions)
    .where(eq(predictions.id, id))
    .limit(1);
  if (!prediction) throw new DataApiError(`Prediction ${id} was not found.`, 404);
  return mapDetail(prediction);
}

export async function getAllPredictionDetails(): Promise<PredictionDetail[]> {
  const rows = await getDb().select().from(predictions).orderBy(desc(predictions.predictedAt));
  return Promise.all(rows.map(mapDetail));
}

export async function reviewPrediction(
  input: unknown,
  actor: { name: string }
): Promise<ReturnType<typeof mapPrediction>> {
  const values = z.object({
    id: z.string().min(1).max(200),
    status: z.enum(["reviewed", "flagged"]),
    note: z.string().trim().max(2000).optional(),
  }).parse(asRecord(input));
  const database = getDb();

  return database.transaction(async (transaction) => {
    const [updated] = await transaction
      .update(predictions)
      .set({ reviewStatus: values.status, reviewer: actor.name })
      .where(eq(predictions.id, values.id))
      .returning();
    if (!updated) throw new DataApiError(`Prediction ${values.id} was not found.`, 404);
    await transaction.insert(predictionReviews).values({
      predictionId: values.id,
      status: values.status,
      reviewer: actor.name,
      note: values.note ?? "",
    });
    return mapPrediction(updated);
  });
}

async function mapDetail(
  row: typeof predictions.$inferSelect
): Promise<PredictionDetail> {
  const database = getDb();
  const [[customer], factors, reviews, previous] = await Promise.all([
    database
      .select({ email: customers.email })
      .from(customers)
      .where(eq(customers.id, row.customerId))
      .limit(1),
    database
      .select()
      .from(explanationFactors)
      .where(eq(explanationFactors.predictionId, row.id)),
    database
      .select()
      .from(predictionReviews)
      .where(eq(predictionReviews.predictionId, row.id))
      .orderBy(desc(predictionReviews.at)),
    database
      .select()
      .from(predictions)
      .where(and(eq(predictions.customerId, row.customerId)))
      .orderBy(desc(predictions.predictedAt)),
  ]);
  if (!customer) {
    throw new DataApiError(`Customer for prediction ${row.id} was not found.`, 500);
  }

  return {
    ...mapPrediction(row),
    customerEmail: customer.email,
    factors: factors.map((factor) => ({
      id: factor.id,
      label: factor.label,
      direction: factor.direction,
      impact: Number(factor.impact),
      description: factor.description,
    })),
    explanationsAvailable: factors.length > 0,
    previous: previous
      .filter((item) => item.id !== row.id)
      .slice(0, 5)
      .map(mapPrediction),
    reviewHistory: reviews.map((review) => ({
      id: review.id,
      status: review.status,
      reviewer: review.reviewer,
      note: review.note,
      at: dateToIso(review.at),
    })),
  };
}
