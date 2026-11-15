import "server-only";

export class DataApiError extends Error {
  constructor(
    message: string,
    readonly status = 400
  ) {
    super(message);
    this.name = "DataApiError";
  }
}

export function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new DataApiError("Request input must be an object.");
  }
  return value as Record<string, unknown>;
}

export function requiredString(
  value: unknown,
  field: string,
  maxLength = 500
): string {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new DataApiError(`${field} is required and must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

export function optionalString(
  value: unknown,
  field: string,
  maxLength = 500
): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  return requiredString(value, field, maxLength);
}

export function dateToIso(value: Date | null | undefined): string {
  if (!value) {
    throw new DataApiError("A required date is missing from the database.", 500);
  }
  return value.toISOString();
}

export function paginate<T>(
  rows: T[],
  page = 1,
  pageSize = 10
): { data: T[]; page: number; pageSize: number; total: number; totalPages: number } {
  const safePage = Number.isSafeInteger(page) ? Math.max(1, page) : 1;
  const safePageSize = Number.isSafeInteger(pageSize)
    ? Math.min(100, Math.max(1, pageSize))
    : 10;
  const total = rows.length;
  return {
    data: rows.slice((safePage - 1) * safePageSize, safePage * safePageSize),
    page: safePage,
    pageSize: safePageSize,
    total,
    totalPages: Math.ceil(total / safePageSize),
  };
}
