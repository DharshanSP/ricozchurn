import { DEMO_TODAY } from "@/constants/app";

/**
 * Deterministic pseudo-random generator so server and client render the same
 * sample data. Real integrations replace this module entirely.
 */
export function createRng(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEMO_BASE_DATE = new Date(DEMO_TODAY);

export function daysAgo(days: number, hours = 0): string {
  const d = new Date(DEMO_BASE_DATE);
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(d.getUTCHours() - hours);
  return d.toISOString();
}

export function monthsAgo(months: number, day = 1): string {
  const d = new Date(
    Date.UTC(
      DEMO_BASE_DATE.getUTCFullYear(),
      DEMO_BASE_DATE.getUTCMonth() - months,
      day,
      9,
      0,
      0
    )
  );
  return d.toISOString();
}

export function daysFromNow(days: number): string {
  return daysAgo(-days);
}

export function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 24);
}

export const MONTH_LABELS = [
  "Dec",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
];
