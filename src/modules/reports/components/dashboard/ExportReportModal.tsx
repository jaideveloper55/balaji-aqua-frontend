import React, { useEffect, useState } from "react";
import { Button, message } from "antd";
import { useForm, useWatch } from "react-hook-form";
import {
  HiOutlineDownload,
  HiCheckCircle,
  HiOutlineDocumentText,
  HiOutlineViewGrid,
} from "react-icons/hi";
import {
  TbFileTypePdf,
  TbFileTypeXls,
  TbFileTypeCsv,
  TbReportAnalytics,
} from "react-icons/tb";
import CustomModal from "../../../../components/common/CustomModal";
import CustomCheckbox from "../../../../components/common/CustomCheckbox";
import SectionLabel from "../../../../components/common/SectionLabel";
import { ExportPayload, exportData } from "../../utils/export";

export type ExportFormat = "pdf" | "excel" | "csv";

interface Props {
  open: boolean;
  onClose: () => void;
  periodLabel: string;
  /** Rows for Excel / CSV. */
  buildPayload: (format: ExportFormat, sections: string[]) => ExportPayload;
  /** PDF uses the designed report layout instead of the flat rows. */
  exportPdf: (sections: string[]) => Promise<void>;
}

const FORMATS: {
  value: ExportFormat;
  label: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
}[] = [
  {
    value: "pdf",
    label: "PDF",
    description: "Best for sharing and printing",
    icon: <TbFileTypePdf size={24} />,
    color: "#DC2626",
    bg: "#FEE2E2",
  },
  {
    value: "excel",
    label: "Excel",
    description: "Editable spreadsheet",
    icon: <TbFileTypeXls size={24} />,
    color: "#059669",
    bg: "#D1FAE5",
  },
  {
    value: "csv",
    label: "CSV",
    description: "Plain data, opens anywhere",
    icon: <TbFileTypeCsv size={24} />,
    color: "#2563EB",
    bg: "#DBEAFE",
  },
];

const EXPORT_SECTIONS = [
  { key: "kpis", label: "Summary figures" },
  { key: "revenue", label: "Daily revenue" },
  { key: "products", label: "Product sales" },
  { key: "customers", label: "Top customers" },
  { key: "delivery", label: "Delivery status" },
  { key: "financial", label: "Income & expense" },
] as const;

type SectionKey = (typeof EXPORT_SECTIONS)[number]["key"];

interface ExportForm {
  sections: Record<SectionKey, boolean>;
}

const DEFAULT_SECTIONS: Record<SectionKey, boolean> = {
  kpis: true,
  revenue: true,
  products: true,
  customers: true,
  delivery: false,
  financial: false,
};

const ExportReportModal: React.FC<Props> = ({
  open,
  onClose,
  periodLabel,
  buildPayload,
  exportPdf,
}) => {
  const [format, setFormat] = useState<ExportFormat>("pdf");
  const [exporting, setExporting] = useState(false);
  const {
    control,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ExportForm>({ defaultValues: { sections: DEFAULT_SECTIONS } });

  const sections = useWatch({ control, name: "sections" });
  const selected = EXPORT_SECTIONS.filter((s) => sections?.[s.key]).map(
    (s) => s.key
  );
  const allSelected = selected.length === EXPORT_SECTIONS.length;

  useEffect(() => {
    if (open) reset({ sections: DEFAULT_SECTIONS });
  }, [open, reset]);

  const toggleAll = () =>
    EXPORT_SECTIONS.forEach((s) =>
      setValue(`sections.${s.key}`, !allSelected, { shouldDirty: true })
    );

  const handleExport = async () => {
    if (selected.length === 0) return;
    try {
      setExporting(true);
      if (format === "pdf") await exportPdf(selected);
      else await exportData(format, buildPayload(format, selected));
      message.success("Report downloaded");
      onClose();
    } catch (e: any) {
      message.error(`Export failed: ${e?.message || "Unknown error"}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <CustomModal
      open={open}
      onClose={onClose}
      title="Export report"
      subtitle={periodLabel}
      icon={<TbReportAnalytics size={22} />}
      size="2xl"
      closeOnEsc={!exporting}
      closeOnOverlayClick={!exporting}
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            {selected.length === 0 ? (
              <span className="text-red-500 font-medium">
                Select at least one section
              </span>
            ) : (
              <>
                <span className="font-semibold text-slate-700">
                  {selected.length}
                </span>{" "}
                of {EXPORT_SECTIONS.length} sections
              </>
            )}
          </p>
          <div className="flex gap-2">
            <Button
              onClick={onClose}
              disabled={exporting}
              className="!rounded-xl !h-9"
            >
              Cancel
            </Button>
            <Button
              type="primary"
              icon={<HiOutlineDownload size={15} />}
              onClick={handleExport}
              loading={exporting}
              disabled={selected.length === 0}
              className="!rounded-xl !h-9 !font-semibold"
            >
              Download {FORMATS.find((f) => f.value === format)?.label}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        <div>
          <SectionLabel icon={HiOutlineDocumentText} title="Format" />
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3"
            role="radiogroup"
            aria-label="Export format"
          >
            {FORMATS.map((f) => {
              const active = format === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setFormat(f.value)}
                  className={`relative flex items-center gap-3 text-left p-3 rounded-xl border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--brand-primary)] ${
                    active
                      ? "border-[color:var(--brand-primary)] bg-[var(--brand-soft)]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: f.bg, color: f.color }}
                  >
                    {f.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-800">
                      {f.label}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      {f.description}
                    </p>
                  </div>
                  {active && (
                    <HiCheckCircle
                      size={18}
                      className="absolute top-2 right-2 text-[color:var(--brand-primary)]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <SectionLabel icon={HiOutlineViewGrid} title="Include" />
            <button
              type="button"
              onClick={toggleAll}
              className="text-xs font-semibold text-[color:var(--brand-primary)] hover:underline mb-2"
            >
              {allSelected ? "Clear all" : "Select all"}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
            {EXPORT_SECTIONS.map((s) => (
              <div
                key={s.key}
                className={`rounded-xl border transition-colors ${
                  sections?.[s.key]
                    ? "border-[color:var(--brand-300)] bg-[var(--brand-soft)]"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <CustomCheckbox
                  name={`sections.${s.key}`}
                  control={control}
                  errors={errors}
                  label={
                    <span className="text-sm font-semibold text-slate-700">
                      {s.label}
                    </span>
                  }
                  className="!flex !w-full !items-center !px-3 !py-2.5 !m-0"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </CustomModal>
  );
};

export default ExportReportModal;
