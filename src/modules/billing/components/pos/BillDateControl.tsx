import { useEffect, useId, useState } from "react";
import dayjs, { type Dayjs } from "dayjs";
import { useForm } from "react-hook-form";
import CustomDateRange from "../../../../components/common/CustomDateRange";
import { HiOutlineCalendar } from "react-icons/hi";
import type { BillDateOption } from "../../hooks/useBillDate";
import { formatBillDate, validateBillDate } from "../../utils/billDate";

export interface BillDateControlProps {
  value: string;
  today: string;
  option: BillDateOption;
  error: string;
  onOptionChange: (option: BillDateOption) => void;
  onDateChange: (value: string) => void;
}

export default function BillDateControl({ value, today, option, error, onOptionChange, onDateChange }: BillDateControlProps) {
  const id = useId();
  const [pickerOpen, setPickerOpen] = useState(false);
  const { control, setValue, setError, clearErrors, setFocus, formState: { errors } } = useForm<{ date: Dayjs | null }>({
    defaultValues: { date: dayjs(value) },
  });
  useEffect(() => {
    // Keep a manually entered future value visible so its inline error is actionable.
    if (!validateBillDate(value, "9999-12-31")) setValue("date", dayjs(value));
    if (error) setError("date", { message: error });
    else clearErrors("date");
  }, [value, today, error, setValue, setError, clearErrors]);
  useEffect(() => {
    if (pickerOpen) setFocus("date");
  }, [pickerOpen, setFocus]);
  const chooseCustom = () => {
    onOptionChange("custom");
    setPickerOpen(true);
  };

  return (
    <fieldset aria-describedby={`${id}-help`} className="min-w-0 border-b border-gray-100 bg-slate-50/60 px-4 py-3">
      <legend className="sr-only">Bill date</legend>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="flex items-center gap-1.5 text-[12px] font-semibold text-gray-700">
          <HiOutlineCalendar className="h-4 w-4 text-[color:var(--brand-primary)]" aria-hidden="true" /> Bill date
        </span>
        <span className="text-[12px] font-medium text-gray-700" aria-live="polite">
          {!error && `${option === "today" ? "Today" : option === "yesterday" ? "Yesterday" : "Custom date"} · ${formatBillDate(value)}`}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex max-w-full flex-wrap rounded-lg border border-gray-200 bg-white p-0.5" role="group" aria-label="Bill date options">
          {([['today', 'Today'], ['yesterday', 'Yesterday'], ['custom', 'Custom date']] as const).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={option === key}
              onClick={() => {
                if (key === "custom") chooseCustom();
                else {
                  setPickerOpen(false);
                  onOptionChange(key);
                }
              }}
              className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--brand-primary)] focus-visible:ring-offset-2 ${option === key ? "bg-[var(--brand-soft)] text-[color:var(--brand-hover)]" : "text-gray-500 hover:bg-gray-50"}`}>
              {label}
            </button>
          ))}
        </div>
        <div hidden={option !== "custom"} className="w-full min-w-0 sm:w-52">
          <CustomDateRange
            singleDate label="Custom bill date" name="date" control={control} errors={errors} size="small"
            disableFuture disabledAfter={dayjs(today)} pickerOpen={pickerOpen && option === "custom"}
            onOpenChange={setPickerOpen} onInputChange={onDateChange}
            onSingleChange={(date) => onDateChange(date?.format("YYYY-MM-DD") ?? "")}
          />
        </div>
      </div>
      <div id={`${id}-help`} aria-live="polite">
        {error ? null
          : value < today ? <p className="mt-2 rounded-lg border border-amber-100 bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-800">
            Adding a missed bill for {formatBillDate(value)}. Payments collected now will be recorded today.
          </p> : null}
      </div>
    </fieldset>
  );
}
