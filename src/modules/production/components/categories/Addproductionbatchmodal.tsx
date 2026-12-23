import React from "react";
import { Button } from "antd";
import { useForm, useWatch } from "react-hook-form";
import dayjs, { Dayjs } from "dayjs";
import {
  HiOutlinePlus,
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
import type { NewBatchInput, ProductionShift } from "../../types/Production";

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
  remarks: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** Suggested next batch number, e.g. BATCH-2026-0143. */
  nextBatchNo: string;
  /** Batch numbers already used, to block duplicates. */
  usedBatchNos: string[];
  onSubmit: (data: NewBatchInput) => void;
}

const num = (v: string | undefined) => Number(v) || 0;
const inr = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

const wholeAbove0 = (label: string) => (v: string) =>
  (Number.isInteger(Number(v)) && Number(v) > 0) || `${label} must be a whole number above 0`;

const AddProductionBatchModal: React.FC<Props> = ({
  open,
  onClose,
  nextBatchNo,
  usedBatchNos,
  onSubmit,
}) => {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      batchNo: nextBatchNo,
      date: dayjs(),
      product: "",
      shift: shiftForHour(dayjs().hour()),
      operator: "",
      targetUnits: "",
      inputLitres: "",
      rawMaterialCost: "",
      electricityCost: "",
      laborCost: "",
      packagingCost: "",
      remarks: "",
    },
  });

  const [product, target, raw, elec, labor, pack] = useWatch({
    control,
    name: ["product", "targetUnits", "rawMaterialCost", "electricityCost", "laborCost", "packagingCost"],
  });

  const perUnitLitres = PRODUCT_LITRES[product] ?? 0;
  const neededLitres = num(target) * perUnitLitres;
  const totalCost = num(raw) + num(elec) + num(labor) + num(pack);
  const costPerUnit = num(target) > 0 ? totalCost / num(target) : 0;

  const submit = (v: FormValues) => {
    onSubmit({
      batchNo: v.batchNo.trim().toUpperCase(),
      date: (v.date ?? dayjs()).format("YYYY-MM-DD"),
      product: v.product,
      shift: v.shift,
      operator: v.operator.trim(),
      targetUnits: num(v.targetUnits),
      inputLitres: num(v.inputLitres),
      estimatedCost: totalCost,
      remarks: v.remarks.trim(),
    });
  };

  const footer = (
    <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
      <p className="text-xs text-slate-500">
        The batch starts as <span className="font-semibold text-sky-700">In Progress</span>.
        Mark it completed from the batch list when the run ends.
      </p>
      <div className="flex items-center justify-end gap-2">
        <Button onClick={onClose} className="!rounded-xl !h-10">
          Cancel
        </Button>
        <Button
          type="primary"
          icon={<HiOutlinePlus size={16} />}
          onClick={handleSubmit(submit)}
          className="!rounded-xl !h-10 !font-semibold !px-5"
        >
          Start batch
        </Button>
      </div>
    </div>
  );

  return (
    <CustomModal
      open={open}
      onClose={onClose}
      title="New Production Batch"
      subtitle="Set what you're making, who's running it and how much"
      icon={<TbBuildingFactory2 size={22} />}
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
              rules={{
                required: "Enter a batch number",
                validate: (v: string) =>
                  !usedBatchNos.includes(v.trim().toUpperCase()) ||
                  "This batch number is already used",
              }}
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
              label="Units to produce"
              placeholder="e.g. 500"
              numbersOnly
              isrequired
              rules={{
                required: "Enter how many units",
                validate: wholeAbove0("Units"),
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
                  const msg = wholeAbove0("Litres")(v);
                  if (msg !== true) return msg;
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

        <section>
          <SectionLabel
            icon={HiOutlineCurrencyRupee}
            title="Estimated cost"
            subtitle="Optional — helps track cost per unit"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <CustomInput name="rawMaterialCost" control={control} errors={errors} label="Raw materials (₹)" placeholder="0" numbersOnly />
            <CustomInput name="electricityCost" control={control} errors={errors} label="Electricity (₹)" placeholder="0" numbersOnly />
            <CustomInput name="laborCost" control={control} errors={errors} label="Labour (₹)" placeholder="0" numbersOnly />
            <CustomInput name="packagingCost" control={control} errors={errors} label="Packaging (₹)" placeholder="0" numbersOnly />
          </div>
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
