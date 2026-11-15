import { useQuery } from "@tanstack/react-query";
import type { CustomerQuery } from "@/types/customer";
import {
  getCustomerOptions,
  getCustomerProfile,
  getCustomers,
} from "@/services/api/customers";

export const customerKeys = {
  all: ["customers"] as const,
  list: (query: CustomerQuery) => ["customers", "list", query] as const,
  detail: (id: string) => ["customers", "detail", id] as const,
  options: ["customers", "options"] as const,
};

export function useCustomers(query: CustomerQuery) {
  return useQuery({
    queryKey: customerKeys.list(query),
    queryFn: () => getCustomers(query),
  });
}

export function useCustomerProfile(id: string) {
  return useQuery({
    queryKey: customerKeys.detail(id),
    queryFn: () => getCustomerProfile(id),
    enabled: Boolean(id),
  });
}

export function useCustomerOptions() {
  return useQuery({
    queryKey: customerKeys.options,
    queryFn: getCustomerOptions,
    staleTime: 5 * 60_000,
  });
}
