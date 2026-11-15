import type {
  Customer,
  CustomerDetail,
  CustomerQuery,
} from "@/types/customer";
import type { Intervention } from "@/types/intervention";
import type { PredictionDetail } from "@/types/prediction";
import type { PaginatedResponse } from "@/types/common";
import { apiRequest } from "./client";

export interface CustomerProfilePayload {
  customer: CustomerDetail;
  predictions: PredictionDetail[];
  interventions: Intervention[];
}

export interface CustomerOption {
  id: string;
  name: string;
  email: string;
  plan: Customer["plan"];
  riskLevel: Customer["riskLevel"];
  segment: Customer["segment"];
}

export function getCustomers(
  query: CustomerQuery = {}
): Promise<PaginatedResponse<Customer>> {
  return apiRequest("customers.list", query);
}

export function getCustomerProfile(
  id: string
): Promise<CustomerProfilePayload> {
  return apiRequest("customers.profile", { id });
}

export function getCustomerOptions(): Promise<CustomerOption[]> {
  return apiRequest("customers.options");
}
