export type ProductionShift = "morning" | "evening" | "night";
export type ProductionStatus = "completed" | "in_progress" | "halted";
export type QualityResult = "pass" | "fail" | "pending";

export interface ProductionBatch {
  id: string;
  batchNo: string;
  date: string; // YYYY-MM-DD
  shift: ProductionShift;
  product: string; // e.g. "20L Jar", "1L Bottle"
  productCategory: "jar" | "bottle" | "can";
  targetUnits: number;
  producedUnits: number;
  wastageUnits: number;
  inputLitres: number;
  outputLitres: number;
  totalCost: number;
  costPerUnit: number;
  status: ProductionStatus;
  quality: QualityResult;
  operator: string;
  startTime: string; // "06:00", India time
  endTime: string | null; // null while it is running
  remarks: string | null;
  haltReason: string | null; // why it last stopped
  qualityCheckCount: number;
}

export interface CostBreakdown {
  rawWater: number;
  electricity: number;
  labor: number;
  packaging: number;
  chemicals: number;
  maintenance: number;
  others: number;
}

/** Today's output is for the India day; costs and percentages are for this month. */
export interface ProductionStats {
  totalProductionToday: number; // litres
  totalUnitsToday: number;
  avgCostPerLitre: number;
  efficiencyPct: number;
  wastagePct: number;
  pendingQualityChecks: number;
  activeBatches: number;
  haltedBatches: number;
  monthlyProduction: number;
  totalBatches: number;
  totalQualityChecks: number;
}

export interface QualityCheck {
  id: string;
  batchNo: string;
  date: string;
  tds: number; // ppm
  ph: number;
  temperature: number;
  hardness: number;
  chlorine: number;
  result: QualityResult;
  inspector: string;
  remarks: string | null;
}

export type QualityReadingKey = "tds" | "ph" | "temperature" | "hardness" | "chlorine";

/** Values from the quality check form. The server works out pass or fail. */
export type QualityCheckInput = Omit<QualityCheck, "id" | "result" | "remarks"> & {
  remarks: string; // "" clears the note
};

export interface ProductionTrendPoint {
  date: string;
  production: number; // litres
  cost: number; // rupees
  efficiency: number; // percentage
}

/** Values from the batch form. A field left out is not changed. */
export interface BatchInput {
  batchNo: string;
  date: string; // YYYY-MM-DD
  product: string;
  shift: ProductionShift;
  operator: string;
  targetUnits: number;
  inputLitres: number;
  remarks: string; // "" clears the note
  /** New batch: the cost split. */
  costs?: Partial<CostBreakdown>;
  /** Edit only: total cost and the results so far. */
  totalCost?: number;
  producedUnits?: number;
  wastageUnits?: number;
  outputLitres?: number;
}

export type BatchSortKey = "date" | "costPerUnit";

export interface BatchFilters {
  search: string;
  status: ProductionStatus | "";
  shift: ProductionShift | "";
  sortBy?: BatchSortKey; // left out = newest first
  sortOrder?: "asc" | "desc";
  page: number;
  limit: number;
}

// ─── API shapes ──────────────────────────────────────────────────────────────

/** GET /production/overview */
export interface ProductionOverview {
  stats: ProductionStats;
  costBreakdown: CostBreakdown;
  trends: ProductionTrendPoint[];
}

/** GET /production/batches and /production/quality-checks */
export interface Paged<T> {
  data: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
