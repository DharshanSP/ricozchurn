import type { RiskLevel } from "@/types/common";
import type {
  ExplanationFactor,
  Prediction,
  PredictionDetail,
  PredictionReview,
  PredictionReviewStatus,
} from "@/types/prediction";
import { CUSTOMERS } from "./customers";
import { createRng, daysAgo, round } from "./seed";
import { CSM_OWNERS } from "@/constants/options";

const FACTOR_POOL: Omit<ExplanationFactor, "impact">[] = [
  {
    id: "logins",
    label: "Product logins declined",
    direction: "increases",
    description: "30-day login volume is below this account's 12-month baseline.",
  },
  {
    id: "seats",
    label: "Seat utilisation dropped",
    direction: "increases",
    description: "Active seat ratio fell compared with the previous quarter.",
  },
  {
    id: "tickets",
    label: "Support ticket volume increased",
    direction: "increases",
    description: "Open support interactions are elevated for this account tier.",
  },
  {
    id: "renewal",
    label: "Renewal window approaching",
    direction: "increases",
    description: "Contract renewal is due within the next 60 days.",
  },
  {
    id: "sponsor",
    label: "Executive sponsor inactive",
    direction: "increases",
    description: "The designated executive sponsor has not engaged recently.",
  },
  {
    id: "adoption",
    label: "Feature adoption below benchmark",
    direction: "increases",
    description: "Adoption of core features trails comparable accounts.",
  },
  {
    id: "payment",
    label: "Payment failure detected",
    direction: "increases",
    description: "A billing failure was recorded in the last 90 days.",
  },
  {
    id: "nps",
    label: "Detractor NPS response",
    direction: "increases",
    description: "The latest NPS response falls in the detractor range.",
  },
  {
    id: "training",
    label: "High training engagement",
    direction: "decreases",
    description: "Users completed recent onboarding and training sessions.",
  },
  {
    id: "tenure",
    label: "Long customer tenure",
    direction: "decreases",
    description: "Tenure above 24 months correlates with lower churn risk.",
  },
  {
    id: "upgrade",
    label: "Recent plan upgrade",
    direction: "decreases",
    description: "The account upgraded its plan in the last quarter.",
  },
  {
    id: "usage-growth",
    label: "Usage growth month over month",
    direction: "decreases",
    description: "Product usage increased compared with the previous month.",
  },
  {
    id: "integrations",
    label: "Active integrations configured",
    direction: "decreases",
    description: "Multiple integrations are connected, indicating deeper adoption.",
  },
];

function factorsFor(
  risk: RiskLevel,
  next: () => number
): ExplanationFactor[] {
  const positives = FACTOR_POOL.filter((f) => f.direction === "increases");
  const negatives = FACTOR_POOL.filter((f) => f.direction === "decreases");
  const count = risk === "high" ? 5 : 4;
  const positiveCount = risk === "high" ? 4 : risk === "medium" ? 2 : 1;
  const negativeCount = count - positiveCount;

  const chosen = [
    ...positives.slice(0, positiveCount).map((factor, i) => ({
      ...factor,
      impact: round(0.12 + next() * 0.28 + (positiveCount - i) * 0.02, 3),
    })),
    ...negatives.slice(0, negativeCount).map((factor, i) => ({
      ...factor,
      impact: -round(0.06 + next() * 0.2 + (negativeCount - i) * 0.01, 3),
    })),
  ];

  return chosen.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
}

function reviewStatusFor(index: number): PredictionReviewStatus {
  if (index % 5 === 0) return "flagged";
  if (index % 3 === 0) return "reviewed";
  return "pending";
}

function buildPrediction(
  customerIndex: number,
  monthOffset: number,
  suffix: string
): Prediction {
  const customer = CUSTOMERS[customerIndex];
  const next = createRng(9000 + customerIndex * 17 + monthOffset * 3);
  const drift = (next() - 0.5) * 0.16 * (monthOffset + 1);
  const probability = Math.max(
    0.03,
    Math.min(0.98, customer.churnProbability + drift)
  );
  const id =
    monthOffset === 0
      ? `PRD-${String(2001 + customerIndex)}`
      : `PRD-${String(2001 + customerIndex)}-${suffix}`;

  return {
    id,
    customerId: customer.id,
    customerName: customer.name,
    segment: customer.segment,
    probability: round(probability, 3),
    riskLevel:
      probability >= 0.7 ? "high" : probability >= 0.4 ? "medium" : "low",
    modelVersion:
      customerIndex % 9 === 0 && monthOffset === 0 ? "v2.3.1" : "v2.4.0",
    predictedAt:
      monthOffset === 0
        ? daysAgo(0, 2 + (customerIndex % 26))
        : daysAgo(28 * monthOffset, (customerIndex % 12) + 2),
    reviewStatus:
      monthOffset === 0 ? reviewStatusFor(customerIndex) : "reviewed",
    reviewer:
      monthOffset === 0 && reviewStatusFor(customerIndex) === "pending"
        ? null
        : CSM_OWNERS[(customerIndex + 1) % CSM_OWNERS.length],
    actualOutcome:
      monthOffset > 0
        ? customerIndex % 7 === 0
          ? "churned"
          : customerIndex % 5 === 0
            ? "retained"
            : "pending"
        : customer.accountStatus === "Churned"
          ? "churned"
          : "pending",
  };
}

export const PREDICTIONS: Prediction[] = CUSTOMERS.map((_, index) =>
  buildPrediction(index, 0, "current")
);

export const PREDICTION_DETAILS: PredictionDetail[] = PREDICTIONS.map(
  (prediction) => {
    const customerIndex = CUSTOMERS.findIndex(
      (customer) => customer.id === prediction.customerId
    );
    const customer = CUSTOMERS[customerIndex];
    const next = createRng(4200 + customerIndex * 31);

    const previous = [
      buildPrediction(customerIndex, 1, "p1"),
      buildPrediction(customerIndex, 2, "p2"),
      buildPrediction(customerIndex, 3, "p3"),
    ].map((item) => ({ ...item, reviewStatus: "reviewed" as const }));

    const historyCount = customerIndex % 3;
    const reviewHistory: PredictionReview[] = Array.from(
      { length: historyCount },
      (_, i) => ({
        id: `REV-${prediction.id}-${i + 1}`,
        status: i === 0 ? "reviewed" : prediction.reviewStatus,
        reviewer: CSM_OWNERS[(customerIndex + i) % CSM_OWNERS.length],
        note:
          i === 0
            ? "Reviewed alongside account plan. Intervention recommended."
            : "Probability validated against recent usage and support activity.",
        at: daysAgo(i + 1, 3 + i),
      })
    );

    const explanationsAvailable = prediction.modelVersion === "v2.4.0";

    return {
      ...prediction,
      customerEmail: customer.email,
      explanationsAvailable,
      factors: explanationsAvailable ? factorsFor(prediction.riskLevel, next) : [],
      previous,
      reviewHistory,
    };
  }
);

export function findPredictionDetail(id: string): PredictionDetail | undefined {
  return PREDICTION_DETAILS.find((prediction) => prediction.id === id);
}

export function predictionsForCustomer(customerId: string): PredictionDetail[] {
  return PREDICTION_DETAILS.filter(
    (prediction) => prediction.customerId === customerId
  );
}
