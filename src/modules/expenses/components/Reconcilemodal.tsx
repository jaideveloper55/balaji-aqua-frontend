import { useEffect, useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlineRefresh,
  HiOutlineCash,
} from "react-icons/hi";
import CustomModal from "../../../components/common/CustomModal";
import CustomInput from "../../../components/common/CustomInput";

const DENOMINATIONS = [500, 200, 100, 50, 20, 10, 5, 2, 1] as const;
type Denomination = (typeof DENOMINATIONS)[number];

interface Props {
  open: boolean;
  onClose: () => void;
  systemBalance: number;
  onSubmit: () => void;
  isSubmitting?: boolean;
}

interface ReconcileFormValues {
  counts: Record<`${Denomination}`, string>;
  notes: string;
}

const emptyCounts = (): ReconcileFormValues["counts"] => ({
  500: "0", 200: "0", 100: "0", 50: "0", 20: "0", 10: "0", 5: "0", 2: "0", 1: "0",
});

const isValidCount = (value: string) =>
  /^\d+$/.test(value) && Number.isSafeInteger(Number(value));

const ReconcileModal = ({
  open,
  onClose,
  systemBalance,
  onSubmit,
  isSubmitting = false,
}: Props) => {
  const {
    control,
    handleSubmit,
    reset,
    clearErrors,
    trigger,
    formState: { errors, isSubmitted },
  } = useForm<ReconcileFormValues>({
    mode: "onChange",
    defaultValues: { counts: emptyCounts(), notes: "" },
  });

  useEffect(() => {
    if (!open) return;
    reset({ counts: emptyCounts(), notes: "" });
  }, [open, reset]);

  const counts = useWatch({ control, name: "counts" }) ?? emptyCounts();
  const physicalNum = useMemo(() => DENOMINATIONS.reduce((sum, denomination) => {
    const count = Number(counts[denomination]);
    return sum + (Number.isSafeInteger(count) && count > 0 ? denomination * count : 0);
  }, 0), [counts]);
  const hasCounted = DENOMINATIONS.every((denomination) => isValidCount(counts[denomination]));
  const difference = Math.round((physicalNum - systemBalance) * 100) / 100;
  const matches = hasCounted && difference === 0;
  const hasDiff = hasCounted && difference !== 0;

  useEffect(() => {
    if (!hasDiff) {
      clearErrors("notes");
    } else if (isSubmitted) {
      void trigger("notes");
    }
  }, [hasDiff, isSubmitted, clearErrors, trigger]);

  const handleFormSubmit = () => {
    onSubmit();
  };

  const footer = (
    <div className="flex items-center justify-end gap-2">
      <button
        type="button"
        onClick={onClose}
        disabled={isSubmitting}
        className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={handleSubmit(handleFormSubmit)}
        disabled={isSubmitting}
        className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold shadow-md hover:bg-emerald-700 hover:shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
      >
        {isSubmitting ? (
          <>
            <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            Reconciling...
          </>
        ) : (
          "Confirm Reconciliation"
        )}
      </button>
    </div>
  );

  return (
    <CustomModal
      open={open}
      onClose={onClose}
      title="Reconcile Petty Cash"
      subtitle="Match physical cash with system records"
      icon={<HiOutlineRefresh size={22} />}
      iconTone="green"
      size="lg"
      footer={footer}
    >
      <div className="space-y-4">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                System Balance
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                ₹{systemBalance.toLocaleString("en-IN")}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                As per recorded transactions
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
              <HiOutlineCash className="w-8 h-8 text-emerald-600" />
            </div>
          </div>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-4" aria-labelledby="cash-count-heading">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h3 id="cash-count-heading" className="text-sm font-semibold text-slate-800">Count notes and coins</h3>
              <p className="mt-1 text-xs text-slate-500">Enter how many of each denomination are in the cash box. Leave 0 where you have none.</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">INR</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {DENOMINATIONS.map((denomination) => (
              <div key={denomination} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <label htmlFor={`denomination-${denomination}`} className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>₹{denomination}</span><span className="font-normal text-slate-400">notes / coins</span>
                </label>
                <Controller
                  control={control}
                  name={`counts.${denomination}`}
                  rules={{ required: "Enter 0 if none", validate: (value) => isValidCount(value) || "Enter a valid whole number, 0 or more" }}
                  render={({ field }) => (
                    <input {...field} id={`denomination-${denomination}`} type="number" min="0" step="1" inputMode="numeric" placeholder="0" onFocus={(event) => event.currentTarget.select()} disabled={isSubmitting} aria-label={`Count of ₹${denomination}`} aria-invalid={!!errors.counts?.[denomination]} className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
                  )}
                />
                {errors.counts?.[denomination] && <span className="mt-1 block text-[11px] text-red-600">{errors.counts[denomination]?.message}</span>}
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2.5">
            <span className="text-sm font-medium text-emerald-800">Physical cash total</span>
            <span className="text-lg font-bold text-emerald-800">₹{physicalNum.toLocaleString("en-IN")}</span>
          </div>
        </section>

        {errors.counts && (
          <p role="alert" className="text-sm font-medium text-red-600">
            Check the highlighted cash counts. Enter 0 for denominations you do not have.
          </p>
        )}

        {hasCounted && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl border p-4 ${
              matches
                ? "bg-emerald-50 border-emerald-200"
                : difference > 0
                ? "bg-blue-50 border-blue-200"
                : "bg-red-50 border-red-200"
            }`}
          >
            <div className="flex items-center gap-3">
              {matches ? (
                <HiOutlineCheckCircle className="w-6 h-6 text-emerald-600 shrink-0" />
              ) : (
                <HiOutlineExclamationCircle
                  className={`w-6 h-6 shrink-0 ${
                    difference > 0 ? "text-blue-600" : "text-red-600"
                  }`}
                />
              )}
              <div className="flex-1">
                <div
                  className={`font-bold ${
                    matches
                      ? "text-emerald-800"
                      : difference > 0
                      ? "text-blue-800"
                      : "text-red-800"
                  }`}
                >
                  {matches
                    ? "Cash Matches Perfectly"
                    : difference > 0
                    ? `Excess of ₹${Math.abs(difference).toLocaleString(
                        "en-IN"
                      )}`
                    : `Shortage of ₹${Math.abs(difference).toLocaleString(
                        "en-IN"
                      )}`}
                </div>
                <div
                  className={`text-xs mt-0.5 ${
                    matches
                      ? "text-emerald-700"
                      : difference > 0
                      ? "text-blue-700"
                      : "text-red-700"
                  }`}
                >
                  {matches
                    ? "Physical cash matches the system balance. Ready to reconcile."
                    : difference > 0
                    ? "Cash is above the system balance. Enter a note explaining the extra cash before confirming."
                    : "Cash is below the system balance. Enter a note explaining the shortage before confirming."}
                </div>
              </div>
            </div>
          </div>
        )}

        <CustomInput
          name="notes"
          control={control}
          label={hasDiff ? "Notes (Required for mismatch)" : "Notes (Optional)"}
          placeholder={
            hasDiff ? "Explain the difference..." : "Any observations..."
          }
          isrequired={hasDiff}
          disabled={isSubmitting}
          errors={errors}
          rules={{
            required: hasDiff
              ? "Note is required when there is a mismatch"
              : false,
            validate: (value: string) =>
              !hasDiff ||
              value.trim().length > 0 ||
              "Note is required when there is a mismatch",
          }}
        />
      </div>
    </CustomModal>
  );
};

export default ReconcileModal;
