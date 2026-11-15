import type {
  Customer,
  CustomerDetail,
  CustomerQuery,
} from "@/types/customer";
import type { Intervention } from "@/types/intervention";
import type { PredictionDetail } from "@/types/prediction";
import { CUSTOMER_DETAILS, findCustomerDetail } from "@/mock-data/customers";
import { predictionsForCustomer } from "@/mock-data/predictions";
import { demoDb } from "@/mock-data/store";
import { matchesSearch, paginate, sortRows } from "@/lib/query";
import { ApiError, simulateLatency } from "./client";

export interface CustomerProfilePayload {
  customer: CustomerDetail;
  predictions: PredictionDetail[];
  interventions: Intervention[];
}

export async function getCustomers(
  query: CustomerQuery = {}
): Promise<{
  data: Customer[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}> {
  await simulateLatency();

  let rows = [...CUSTOMER_DETAILS] as Customer[];

  if (query.riskLevel && query.riskLevel !== "all") {
    rows = rows.filter((row) => row.riskLevel === query.riskLevel);
  }
  if (query.segment && query.segment !== "all") {
    rows = rows.filter((row) => row.segment === query.segment);
  }
  if (query.accountStatus && query.accountStatus !== "all") {
    rows = rows.filter((row) => row.accountStatus === query.accountStatus);
  }

  rows = rows.filter((row) =>
    matchesSearch(query.search, [row.id, row.name, row.contactName, row.email, row.assignedCsm])
  );

  rows = sortRows(rows, query.sortKey, query.sortDirection ?? "asc");

  return paginate(rows, query.page, query.pageSize);
}

export async function getCustomerProfile(
  id: string
): Promise<CustomerProfilePayload> {
  await simulateLatency();

  const customer = findCustomerDetail(id);
  if (!customer) {
    throw new ApiError(`Customer ${id} was not found.`, 404);
  }

  return {
    customer,
    predictions: predictionsForCustomer(id),
    interventions: demoDb.interventions.filter(
      (item) => item.customerId === id
    ),
  };
}

export async function getCustomerOptions(): Promise<
  { id: string; name: string; riskLevel: Customer["riskLevel"]; segment: Customer["segment"] }[]
> {
  await simulateLatency(120);
  return CUSTOMER_DETAILS.map((customer) => ({
    id: customer.id,
    name: customer.name,
    riskLevel: customer.riskLevel,
    segment: customer.segment,
  })).sort((a, b) => a.name.localeCompare(b.name));
}
