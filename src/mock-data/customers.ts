import type { RiskLevel } from "@/types/common";
import type {
  AccountStatus,
  Customer,
  CustomerActivitySummary,
  CustomerDetail,
  CustomerHealth,
  CustomerSegment,
  PlanTier,
  UsagePoint,
} from "@/types/customer";
import { createRng, daysAgo, monthsAgo, round, slugify, MONTH_LABELS } from "./seed";
import { CSM_OWNERS, INDUSTRIES } from "@/constants/options";

const COMPANY_NAMES = [
  "Northwind Analytics",
  "Acme Health",
  "Vertex Logistics",
  "Lumen Retail",
  "Brightpath Education",
  "Helios Fintech",
  "Cobalt Manufacturing",
  "Willow Media",
  "Meridian Bank",
  "Orbit SaaS",
  "Sable Studios",
  "Fable Foods",
  "Quantum Labs",
  "Kindred Care",
  "Trailhead Travel",
  "Summit Insurance",
  "Echo Energy",
  "Atlas Freight",
  "Nova Telecom",
  "Pinnacle Legal",
  "Beacon Bio",
  "Cirrus Cloud",
  "Driftwood Hotels",
  "Ember Security",
  "Falcon Aerospace",
  "Granite Construction",
  "Harbor Shipping",
  "Indigo Design",
  "Juniper Pharma",
  "Keystone Realty",
  "Lark Mobility",
  "Monarch Market",
  "Nimbus Networks",
  "Oakline Furniture",
  "Pinecrest Schools",
  "Quill Publishing",
  "Redwood Robotics",
  "Solstice Solar",
  "Tundra Outdoors",
  "Umbra Games",
  "Vantage Consulting",
  "Westgate Property",
  "Xenon Devices",
  "Yellowstone Tours",
  "Zephyr Payments",
  "Alder Software",
  "Birchwood Clinic",
  "Cedar Grove Bank",
];

const CONTACT_NAMES = [
  "Amelia Hart",
  "Marcus Chen",
  "Priya Desai",
  "Jonas Weber",
  "Elena Rossi",
  "David Osei",
  "Hannah Kim",
  "Tomás Silva",
  "Naomi Patel",
  "Lucas Meyer",
  "Grace Thompson",
  "Arjun Rao",
  "Sofia Lindqvist",
  "Michael Brown",
  "Yuki Tanaka",
  "Fatima Zahra",
  "Owen Clarke",
  "Isabella Costa",
  "Ethan Walker",
  "Aisha Bello",
  "Lars Andersen",
  "Mei Lin",
  "Carlos Medina",
  "Nina Kowalski",
  "Samuel Wright",
  "Leila Haddad",
  "Ben Carter",
  "Zoe Nguyen",
  "Ryan Gallagher",
  "Ingrid Larsen",
  "Kabir Shah",
  "Emma Wilson",
  "Victor Almeida",
  "Chloe Dubois",
  "Daniel Ofori",
  "Sara Ibrahim",
  "Peter Novak",
  "Alice Moreau",
  "Jamal Robinson",
  "Freya Jensen",
  "Ravi Menon",
  "Julia Schmidt",
  "Kenji Watanabe",
  "Maria Gonzalez",
  "Oliver Smith",
  "Nia Thompson",
  "Hugo Laurent",
  "Anika Sharma",
];

const COUNTRIES = [
  "United Kingdom",
  "United States",
  "Germany",
  "Netherlands",
  "India",
  "Canada",
  "Australia",
  "France",
  "Sweden",
  "United Arab Emirates",
  "Singapore",
  "Ireland",
];

const SEGMENT_PATTERN: CustomerSegment[] = [
  "Enterprise",
  "Mid-Market",
  "SMB",
  "SMB",
  "Mid-Market",
  "Startup",
  "Enterprise",
  "SMB",
  "Mid-Market",
  "SMB",
  "Startup",
  "Mid-Market",
];

const RISK_PATTERN: RiskLevel[] = [
  "high",
  "high",
  "medium",
  "medium",
  "low",
  "low",
  "low",
  "medium",
  "high",
  "medium",
  "low",
  "low",
  "medium",
  "high",
  "low",
  "medium",
];

const SEGMENT_BASE_LOGINS: Record<CustomerSegment, number> = {
  Enterprise: 2600,
  "Mid-Market": 900,
  SMB: 260,
  Startup: 80,
};

function planForSegment(segment: CustomerSegment, r: number): PlanTier {
  const map: Record<CustomerSegment, PlanTier> = {
    Enterprise: "Enterprise",
    "Mid-Market": "Business",
    SMB: "Pro",
    Startup: "Basic",
  };
  if (r > 0.9) {
    if (segment === "Startup") return "Pro";
    if (segment === "SMB") return "Business";
    if (segment === "Mid-Market") return "Enterprise";
  }
  return map[segment];
}

function mrrForSegment(segment: CustomerSegment, r: number): number {
  switch (segment) {
    case "Enterprise":
      return Math.round((9000 + r * 9000) / 10) * 10;
    case "Mid-Market":
      return Math.round((3500 + r * 3500) / 10) * 10;
    case "SMB":
      return Math.round((900 + r * 1400) / 10) * 10;
    default:
      return Math.round((250 + r * 500) / 10) * 10;
  }
}

function seatsForSegment(segment: CustomerSegment, r: number): number {
  switch (segment) {
    case "Enterprise":
      return Math.round(150 + r * 650);
    case "Mid-Market":
      return Math.round(40 + r * 110);
    case "SMB":
      return Math.round(8 + r * 32);
    default:
      return Math.round(3 + r * 7);
  }
}

function riskBucket(index: number): RiskLevel {
  return RISK_PATTERN[index % RISK_PATTERN.length];
}

function buildUsage(
  segment: CustomerSegment,
  risk: RiskLevel,
  next: () => number
): UsagePoint[] {
  const base = SEGMENT_BASE_LOGINS[segment];
  const decline = risk === "high" ? 0.11 : risk === "medium" ? 0.05 : -0.012;
  const months = MONTH_LABELS.slice(-8);
  return months.map((month, i) => {
    const factor = 1 - decline * i + (next() - 0.5) * 0.08;
    const logins = Math.max(6, Math.round(base * factor));
    return {
      month,
      logins,
      activeUsers: Math.max(2, Math.round(logins * (0.22 + next() * 0.16))),
      featureAdoption: Math.min(
        100,
        Math.max(8, Math.round((risk === "high" ? 34 : risk === "medium" ? 56 : 74) + factor * 8))
      ),
      supportTickets: Math.max(0, Math.round(next() * 6 + (risk === "high" ? 3 : 0))),
      nps: Math.round(
        (risk === "high" ? -10 : risk === "medium" ? 18 : 42) + next() * 30
      ),
    };
  });
}

function buildActivity(
  usage: UsagePoint[],
  risk: RiskLevel,
  next: () => number
): CustomerActivitySummary {
  const latest = usage[usage.length - 1];
  return {
    loginsLast30d: latest.logins,
    loginFrequencyPerWeek: round(latest.logins / 4.3, 1),
    featuresAdopted: Math.min(12, Math.max(2, Math.round(latest.featureAdoption / 9))),
    totalFeatures: 12,
    supportTicketsLast90d: usage
      .slice(-3)
      .reduce((sum, point) => sum + point.supportTickets, 0),
    avgResolutionHours: round(4 + next() * 36, 1),
    nps: risk === "high" ? Math.round(-30 + next() * 45) : Math.round(15 + next() * 50),
  };
}

function buildDetails(): CustomerDetail[] {
  const next = createRng(20261114);

  return COMPANY_NAMES.map((company, index) => {
    const segment = SEGMENT_PATTERN[index % SEGMENT_PATTERN.length];
    const risk = riskBucket(index);
    const probability =
      risk === "high"
        ? 0.7 + next() * 0.27
        : risk === "medium"
          ? 0.4 + next() * 0.28
          : 0.05 + next() * 0.33;

    const tenureMonths = Math.round(2 + next() * 70);
    const seats = seatsForSegment(segment, next());
    const utilization = risk === "high" ? 0.35 + next() * 0.3 : 0.55 + next() * 0.4;

    const statusRoll = next();
    let accountStatus: AccountStatus = "Active";
    if (index % 16 === 11) accountStatus = "Churned";
    else if (probability > 0.78 && statusRoll > 0.55) accountStatus = "Past Due";
    else if (tenureMonths < 5 && statusRoll > 0.6) accountStatus = "Trial";

    const contact = CONTACT_NAMES[index];
    const [firstName, lastName] = contact.toLowerCase().split(" ");
    const lastActivityDays =
      risk === "high"
        ? Math.round(9 + next() * 30)
        : risk === "medium"
          ? Math.round(3 + next() * 12)
          : Math.round(next() * 4);

    const usage = buildUsage(segment, risk, next);
    const activity = buildActivity(usage, risk, next);

    const trendRoll = next();
    const delta = 0.04 + next() * 0.14;
    const previousProbability = Math.max(
      0.03,
      Math.min(0.98, probability - delta * (trendRoll > 0.55 ? 1 : -1))
    );

    const health: CustomerHealth = {
      score: Math.round((1 - probability) * 100),
      riskLevel: risk,
      churnProbability: round(probability, 3),
      previousProbability: round(previousProbability, 3),
      predictedAt: daysAgo(0, Math.round(1 + next() * 30)),
      modelVersion: index % 9 === 0 ? "v2.3.1" : "v2.4.0",
      trend:
        probability > previousProbability
          ? "up"
          : probability < previousProbability
            ? "down"
            : "flat",
    };

    return {
      id: `CUS-${String(1001 + index)}`,
      name: company,
      contactName: contact,
      email: `${firstName}.${lastName}@${slugify(company)}.com`,
      industry: INDUSTRIES[index % INDUSTRIES.length],
      segment,
      plan: planForSegment(segment, next()),
      mrr: mrrForSegment(segment, next()),
      tenureMonths,
      accountStatus,
      riskLevel: risk,
      churnProbability: round(probability, 3),
      assignedCsm: CSM_OWNERS[index % CSM_OWNERS.length],
      lastActivityAt: daysAgo(lastActivityDays, Math.round(next() * 20)),
      createdAt: monthsAgo(tenureMonths, 1 + (index % 27)),
      country: COUNTRIES[index % COUNTRIES.length],
      seats,
      activeSeats: Math.max(1, Math.round(seats * utilization)),
      health,
      activity,
      usage,
    };
  });
}

export const CUSTOMER_DETAILS: CustomerDetail[] = buildDetails();

export const CUSTOMERS: Customer[] = CUSTOMER_DETAILS.map((detail) => ({
  id: detail.id,
  name: detail.name,
  contactName: detail.contactName,
  email: detail.email,
  industry: detail.industry,
  segment: detail.segment,
  plan: detail.plan,
  mrr: detail.mrr,
  tenureMonths: detail.tenureMonths,
  accountStatus: detail.accountStatus,
  riskLevel: detail.riskLevel,
  churnProbability: detail.churnProbability,
  assignedCsm: detail.assignedCsm,
  lastActivityAt: detail.lastActivityAt,
  createdAt: detail.createdAt,
  country: detail.country,
  seats: detail.seats,
  activeSeats: detail.activeSeats,
}));

export function findCustomerDetail(id: string): CustomerDetail | undefined {
  return CUSTOMER_DETAILS.find((customer) => customer.id === id);
}
