import { useQuery } from "@tanstack/react-query";
import { Button, Checkbox, Skeleton } from "antd";
import { useForm, useWatch } from "react-hook-form";
import CustomInput from "../../../components/common/CustomInput";
import CustomSelect from "../../../components/common/CustomSelect";
import { getRouteCustomersApi } from "../api/Routes.api";
import type { RouteStop } from "../types/Routes";

interface Props {
  stops: RouteStop[];
  /** customer id -> name of another route they are already on. */
  otherRoutes: Map<string, string>;
  onChange: (stops: RouteStop[]) => void;
}

/** Tick customers to put them on the route. Ticked ones go to the end of the list. */
const Routecustomerpicker = ({ stops, otherRoutes, onChange }: Props) => {
  // Its own small form, so searching doesn't count as an unsaved change to the route.
  const {
    control,
    formState: { errors },
  } = useForm({ defaultValues: { customerSearch: "", customerArea: "" } });
  const { customerSearch, customerArea } = useWatch({ control });

  const { data: customers = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["customer-picker", "routes"],
    staleTime: 1000 * 60,
    queryFn: getRouteCustomersApi,
  });

  const areas = [...new Set(customers.map((c) => c.area).filter(Boolean))].sort();
  const term = (customerSearch ?? "").trim().toLowerCase();
  const phone = term.replace(/\s/g, ""); // "98765 43203" still matches
  const visible = customers.filter(
    (c) =>
      (!customerArea || c.area === customerArea) &&
      (!term ||
        c.name.toLowerCase().includes(term) ||
        c.area.toLowerCase().includes(term) ||
        c.phone.includes(phone)),
  );

  const picked = new Set(stops.map((s) => s.id));
  const allPicked = visible.length > 0 && visible.every((c) => picked.has(c.id));

  const toggle = (c: RouteStop) =>
    onChange(picked.has(c.id) ? stops.filter((s) => s.id !== c.id) : [...stops, c]);
  const toggleVisible = () => {
    const ids = new Set(visible.map((c) => c.id));
    onChange(
      allPicked
        ? stops.filter((s) => !ids.has(s.id))
        : [...stops, ...visible.filter((c) => !picked.has(c.id))],
    );
  };

  return (
    <div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <CustomInput
          name="customerSearch"
          control={control}
          iconType="search"
          size="large"
          placeholder="Search name, phone or area"
        />
        <CustomSelect
          name="customerArea"
          control={control}
          errors={errors}
          size="large"
          showSearch
          placeholder="All areas"
          options={areas.map((a) => ({ value: a, label: a }))}
        />
      </div>

      <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {visible.length > 0 && (
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3 py-2 text-xs">
            <span className="text-slate-500">
              {visible.length} {visible.length === 1 ? "customer" : "customers"}
            </span>
            <button
              type="button"
              onClick={toggleVisible}
              className="py-1 font-semibold text-blue-600 hover:underline"
            >
              {allPicked ? "Untick all" : "Tick all"}
            </button>
          </div>
        )}

        <div className="max-h-72 overflow-y-auto p-1.5">
          {isLoading ? (
            <Skeleton active title={false} paragraph={{ rows: 5 }} className="p-2" />
          ) : isError ? (
            <div className="px-3 py-6 text-center text-sm text-slate-600">
              <p className="mb-2">Couldn't load the customers.</p>
              <Button size="small" onClick={() => refetch()}>
                Try again
              </Button>
            </div>
          ) : visible.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-slate-500">
              {customers.length === 0
                ? "No active customers yet. Add them in Customer Management."
                : "No customer matches. Try another name or area."}
            </p>
          ) : (
            visible.map((c) => {
              const other = otherRoutes.get(c.id);
              return (
                <Checkbox
                  key={c.id}
                  checked={picked.has(c.id)}
                  onChange={() => toggle(c)}
                  className={`!flex !w-full !items-center !rounded-lg !px-2.5 !py-2 [&>span:last-child]:min-w-0 [&>span:last-child]:flex-1 ${
                    picked.has(c.id) ? "!bg-blue-50" : "hover:!bg-slate-50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">
                        {c.name}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {[c.phone, c.area].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    {other && (
                      <span className="max-w-[45%] shrink-0 truncate rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                        In {other}
                      </span>
                    )}
                  </span>
                </Checkbox>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default Routecustomerpicker;
