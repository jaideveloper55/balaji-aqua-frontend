import React, { useRef, useState } from "react";
import { Button } from "antd";
import dayjs from "dayjs";
import { useForm, useWatch } from "react-hook-form";
import { HiOutlineArrowRight, HiOutlineExclamation, HiOutlinePlus, HiOutlineTruck } from "react-icons/hi";
import { TbBottle } from "react-icons/tb";
import CustomDateRange from "../../../components/common/CustomDateRange";
import CustomInput from "../../../components/common/CustomInput";
import CustomModal from "../../../components/common/CustomModal";
import CustomSelect from "../../../components/common/CustomSelect";
import CustomTabs from "../../../components/common/CustomTabs";
import CustomTextArea from "../../../components/common/Customtextarea";
import { apiErrorMessage } from "../../delivery/api/Delivery.api";
import type { CustomerJarRow, JarApiError, JarDriver, NewJarEntry, RecordJarsForm, RecordMode } from "../types/JarTracking";
import { PLANT } from "../constants/jarConstants";
import { jars } from "../utils/jarFormat";

interface Props {
  customers: CustomerJarRow[];
  drivers: JarDriver[];
  inPlant: number;
  initialCustomerId?: string;
  /** Rejects with the API's error when the jars don't add up. */
  onSave: (entries: NewJarEntry[]) => Promise<unknown>;
  saving: boolean;
  onClose: () => void;
}

const MODES = [
  { key: "visit", label: "Delivery", icon: <HiOutlineTruck size={15} /> },
  { key: "loss", label: "Damage/loss", icon: <HiOutlineExclamation size={15} /> },
  { key: "added", label: "New jars", icon: <HiOutlinePlus size={15} /> },
];

const LOSS_OPTIONS = [
  { value: "damaged", label: "Damaged" },
  { value: "lost", label: "Lost" },
];

const digits = (value: string) => value.replace(/\D/g, "").slice(0, 5);
const count = (value?: string) => Number(value || 0);
const atLeastOne = (value: string) => count(value) > 0 || "Enter at least 1 jar";

const QuickFill: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className="mt-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:border-[color:var(--brand-primary)] hover:text-[color:var(--brand-primary)]"
  >
    {children}
  </button>
);

const RecordJarsModal: React.FC<Props> = ({
  customers,
  drivers,
  inPlant,
  initialCustomerId,
  onSave,
  saving,
  onClose,
}) => {
  const [mode, setMode] = useState<RecordMode>("visit");
  // `saving` updates a render late, so a fast double click needs this to not save twice.
  const busy = useRef(false);
  const {
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    reset,
    getValues,
    formState: { errors },
  } = useForm<RecordJarsForm>({
    defaultValues: {
      customerId: initialCustomerId ?? "",
      given: "",
      collected: "",
      driverId: "",
      lossType: "damaged",
      lossPlace: initialCustomerId ?? "",
      quantity: "",
      date: dayjs(),
      collectedDate: dayjs(),
      notes: "",
    },
  });

  const [customerId, given, collected] = useWatch({
    control,
    name: ["customerId", "given", "collected"],
  });
  const customer = customers.find((c) => c.id === customerId);
  const after = customer ? customer.held + count(given) - count(collected) : 0;

  const plantCount = Math.max(0, inPlant);
  const customerOptions = customers.map((c) => ({
    value: c.id,
    label: `${c.name}${c.area && ` · ${c.area}`} (${jars(c.held)})`,
  }));

  const fill = (field: "given" | "collected", value: number) => {
    setValue(field, String(value), { shouldDirty: true });
    clearErrors(field);
  };

  const save = (addAnother: boolean) =>
    handleSubmit(async (form) => {
      const entry: NewJarEntry = {
        date: form.date?.format("YYYY-MM-DD") ?? "",
        type: mode === "loss" ? form.lossType : mode,
        notes: form.notes.trim(),
      };
      let entries = [entry];
      if (mode === "visit") {
        entry.customerId = form.customerId;
        entry.driverId = form.driverId || undefined;
        entry.given = count(form.given);
        entry.collected = count(form.collected);
        if (!entry.given && !entry.collected) {
          setError("given", { message: "Enter jars given, jars collected, or both" });
          return;
        }
        // Given and collected on different days are two moves in the history.
        const collectedOn = form.collectedDate?.format("YYYY-MM-DD") ?? "";
        if (!entry.given) entry.date = collectedOn;
        else if (entry.collected && collectedOn !== entry.date) {
          entries = [
            { ...entry, collected: 0 },
            { ...entry, given: 0, date: collectedOn },
          ];
        }
      } else {
        entry.quantity = count(form.quantity);
        if (mode === "loss" && form.lossPlace !== PLANT) entry.customerId = form.lossPlace;
      }

      if (busy.current) return;
      busy.current = true;
      try {
        await onSave(entries);
      } catch (err) {
        const { where } = err as JarApiError;
        const field = mode !== "visit" ? "quantity" : where === "customer" ? "collected" : "given";
        setError(field, { message: apiErrorMessage(err, "Could not save. Please try again.") });
        return;
      } finally {
        busy.current = false;
      }
      if (!addAnother) return onClose();
      // Keep the dates and driver: the next stop is usually on the same trip.
      reset({
        ...getValues(),
        customerId: "",
        lossPlace: "",
        given: "",
        collected: "",
        quantity: "",
        notes: "",
      });
    });

  const changeMode = (key: string) => {
    clearErrors();
    setMode(key as RecordMode);
  };

  return (
    <CustomModal
      open
      onClose={onClose}
      closeOnOverlayClick={false}
      size="xl"
      title="Record jars"
      subtitle={`${jars(plantCount)} in the plant now`}
      icon={<TbBottle className="w-5 h-5" />}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={onClose} className="!hidden sm:!inline-flex !rounded-xl !h-10">
            Cancel
          </Button>
          <Button onClick={save(true)} disabled={saving} className="!rounded-xl !h-10">
            Save & add another
          </Button>
          <Button type="primary" onClick={save(false)} loading={saving} className="!rounded-xl !h-10 !font-semibold">
            Save
          </Button>
        </div>
      }
    >
      <form
        className="space-y-4"
        onKeyDown={(e) => {
          // Enter in a date box confirms the date; it must not save the form too.
          if (e.key === "Enter" && (e.target as HTMLElement).closest(".ant-picker")) e.preventDefault();
        }}
        onSubmit={(e) => {
          e.preventDefault();
          void save(false)();
        }}
      >
        <CustomTabs items={MODES} activeKey={mode} onChange={changeMode} />

        {mode === "visit" && (
          <React.Fragment key="visit">
            <CustomSelect
              name="customerId"
              label="Customer"
              isrequired
              showSearch
              optionFilterProp="label"
              placeholder="Search customer or area"
              control={control}
              errors={errors}
              options={customerOptions}
              rules={{ required: "Choose a customer" }}
            />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <CustomInput
                  name="given"
                  label="Full jars given"
                  placeholder="0"
                  size="large"
                  control={control}
                  errors={errors}
                  transformValue={digits}
                />
                {customer?.lastGiven && (
                  <QuickFill onClick={() => fill("given", customer.lastGiven!.count)}>
                    Same as last time: {customer.lastGiven.count}
                  </QuickFill>
                )}
              </div>
              <div>
                <CustomInput
                  name="collected"
                  label="Empty jars collected"
                  placeholder="0"
                  size="large"
                  control={control}
                  errors={errors}
                  transformValue={digits}
                />
                {customer && customer.held > 0 && (
                  <QuickFill onClick={() => fill("collected", customer.held)}>
                    All of them: {customer.held}
                  </QuickFill>
                )}
              </div>
              <div>
                <CustomDateRange
                  singleDate
                  disableFuture
                  name="date"
                  label="Given date"
                  control={control}
                  errors={errors}
                  rules={{
                    validate: (date, form) =>
                      !!date || !count(form.given) || "Choose the day they were given",
                  }}
                />
              </div>
              <div>
                <CustomDateRange
                  singleDate
                  disableFuture
                  name="collectedDate"
                  label="Collected date"
                  control={control}
                  errors={errors}
                  rules={{
                    validate: (date, form) =>
                      !!date || !count(form.collected) || "Choose the day they came back",
                  }}
                />
              </div>
            </div>

            {customer && (
              <div
                aria-live="polite"
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"
              >
                <span>
                  Holding now <strong className="text-slate-900 tabular-nums">{customer.held}</strong>
                </span>
                <HiOutlineArrowRight className="text-slate-400 shrink-0" />
                <span className="text-right">
                  After saving{" "}
                  <strong className={`tabular-nums ${after < 0 ? "text-red-600" : "text-slate-900"}`}>
                    {after}
                  </strong>
                  {customer.jarLimit !== null && after > customer.jarLimit && (
                    <span className="block text-xs font-semibold text-amber-700">
                      Over their limit of {customer.jarLimit}
                    </span>
                  )}
                </span>
              </div>
            )}
          </React.Fragment>
        )}

        {mode === "loss" && (
          <React.Fragment key="loss">
            <CustomSelect
              name="lossPlace"
              label="Where did it happen?"
              isrequired
              showSearch
              optionFilterProp="label"
              placeholder="Choose the plant or a customer"
              control={control}
              errors={errors}
              options={[{ value: PLANT, label: `In our plant (${jars(plantCount)})` }, ...customerOptions]}
              rules={{ required: "Choose where it happened" }}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CustomSelect
                name="lossType"
                label="What happened?"
                isrequired
                placeholder="Damaged or lost"
                control={control}
                errors={errors}
                options={LOSS_OPTIONS}
                rules={{ required: "Choose damaged or lost" }}
              />
              <CustomInput
                name="quantity"
                label="Number of jars"
                isrequired
                placeholder="0"
                control={control}
                errors={errors}
                rules={{ validate: atLeastOne }}
                transformValue={digits}
              />
            </div>
          </React.Fragment>
        )}

        {mode === "added" && (
          <CustomInput
            key="added"
            name="quantity"
            label="Number of new jars"
            isrequired
            placeholder="0"
            size="large"
            control={control}
            errors={errors}
            rules={{ validate: atLeastOne }}
            transformValue={digits}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {mode === "visit" ? (
            <CustomSelect
              name="driverId"
              label="Driver"
              placeholder="Who delivered?"
              control={control}
              errors={errors}
              options={drivers.map((d) => ({ value: d.id, label: d.name }))}
            />
          ) : (
            <CustomDateRange
              singleDate
              disableFuture
              name="date"
              label="Date"
              isrequired
              control={control}
              errors={errors}
              rules={{ required: "Choose a date" }}
            />
          )}
        </div>
        <CustomTextArea
          name="notes"
          label="Notes"
          placeholder="Anything worth remembering (optional)"
          rows={2}
          maxLength={150}
          control={control}
          errors={errors}
        />
        {/* Lets Enter save the form; the visible buttons sit in the footer. */}
        <button type="submit" hidden aria-hidden tabIndex={-1} />
      </form>
    </CustomModal>
  );
};

export default RecordJarsModal;
