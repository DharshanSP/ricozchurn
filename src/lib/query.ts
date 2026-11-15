import type { PaginatedResponse } from "@/types/common";
import { DEFAULT_PAGE_SIZE } from "@/constants/app";

export function paginate<T>(
  rows: T[],
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE
): PaginatedResponse<T> {
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    data: rows.slice(start, start + pageSize),
    page: safePage,
    pageSize,
    total,
    totalPages,
  };
}

export function sortRows<T>(
  rows: T[],
  key: keyof T | undefined,
  direction: "asc" | "desc" = "asc"
): T[] {
  if (!key) return rows;
  return [...rows].sort((a, b) => {
    const aValue = a[key];
    const bValue = b[key];
    if (aValue == null && bValue == null) return 0;
    if (aValue == null) return 1;
    if (bValue == null) return -1;
    if (typeof aValue === "number" && typeof bValue === "number") {
      return direction === "asc" ? aValue - bValue : bValue - aValue;
    }
    const aText = String(aValue).toLowerCase();
    const bText = String(bValue).toLowerCase();
    return direction === "asc"
      ? aText.localeCompare(bText)
      : bText.localeCompare(aText);
  });
}

export function matchesSearch(
  search: string | undefined,
  values: (string | number | null | undefined)[]
): boolean {
  if (!search?.trim()) return true;
  const term = search.trim().toLowerCase();
  return values.some((value) =>
    String(value ?? "")
      .toLowerCase()
      .includes(term)
  );
}

export function unique<T>(rows: T[]): T[] {
  return Array.from(new Set(rows));
}
