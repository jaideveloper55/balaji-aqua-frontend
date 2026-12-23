import React from "react";
import { Button } from "antd";
import { useForm, useWatch } from "react-hook-form";
import dayjs, { Dayjs } from "dayjs";
import {
  HiOutlineBeaker,
  HiOutlineCheckCircle,
  HiOutlineClipboardList,
  HiOutlineClock,
  HiOutlinePencil,
  HiOutlineXCircle,
} from "react-icons/hi";
import CustomModal from "../../../../components/common/CustomModal";
import CustomInput from "../../../../components/common/CustomInput";
import CustomSelect from "../../../../components/common/CustomSelect";
import CustomDateRange from "../../../../components/common/CustomDateRange";
import CustomTextArea from "../../../../components/common/Customtextarea";
import SectionLabel from "../../../../components/common/SectionLabel";
import { QUALITY_COLORS, QUALITY_READINGS } from "../../constants/Production.constants";
import type {
  ProductionBatch,
  QualityCheck,
  QualityCheckInput,
  QualityReadingKey,
} from "../../types/Production";

type FormValues = Record<QualityReadingKey, string> & {
  batchNo: string;
  date: Dayjs | null;
  inspector: string;
  remarks: string;
};

interface Props {
  open: boolean;
  onClose: () => void;
  /** Check to edit. Leave out to add a new one. */
  check?: QualityCheck;
  /** Finished batches; ones still waiting for a check are listed first. */
  batches: ProductionBatch[];
  /** Batch to preselect when opened from a specific batch. */
  initialBatchNo?: string;
  saving?: boolean;
  onSubmit: (data: QualityCheckInput) => void;
}

type Reading = (typeof QUALITY_READINGS)[number];

/** null until a usable number is typed. */
const parseReading = (v: string | undefined) => {
  if (!v?.trim()) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const isSafe = ({ range }: Reading, n: number) => n >= range.min && n <= range.max;

const ReadingHint: React.FC<{ reading: Reading; value: number | null }> = ({ reading, value }) => {
  const { min, max, unit } = reading.range;
  const safeText = `${min}–${max}${unit ? ` ${unit}` : ""}`;
  if (value === null) return <p className="text-xs text-slate-500">Safe range {safeText}</p>;
  if (isSafe(reading, value))
    return (
      <p className="flex items-center gap-1 text-xs font-medium text-emerald-700">
        <HiOutlineCheckCircle size={14} /> In safe range
      </p>
    );
  return (
    <p className="flex items-center gap-1 text-xs font-medium text-red-600">
      <HiOutlineXCircle size={14} className="shrink-0" />
      Too {value > max ? "high" : "low"} · safe {safeText}
    </p>
  );
};

const AddQualityCheckModal: React.FC<Props> = ({
  open,
  onClose,
  check,
  batches,
  initialBatchNo = "",
  saving,
  onSubmit,
}) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    defaultValues: {
      batchNo: check?.batchNo ?? initialBatchNo,
      date: check ? dayjs(check.date) : dayjs(),
      tds: String(check?.tds ?? ""),
      ph: String(check?.ph ?? ""),
      temperature: String(check?.temperature ?? ""),
      hardness: String(check?.hardness ?? ""),
      chlorine: String(check?.chlorine ?? ""),
      inspector: check?.inspector ?? "",
      remarks: check?.remarks ?? "",
    },
  });

  const typed = useWatch({ control, name: QUALITY_READINGS.map((r) => r.key) });

  const values = QUALITY_READINGS.map((reading, i) => ({ reading, value: parseReading(typed[i]) }));
  const entered = values.filter((v) => v.value !== null).length;
  const unsafe = values.filter((v) => v.value !== null && !isSafe(v.reading, v.value));
  const result =
    unsafe.length > 0 ? "fail" : entered === QUALITY_READINGS.length ? "pass" : "pending";

  const verdict = {
    pass: {
      icon: <HiOutlineCheckCircle size={22} />,
      title: "Pass",
      text: "All readings are safe",
    },
    fail: {
      icon: <HiOutlineXCircle size={22} />,
      title: "Fail",
      text: `Outside range: ${unsafe.map((u) => u.reading.label).join(", ")}`,
    },
    pending: {
      icon: <HiOutlineClock size={22} />,
      title: "Result",
      text: `${entered} of ${QUALITY_READINGS.length} readings entered`,
    },
  }[result];
  const tone =
    result === "pending" ? { color: "#475569", bg: "#F8FAFC" } : QUALITY_COLORS[result];

  const batchOptions = [...batches]
    .sort((a, b) => Number(b.quality === "pending") - Number(a.quality === "pending"))
    .map((b) => ({
      value: b.batchNo,
      label: check
        ? `${b.batchNo} · ${b.product}`
        : `${b.batchNo} · ${b.product} · ${
            b.quality === "pending" ? "Waiting" : `Re-check (${QUALITY_COLORS[b.quality].label})`
          }`,
    }));
  // The edited check may belong to a halted or older batch that isn't in the list.
  if (check && !batches.some((b) => b.batchNo === check.batchNo))
    batchOptions.unshift({ value: check.batchNo, label: check.batchNo });

  const submit = (v: FormValues) => {
    onSubmit({
      tds: Number(v.tds),
      ph: Number(v.ph),
      temperature: Number(v.temperature),
      hardness: Number(v.hardness),
      chlorine: Number(v.chlorine),
      batchNo: v.batchNo,
      date: (v.date ?? dayjs()).format("YYYY-MM-DD"),
      inspector: v.inspector.trim(),
      remarks: v.remarks.trim(),
    });
  };

  return (
    <CustomModal
      open={open}
      onClose={onClose}
      title={check ? "Edit Check" : "Quality Check"}
      subtitle={check ? "Correct the test readings" : "Enter the test readings"}
      icon={check ? <HiOutlinePencil size={22} /> : <HiOutlineBeaker size={22} />}
      size="3xl"
      closeOnOverlayClick={!isDirty}
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button onClick={onClose} disabled={saving} className="!rounded-xl !h-10">
            Cancel
          </Button>
          <Button
            type="primary"
            loading={saving}
            onClick={handleSubmit(submit)}
            className="!rounded-xl !h-10 !font-semibold !px-5"
          >
            {check ? "Update Check" : "Save check"}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-6" noValidate>
        <section>
          <SectionLabel icon={HiOutlineClipboardList} title="Batch" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <CustomSelect
                name="batchNo"
                control={control}
                errors={errors}
                label="Which batch did you test?"
                placeholder="Choose a finished batch"
                options={batchOptions}
                showSearch
                optionFilterProp="label"
                isrequired
                rules={{ required: "Choose a batch" }}
                notFoundContent={
                  <p className="px-2 py-3 text-xs text-slate-500">
                    No finished batch found. Mark a batch as completed first.
                  </p>
                }
              />
            </div>
            <CustomDateRange
              singleDate
              disableFuture
              name="date"
              control={control}
              errors={errors}
              label="Test date"
              isrequired
              rules={{ required: "Pick a date" }}
            />
          </div>
        </section>

        <section>
          <SectionLabel
            icon={HiOutlineBeaker}
            title="Readings"
            subtitle="Pass or fail is worked out for you"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {values.map(({ reading, value }, i) => (
              <div key={reading.key} className="flex flex-col gap-1.5">
                <CustomInput
                  name={reading.key}
                  control={control}
                  errors={errors}
                  label={reading.range.unit ? `${reading.label} (${reading.range.unit})` : reading.label}
                  placeholder={`e.g. ${reading.example}`}
                  numbersOnly
                  isrequired
                  autoFocus={i === 0 && !!initialBatchNo}
                  rules={{
                    required: "Enter this reading",
                    validate: (v: string) => {
                      const n = parseReading(v);
                      if (n === null) return "Enter a number";
                      return n <= reading.limit || `Check this number. It can't be above ${reading.limit}`;
                    },
                  }}
                />
                {!errors[reading.key] && <ReadingHint reading={reading} value={value} />}
              </div>
            ))}
            <div
              role="status"
              className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 min-h-[84px] transition-colors"
              style={{ background: tone.bg, color: tone.color }}
            >
              <span className="shrink-0">{verdict.icon}</span>
              <div className="min-w-0">
                <p className="text-sm font-bold">{verdict.title}</p>
                <p className="text-xs">{verdict.text}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CustomInput
            name="inspector"
            control={control}
            errors={errors}
            label="Checked by"
            placeholder="Inspector's name"
            isrequired
            rules={{
              validate: (v: string) => !!v.trim() || "Enter who did the check",
            }}
          />
          <CustomTextArea
            name="remarks"
            control={control}
            errors={errors}
            label={result === "fail" ? "What went wrong? (optional)" : "Notes (optional)"}
            placeholder={
              result === "fail" ? "e.g. RO filter needs changing" : "Anything worth remembering"
            }
            rows={2}
            maxLength={200}
          />
        </section>

        <button type="submit" hidden aria-hidden />
      </form>
    </CustomModal>
  );
};

export default AddQualityCheckModal;
