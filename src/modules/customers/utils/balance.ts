import { fmt } from "../../../utils/helpers";

export interface BalanceView {
  /** Always without a minus sign: the label says who owes whom. */
  amount: string;
  label: "Due" | "Advance" | "Settled";
  hint: string;
  text: string;
  badge: string;
}

/** A customer balance in words: plus is due, minus is money paid extra. */
export const describeBalance = (value: number): BalanceView => {
  const amount = `₹${fmt(Math.abs(Number(value.toFixed(2))))}`;
  if (value > 0.009) {
    return {
      amount,
      label: "Due",
      hint: "Customer has to pay",
      text: "text-red-600",
      badge: "bg-red-50 text-red-600",
    };
  }
  if (value < -0.009) {
    return {
      amount,
      label: "Advance",
      hint: "Customer paid extra",
      text: "text-blue-600",
      badge: "bg-blue-50 text-blue-600",
    };
  }
  return {
    amount: "₹0",
    label: "Settled",
    hint: "Nothing to pay",
    text: "text-emerald-600",
    badge: "bg-emerald-50 text-emerald-600",
  };
};
