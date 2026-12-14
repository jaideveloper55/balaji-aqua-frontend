import { useEffect, useRef, type FormEvent } from "react";
import dayjs, { type Dayjs } from "dayjs";
import { useForm } from "react-hook-form";
import { HiOutlineCheck, HiOutlineExclamationCircle, HiOutlinePencilAlt, HiOutlineShieldCheck, HiOutlineTrash } from "react-icons/hi";
import CustomModal from "../../../../components/common/CustomModal";
import CustomInput from "../../../../components/common/CustomInput";
import CustomSelect from "../../../../components/common/CustomSelect";
import CustomTextArea from "../../../../components/common/Customtextarea";
import CustomDateRange from "../../../../components/common/CustomDateRange";
import type { UpdatePaymentPayload } from "../../api/billing.api";
import type { PaymentEntry } from "../../types/billing";
import { formatCurrency } from "../../utils/Helpers";
import { getKolkataDate } from "../../utils/billDate";
import { validatePaymentAmount, validatePaymentDate } from "../../utils/paymentActions";

export interface PaymentActionTarget {
  payment: PaymentEntry;
  action: "edit" | "delete";
}

interface Props {
  target: PaymentActionTarget;
  isPending: boolean;
  onClose: () => void;
  onSave: (data: UpdatePaymentPayload) => void;
  onDelete: () => void;
}

interface FormValues {
  amount: string;
  adjustInvoiceTotal: boolean;
  paymentMode: UpdatePaymentPayload["paymentMode"];
  referenceId: string;
  notes: string;
  paymentDate: Dayjs | null;
}

const PAYMENT_MODES = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "BANK_TRANSFER", label: "Bank transfer" },
  { value: "CARD", label: "Card" },
];
const MODE_VALUES: Record<string, string> = {
  Cash: "CASH", UPI: "UPI", "Bank Transfer": "BANK_TRANSFER", Card: "CARD",
};

const PaymentActionModal = ({ target, isPending, onClose, onSave, onDelete }: Props) => {
  const { payment, action } = target;
  const isDelete = action === "delete";
  const deletesSale = isDelete && !!payment.invoiceId;
  const paymentDateInput = useRef("");
  const { control, handleSubmit, reset, trigger, register, watch, formState: { errors, isDirty } } = useForm<FormValues>({
    mode: "onChange",
  });

  useEffect(() => {
    const rawDate = payment.paymentDateRaw ?? "";
    const parsedDate = new Date(rawDate);
    const date = rawDate.length === 10 ? rawDate :
      Number.isNaN(parsedDate.getTime()) ? "" : getKolkataDate(parsedDate);
    paymentDateInput.current = date;
    reset({
      amount: String(payment.amount),
      adjustInvoiceTotal: payment.canAdjustInvoiceTotal === true,
      paymentMode: (payment.paymentModeRaw ?? MODE_VALUES[payment.mode] ?? "") as FormValues["paymentMode"],
      referenceId: payment.reference,
      notes: payment.notes,
      paymentDate: validatePaymentDate(date) === true ? dayjs(date) : null,
    });
  }, [payment, reset]);

  const adjustInvoiceTotal = watch("adjustInvoiceTotal");
  const enteredAmount = watch("amount");
  const canCorrectInvoice = payment.canAdjustInvoiceTotal === true;
  const correctionPending = canCorrectInvoice && adjustInvoiceTotal && payment.invoiceTotal !== payment.amount;
  const canSave = isDirty || correctionPending;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    void handleSubmit((values) => {
      if (isPending || !canSave) return;
      onSave({
        amount: Number(values.amount),
        adjustInvoiceTotal: canCorrectInvoice && values.adjustInvoiceTotal,
        paymentMode: values.paymentMode,
        referenceId: values.referenceId.trim(),
        notes: values.notes.trim(),
        paymentDate: paymentDateInput.current,
      });
    })(event);
  };

  return (
    <CustomModal
      open
      onClose={() => { if (!isPending) onClose(); }}
      title={isDelete ? (deletesSale ? "Delete invoice and payments?" : "Delete payment?") : "Edit payment"}
      subtitle={isDelete ? (deletesSale ? "Remove this sale from billing and day closing" : "Review the payment before deleting") : "Correct the recorded payment details"}
      icon={isDelete ? <HiOutlineTrash size={22} /> : <HiOutlinePencilAlt size={22} />}
      iconTone={isDelete ? "red" : "blue"}
      size={isDelete ? "lg" : "xl"}
      closeOnOverlayClick={false}
      closeOnEsc={!isPending}
      showCloseButton={!isPending}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <HiOutlineShieldCheck className="h-4 w-4" /> Super Admin only
          </span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} disabled={isPending}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-50">
              Cancel
            </button>
            <button type={isDelete ? "button" : "submit"} form={isDelete ? undefined : "edit-payment-form"}
              onClick={isDelete ? onDelete : undefined} disabled={isPending || (!isDelete && !canSave)} aria-busy={isPending}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${isDelete ? "bg-red-600 hover:bg-red-700 focus-visible:ring-red-500" : "bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] focus-visible:ring-[color:var(--brand-primary)]"}`}>
              {isPending ? <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> :
                isDelete ? <HiOutlineTrash className="h-4 w-4" /> : <HiOutlineCheck className="h-4 w-4" />}
              {isPending ? (isDelete ? "Deleting…" : "Saving…") : (isDelete ? (deletesSale ? "Delete invoice & payments" : "Delete payment") : "Save changes")}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="break-all font-mono text-sm font-semibold text-slate-900">{payment.paymentNo}</p>
              <p className="mt-1 break-words text-sm text-slate-600">{payment.customerName || "Walk-in customer"}</p>
            </div>
            <span className="text-xl font-bold text-slate-900">{formatCurrency(payment.amount)}</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-200 pt-3 text-xs text-slate-500">
            <span>Invoice: <strong className="font-medium text-slate-700">{payment.invoiceNo}</strong></span>
            <span>{payment.mode} · {payment.date}</span>
          </div>
        </div>

        {isDelete ? (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <HiOutlineExclamationCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="text-sm text-red-800">
              <p className="font-semibold">{deletesSale ? "The linked invoice and all its payments will be permanently deleted." : "This payment will be permanently deleted."}</p>
              <p className="mt-1 leading-relaxed">{deletesSale ? "Product stock will be restored, customer dues corrected, and daily totals and closing balances recalculated. This removes every payment against the invoice. This action cannot be undone." : "Customer dues and closing balances will be recalculated. This action cannot be undone."}</p>
            </div>
          </div>
        ) : (
          <form id="edit-payment-form" onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CustomInput name="amount" control={control} errors={errors} label="Amount (₹)" isrequired
                numbersOnly size="large" autoFocus disabled={isPending}
                rules={{ required: "Enter the payment amount.", validate: validatePaymentAmount }} />
              <div className="pt-1">
                <CustomDateRange singleDate name="paymentDate" control={control} errors={errors} label="Payment date"
                  isrequired size="large" disabled={isPending}
                  rules={{ required: "Choose the payment date.", validate: () => validatePaymentDate(paymentDateInput.current) }}
                  onInputChange={(value) => { paymentDateInput.current = value; void trigger("paymentDate"); }}
                  onSingleChange={(date) => { paymentDateInput.current = date?.format("YYYY-MM-DD") ?? ""; void trigger("paymentDate"); }} />
              </div>
            </div>
            {canCorrectInvoice && (
              <div className="rounded-xl border border-[color:var(--brand-200)] bg-[var(--brand-soft)] p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="checkbox" {...register("adjustInvoiceTotal")} disabled={isPending}
                    className="mt-1 h-4 w-4 rounded border-slate-300 accent-[var(--brand-primary)]" />
                  <span>
                    <span className="block text-sm font-semibold text-slate-900">Also update invoice total</span>
                    <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                      {adjustInvoiceTotal
                        ? "The invoice total will match this payment and be marked Paid with zero balance. Item quantities and stock stay unchanged."
                        : "Only the payment will change. The invoice total stays the same and any remaining amount stays outstanding."}
                    </span>
                  </span>
                </label>
                {adjustInvoiceTotal && validatePaymentAmount(enteredAmount ?? "") === true && (
                  <p className="mt-3 border-t border-[color:var(--brand-200)] pt-3 text-sm text-[color:var(--brand-primary)]">
                    Invoice total: <strong>{formatCurrency(Number(enteredAmount))}</strong> · Balance: <strong>₹0</strong> · Paid
                  </p>
                )}
              </div>
            )}
            <CustomSelect name="paymentMode" control={control} errors={errors} label="Payment mode" isrequired
              placeholder="Select payment mode" options={PAYMENT_MODES} size="large" disabled={isPending}
              rules={{ required: "Select a payment mode.", validate: (value) => PAYMENT_MODES.some((mode) => mode.value === value) || "Select a supported payment mode." }} />
            <CustomInput name="referenceId" control={control} errors={errors} label="Reference / transaction ID"
              placeholder="UPI reference or bank transaction ID" size="large" disabled={isPending} />
            <CustomTextArea name="notes" control={control} errors={errors} label="Notes" disabled={isPending}
              placeholder="Add a note explaining the correction…" rows={3} showCount />
          </form>
        )}
      </div>
    </CustomModal>
  );
};

export default PaymentActionModal;
