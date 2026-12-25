import React from "react";
import { Button, Skeleton } from "antd";
import { useForm } from "react-hook-form";
import { HiOutlinePlus, HiOutlineUser } from "react-icons/hi";
import CustomInput from "../../../components/common/CustomInput";
import CustomModal from "../../../components/common/CustomModal";
import { useCustomerJarEntries, useJarActions } from "../hooks/useJarTracking";
import type { CustomerJarRow } from "../types/JarTracking";
import { daysAgoText, formatDate, jars } from "../utils/jarFormat";
import { EntryPill, JarCounts, StatusPill } from "./JarPills";

interface Props {
  customer: CustomerJarRow;
  onClose: () => void;
  onRecord: () => void;
}

const CustomerJarModal: React.FC<Props> = ({ customer, onClose, onRecord }) => {
  const { data: history, isError } = useCustomerJarEntries(customer.id);
  const { setLimit } = useJarActions();
  const { control, handleSubmit } = useForm({ values: { limit: String(customer.jarLimit ?? "") } });
  // Empty or 0 = no limit
  const saveLimit = handleSubmit(({ limit }) =>
    setLimit.mutate({ id: customer.id, limit: Number(limit) || null }),
  );

  const facts = [
    { label: "Holding now", value: jars(customer.held), hint: customer.jarLimit ? `Limit ${customer.jarLimit}` : "No limit set" },
    {
      label: "Last given",
      value: customer.lastGiven ? daysAgoText(customer.lastGiven.date) : "Never",
      hint: customer.lastGiven ? jars(customer.lastGiven.count) : "",
    },
    {
      label: "Last collected",
      value: customer.lastCollected ? daysAgoText(customer.lastCollected.date) : "Never",
      hint: customer.lastCollected ? jars(customer.lastCollected.count) : "",
    },
  ];

  return (
    <CustomModal
      open
      onClose={onClose}
      size="2xl"
      title={customer.name}
      subtitle={[customer.area, customer.phone].filter(Boolean).join(" · ")}
      icon={<HiOutlineUser className="w-5 h-5" />}
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} className="!rounded-xl !h-10">
            Close
          </Button>
          <Button
            type="primary"
            icon={<HiOutlinePlus size={15} />}
            onClick={onRecord}
            className="!rounded-xl !h-10 !font-semibold"
          >
            Record jars
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {facts.map((f) => (
            <div key={f.label} className="rounded-xl border border-slate-200 bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">{f.label}</dt>
              <dd className="text-base font-bold text-slate-900 mt-0.5">{f.value}</dd>
              <dd className="text-xs text-slate-500">{f.hint}</dd>
            </div>
          ))}
        </dl>

        <form onSubmit={saveLimit} className="flex items-end gap-2">
          <CustomInput
            name="limit"
            label="Most jars they should hold"
            placeholder="No limit"
            control={control}
            transformValue={(v) => v.replace(/\D/g, "").slice(0, 5)}
            className="flex-1 sm:max-w-[220px]"
          />
          <Button htmlType="submit" loading={setLimit.isPending} className="!rounded-xl">
            Save limit
          </Button>
        </form>

        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-slate-800">Jar history</h3>
            <StatusPill status={customer.status} />
          </div>
          {isError && <p className="text-sm text-red-600">Could not load the history. Close this and try again.</p>}
          {!history && !isError && <Skeleton active paragraph={{ rows: 4 }} title={false} />}
          {history?.length === 0 && <p className="text-sm text-slate-500">No jars given or collected yet.</p>}
          {!!history?.length && <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {history.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs text-slate-500">
                    {formatDate(entry.date)}
                    {entry.driver && ` · ${entry.driver}`}
                    {entry.billNo && ` · Bill ${entry.billNo}`}
                    {entry.notes && ` · ${entry.notes}`}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.type !== "visit" && <EntryPill type={entry.type} />}
                    <JarCounts entry={entry} />
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-slate-900 tabular-nums">{entry.balance}</p>
                  <p className="text-[11px] text-slate-500">held after</p>
                </div>
              </li>
            ))}
          </ul>}
        </div>
      </div>
    </CustomModal>
  );
};

export default CustomerJarModal;
