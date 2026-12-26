export interface ClosingTotals {
  invoiceCount: number;
  totalBilled: number;
  cash: number;
  upi: number;
  card: number;
  bank: number;
  totalCollected: number;
  creditSales: number;
  oldBalance: number;
  newBalance: number;
  adjustments: number;
}

export interface ClosingCustomer extends ClosingTotals {
  id: string;
  customerId: string | null;
  customerName: string;
  customerCode: string | null;
  isWalkIn: boolean;
  deliveryOrderNos?: string[];
}

export interface DayClosingResponse {
  period: { from: string; to: string; isRange: boolean; allTime: false };
  date: string;
  invoices: { count: number; totalBilled: number; totalPending: number };
  payments: {
    CASH: number;
    UPI: number;
    CARD: number;
    BANK_TRANSFER: number;
    total: number;
  };
  creditSales: number;
  customerWiseSales: ClosingCustomer[];
  customerTotals: ClosingTotals;
}

export interface ClosingCustomerView {
  id: string;
  name: string;
  customerCode: string | null;
  totalAmount: number;
  cashAmount: number;
  upiAmount: number;
  bankAmount: number;
  cardAmount: number;
  collectedAmount: number;
  creditAmount: number;
  invoiceCount: number;
  previousOutstanding: number;
  newOutstanding: number;
  adjustments: number;
  deliveryOrderNos?: string[];
}
