import { downloadReportPdf, fmtDate, reportSection } from "../../../lib/pdf/reportPdf";
import type { CustomerJarRow, JarEntry, JarTotals } from "../types/JarTracking";
import { ENTRY_META, STATUS_META } from "../constants/jarConstants";

const kpis = (t: JarTotals) => [
  { label: "Total jars", value: t.owned },
  { label: "In plant", value: Math.max(0, t.inPlant) },
  { label: "With customers", value: t.withCustomers },
  { label: "Damaged & lost", value: t.damaged + t.lost },
];

export const exportCustomerJars = (rows: CustomerJarRow[], totals: JarTotals) =>
  downloadReportPdf({
    title: "Customer jar report",
    documentLabel: "Jar tracking",
    subtitle: `As of ${fmtDate(new Date())}`,
    kpis: kpis(totals),
    fileName: "customer-jars",
    sections: [
      reportSection<CustomerJarRow>({
        rows,
        columns: [
          { key: "name", header: "Customer", value: (r) => r.name, sub: (r) => r.area, bold: true },
          { key: "held", header: "Jars held", value: (r) => r.held },
          { key: "limit", header: "Limit", value: (r) => r.jarLimit },
          { key: "given", header: "Last given", value: (r) => fmtDate(r.lastGiven?.date) },
          { key: "collected", header: "Last collected", value: (r) => fmtDate(r.lastCollected?.date) },
          { key: "status", header: "Status", value: (r) => STATUS_META[r.status].label },
        ],
      }),
    ],
  });

export const exportJarHistory = (rows: JarEntry[], total: number, totals: JarTotals) =>
  downloadReportPdf({
    title: "Jar history",
    documentLabel: "Jar tracking",
    subtitle: rows.length < total ? `Latest ${rows.length} of ${total} entries` : `As of ${fmtDate(new Date())}`,
    kpis: kpis(totals),
    fileName: "jar-history",
    sections: [
      reportSection<JarEntry>({
        rows,
        columns: [
          { key: "date", header: "Date", value: (r) => fmtDate(r.date) },
          { key: "place", header: "Customer / place", value: (r) => r.place, sub: (r) => r.notes || r.billNo, bold: true },
          { key: "type", header: "Type", value: (r) => ENTRY_META[r.type].label },
          { key: "given", header: "Given", value: (r) => r.given || "" },
          { key: "collected", header: "Collected", value: (r) => r.collected || "" },
          { key: "other", header: "Other", value: (r) => r.quantity || "" },
          { key: "driver", header: "Driver", value: (r) => r.driver },
        ],
      }),
    ],
  });
