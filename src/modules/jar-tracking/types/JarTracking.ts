import type { Dayjs } from "dayjs";

/**
 * visit   – a delivery: full jars given and/or empties collected
 * damaged – broken jars, at a customer or in the plant
 * lost    – missing jars, at a customer or in the plant
 * added   – new jars bought
 */
export type JarEntryType = "visit" | "damaged" | "lost" | "added";

export interface JarEntry {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  type: JarEntryType;
  /** Visits only. */
  given: number;
  /** Visits only. */
  collected: number;
  /** Damaged, lost and added entries only. */
  quantity: number;
  notes: string;
  /** Null when it happened in the plant. */
  customerId: string | null;
  /** The customer's name, or "Plant". */
  place: string;
  driver: string | null;
  /** Set when a mobile bill made this entry; cancel the bill to undo it. */
  billNo: string | null;
}

/** An entry in one customer's history, with the jars they held after it. */
export type CustomerJarEntry = JarEntry & { balance: number };

export interface NewJarEntry {
  type: JarEntryType;
  date: string;
  given?: number;
  collected?: number;
  quantity?: number;
  customerId?: string;
  driverId?: string;
  notes?: string;
}

export type CustomerJarStatus = "overdue" | "high" | "ok" | "clear";

interface LastMove {
  date: string;
  count: number;
}

export interface CustomerJarRow {
  id: string;
  name: string;
  phone: string;
  area: string;
  /** The most jars they should hold. Null = no limit. */
  jarLimit: number | null;
  held: number;
  status: CustomerJarStatus;
  /** Days since jars were last collected. Null when they hold none. */
  daysWaiting: number | null;
  lastGiven: LastMove | null;
  lastCollected: LastMove | null;
}

export interface JarTotals {
  owned: number;
  /** Can be below zero until the jars you own are added. */
  inPlant: number;
  withCustomers: number;
  damaged: number;
  lost: number;
}

export interface JarDriver {
  id: string;
  name: string;
  visits: number;
  given: number;
  collected: number;
}

export interface JarOverview {
  totals: JarTotals;
  /** Last 14 days, oldest first. */
  daily: { date: string; given: number; collected: number }[];
  drivers: JarDriver[];
}

export interface JarHistoryFilters {
  search: string;
  type: string;
  dateFrom?: string;
  dateTo?: string;
  page: number;
  limit: number;
}

export interface JarHistoryPage {
  data: JarEntry[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

/** What the API sends when an entry can't be right. */
export interface JarApiError {
  message?: string | string[];
  /** Which side ran out of jars. */
  where?: "customer" | "plant";
}

export type RecordMode = "visit" | "loss" | "added";

export interface RecordJarsForm {
  customerId: string;
  given: string;
  collected: string;
  driverId: string;
  lossType: "damaged" | "lost";
  /** A customer id, or PLANT. */
  lossPlace: string;
  quantity: string;
  /** For a delivery, the day the full jars were given. */
  date: Dayjs | null;
  /** The day the empties came back; can differ from the given date. */
  collectedDate: Dayjs | null;
  notes: string;
}
