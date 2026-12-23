import React from "react";
import { useForm } from "react-hook-form";
import dayjs from "dayjs";
import { HiOutlineCalendar } from "react-icons/hi";
import CustomTabs from "../../../../components/common/CustomTabs";
import CustomDateRange from "../../../../components/common/CustomDateRange";
import { PERIOD_OPTIONS } from "../../constants/Reports.constants";
import { ReportPeriod } from "../../types/Reports";
import type { DateRange } from "../../hooks/useReports";

interface Props {
  period: ReportPeriod;
  onPeriodChange: (p: ReportPeriod) => void;
  customRange: DateRange;
  onCustomRange: (range: DateRange) => void;
  days: number;
}

interface FilterForm {
  dateRange: DateRange;
}

const fmt = (d: dayjs.Dayjs) => d.format("D MMM YYYY");

const ReportFilters: React.FC<Props> = ({
  period,
  onPeriodChange,
  customRange,
  onCustomRange,
  days,
}) => {
  const {
    control,
    formState: { errors },
  } = useForm<FilterForm>({ defaultValues: { dateRange: customRange } });

  const end =
    period === "custom" && customRange?.[1] ? customRange[1] : dayjs();
  const rangeLabel =
    days <= 0
      ? "Pick a start and end date"
      : days === 1
      ? fmt(end)
      : `${fmt(end.subtract(days - 1, "day"))} – ${fmt(end)}`;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 print:hidden">
      <div className="flex flex-col xl:flex-row xl:items-center gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[var(--brand-soft)] ring-1 ring-[color:var(--brand-100)] text-[color:var(--brand-primary)] flex items-center justify-center">
            <HiOutlineCalendar size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-800 leading-tight">
              Report period
              {days > 1 && (
                <span className="ml-2 px-1.5 py-0.5 rounded-md bg-slate-100 text-[11px] font-semibold text-slate-600 tabular-nums">
                  {days} days
                </span>
              )}
            </p>
            <p className="text-xs text-slate-500 mt-1 whitespace-nowrap tabular-nums">
              {rangeLabel}
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-x-auto">
          <CustomTabs
            items={PERIOD_OPTIONS.map((o) => ({ key: o.value, label: o.label }))}
            activeKey={period}
            onChange={(k) => onPeriodChange(k as ReportPeriod)}
            className="min-w-[560px]"
          />
        </div>

        {period === "custom" && (
          <div className="w-full xl:w-72 shrink-0">
            <CustomDateRange
              name="dateRange"
              control={control}
              errors={errors}
              placeholder={["From", "To"]}
              size="large"
              disableFuture
              onChange={onCustomRange}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportFilters;
