import React from "react";
import { Button } from "antd";
import { useForm, useWatch } from "react-hook-form";
import dayjs, { Dayjs } from "dayjs";
import {
  HiOutlinePlus,
  HiOutlinePencil,
  HiOutlineChartBar,
  HiOutlineClipboardList,
  HiOutlineAdjustments,
  HiOutlineCurrencyRupee,
} from "react-icons/hi";
import { TbBuildingFactory2 } from "react-icons/tb";
import CustomModal from "../../../../components/common/CustomModal";
import CustomInput from "../../../../components/common/CustomInput";
import CustomSelect from "../../../../components/common/CustomSelect";
import CustomDateRange from "../../../../components/common/CustomDateRange";
import CustomTextArea from "../../../../components/common/Customtextarea";
import SectionLabel from "../../../../components/common/SectionLabel";
import {
  PRODUCT_LITRES,
  PRODUCT_OPTIONS,
  SHIFT_OPTIONS,
  shiftForHour,
} from "../../constants/Production.constants";
import type { BatchInput, ProductionBatch, ProductionShift } from "../../types/Production";

interface FormValues {
  batchNo: string;
  date: Dayjs | null;
  product: string;
  shift: ProductionShift;
  operator: string;
  targetUnits: string;
  inputLitres: string;
  rawMaterialCost: string;
  electricityCost: string;
  laborCost: string;
  packagingCost: string;
  totalCost: string;
  producedUnits: string;
  wastageUnits: string;
  outputLitres: string;
  remarks: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** Batch to edit. Leave out to start a new one. */
  batch?: ProductionBatch;
  /** Suggested next batch number, e.g. BATCH-2026-0143. */
  nextBatchNo: string;
  saving?: boolean;
  onSubmit: (data: BatchInput) => void;
}

const num = (v: string | undefined) => Number(v) || 0;
/** The API keeps two decimals. */
const num2 = (v: string | undefined) => Math.round(num(v) * 100) / 100;
const inr = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

const wholeAbove0 = (label: string) => (v: string) =>
  (Number.isInteger(Number(v)) && Number(v) > 0) || `${label} must be a whole number above 0`;

const wholeOrZero = (label: string) => (v: string) =>
  (Number.isInteger(Number(v)) && Number(v) >= 0) || `${label} must be a whole number`;

const AddProductionBatchModal: React.FC<Props> = ({
  open,
  onClose,
  batch,
  nextBatchNo,
  saving,
  onSubmit,
}) => {
  const isEdit = !!batch;
  // Finished or halted runs may have used less water than planned.
  const mustCoverTarget = !batch || batch.status === "in_progress";

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    defaultValues: {
      batchNo: batch?.batchNo ?? nextBatchNo,
      date: batch ? dayjs(batch.date) : dayjs(),
      product: batch?.product ?? "",
      shift: batch?.shift ?? shiftForHour(dayjs().hour()),
      operator: batch?.operator ?? "",
      targetUnits: batch ? String(batch.targetUnits) : "",
      inputLitres: batch ? String(batch.inputLitres) : "",
      rawMaterialCost: "",
      electricityCost: "",
      laborCost: "",
      packagingCost: "",
      totalCost: String(batch?.totalCost ?? ""),
      producedUnits: String(batch?.producedUnits ?? ""),
      wastageUnits: String(batch?.wastageUnits ?? ""),
      outputLitres: String(batch?.outputLitres ?? ""),
      remarks: batch?.remarks ?? "",
    },
  });

  const [product, target, raw, elec, labor, pack, total, produced] = useWatch({
    control,
    name: [
      "product",
      "targetUnits",
      "rawMaterialCost",
      "electricityCost",
      "laborCost",
      "packagingCost",
      "totalCost",
      "producedUnits",
    ],
  });

  const perUnitLitres = PRODUCT_LITRES[product] ?? 0;
  const neededLitres = num(target) * perUnitLitres;
  const totalCost = isEdit ? num(total) : num(raw) + num(elec) + num(labor) + num(pack);
  const costUnits = num(produced) || num(target);
  const costPerUnit = costUnits > 0 ? totalCost / costUnits : 0;

  const submit = (v: FormValues) => {
    onSubmit({
      batchNo: v.batchNo.trim().toUpperCase(),
      date: (v.date ?? dayjs()).format("YYYY-MM-DD"),
      product: v.product,
      shift: v.shift,
      operator: v.operator.trim(),
      targetUnits: num(v.targetUnits),
      inputLitres: num2(v.inputLitres),
      remarks: v.remarks.trim(),
      ...(isEdit
        ? {
            totalCost: num2(v.totalCost),
            producedUnits: num(v.producedUnits),
            wastageUnits: num(v.wastageUnits),
            outputLitres: num2(v.outputLitres),
          }
        : {
            // Sent separately, so the Cost Breakdown can show the split
            costs: {
              rawWater: num2(v.rawMaterialCost),
              electricity: num2(v.electricityCost),
              labor: num2(v.laborCost),
              packaging: num2(v.packagingCost),
            },
          }),
    });
  };

  const footer = (
    <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
      <p className="text-xs text-slate-500">
        {!isEdit && (
          <>
            The batch starts as <span className="font-semibold text-sky-700">In Progress</span>.
            Mark it completed from the batch list when the run ends.
          </>
        )}
      </p>
      <div className="flex items-center justify-end gap-2">
        <Button onClick={onClose} disabled={saving} className="!rounded-xl !h-10">
          Cancel
        </Button>
        <Button
          type="primary"
          loading={saving}
          icon={isEdit ? undefined : <HiOutlinePlus size={16} />}
          onClick={handleSubmit(submit)}
          className="!rounded-xl !h-10 !font-semibold !px-5"
        >
          {isEdit ? "Update Batch" : "Start batch"}
        </Button>
      </div>
    </div>
  );

  return (
    <CustomModal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit Batch" : "New Production Batch"}
      subtitle={
        isEdit
          ? "Correct the details, results or cost"
          : "Set what you're making, who's running it and how much"
      }
      icon={isEdit ? <HiOutlinePencil size={22} /> : <TbBuildingFactory2 size={22} />}
      closeOnOverlayClick={!isDirty}
      size="3xl"
      footer={footer}
    >
      <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-6" noValidate>
        <section>
          <SectionLabel icon={HiOutlineClipboardList} title="Batch details" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CustomInput
              name="batchNo"
              control={control}
              errors={errors}
              label="Batch number"
              placeholder="BATCH-2026-0001"
              isrequired
              transformValue={(v) => v.toUpperCase()}
              rules={{ required: "Enter a batch number" }}
            />
            <CustomDateRange
              singleDate
              name="date"
              control={control}
              errors={errors}
              label="Production date"
              isrequired
              rules={{ required: "Pick a date" }}
            />
            <CustomSelect
              name="product"
              control={control}
              errors={errors}
              label="Product"
              placeholder="What are you filling?"
              options={PRODUCT_OPTIONS}
              showSearch
              optionFilterProp="label"
              isrequired
              rules={{ required: "Choose a product" }}
            />
            <CustomSelect
              name="shift"
              control={control}
              errors={errors}
              label="Shift"
              placeholder="Choose a shift"
              options={SHIFT_OPTIONS}
              isrequired
              rules={{ required: "Choose a shift" }}
            />
            <CustomInput
              name="operator"
              control={control}
              errors={errors}
              label="Operator"
              placeholder="Who runs the line?"
              isrequired
              className="md:col-span-2"
              rules={{ required: "Enter the operator's name" }}
            />
          </div>
        </section>

        <section>
          <SectionLabel icon={HiOutlineAdjustments} title="Target" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CustomInput
              name="targetUnits"
              control={control}
              errors={errors}
              label="Target units"
              placeholder="e.g. 500"
              numbersOnly
              isrequired
              rules={{
                required: "Enter the target units",
                validate: wholeAbove0("Target units"),
              }}
            />
            <CustomInput
              name="inputLitres"
              control={control}
              errors={errors}
              label="Water going in (litres)"
              placeholder={neededLitres ? `at least ${inr(neededLitres)}` : "e.g. 10000"}
              numbersOnly
              isrequired
              rules={{
                required: "Enter the litres going in",
                validate: (v: string) => {
                  const msg = (mustCoverTarget ? wholeAbove0 : wholeOrZero)("Litres")(v);
                  if (msg !== true || !mustCoverTarget) return msg;
                  return (
                    num(v) >= neededLitres ||
                    `Not enough water — ${inr(neededLitres)} L needed for this target`
                  );
                },
              }}
            />
          </div>
          {neededLitres > 0 && (
            <p className="text-xs text-slate-500 mt-2">
              {inr(num(target))} × {product} needs about{" "}
              <span className="font-semibold text-slate-700">{inr(neededLitres)} L</span>.
            </p>
          )}
        </section>

        {isEdit && (
          <section>
            <SectionLabel icon={HiOutlineChartBar} title="Results so far" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <CustomInput
                name="producedUnits"
                control={control}
                errors={errors}
                label="Units produced"
                placeholder="0"
                numbersOnly
                rules={{ validate: wholeOrZero("Units") }}
              />
              <CustomInput
                name="wastageUnits"
                control={control}
                errors={errors}
                label="Units wasted"
                placeholder="0"
                numbersOnly
                rules={{ validate: wholeOrZero("Units") }}
              />
              <CustomInput
                name="outputLitres"
                control={control}
                errors={errors}
                label="Water filled (litres)"
                placeholder="0"
                numbersOnly
                rules={{
                  validate: (v: string, form: FormValues) =>
                    num(v) <= num(form.inputLitres) ||
                    `Can't be more than the ${inr(num(form.inputLitres))} L going in`,
                }}
              />
            </div>
          </section>
        )}

        <section>
          <SectionLabel
            icon={HiOutlineCurrencyRupee}
            title={isEdit ? "Cost" : "Estimated cost"}
            subtitle="Optional — helps track cost per unit"
          />
          {isEdit ? (
            <CustomInput name="totalCost" control={control} errors={errors} label="Total cost (₹)" placeholder="0" numbersOnly />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <CustomInput name="rawMaterialCost" control={control} errors={errors} label="Raw materials (₹)" placeholder="0" numbersOnly />
              <CustomInput name="electricityCost" control={control} errors={errors} label="Electricity (₹)" placeholder="0" numbersOnly />
              <CustomInput name="laborCost" control={control} errors={errors} label="Labour (₹)" placeholder="0" numbersOnly />
              <CustomInput name="packagingCost" control={control} errors={errors} label="Packaging (₹)" placeholder="0" numbersOnly />
            </div>
          )}
          {totalCost > 0 && (
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 rounded-xl bg-[var(--brand-soft)] px-4 py-3 text-sm">
              <span className="text-slate-600">
                Total <span className="font-bold text-slate-900 tabular-nums">₹{inr(totalCost)}</span>
              </span>
              {costPerUnit > 0 && (
                <span className="text-slate-600">
                  Per unit{" "}
                  <span className="font-bold text-slate-900 tabular-nums">₹{costPerUnit.toFixed(2)}</span>
                </span>
              )}
            </div>
          )}
        </section>

        <CustomTextArea
          name="remarks"
          control={control}
          errors={errors}
          label="Notes"
          placeholder="Optional — anything the next shift should know"
          rows={2}
          maxLength={200}
          showCount
        />

        <button type="submit" hidden aria-hidden />
      </form>
    </CustomModal>
  );
};

export default AddProductionBatchModal;
