import React, { useState, useEffect, useMemo } from "react";
import { InputNumber, message } from "antd";
import { useForm } from "react-hook-form";
import dayjs, { Dayjs } from "dayjs";
import {
  HiOutlineCash,
  HiOutlineCreditCard,
  HiOutlineExclamationCircle,
  HiOutlineCheckCircle,
  HiOutlineCheck,
  HiOutlineCalendar,
  HiOutlinePause,
} from "react-icons/hi";
import { HiMiniQrCode, HiBuildingLibrary } from "react-icons/hi2";
import { Customer } from "../../types/billing";
import { formatCurrency } from "../../utils/Helpers";
import CustomModal from "../../../../components/common/CustomModal";
import CustomDateRange from "../../../../components/common/CustomDateRange";
import { formatBillDate, getKolkataDate } from "../../utils/billDate";

export interface PaymentSplit {
  mode: "CASH" | "UPI" | "BANK_TRANSFER";
  amount: number;
  referenceId?: string;
}

interface Props {
  invoiceDate: string;
  billDateError: string;
  checkoutError: string;
  open: boolean;
  isProcessing: boolean;
  selectedCustomer: Customer | null;
  paymentMode: string;
  amountReceived: number;
  grandTotal: number;
  onPaymentModeChange: (mode: string) => void;
  onAmountReceivedChange: (val: number) => void;
  onConfirm: (
    reference?: string,
    dueDate?: string,
    splits?: PaymentSplit[],
    extraPayment?: number
  ) => void;
  onClose: () => void;
  /** Park this bill and free the POS for the next customer. */
  onHold?: () => void;
  isHolding?: boolean;
}

const BUSINESS_UPI_ID = "8015929891@cnrb";
const BUSINESS_NAME = "SRIBALAJI AQUA WATER";
const BUSINESS_QR_IMAGE = "/images/bank-qr.jpeg";
const BANK_DETAILS = {
  bankName: "Canara Bank",
  accountHolder: "SRIBALAJI AQUA WATER",
  accountNumber: "64943070000322",
  ifscCode: "CNRB0016494",
};

type FormShape = { dueDate: Dayjs | null };

const DUE_PRESETS = [
  { label: "7 Days", build: () => dayjs().add(7, "day") },
  { label: "15 Days", build: () => dayjs().add(15, "day") },
  { label: "30 Days", build: () => dayjs().add(30, "day") },
  { label: "End of Month", build: () => dayjs().endOf("month") },
];

const SPLIT_ROWS: {
  mode: PaymentSplit["mode"];
  label: string;
  icon: React.ReactNode;
  needsRef: boolean;
}[] = [
  {
    mode: "CASH",
    label: "Cash",
    icon: <HiOutlineCash className="w-4 h-4 text-emerald-600" />,
    needsRef: false,
  },
  {
    mode: "UPI",
    label: "UPI",
    icon: <HiMiniQrCode className="w-4 h-4 text-[color:var(--brand-primary)]" />,
    needsRef: true,
  },
  {
    mode: "BANK_TRANSFER",
    label: "Bank",
    icon: <HiBuildingLibrary className="w-4 h-4 text-purple-600" />,
    needsRef: true,
  },
];

const PaymentModal: React.FC<Props> = ({
  invoiceDate,
  billDateError,
  checkoutError,
  open,
  isProcessing,
  selectedCustomer,
  paymentMode,
  amountReceived,
  grandTotal,
  onPaymentModeChange,
  onAmountReceivedChange,
  onConfirm,
  onClose,
  onHold,
  isHolding = false,
}) => {
  const [upiReference, setUpiReference] = useState("");
  const [upiVerified, setUpiVerified] = useState(false);
  const [isSplit, setIsSplit] = useState(false);
  const [splitAmounts, setSplitAmounts] = useState<
    Record<PaymentSplit["mode"], number>
  >({ CASH: 0, UPI: 0, BANK_TRANSFER: 0 });
  const [splitRefs, setSplitRefs] = useState<
    Record<PaymentSplit["mode"], string>
  >({ CASH: "", UPI: "", BANK_TRANSFER: "" });

  const previousDue = selectedCustomer?.outstanding ?? 0;

  const {
    control,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<FormShape>({
    defaultValues: { dueDate: dayjs().add(30, "day") },
    mode: "onChange",
  });
  const dueDate = watch("dueDate");

  const splitEntered = useMemo(
    () => splitAmounts.CASH + splitAmounts.UPI + splitAmounts.BANK_TRANSFER,
    [splitAmounts]
  );
  const splitCredit = Math.max(0, grandTotal - splitEntered);

  const splitExcess = Math.max(0, splitEntered - grandTotal);
  const splitExtraForOutstanding = useMemo(() => {
    if (splitExcess <= 0 || previousDue <= 0) return 0;
    return Math.min(splitExcess, previousDue);
  }, [splitExcess, previousDue]);
  const splitChangeToReturn = Math.max(
    0,
    splitExcess - splitExtraForOutstanding
  );
  const splitRemainingDueAfter = Math.max(
    0,
    previousDue - splitExtraForOutstanding
  );

  const extraForOutstanding = useMemo(() => {
    if (isSplit || paymentMode === "credit" || previousDue <= 0) return 0;
    const overpaid = amountReceived - grandTotal;
    if (overpaid <= 0) return 0;
    return Math.min(overpaid, previousDue);
  }, [amountReceived, grandTotal, previousDue, isSplit, paymentMode]);

  const changeToReturn = useMemo(() => {
    if (isSplit || paymentMode === "credit") return 0;
    const excess = amountReceived - grandTotal;
    if (excess <= 0) return 0;
    if (previousDue > 0) return Math.max(0, excess - previousDue);
    return excess;
  }, [amountReceived, grandTotal, previousDue, isSplit, paymentMode]);

  const remainingDueAfter = useMemo(
    () => Math.max(0, previousDue - extraForOutstanding),
    [previousDue, extraForOutstanding]
  );

  const isPartial =
    !isSplit &&
    paymentMode !== "credit" &&
    amountReceived > 0 &&
    amountReceived < grandTotal;

  const showDueDateSection =
    (!isSplit && (paymentMode === "credit" || isPartial)) ||
    (isSplit && splitCredit > 0);

  useEffect(() => {
    if (!open) {
      setUpiReference("");
      setUpiVerified(false);
      setIsSplit(false);
      setSplitAmounts({ CASH: 0, UPI: 0, BANK_TRANSFER: 0 });
      setSplitRefs({ CASH: "", UPI: "", BANK_TRANSFER: "" });
      reset({ dueDate: dayjs().add(30, "day") });
    }
  }, [open, reset]);

  useEffect(() => {
    setUpiReference("");
    setUpiVerified(false);
  }, [paymentMode]);

  const validateDueDate = () => {
    if (!dueDate) {
      message.warning("Please select a due date");
      return false;
    }
    if (dueDate.isBefore(dayjs().startOf("day"))) {
      message.warning("Due date cannot be in the past");
      return false;
    }
    return true;
  };

  const buildCappedSplits = (): PaymentSplit[] => {
    let toStrip = splitExcess;
    const capped: Record<PaymentSplit["mode"], number> = { ...splitAmounts };
    for (const row of [...SPLIT_ROWS].reverse()) {
      if (toStrip <= 0) break;
      const take = Math.min(capped[row.mode], toStrip);
      capped[row.mode] -= take;
      toStrip -= take;
    }
    return SPLIT_ROWS.filter((r) => capped[r.mode] > 0).map((r) => ({
      mode: r.mode,
      amount: capped[r.mode],
      referenceId: r.needsRef
        ? splitRefs[r.mode].trim() || undefined
        : undefined,
    }));
  };

  const handleConfirmSplit = () => {
    if (splitEntered <= 0 && splitCredit <= 0) {
      message.warning("Enter at least one payment amount");
      return;
    }
    for (const row of SPLIT_ROWS) {
      if (
        row.needsRef &&
        splitAmounts[row.mode] > 0 &&
        !splitRefs[row.mode].trim()
      ) {
        message.warning("Enter a reference for the " + row.label + " payment");
        return;
      }
    }
    if (splitCredit > 0 && !validateDueDate()) return;
    onConfirm(
      undefined,
      splitCredit > 0 ? dueDate?.toISOString() : undefined,
      buildCappedSplits(),
      splitExtraForOutstanding > 0 ? splitExtraForOutstanding : undefined
    );
  };

  const handleConfirmSingle = () => {
    if (paymentMode === "upi" && !upiVerified) {
      message.warning("Please verify the UPI payment reference first");
      return;
    }
    if (showDueDateSection && !validateDueDate()) return;
    onConfirm(
      paymentMode === "upi" || paymentMode === "bank"
        ? upiReference
        : undefined,
      showDueDateSection ? dueDate?.toISOString() : undefined,
      undefined,
      extraForOutstanding > 0 ? extraForOutstanding : undefined
    );
  };

  const handleConfirm = () =>
    isSplit ? handleConfirmSplit() : handleConfirmSingle();

  const handleVerifyUPI = () => {
    if (!upiReference.trim()) {
      message.warning("Please enter the UPI transaction reference");
      return;
    }
    if (upiReference.trim().length < 6) {
      message.warning("Transaction reference looks too short");
      return;
    }
    setUpiVerified(true);
    message.success("UPI payment verified");
  };

  const copyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(BUSINESS_UPI_ID);
      message.success("UPI ID copied!");
    } catch {
      message.info("UPI ID: " + BUSINESS_UPI_ID);
    }
  };

  const applyPreset = (build: () => Dayjs) =>
    setValue("dueDate", build(), { shouldValidate: true });
  const isPresetActive = (build: () => Dayjs) =>
    dueDate ? dueDate.isSame(build(), "day") : false;
  const dueDaysFromNow = dueDate
    ? dueDate.diff(dayjs().startOf("day"), "day")
    : 0;

  // Quick-fill buttons for Amount Received
  const quickFillOptions = useMemo(() => {
    const opts: { label: string; amount: number }[] = [];
    opts.push({
      label: "Bill (" + formatCurrency(grandTotal) + ")",
      amount: grandTotal,
    });
    if (previousDue > 0) {
      opts.push({
        label: "Bill + Due (" + formatCurrency(grandTotal + previousDue) + ")",
        amount: grandTotal + previousDue,
      });
    }
    return opts;
  }, [grandTotal, previousDue]);

  const confirmLabel = (() => {
    if (isSplit) {
      if (splitEntered > 0 && splitCredit > 0)
        return (
          "Pay " +
          formatCurrency(splitEntered) +
          " now \u00B7 " +
          formatCurrency(splitCredit) +
          " on credit"
        );
      if (splitEntered > 0) return "Confirm " + formatCurrency(splitEntered);
      return "Credit Sale " + formatCurrency(grandTotal);
    }
    if (isPartial)
      return "Pay " + formatCurrency(amountReceived) + " (Partial)";
    if (paymentMode === "credit")
      return "Confirm Credit Sale " + formatCurrency(grandTotal);
    if (extraForOutstanding > 0)
      return "Confirm " + formatCurrency(amountReceived) + " (Bill + Due)";
    return "Confirm " + formatCurrency(grandTotal);
  })();

  const confirmDisabled =
    isProcessing || Boolean(billDateError) || (!isSplit && paymentMode === "upi" && !upiVerified);

  const paymentMethods = [
    { key: "cash", label: "Cash", icon: <HiOutlineCash className="w-5 h-5" /> },
    { key: "upi", label: "UPI", icon: <HiMiniQrCode className="w-5 h-5" /> },
    {
      key: "card",
      label: "Card",
      icon: <HiOutlineCreditCard className="w-5 h-5" />,
    },
    {
      key: "bank",
      label: "Bank",
      icon: <HiBuildingLibrary className="w-5 h-5" />,
    },
    {
      key: "credit",
      label: "Credit",
      icon: <HiOutlineExclamationCircle className="w-5 h-5" />,
    },
  ];

  const modalFooter = (
    <div className="flex gap-2">
      <button
        onClick={onClose}
        disabled={isProcessing}
        className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-[13px] font-medium hover:bg-gray-50 disabled:opacity-50"
      >
        Cancel
      </button>
      {onHold && (
        <button
          type="button"
          onClick={onHold}
          disabled={isProcessing || isHolding}
          title="Park this bill and serve the next customer (F8)"
          className="shrink-0 px-4 py-2.5 rounded-xl border border-[color:var(--brand-200)] bg-[var(--brand-soft)] text-[color:var(--brand-primary)] text-[13px] font-semibold flex items-center justify-center gap-1.5 hover:border-[color:var(--brand-400)] disabled:opacity-50"
        >
          {isHolding ? (
            <span className="w-4 h-4 border-2 border-[color:var(--brand-300)] border-t-[color:var(--brand-primary)] rounded-full animate-spin" />
          ) : (
            <HiOutlinePause className="w-4 h-4" />
          )}
          Hold bill
        </button>
      )}
      <button
        onClick={handleConfirm}
        disabled={confirmDisabled}
        className={
          "flex-[2] py-2.5 rounded-xl font-semibold text-[13px] flex items-center justify-center gap-2 transition-all " +
          (confirmDisabled
            ? "bg-gray-100 text-gray-400 cursor-not-allowed"
            : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-200 active:scale-[0.98]")
        }
      >
        {isProcessing ? (
          <>
            <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <HiOutlineCheckCircle className="w-4 h-4" />
            {confirmLabel}
          </>
        )}
      </button>
    </div>
  );

  return (
    <CustomModal
      open={open}
      onClose={onClose}
      title="Process Payment"
      subtitle={
        selectedCustomer?.name ? "Bill for " + selectedCustomer.name : undefined
      }
      icon={<HiOutlineCash className="w-5 h-5" />}
      iconTone="green"
      size="lg"
      footer={modalFooter}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-[color:var(--brand-100)] bg-[var(--brand-soft)] px-4 py-3">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[color:var(--brand-primary)]">
            <HiOutlineCalendar className="h-4 w-4" aria-hidden="true" />
            Bill date: {formatBillDate(invoiceDate)}
          </div>
          {invoiceDate < getKolkataDate() && <p className="mt-1 text-[12px] text-[color:var(--brand-primary)]">
            Adding a missed bill for {formatBillDate(invoiceDate)}. Payments collected now will be recorded today.
          </p>}
        </div>
        {(checkoutError || billDateError) && <p role="alert" className="rounded-lg border border-red-100 bg-red-50 p-3 text-[12px] text-red-700">{checkoutError || billDateError}</p>}
        {/* ── Bill Summary ── */}
        <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl p-4 border border-emerald-100">
          <div className="text-[11px] text-emerald-600 font-medium uppercase tracking-wide mb-1">
            Bill For
          </div>
          <div className="text-[15px] font-bold text-gray-900 mb-2">
            {selectedCustomer?.name || "\u2014"}
          </div>
          <div className="flex justify-between items-end">
            <span className="text-[12px] text-gray-500">Current Invoice</span>
            <span className="text-2xl font-bold text-emerald-600">
              {formatCurrency(grandTotal)}
            </span>
          </div>
          {previousDue > 0 && (
            <div className="flex justify-between items-center mt-2 pt-2 border-t border-emerald-100">
              <span className="text-[11px] text-amber-600 font-medium flex items-center gap-1">
                <HiOutlineExclamationCircle className="w-3.5 h-3.5" />
                Previous outstanding
              </span>
              <span className="text-[13px] font-bold text-amber-600">
                {formatCurrency(previousDue)}
              </span>
            </div>
          )}
        </div>

        {/* ── Single / Split Toggle ── */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
          <button
            onClick={() => setIsSplit(false)}
            className={
              "flex-1 py-2 rounded-lg text-[12px] font-semibold transition-all " +
              (!isSplit ? "bg-white text-gray-900 shadow-sm" : "text-gray-500")
            }
          >
            Single Payment
          </button>
          <button
            onClick={() => setIsSplit(true)}
            className={
              "flex-1 py-2 rounded-lg text-[12px] font-semibold transition-all " +
              (isSplit ? "bg-white text-gray-900 shadow-sm" : "text-gray-500")
            }
          >
            Split Payment
          </button>
        </div>

        {/* ── SPLIT MODE ── */}
        {isSplit ? (
          <div className="space-y-3">
            <div className="text-[11px] text-gray-500">
              Enter how much was paid in each mode. Anything left over becomes
              credit.
            </div>
            {SPLIT_ROWS.map((row) => (
              <div
                key={row.mode}
                className="bg-white border border-gray-100 rounded-xl p-3 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center">
                    {row.icon}
                  </div>
                  <span className="text-[13px] font-medium text-gray-700 flex-1">
                    {row.label}
                  </span>
                  <InputNumber
                    size="middle"
                    min={0}
                    value={splitAmounts[row.mode]}
                    onChange={(v) =>
                      setSplitAmounts((prev) => ({
                        ...prev,
                        [row.mode]: v || 0,
                      }))
                    }
                    prefix={"\u20B9"}
                    className="w-32"
                  />
                </div>
                {row.needsRef && splitAmounts[row.mode] > 0 && (
                  <input
                    type="text"
                    value={splitRefs[row.mode]}
                    onChange={(e) =>
                      setSplitRefs((prev) => ({
                        ...prev,
                        [row.mode]: e.target.value,
                      }))
                    }
                    placeholder={row.label + " reference / transaction ID"}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-[12px] font-mono placeholder:text-gray-300 focus:outline-none focus:border-[color:var(--brand-400)] bg-white"
                  />
                )}
              </div>
            ))}
            <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 text-[13px]">
              <div className="flex justify-between text-gray-600">
                <span>Entered</span>
                <span className="font-semibold text-gray-900">
                  {formatCurrency(splitEntered)}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Bill total</span>
                <span className="font-semibold text-gray-900">
                  {formatCurrency(grandTotal)}
                </span>
              </div>
              <div className="h-px bg-gray-200 my-1" />
              {splitCredit > 0 && (
                <div className="flex justify-between text-amber-700 font-semibold">
                  <span>On credit (pay later)</span>
                  <span>{formatCurrency(splitCredit)}</span>
                </div>
              )}
              {splitExtraForOutstanding > 0 && (
                <>
                  <div className="h-px bg-gray-200 my-1" />
                  <div className="flex justify-between text-[color:var(--brand-hover)]">
                    <span>Toward old dues</span>
                    <span className="font-semibold">
                      {formatCurrency(splitExtraForOutstanding)}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-500 text-[11px]">
                    <span>Outstanding after</span>
                    <span className="font-medium">
                      {formatCurrency(splitRemainingDueAfter)}
                    </span>
                  </div>
                </>
              )}
              {splitChangeToReturn > 0 && (
                <>
                  <div className="h-px bg-gray-200 my-1" />
                  <div className="flex justify-between text-orange-600 font-semibold">
                    <span>Change to return</span>
                    <span>{formatCurrency(splitChangeToReturn)}</span>
                  </div>
                </>
              )}
              {splitCredit === 0 &&
                splitExtraForOutstanding === 0 &&
                splitChangeToReturn === 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold pt-1">
                    <span>Fully paid</span>
                    <span>{formatCurrency(grandTotal)}</span>
                  </div>
                )}
            </div>
          </div>
        ) : (
          /* ── SINGLE MODE ── */
          <>
            <div>
              <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                Payment Method
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {paymentMethods.map((m) => {
                  const isActive = paymentMode === m.key;
                  return (
                    <button
                      key={m.key}
                      onClick={() => onPaymentModeChange(m.key)}
                      className={
                        "p-2.5 rounded-xl border-2 flex flex-col items-center gap-1 transition-all " +
                        (isActive
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-100"
                          : "border-gray-100 hover:border-gray-200 text-gray-500")
                      }
                    >
                      {m.icon}
                      <span className="text-[10px] font-medium">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Cash: unified Amount Received with auto outstanding logic ── */}
            {paymentMode === "cash" && (
              <div className="space-y-2.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
                  Amount Received
                </label>

                {/* Quick-fill buttons */}
                <div className="flex gap-2 flex-wrap">
                  {quickFillOptions.map((opt) => (
                    <button
                      key={opt.amount}
                      onClick={() => onAmountReceivedChange(opt.amount)}
                      className={
                        "px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-all " +
                        (Math.abs(amountReceived - opt.amount) < 0.01
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-white text-gray-600 border-gray-200 hover:border-emerald-300")
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <InputNumber
                  size="large"
                  value={amountReceived}
                  onChange={(v) => onAmountReceivedChange(v || 0)}
                  prefix={"\u20B9"}
                  className="w-full"
                  autoFocus
                />

                {/* ── Live breakdown of where the money goes ── */}
                {amountReceived > 0 && (
                  <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 text-[12px]">
                    {/* Bill portion */}
                    <div className="flex justify-between text-gray-600">
                      <span>Toward this bill</span>
                      <span className="font-semibold text-gray-900">
                        {formatCurrency(Math.min(amountReceived, grandTotal))}
                      </span>
                    </div>

                    {/* Partial: customer underpaid */}
                    {isPartial && (
                      <div className="flex justify-between text-amber-600">
                        <span>Bill balance (pay later)</span>
                        <span className="font-semibold">
                          {formatCurrency(grandTotal - amountReceived)}
                        </span>
                      </div>
                    )}

                    {/* Extra going toward outstanding */}
                    {extraForOutstanding > 0 && (
                      <>
                        <div className="h-px bg-gray-200 my-1" />
                        <div className="flex justify-between text-[color:var(--brand-hover)]">
                          <span>Toward old dues</span>
                          <span className="font-semibold">
                            {formatCurrency(extraForOutstanding)}
                          </span>
                        </div>
                        <div className="flex justify-between text-gray-500 text-[11px]">
                          <span>Outstanding after</span>
                          <span className="font-medium">
                            {formatCurrency(remainingDueAfter)}
                          </span>
                        </div>
                      </>
                    )}

                    {/* Change to return */}
                    {changeToReturn > 0 && (
                      <>
                        <div className="h-px bg-gray-200 my-1" />
                        <div className="flex justify-between text-orange-600 font-semibold">
                          <span>Change to return</span>
                          <span>{formatCurrency(changeToReturn)}</span>
                        </div>
                      </>
                    )}

                    {/* Exact amount */}
                    {!isPartial &&
                      extraForOutstanding === 0 &&
                      changeToReturn === 0 && (
                        <div className="flex justify-between text-emerald-700 font-semibold pt-1">
                          <span>Exact amount</span>
                          <span>{"\u2713"}</span>
                        </div>
                      )}
                  </div>
                )}

                {/* Hint */}
                {previousDue > 0 &&
                  Math.abs(amountReceived - grandTotal) < 0.01 && (
                    <p className="text-[12px] text-gray-500">
                      Tip: Enter more than{" "}
                      <span className="font-medium text-gray-700">
                        {formatCurrency(grandTotal)}
                      </span>{" "}
                      to automatically reduce the{" "}
                      <span className="font-semibold text-red-500 pr-1">
                        {formatCurrency(previousDue)}
                      </span>
                      outstanding.
                    </p>
                  )}
              </div>
            )}

            {/* ── UPI ── */}
            {paymentMode === "upi" && (
              <div className="space-y-3">
                {!upiVerified ? (
                  <>
                    {/* ── Amount Received — same editable control as Cash mode.
            Previously this section only showed a fixed computed total
            with no way to actually change what's being collected via
            UPI (e.g. a partial UPI payment, or a customer paying a
            custom amount). Now amountReceived drives everything below,
            including what the QR code actually encodes. ── */}
                    <div className="space-y-2.5">
                      <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
                        Amount Received
                      </label>

                      <div className="flex gap-2 flex-wrap">
                        {quickFillOptions.map((opt) => (
                          <button
                            key={opt.amount}
                            onClick={() => onAmountReceivedChange(opt.amount)}
                            className={
                              "px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-all " +
                              (Math.abs(amountReceived - opt.amount) < 0.01
                                ? "bg-[var(--brand-primary)] text-[color:var(--brand-on-primary)] border-[color:var(--brand-primary)]"
                                : "bg-white text-gray-600 border-gray-200 hover:border-[color:var(--brand-300)]")
                            }
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      <InputNumber
                        size="large"
                        value={amountReceived}
                        onChange={(v) => onAmountReceivedChange(v || 0)}
                        prefix={"\u20B9"}
                        className="w-full"
                      />

                      {amountReceived > 0 && (
                        <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 text-[12px]">
                          <div className="flex justify-between text-gray-600">
                            <span>Toward this bill</span>
                            <span className="font-semibold text-gray-900">
                              {formatCurrency(
                                Math.min(amountReceived, grandTotal)
                              )}
                            </span>
                          </div>

                          {isPartial && (
                            <div className="flex justify-between text-amber-600">
                              <span>Bill balance (pay later)</span>
                              <span className="font-semibold">
                                {formatCurrency(grandTotal - amountReceived)}
                              </span>
                            </div>
                          )}

                          {extraForOutstanding > 0 && (
                            <>
                              <div className="h-px bg-gray-200 my-1" />
                              <div className="flex justify-between text-[color:var(--brand-hover)]">
                                <span>Toward old dues</span>
                                <span className="font-semibold">
                                  {formatCurrency(extraForOutstanding)}
                                </span>
                              </div>
                              <div className="flex justify-between text-gray-500 text-[11px]">
                                <span>Outstanding after</span>
                                <span className="font-medium">
                                  {formatCurrency(remainingDueAfter)}
                                </span>
                              </div>
                            </>
                          )}

                          {changeToReturn > 0 && (
                            <>
                              <div className="h-px bg-gray-200 my-1" />
                              <div className="flex justify-between text-orange-600 font-semibold">
                                <span>Change to return</span>
                                <span>{formatCurrency(changeToReturn)}</span>
                              </div>
                            </>
                          )}

                          {!isPartial &&
                            extraForOutstanding === 0 &&
                            changeToReturn === 0 && (
                              <div className="flex justify-between text-emerald-700 font-semibold pt-1">
                                <span>Exact amount</span>
                                <span>{"\u2713"}</span>
                              </div>
                            )}
                        </div>
                      )}

                      {previousDue > 0 &&
                        Math.abs(amountReceived - grandTotal) < 0.01 && (
                          <p className="text-[12px] text-gray-500">
                            Tip: Enter more than{" "}
                            <span className="font-medium text-gray-700">
                              {formatCurrency(grandTotal)}
                            </span>{" "}
                            to automatically reduce the{" "}
                            <span className="font-semibold text-red-500 pr-1">
                              {formatCurrency(previousDue)}
                            </span>
                            outstanding.
                          </p>
                        )}
                    </div>

                    <div className="bg-white rounded-xl border-2 border-[color:var(--brand-100)] p-4">
                      <div className="text-center mb-3">
                        <div className="text-[11px] font-semibold text-[color:var(--brand-primary)] uppercase tracking-wide mb-1">
                          Step 1 — Customer Scans
                        </div>
                        <div className="text-[12px] font-bold text-[color:var(--brand-primary)]">
                          {"Total: " +
                            formatCurrency(amountReceived || grandTotal)}
                        </div>
                      </div>
                      <div className="flex justify-center mb-3">
                        <img
                          src={BUSINESS_QR_IMAGE}
                          alt="UPI QR"
                          className="w-48 h-48 object-contain border border-gray-200 rounded-lg p-1"
                          onError={(e) => {
                            const total = amountReceived || grandTotal;
                            const l =
                              "upi://pay?pa=" +
                              encodeURIComponent(BUSINESS_UPI_ID) +
                              "&pn=" +
                              encodeURIComponent(BUSINESS_NAME) +
                              "&am=" +
                              total +
                              "&cu=INR";
                            (e.target as HTMLImageElement).src =
                              "https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=" +
                              encodeURIComponent(l);
                          }}
                        />
                      </div>
                      <div className="bg-gray-50 rounded-lg px-3 py-2 flex items-center justify-between">
                        <div>
                          <div className="text-[10px] text-gray-500 uppercase">
                            UPI ID
                          </div>
                          <div className="text-[13px] font-mono font-semibold">
                            {BUSINESS_UPI_ID}
                          </div>
                        </div>
                        <button
                          onClick={copyUpiId}
                          className="text-[11px] font-medium text-[color:var(--brand-primary)] hover:text-[color:var(--brand-hover)] px-2 py-1 rounded hover:bg-[var(--brand-soft)]"
                        >
                          Copy
                        </button>
                      </div>
                      <div className="text-center text-[11px] text-gray-400 mt-2">
                        Works with GPay, PhonePe, Paytm, BHIM & all UPI apps
                      </div>
                    </div>
                    <div className="bg-[color-mix(in_srgb,var(--brand-soft)_40%,transparent)] border border-[color:var(--brand-100)] rounded-xl p-3.5">
                      <div className="text-[11px] font-semibold text-[color:var(--brand-primary)] uppercase tracking-wide mb-1">
                        Step 2 — Enter Reference
                      </div>
                      <div className="text-[12px] text-gray-600 mb-2.5">
                        After customer pays, enter the UPI Transaction ID
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={upiReference}
                          onChange={(e) => setUpiReference(e.target.value)}
                          placeholder="e.g. 425912345678 or UPI Ref ID"
                          className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-[13px] font-mono placeholder:text-gray-300 focus:outline-none focus:border-[color:var(--brand-400)] bg-white"
                        />
                        <button
                          onClick={handleVerifyUPI}
                          className="px-4 py-2 rounded-lg bg-[var(--brand-primary)] text-[color:var(--brand-on-primary)] text-[12px] font-semibold hover:bg-[var(--brand-hover)] flex items-center gap-1"
                        >
                          <HiOutlineCheck className="w-4 h-4" /> Verify
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="bg-emerald-50 border-2 border-emerald-200 rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
                        <HiOutlineCheckCircle className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <div className="text-[14px] font-bold text-emerald-800">
                          Payment Verified
                        </div>
                        <div className="text-[11px] text-emerald-700">
                          {"Ref: "}
                          <span className="font-mono">{upiReference}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setUpiVerified(false);
                        setUpiReference("");
                      }}
                      className="text-[11px] text-emerald-700 underline"
                    >
                      Change reference
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ── Card ── */}
            {paymentMode === "card" && (
              <div className="bg-purple-50/40 border border-purple-100 rounded-xl p-4 text-center">
                <HiOutlineCreditCard className="w-10 h-10 text-purple-400 mx-auto mb-2" />
                <div className="text-[13px] font-semibold text-gray-800 mb-1">
                  Use POS Machine
                </div>
                <div className="text-[11px] text-gray-500">
                  Swipe customer's card on your card machine, then click Confirm
                </div>
              </div>
            )}

            {/* ── Bank Transfer ── */}
            {paymentMode === "bank" && (
              <div className="bg-indigo-50/40 border border-indigo-100 rounded-xl p-4 space-y-3">
                <div className="text-[11px] font-semibold text-indigo-600 uppercase tracking-wide">
                  Bank Details
                </div>
                <div className="grid grid-cols-2 gap-2 text-[12px]">
                  {(
                    [
                      ["Bank", BANK_DETAILS.bankName],
                      ["Account Holder", BANK_DETAILS.accountHolder],
                      ["Account No.", BANK_DETAILS.accountNumber],
                      ["IFSC", BANK_DETAILS.ifscCode],
                    ] as [string, string][]
                  ).map(([label, value]) => (
                    <div
                      key={label}
                      className="bg-white rounded-lg p-2.5 border border-indigo-100"
                    >
                      <div className="text-[10px] text-gray-400 uppercase mb-0.5">
                        {label}
                      </div>
                      <div className="font-semibold text-gray-800 text-[11px] font-mono">
                        {value}
                      </div>
                    </div>
                  ))}
                </div>
                <input
                  type="text"
                  value={upiReference}
                  onChange={(e) => setUpiReference(e.target.value)}
                  placeholder="NEFT / IMPS / RTGS reference number"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-[13px] font-mono placeholder:text-gray-300 focus:outline-none focus:border-indigo-400 bg-white"
                />
              </div>
            )}

            {/* ── Credit Sale ── */}
            {paymentMode === "credit" && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <div className="flex items-start gap-2">
                  <HiOutlineExclamationCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[13px] font-semibold text-amber-800 mb-1">
                      Credit Sale (Pay Later)
                    </div>
                    <div className="text-[11px] text-amber-700">
                      {"This invoice will be added to "}
                      <strong>{selectedCustomer?.name + "'s"}</strong>
                      {" outstanding balance."}
                      {previousDue > 0 && (
                        <span>
                          {" New outstanding: "}
                          <strong>
                            {formatCurrency(previousDue + grandTotal)}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ── Due Date Section ── */}
        {showDueDateSection && (
          <div className="bg-[color-mix(in_srgb,var(--brand-soft)_40%,transparent)] border border-[color:var(--brand-100)] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <HiOutlineCalendar className="w-4 h-4 text-[color:var(--brand-primary)]" />
              <label className="text-[11px] font-bold text-[color:var(--brand-primary)] uppercase tracking-wider">
                Payment Due By
              </label>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {DUE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => applyPreset(preset.build)}
                  className={
                    "px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-all " +
                    (isPresetActive(preset.build)
                      ? "bg-[var(--brand-primary)] text-[color:var(--brand-on-primary)] border-[color:var(--brand-primary)]"
                      : "bg-white text-gray-600 border-gray-200 hover:border-[color:var(--brand-300)]")
                  }
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <CustomDateRange
              name="dueDate"
              control={control}
              errors={errors}
              size="large"
              isrequired
              rules={{ required: "Due date is required" }}
            />
            {dueDate && (
              <div className="text-[11px] text-gray-500">
                {dueDaysFromNow === 0
                  ? "Due today"
                  : "Due in " +
                    dueDaysFromNow +
                    " day" +
                    (dueDaysFromNow === 1 ? "" : "s") +
                    " \u00B7 " +
                    dueDate.format("dddd, DD MMM YYYY")}
              </div>
            )}
          </div>
        )}
      </div>
    </CustomModal>
  );
};

export default PaymentModal;
