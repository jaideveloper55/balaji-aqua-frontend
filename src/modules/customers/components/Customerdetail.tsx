import React, { useState } from "react";
import { Button, Tag, Tooltip } from "antd";
import {
  HiOutlineArrowLeft,
  HiOutlinePencil,
  HiOutlinePhone,
  HiOutlineMail,
  HiOutlineIdentification,
  HiOutlineLocationMarker,
  HiOutlineTruck,
  HiOutlineCreditCard,
  HiOutlineCalendar,
  HiOutlineShoppingCart,
  HiOutlineCurrencyRupee,
} from "react-icons/hi";
import { useQuery } from "@tanstack/react-query";
import CustomerTabs, { type CustomerTabKey } from "./Customertabs";
import PricingTable from "./Pricingtable";
import LedgerTable from "./Ledgertable";
import { getCustomerDetailApi } from "../api/customers.api";
import {
  STATUS_MAP,
  TYPE_MAP,
  FREQ_MAP,
  PAY_MAP,
  fmtCurrency,
  fmtShortDate,
  fmtDetailDate,
  fmtFullDate,
} from "../constants/customerDetailConstants";
import {
  InfoRow,
  InfoSection,
  DetailSkeleton,
  NotFound,
} from "../components/Customerdetailwidgets";
import CustomStatCard from "../../../components/common/CustomStatCard";
import type { CustomerDetail } from "../types/Customer";

interface CustomerDetailProps {
  customerId: string;
  onBack?: () => void;
  onEdit?: (id: string) => void;
}

const CustomerDetailPage: React.FC<CustomerDetailProps> = ({
  customerId,
  onBack,
  onEdit,
}) => {
  const [tab, setTab] = useState<CustomerTabKey>("overview");

  //  Fetch Customer Detail
  const {
    data: customer,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["getCustomerDetail", { customerId }],
    queryFn: () =>
      getCustomerDetailApi(customerId).then(
        (res) => res.data as CustomerDetail
      ),
    enabled: !!customerId,
    refetchOnWindowFocus: false,
  });

  if (isLoading) return <DetailSkeleton />;
  if (isError || !customer) return <NotFound onBack={onBack} />;

  const address = [
    customer.addressLine1,
    customer.addressLine2,
    customer.landmark ? `Near ${customer.landmark}` : null,
    customer.city,
    customer.state,
    customer.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const outstanding =
    customer.summary?.outstandingBalance ?? customer.outstandingBalance ?? 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            icon={<HiOutlineArrowLeft size={16} />}
            onClick={onBack}
            className="!rounded-xl"
          />
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-bold text-slate-800 tracking-tight">
                {customer.name}
              </h1>
              <Tag
                color={STATUS_MAP[customer.status].color}
                className="!rounded-md !font-bold !text-[11px]"
              >
                {STATUS_MAP[customer.status].label}
              </Tag>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
              {customer.customerCode} · {TYPE_MAP[customer.type]}
            </p>
          </div>
        </div>
        <Tooltip title="Edit customer details">
          <Button
            type="primary"
            icon={<HiOutlinePencil size={14} />}
            onClick={() => onEdit?.(customer.id)}
            className="!bg-[var(--brand-primary)] hover:!bg-[var(--brand-hover)] !rounded-xl !h-9 !font-semibold !shadow-sm !shadow-[color:var(--brand-200)]"
          >
            Edit Customer
          </Button>
        </Tooltip>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <CustomStatCard
          icon={<HiOutlineShoppingCart size={22} />}
          label="Total Orders"
          value={String(customer.summary?.totalOrders ?? 0)}
          color="var(--brand-primary)"
          bg="var(--brand-soft)"
          tooltip="Lifetime orders placed by this customer"
        />
        <CustomStatCard
          icon={<HiOutlineCurrencyRupee size={22} />}
          label="Outstanding"
          value={fmtCurrency(outstanding)}
          color={outstanding > 0 ? "#ef4444" : "#22c55e"}
          bg={outstanding > 0 ? "#ef444414" : "#22c55e14"}
          tooltip={
            outstanding > 0
              ? "Amount pending collection"
              : "No outstanding balance"
          }
          alert={outstanding > 0}
        />
        <CustomStatCard
          icon={<HiOutlineCalendar size={22} />}
          label="Member Since"
          value={fmtShortDate(
            customer.summary?.memberSince ?? customer.createdAt
          )}
          color="#8b5cf6"
          bg="#8b5cf614"
          tooltip={`Joined on ${fmtFullDate(
            customer.summary?.memberSince ?? customer.createdAt
          )}`}
        />
        <CustomStatCard
          icon={<HiOutlineTruck size={22} />}
          label="Last Order"
          value={
            customer.summary?.lastOrderDate
              ? fmtDetailDate(customer.summary.lastOrderDate)
              : "None"
          }
          color="#f59e0b"
          bg="#f59e0b14"
          tooltip={
            customer.summary?.lastOrderDate
              ? `Last ordered on ${fmtFullDate(customer.summary.lastOrderDate)}`
              : "No orders yet"
          }
        />
      </div>

      {/* Tabbed Content */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/50 overflow-hidden">
        <CustomerTabs activeTab={tab} onChange={setTab} />
        <div className="p-5">
          {tab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <InfoSection title="Contact">
                <InfoRow
                  icon={<HiOutlinePhone size={15} />}
                  label="Phone"
                  value={customer.phone}
                />
                <InfoRow
                  icon={<HiOutlineMail size={15} />}
                  label="Email"
                  value={customer.email || "—"}
                />
                <InfoRow
                  icon={<HiOutlineIdentification size={15} />}
                  label="GST Number"
                  value={customer.gstNumber || "—"}
                />
                <InfoRow
                  icon={<HiOutlineLocationMarker size={15} />}
                  label="Address"
                  value={address || "—"}
                />

                {customer.landmark && (
                  <InfoRow
                    icon={<HiOutlineLocationMarker size={15} />}
                    label="Landmark"
                    value={customer.landmark}
                  />
                )}
              </InfoSection>
              <InfoSection title="Account Details">
                <InfoRow
                  icon={<HiOutlineTruck size={15} />}
                  label="Delivery Frequency"
                  value={
                    customer.deliveryFrequency
                      ? FREQ_MAP[customer.deliveryFrequency]
                      : "—"
                  }
                />
                <InfoRow
                  icon={<HiOutlineCreditCard size={15} />}
                  label="Payment Mode"
                  value={
                    customer.paymentMode ? PAY_MAP[customer.paymentMode] : "—"
                  }
                />
                <InfoRow
                  icon={<HiOutlineCalendar size={15} />}
                  label="Joined"
                  value={fmtFullDate(customer.createdAt)}
                />
                {customer.notes && (
                  <InfoRow
                    icon={<HiOutlinePencil size={15} />}
                    label="Notes"
                    value={customer.notes}
                  />
                )}
              </InfoSection>
            </div>
          )}
          {tab === "pricing" && <PricingTable customerId={customerId} />}
          {tab === "ledger" && <LedgerTable customerId={customerId} />}
        </div>
      </div>
    </div>
  );
};

export default CustomerDetailPage;
