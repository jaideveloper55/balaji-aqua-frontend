import { useOrgConfig } from "../../../config/OrgThemeContext";
import { useState, useRef, useMemo, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { HiOutlineExclamation } from "react-icons/hi";
import {
  HiBanknotes,
  HiClipboardDocumentList,
  HiCreditCard,
  HiMiniChartBarSquare,
  HiReceiptPercent,
} from "react-icons/hi2";
import {
  Customer,
  Invoice,
  PaymentEntry,
  TabKey,
  TabDef,
  CustomerMode,
} from "../types/billing";
import { formatCurrency, getTodayString } from "../utils/Helpers";
import { useBillDate } from "../hooks/useBillDate";
import { getInvoiceDates, getPaymentDates, validateBillDate } from "../utils/billDate";
import PageHeader from "../components/PageHeader";
import POSTab from "../components/tabs/Postab";
import InvoicesTab from "../components/tabs/Invoices";
import type { BillSource } from "../components/SourceFilter";
import PaymentsTab, { DateRange } from "../components/tabs/Payments";
import OutstandingTab from "../components/tabs/Outstanding";
import CollectionTab from "../components/tabs/Collection";
import { PettyCashRow } from "../components/DayClosingReport";
import CustomerPickerModal from "../components/modals/Customerpickermodal";
import QuickAddCustomerModal from "../components/modals/Quickaddcustomermodal";
import PaymentModal from "../components/modals/Paymentmodal";
import InvoiceDetailDrawer from "../components/drawers/Invoicedetaildrawer";
import AddPaymentDrawer from "../components/drawers/Addpaymentdrawer";
import ExportDrawer from "../components/drawers/Exportdrawer";
import dayjs from "dayjs";
import {
  errorNotification,
  successNotification,
  warningNotification,
} from "../../../components/common/Notification";
import CustomPageHeader from "../../../components/common/CustomPageHeader";
import {
  POSProduct,
  getPOSProductsApi,
  getInvoicesApi,
  getInvoiceApi,
  getPaymentsApi,
  getOutstandingApi,
  getDailySummaryApi,
  createPaymentApi,
  cancelInvoiceApi,
  checkoutApi,
  getCartApi,
  addCartItemApi,
  updateCartItemApi,
  removeCartItemApi,
  updateCartSettingsApi,
  clearCartApi,
  PaymentFilters,
  InvoiceFilters,
  OutstandingFilters,
  deleteInvoiceApi,
  updatePaymentApi,
  deletePaymentApi,
  UpdatePaymentPayload,
} from "../api/billing.api";
import ThermalReceipt from "../components/ThermalReceipt";
import GatePass from "../components/GatePass";
import { useAuthStore } from "../../../store/auth.store";
import CorrectInvoiceModal from "../components/modals/CorrectInvoiceModal";
import {
  getExpensesApi,
  getPettyCashTransactionsApi,
} from "../../expenses/api/Expenses.api";
import DeleteInvoiceModal from "../components/modals/Deleteinvoicemodal";
import PaymentActionModal, { PaymentActionTarget } from "../components/modals/PaymentActionModal";
import { getPaymentSummary, paymentApiMessage } from "../utils/paymentActions";
import HeldBillsModal from "../components/modals/HeldBillsModal";
import {
  MAX_HELD_BILLS,
  heldBillOwnerKey,
  useHeldBillsStore,
  type HeldBill,
} from "../store/heldBills.store";
import {
  apiErrorMessage,
  restoreHeldBill,
  toHeldItems,
  type ServerCartCustomer,
} from "../utils/heldBills";

type ExportType = "invoices" | "payments" | "outstanding" | "summary";

const PAYMENT_MODE_MAP: Record<
  string,
  "CASH" | "UPI" | "BANK_TRANSFER" | "CREDIT"
> = {
  cash: "CASH",
  upi: "UPI",
  bank: "BANK_TRANSFER",
  card: "CASH",
  credit: "CREDIT",
};

const PAYMENT_MODE_LABEL: Record<string, string> = {
  CASH: "Cash",
  UPI: "UPI",
  BANK_TRANSFER: "Bank Transfer",
  CREDIT: "Credit",
};

const COLLECTION_MODE_TO_API: Record<
  string,
  PaymentFilters["paymentMode"] | undefined
> = {
  all: undefined,
  CASH: "CASH",
  UPI: "UPI",
  BANK_TRANSFER: "BANK_TRANSFER",
};

const PAYMENTS_TAB_MODE_TO_API: Record<
  string,
  PaymentFilters["paymentMode"] | undefined
> = {
  all: undefined,
  Cash: "CASH",
  UPI: "UPI",
  "Bank Transfer": "BANK_TRANSFER",
};

const RISK_MAP: Record<string, "HIGH" | "MEDIUM" | "RECENT" | undefined> = {
  all: undefined,
  high: "HIGH",
  medium: "MEDIUM",
  low: "RECENT",
};

const STATUS_FILTER_MAP: Record<string, string | undefined> = {
  all: undefined,
  paid: "PAID",
  pending: "CONFIRMED",
  partial: "PARTIAL",
  overdue: "OVERDUE",
  cancelled: "CANCELLED",
};
const TYPE_MAP: Record<string, string> = {
  RESIDENTIAL: "Residential",
  COMMERCIAL: "Commercial",
  INDUSTRIAL: "Industrial",
};

const heldTime = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));

const itemsLabel = (n: number) => `${n} item${n === 1 ? "" : "s"}`;

/** The cart's `customer` (id, name, phone, outstandingBalance) as a POS customer. */
const customerFromCart = (c: ServerCartCustomer): Customer => ({
  id: c.id,
  customerId: c.customerCode ?? c.id,
  name: c.name,
  phone: c.phone ?? "",
  email: "",
  type: "Residential",
  status: "Active",
  outstanding: Number(c.outstandingBalance) || 0,
  address: "",
  pricing: [],
  depositJars: 0,
  depositCans: 0,
});

const BillingPage = () => {
  const { gstRate, fixedProductGst, id: orgId } = useOrgConfig();
  const queryClient = useQueryClient();
  const today = getTodayString();
  const billDate = useBillDate();
  const [checkoutError, setCheckoutError] = useState("");

  const [, setCustomers] = useState<Customer[]>([]);
  // `?tab=outstanding` (e.g. from a dashboard alert) opens that tab first.
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    const tab = searchParams.get("tab");
    const tabs: TabKey[] = ["pos", "invoices", "payments", "outstanding", "collection"];
    return tabs.includes(tab as TabKey) ? (tab as TabKey) : "pos";
  });
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null,
  );
  const [lastDueDate, setLastDueDate] = useState<string | null>(null);
  const [customerMode, setCustomerMode] = useState<CustomerMode>("existing");
  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [paymentMode, setPaymentMode] = useState("cash");
  const [amountReceived, setAmountReceived] = useState(0);
  const [notes, setNotes] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showInvoiceDetail, setShowInvoiceDetail] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [correctTarget, setCorrectTarget] = useState<Invoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);
  const [paymentActionTarget, setPaymentActionTarget] = useState<PaymentActionTarget | null>(null);
  const paymentActionInFlight = useRef(false);
  const [invoiceDateRange, setInvoiceDateRange] = useState<DateRange>(null);
  const [exportDefaultType, setExportDefaultType] =
    useState<ExportType>("invoices");
  const [generatedInvoice, setGeneratedInvoice] = useState<Invoice | null>(
    null,
  );
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState("all");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  // Set by "Invoices" on Outstanding: that customer's unpaid bills only
  const [invoiceCustomer, setInvoiceCustomer] = useState<Customer | null>(null);
  const [invoiceSource, setInvoiceSource] = useState<BillSource>("all");
  const [paymentsSource, setPaymentsSource] = useState<BillSource>("all");
  const [outstandingSource, setOutstandingSource] = useState<BillSource>("all");
  const [collectionSource, setCollectionSource] = useState<BillSource>("all");
  const [paymentsSearch, setPaymentsSearch] = useState("");
  const [paymentsModeFilter, setPaymentsModeFilter] = useState<string>("all");
  const [paymentsDateRange, setPaymentsDateRange] = useState<DateRange>(null);
  const [outstandingFilter, setOutstandingFilter] = useState("all");
  const [outstandingSearch, setOutstandingSearch] = useState("");
  const [outstandingSortBy, setOutstandingSortBy] = useState<
    "risk" | "amount" | "days" | "lastPaid" | "newest"
  >("newest");
  const OUTSTANDING_PAGE_SIZE = 10;
  const [outstandingPage, setOutstandingPage] = useState(1);
  const [collectionDateRange, setCollectionDateRange] = useState<DateRange>([
    dayjs().startOf("day"),
    dayjs().endOf("day"),
  ]);
  const COLLECTION_PAGE_SIZE = 10;
  const [collectionPage, setCollectionPage] = useState(1);
  const [paymentCustomer, setPaymentCustomer] = useState("");
  const [paymentInvoice, setPaymentInvoice] = useState("");
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [collectionSearch, setCollectionSearch] = useState("");
  const [collectionModeFilter, setCollectionModeFilter] = useState("all");
  const [cart, setCart] = useState<any[]>([]);
  const [serverCart, setServerCart] = useState<any>(null);
  const [lastExtraPayment, setLastExtraPayment] = useState(0);
  const [prevOutstanding, setPrevOutstanding] = useState(0);

  const productSearchRef = useRef<HTMLInputElement>(null);
  const { user, activeCompanyId } = useAuthStore();

  // ─── Held bills (parked carts, kept in this browser) ──────────────────────
  const [showHeldBills, setShowHeldBills] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [resumingId, setResumingId] = useState<string | null>(null);
  const allHeldBills = useHeldBillsStore((s) => s.bills);
  const holdBill = useHeldBillsStore((s) => s.hold);
  const removeHeldBill = useHeldBillsStore((s) => s.remove);
  const heldOwnerKey = heldBillOwnerKey(user?.id, activeCompanyId);
  const heldBills = useMemo(
    () => allHeldBills.filter((b) => b.ownerKey === heldOwnerKey),
    [allHeldBills, heldOwnerKey],
  );

  // Fetch Cart
  const { data: cartData } = useQuery({
    queryKey: ["billing-cart", orgId],
    queryFn: async () => {
      const { data } = await getCartApi();
      if (fixedProductGst && data?.gstEnabled && Number(data.gstRate) !== gstRate) {
        await updateCartSettingsApi({ gstRate });
        return (await getCartApi()).data;
      }
      return data;
    },
    staleTime: 1000 * 10,
  });

  useEffect(() => {
    if (cartData) {
      setServerCart(cartData);
      setCart(
        (cartData.items ?? []).map((item: any) => ({
          ...item,
          total: item.total ?? item.lineTotal ?? 0,
        })),
      );
    }
  }, [cartData]);

  const getEffectivePrice = (
    product: POSProduct,
  ): { price: number; isCustom: boolean } => {
    return { price: product.basePrice, isCustom: false };
  };

  const addToCart = (product: POSProduct, quantity: number = 1) => {
    addCartItemApi({
      productId: product.id,
      quantity,
    })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
      })
      .catch((err: any) => {
        void queryClient.invalidateQueries({ queryKey: ["billing-pos-products"] });
        void queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
        errorNotification("Add Failed", err?.message ?? "Could not add item");
      });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    const item = cart.find((c) => c.id === itemId);
    if (!item) return;

    const newQty = (item.quantity ?? 0) + delta;

    if (newQty < 1) {
      removeCartItemApi(itemId)
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
        })
        .catch((err: any) => {
          errorNotification(
            "Remove Failed",
            err?.message ?? "Could not remove item",
          );
        });
      return;
    }

    updateCartItemApi(itemId, { quantity: newQty })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
      })
      .catch((err: any) => {
        errorNotification(
          "Update Failed",
          err?.message ?? "Could not update item",
        );
      });
  };

  const updateRate = (itemId: string, rate: number) => {
    if (rate < 0) return;
    updateCartItemApi(itemId, { unitPrice: rate })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
      })
      .catch((err: any) => {
        errorNotification(
          "Update Failed",
          err?.message ?? "Could not update rate",
        );
      });
  };

  const resetRate = (itemId: string) => {
    updateCartItemApi(itemId, { resetToDefaultPrice: true })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
      })
      .catch((err: any) => {
        errorNotification(
          "Reset Failed",
          err?.message ?? "Could not reset rate",
        );
      });
  };

  const setQuantity = (itemId: string, qty: number) => {
    if (qty < 1) return;
    updateCartItemApi(itemId, { quantity: qty })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
      })
      .catch((err: any) => {
        errorNotification(
          "Update Failed",
          err?.message ?? "Could not update item",
        );
      });
  };

  const removeFromCart = (itemId: string) => {
    removeCartItemApi(itemId)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
      })
      .catch((err: any) => {
        errorNotification(
          "Remove Failed",
          err?.message ?? "Could not remove item",
        );
      });
  };

  const clearCart = () => {
    clearCartApi()
      .then(() => {
        billDate.reset();
        setCheckoutError("");
        queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
      })
      .catch((err: any) => {
        errorNotification(
          "Clear Failed",
          err?.message ?? "Could not clear cart",
        );
      });
  };

  //Cart settings mutation
  const updateCartSettingsMutation = useMutation({
    mutationKey: ["updateCartSettings"],
    mutationFn: (data: Parameters<typeof updateCartSettingsApi>[0]) =>
      updateCartSettingsApi(data).then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
    },
    onError: (err: any) => {
      errorNotification(
        "Update Failed",
        err?.message ?? "Could not update cart settings",
      );
    },
  });

  const subtotal = serverCart?.subtotal ?? 0;
  const gstAmount = (serverCart?.cgst ?? 0) + (serverCart?.sgst ?? 0);
  const grandTotal = serverCart?.totalAmount ?? 0;
  const totalItems = serverCart?.itemCount ?? 0;
  const includeGST = serverCart?.gstEnabled ?? false;
  const discount = serverCart?.discount ?? 0;

  const invoiceApiFilters: InvoiceFilters = useMemo(() => {
    const f: InvoiceFilters = {
      limit: 200,
      status:
        STATUS_FILTER_MAP[invoiceStatusFilter] ??
        (invoiceCustomer ? "UNPAID" : undefined),
      customerId: invoiceCustomer?.id,
      search: invoiceSearch || undefined,
      source: invoiceSource === "all" ? undefined : invoiceSource,
    };
    if (invoiceDateRange?.[0]) {
      f.dateFrom = invoiceDateRange[0].format("YYYY-MM-DD");
    }
    if (invoiceDateRange?.[1]) {
      f.dateTo = invoiceDateRange[1].format("YYYY-MM-DD");
    }
    return f;
  }, [
    invoiceStatusFilter,
    invoiceSearch,
    invoiceSource,
    invoiceDateRange,
    invoiceCustomer,
  ]);

  const paymentApiFilters: PaymentFilters = useMemo(() => {
    const onCollection = activeTab === "collection";
    const range = onCollection ? collectionDateRange : paymentsDateRange;

    const f: PaymentFilters = {
      page: onCollection ? collectionPage : 1,
      limit: onCollection ? COLLECTION_PAGE_SIZE : 100,
    };
    if (range?.[0]) f.dateFrom = range[0].format("YYYY-MM-DD");
    if (range?.[1]) f.dateTo = range[1].format("YYYY-MM-DD");

    if (onCollection) {
      if (collectionSearch) f.search = collectionSearch;
      const apiMode = COLLECTION_MODE_TO_API[collectionModeFilter];
      if (apiMode) f.paymentMode = apiMode;
      if (collectionSource !== "all") f.source = collectionSource;
    } else if (activeTab === "payments") {
      const apiMode = PAYMENTS_TAB_MODE_TO_API[paymentsModeFilter];
      if (apiMode) f.paymentMode = apiMode;
      if (paymentsSource !== "all") f.source = paymentsSource;
    }
    return f;
  }, [
    activeTab,
    collectionDateRange,
    collectionPage,
    collectionSearch,
    collectionModeFilter,
    paymentsDateRange,
    paymentsModeFilter,
    paymentsSource,
    collectionSource,
  ]);

  const outstandingApiFilters: OutstandingFilters = useMemo(
    () => ({
      risk: RISK_MAP[outstandingFilter],
      search: outstandingSearch || undefined,
      sortBy: outstandingSortBy,
      page: outstandingPage,
      limit: OUTSTANDING_PAGE_SIZE,
    }),
    [outstandingFilter, outstandingSearch, outstandingSortBy, outstandingPage],
  );

  const dailySummaryFilters = useMemo(() => {
    const f: { dateFrom?: string; dateTo?: string } = {};
    if (collectionDateRange?.[0])
      f.dateFrom = collectionDateRange[0].format("YYYY-MM-DD");
    if (collectionDateRange?.[1])
      f.dateTo = collectionDateRange[1].format("YYYY-MM-DD");
    return f;
  }, [collectionDateRange]);

  const { data: expensesData } = useQuery({
    queryKey: ["billing-expenses", dailySummaryFilters],
    queryFn: () =>
      getExpensesApi({
        ...dailySummaryFilters,
        limit: 100,
      }).then((res) => res.data),
    enabled: activeTab === "collection",
    staleTime: 1000 * 60,
  });

  const expenseRows = useMemo(
    () =>
      (expensesData?.data ?? []).map((e: any) => ({
        id: e.id,
        expenseNo: e.expenseNo,
        vendorName: e.vendorName,
        description: e.description,
        categoryName: e.categoryName,
        amount: Number(e.amount),
        paymentMode: e.paymentMode,
      })),
    [expensesData],
  );

  const totalExpensesAmount = expenseRows.reduce(
    (s: number, e: any) => s + e.amount,
    0,
  );
  const cashExpensesAmount = expenseRows
    .filter((e: any) => e.paymentMode === "CASH")
    .reduce((s: number, e: any) => s + e.amount, 0);

  const closingInvoiceFilters: InvoiceFilters = useMemo(
    () => ({
      limit: 500,
      dateFrom: dailySummaryFilters.dateFrom,
      dateTo: dailySummaryFilters.dateTo,
    }),
    [dailySummaryFilters],
  );

  const closingPaymentFilters: PaymentFilters = useMemo(
    () => ({
      limit: 500,
      dateFrom: dailySummaryFilters.dateFrom,
      dateTo: dailySummaryFilters.dateTo,
    }),
    [dailySummaryFilters],
  );

  const { data: posProducts, isLoading: isLoadingProducts } = useQuery({
    queryKey: ["billing-pos-products", orgId, { search: productSearch }],
    queryFn: () =>
      getPOSProductsApi(productSearch || undefined).then(
        (res) => res.data.data,
      ),
    staleTime: 0,
  });

  const { data: invoicesData } = useQuery({
    queryKey: ["billing-invoices", invoiceApiFilters],
    queryFn: () => getInvoicesApi(invoiceApiFilters).then((res) => res.data),
    staleTime: 1000 * 30,
  });

  const { data: paymentsData } = useQuery({
    queryKey: ["billing-payments", paymentApiFilters],
    queryFn: () => getPaymentsApi(paymentApiFilters).then((res) => res.data),
    enabled: activeTab === "payments" || activeTab === "collection",
    staleTime: 1000 * 30,
  });

  const { data: outstandingData } = useQuery({
    queryKey: ["billing-outstanding", outstandingApiFilters],
    queryFn: () =>
      getOutstandingApi(outstandingApiFilters).then((res) => res.data),
    enabled: activeTab === "outstanding" || activeTab === "collection" || activeTab === "payments",
    staleTime: 1000 * 60,
  });

  // Separate from the query above, so payment pickers and reports keep every customer
  const { data: outstandingBySource, isFetching: isLoadingBySource } = useQuery({
    queryKey: ["billing-outstanding", outstandingApiFilters, outstandingSource],
    queryFn: () =>
      getOutstandingApi({
        ...outstandingApiFilters,
        source: outstandingSource === "all" ? undefined : outstandingSource,
      }).then((res) => res.data),
    enabled: outstandingSource !== "all",
  });
  const outstandingView =
    outstandingSource === "all" ? outstandingData : outstandingBySource;

  const { data: collectionDues } = useQuery({
    queryKey: ["billing-outstanding", "collection", collectionSource],
    queryFn: () =>
      getOutstandingApi({
        source: collectionSource === "all" ? undefined : collectionSource,
        limit: 1,
      }).then((res) => res.data),
    enabled: collectionSource !== "all",
  });

  const { data: dailySummary } = useQuery({
    queryKey: ["billing-daily-summary", dailySummaryFilters, collectionSource],
    queryFn: () =>
      getDailySummaryApi({
        ...dailySummaryFilters,
        source: collectionSource === "all" ? undefined : collectionSource,
      }).then((res) => res.data),
    enabled: activeTab === "collection",
    staleTime: 1000 * 60 * 5,
  });

  const { data: invoiceDetailData } = useQuery({
    queryKey: ["billing-invoice", selectedInvoice?.id],
    queryFn: () => getInvoiceApi(selectedInvoice!.id).then((res) => res.data),
    enabled: showInvoiceDetail && !!selectedInvoice?.id,
    staleTime: 1000 * 10,
  });

  const { data: closingInvoicesData } = useQuery({
    queryKey: ["billing-closing-invoices", closingInvoiceFilters],
    queryFn: () =>
      getInvoicesApi(closingInvoiceFilters).then((res) => res.data),
    enabled: activeTab === "collection",
    staleTime: 1000 * 30,
  });

  const { data: closingPaymentsData } = useQuery({
    queryKey: ["billing-closing-payments", closingPaymentFilters],
    queryFn: () =>
      getPaymentsApi(closingPaymentFilters).then((res) => res.data),
    enabled: activeTab === "collection",
    staleTime: 1000 * 30,
  });

  const closingPettyCashDate =
    collectionDateRange?.[0]?.format("YYYY-MM-DD") ??
    dayjs().format("YYYY-MM-DD");

  const { data: closingPettyCashData } = useQuery({
    queryKey: ["billing-closing-petty-cash", closingPettyCashDate],
    queryFn: () =>
      getPettyCashTransactionsApi({
        direction: "OUT",
        date: closingPettyCashDate,
      }).then((res) => res.data),
    enabled: activeTab === "collection",
    staleTime: 1000 * 30,
  });

  const closingPettyCash: PettyCashRow[] = useMemo(() => {
    const list = Array.isArray(closingPettyCashData)
      ? closingPettyCashData
      : ((closingPettyCashData as any)?.data ?? []);
    return list.map((t: any) => ({
      id: t.id ?? t.txnNo,
      txnNo: t.txnNo,
      description: t.description,
      amount: Number(t.amount),
      handledByName: t.handledByName ?? null,
    }));
  }, [closingPettyCashData]);

  const filteredProducts: POSProduct[] = posProducts?.data ?? posProducts ?? [];

  // ─── Mappers ─────────────────────────────────────────────────────────────────
  const mapStatus = (inv: any): Invoice["status"] => {
    if (inv.status === "PAID") return "Paid";
    if (inv.status === "CANCELLED") return "Cancelled" as any;
    if (inv.status === "PARTIAL") {
      if (inv.dueDate && new Date(inv.dueDate) < new Date()) return "Overdue";
      return "Partial";
    }
    if (
      inv.dueDate &&
      new Date(inv.dueDate) < new Date() &&
      (inv.balanceDue ?? 0) > 0
    ) {
      return "Overdue";
    }
    return "Pending";
  };

  const mapInvoice = (inv: any): Invoice => {
    const dueDateObj = inv.dueDate ? new Date(inv.dueDate) : null;
    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);
    const balanceDue = inv.balanceDue ?? 0;
    const overdueDays =
      dueDateObj && dueDateObj < todayDate && balanceDue > 0
        ? Math.floor(
            (todayDate.getTime() - dueDateObj.getTime()) /
              (1000 * 60 * 60 * 24),
          )
        : 0;

    return {
      id: inv.id,
      customerDbId: inv.customer?.id ?? null,
      invoiceNo: inv.invoiceNumber,
      deliveryOrderNo: inv.deliveryOrder?.orderNo ?? null,
      customerId: inv.customer?.customerCode ?? "WALK-IN",
      customerName: inv.customer?.name ?? inv.walkInName ?? "Walk-in",
      customerType: TYPE_MAP[inv.customer?.type] ?? "Walk-in",
      customerPhone: inv.customer?.phone ?? inv.walkInPhone ?? "",
      customerGstNumber: inv.customer?.gstNumber ?? undefined,
      customerAddress: inv.customer?.address ?? "",
      eventOrderId: inv.eventOrderId ?? inv.eventOrder?.id ?? null,
      eventNumber: inv.eventOrder?.eventNumber ?? null,
      eventName: inv.eventOrder?.eventName ?? null,
      items: (inv.items ?? []).map((item: any) => ({
        product: item.productName,
        qty: item.quantity,
        price: item.unitPrice,
        total: item.lineTotal,
        sku: item.sku,
        unit: item.unit,
      })),
      subtotal: inv.subtotal,
      gstRate: inv.gstRate,
      gst: (inv.cgst ?? 0) + (inv.sgst ?? 0),
      discount: inv.discount ?? 0,
      grandTotal: inv.totalAmount,
      paidAmount: inv.paidAmount ?? 0,
      balanceAmount: balanceDue,
      status: mapStatus(inv),
      paymentMode: (() => {
        const modes = [
          ...new Set((inv.payments ?? []).map((p: any) => p.paymentMode)),
        ];
        if (modes.length === 0) return "—";
        if (modes.length === 1)
          return PAYMENT_MODE_LABEL[modes[0] as string] ?? modes[0];
        return "Split";
      })(),
      deliveryMode: "Counter",
      ...getInvoiceDates(inv),
      notes: inv.notes ?? "",
      dueDate: dueDateObj ? dueDateObj.toLocaleDateString("en-IN") : null,
      dueDateRaw: inv.dueDate ?? null,
      overdueDays,
    };
  };

  const invoices: Invoice[] = useMemo(
    () => (invoicesData?.data ?? []).map(mapInvoice),
    [invoicesData],
  );

  const closingInvoices: Invoice[] = useMemo(
    () => (closingInvoicesData?.data ?? []).map(mapInvoice),
    [closingInvoicesData],
  );

  const detailedInvoice: Invoice | null = useMemo(() => {
    if (!invoiceDetailData) return selectedInvoice;
    return mapInvoice(invoiceDetailData);
  }, [invoiceDetailData, selectedInvoice]);

  const payments: PaymentEntry[] = useMemo(
    () =>
      (paymentsData?.data ?? []).map((p: any) => ({
        id: p.id,
        paymentModeRaw: p.paymentMode,
        invoiceId: p.invoiceId ?? p.invoice?.id ?? null,
        canAdjustInvoiceTotal: p.canAdjustInvoiceTotal === true,
        invoiceTotal: p.invoice?.totalAmount,
        paymentNo: p.paymentNumber,
        invoiceNo: p.invoiceLabel ?? p.invoice?.invoiceNumber ?? "—",
        deliveryOrderNo: p.invoice?.deliveryOrder?.orderNo ?? null,
        customerId: p.customer?.customerCode ?? "",
        customerName: p.customer?.name ?? p.walkInName ?? "",
        amount: p.amount,
        mode: PAYMENT_MODE_LABEL[p.paymentMode] ?? p.paymentMode,
        ...getPaymentDates(p),
        reference: p.referenceId ?? "",
        notes: p.notes ?? "",
      })),
    [paymentsData],
  );

  const closingPayments: PaymentEntry[] = useMemo(
    () =>
      (closingPaymentsData?.data ?? []).map((p: any) => ({
        id: p.id,
        paymentNo: p.paymentNumber,
        invoiceNo: p.invoice?.invoiceNumber ?? "Opening Balance",
        customerId: p.customer?.customerCode ?? "",
        customerName: p.customer?.name ?? p.walkInName ?? "",
        amount: p.amount,
        mode: PAYMENT_MODE_LABEL[p.paymentMode] ?? p.paymentMode,
        ...getPaymentDates(p),
        reference: p.referenceId ?? "",
        notes: p.notes ?? "",
      })),
    [closingPaymentsData],
  );

  const filteredPayments: PaymentEntry[] = useMemo(() => {
    if (!paymentsSearch.trim()) return payments;
    const q = paymentsSearch.trim().toLowerCase();
    return payments.filter(
      (p) =>
        p.paymentNo?.toLowerCase().includes(q) ||
        p.customerName?.toLowerCase().includes(q) ||
        p.invoiceNo?.toLowerCase().includes(q),
    );
  }, [payments, paymentsSearch]);

  const paymentsKpis = getPaymentSummary(paymentsData);

  const todaySummaryData = paymentsData?.todaySummary ?? {};
  const todayTotal = todaySummaryData?.total ?? 0;

  const toDueCustomer = (c: any): Customer => ({
        id: c.id,
        customerId: c.customerCode ?? c.id,
        name: c.name,
        phone: c.phone ?? "",
        email: c.email ?? "",
        type: (TYPE_MAP[c.type] ?? "Residential") as Customer["type"],
        status: "Active" as const,
        outstanding: c.accountBalance ?? c.outstandingBalance ?? 0,
        sourceDue: c.outstandingBalance ?? 0,
        overdueDays: c.overdueDays ?? 0,
        deliveryOrderNos: c.deliveryOrderNos ?? [],
        lastPaymentDate: c.lastPaid
          ? new Date(c.lastPaid).toLocaleDateString("en-IN")
          : "—",
        address: "",
        pricing: [],
        depositJars: 0,
        depositCans: 0,
  });

  const outstandingRows: Customer[] = useMemo(
    () => (outstandingView?.data ?? []).map(toDueCustomer),
    [outstandingView],
  );

  const totalOutstanding = outstandingData?.summary?.totalOutstanding ?? 0;

  const invoiceStats = useMemo(() => {
    const backendStats = (invoicesData as any)?.stats;
    if (backendStats) {
      return {
        total:
          backendStats.totalAll ?? invoicesData?.meta?.total ?? invoices.length,
        paid: backendStats.paid ?? 0,
        pending: backendStats.pending ?? 0,
        partial: backendStats.partial ?? 0,
        overdue: backendStats.overdue ?? 0,
        totalAmount: backendStats.totalBilled ?? 0,
        collected: backendStats.totalCollected ?? 0,
        pendingAmount: backendStats.totalPending ?? 0,
      };
    }
    return {
      total: invoicesData?.meta?.total ?? invoices.length,
      paid: invoices.filter((i) => i.status === "Paid").length,
      pending: invoices.filter((i) => i.status === "Pending").length,
      partial: invoices.filter((i) => i.status === "Partial").length,
      overdue: invoices.filter((i) => i.status === "Overdue").length,
      totalAmount: invoices.reduce((s, i) => s + i.grandTotal, 0),
      collected: invoices.reduce((s, i) => s + i.paidAmount, 0),
      pendingAmount: invoices.reduce((s, i) => s + i.balanceAmount, 0),
    };
  }, [invoices, invoicesData]);

  // ─── Mutations ───────────────────────────────────────────────────────────────
  const paymentActionMutation = useMutation({
    mutationFn: async ({ target, data }: { target: PaymentActionTarget; data?: UpdatePaymentPayload }) => {
      if (useAuthStore.getState().user?.role !== "SUPER_ADMIN") {
        throw new Error("Only Super Admins can edit or delete payments.");
      }
      if (!target.payment.id || (target.action === "edit" && !data)) {
        throw new Error("Payment details are missing. Please reopen the payment.");
      }
      const response = target.action === "delete"
        ? await deletePaymentApi(target.payment.id)
        : await updatePaymentApi(target.payment.id, data!);
      if (response.data?.success === false) {
        throw new Error(paymentApiMessage(response.data, "The payment could not be changed."));
      }
      return response.data;
    },
    onSuccess: (data, { target }) => {
      const deleted = target.action === "delete";
      successNotification(
        deleted ? (data?.invoiceId ? "Sale deleted" : "Payment deleted") : "Payment updated",
        paymentApiMessage(data, deleted ? "Payment deleted successfully" : "Payment updated successfully"),
      );
      setPaymentActionTarget(null);
      // Payment corrections affect invoice balances, collection totals and customer ledgers.
      for (const key of [
        "billing-payments", "billing-outstanding", "billing-invoices", "billing-invoice",
        "billing-daily-summary", "billing-closing-invoices", "billing-closing-payments",
        "billing-day-closing", "billing-invoices-for-payment", "billing-payment-customers",
        "getCustomers", "getCustomer", "getCustomerDetail", "getCustomerStats", "getLedger",
        "invoice-by-ref", "dashboard-summary", "billing-pos-products",
        "getProducts", "getProductStats", "getProductAlerts", "inventory-stock", "inventory-summary",
      ]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (error: unknown, { target }) => {
      errorNotification(
        target.action === "delete" ? "Could not delete payment" : "Could not update payment",
        paymentApiMessage(error, "Please try again."),
      );
    },
    onSettled: () => { paymentActionInFlight.current = false; },
  });

  const openPaymentAction = (payment: PaymentEntry, action: PaymentActionTarget["action"]) => {
    if (useAuthStore.getState().user?.role !== "SUPER_ADMIN" || paymentActionInFlight.current) return;
    setPaymentActionTarget({ payment, action });
  };

  const submitPaymentAction = (data?: UpdatePaymentPayload) => {
    if (!paymentActionTarget || paymentActionInFlight.current) return;
    paymentActionInFlight.current = true;
    paymentActionMutation.mutate({ target: paymentActionTarget, data });
  };

  const createPaymentMutation = useMutation({
    mutationKey: ["createPayment"],
    mutationFn: (data: Parameters<typeof createPaymentApi>[0]) =>
      createPaymentApi(data).then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["billing-payments"] });
      queryClient.invalidateQueries({ queryKey: ["billing-outstanding"] });
      queryClient.invalidateQueries({ queryKey: ["billing-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["billing-invoice"] });
      queryClient.invalidateQueries({ queryKey: ["billing-daily-summary"] });
      queryClient.invalidateQueries({ queryKey: ["billing-closing-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["billing-closing-payments"] });
    },
    onError: (err: any) => {
      errorNotification(
        "Payment Failed",
        err?.message ?? "Could not record payment",
      );
    },
  });

  const cancelInvoiceMutation = useMutation({
    mutationKey: ["cancelInvoice"],
    mutationFn: (id: string) => cancelInvoiceApi(id).then((res) => res.data),
    onSuccess: () => {
      successNotification("Invoice Cancelled", "Stock restored");
      queryClient.invalidateQueries({ queryKey: ["billing-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["billing-outstanding"] });
      queryClient.invalidateQueries({ queryKey: ["billing-pos-products"] });
      queryClient.invalidateQueries({ queryKey: ["billing-closing-invoices"] });
      setShowInvoiceDetail(false);
    },
    onError: (err: any) =>
      errorNotification(
        "Cancel Failed",
        err?.message ?? "Could not cancel invoice",
      ),
  });

  const deleteInvoiceMutation = useMutation({
    mutationKey: ["deleteInvoice"],
    mutationFn: (id: string) => deleteInvoiceApi(id).then((res) => res.data),
    onSuccess: (data) => {
      successNotification(
        "Invoice Deleted",
        data?.message ?? "Stock restored and outstanding rolled back",
      );
      queryClient.invalidateQueries({ queryKey: ["billing-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["billing-outstanding"] });
      queryClient.invalidateQueries({ queryKey: ["billing-pos-products"] });
      queryClient.invalidateQueries({ queryKey: ["billing-payments"] });
      queryClient.invalidateQueries({ queryKey: ["billing-daily-summary"] });
      queryClient.invalidateQueries({ queryKey: ["billing-closing-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["billing-closing-payments"] });
    },
    onError: (err: any) =>
      errorNotification(
        "Delete Failed",
        err?.message ?? "Could not delete invoice",
      ),
  });

  const handleDeleteInvoice = (invoice: Invoice) => {
    setDeleteTarget(invoice);
  };

  const confirmDeleteInvoice = () => {
    if (!deleteTarget) return;
    deleteInvoiceMutation.mutate(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  const checkoutMutation = useMutation({
    mutationKey: ["checkout"],
    mutationFn: (data: Parameters<typeof checkoutApi>[0]) =>
      checkoutApi(data).then((res) => res.data),
    onSuccess: (response) => {
      setIsProcessing(false);

      const respPaid =
        response.invoice.paidAmount ??
        (paymentMode !== "credit" ? response.invoice.totalAmount : 0);
      const respBalance =
        response.invoice.balanceDue ??
        (paymentMode === "credit" ? response.invoice.totalAmount : 0);

      const mapStatusLocal = (): Invoice["status"] => {
        const s = response.invoice.status;
        if (s === "PAID") return "Paid";
        if (s === "PARTIAL") return "Partial";
        if (s === "CANCELLED") return "Cancelled" as Invoice["status"];
        return "Pending";
      };

      const dueDateRaw = lastDueDate;

      const newInvoice: Invoice = {
        id: response.invoice.id,
        customerDbId: selectedCustomer?.isWalkIn
          ? null
          : (selectedCustomer?.id ?? null),
        invoiceNo: response.invoice.invoiceNumber,
        customerId: selectedCustomer!.customerId,
        customerName: selectedCustomer!.name,
        customerType: selectedCustomer!.type,
        customerPhone: selectedCustomer!.phone,
        customerGstNumber: response.invoice.customer?.gstNumber ?? undefined,
        customerAddress: selectedCustomer!.address,
        items: cart.map((c) => ({
          product: c.productName,
          qty: c.quantity,
          price: c.unitPrice,
          total: c.total,
          sku: c.sku,

          unit: c.unit,
        })),
        subtotal,
        gstRate: response.invoice.gstRate ?? serverCart?.gstRate,
        gst: gstAmount,
        discount,
        grandTotal: response.invoice.totalAmount,
        paidAmount: respPaid,
        balanceAmount: respBalance,
        extraPaymentCollected:
          response.extraPaymentCollected ?? lastExtraPayment,
        previousOutstanding:
          response.customerBalance?.previousOutstanding ?? prevOutstanding,
        totalReceived:
          response.customerBalance?.totalReceived ??
          respPaid + (response.extraPaymentCollected ?? lastExtraPayment),
        outstandingAfter:
          response.customerBalance?.remainingOutstanding ??
          Math.max(
            0,
            prevOutstanding -
              (response.extraPaymentCollected ?? lastExtraPayment) +
              respBalance,
          ),
        status: mapStatusLocal(),
        paymentMode:
          paymentMode === "cash"
            ? "Cash"
            : paymentMode === "upi"
              ? "UPI"
              : paymentMode === "bank"
                ? "Bank Transfer"
                : paymentMode === "card"
                  ? "Card"
                  : "Credit",
        deliveryMode: "Counter",
        ...getInvoiceDates(response.invoice),
        notes,
        dueDate: dueDateRaw
          ? new Date(dueDateRaw).toLocaleDateString("en-IN")
          : null,
        dueDateRaw,
        overdueDays: 0,
      };

      setGeneratedInvoice(newInvoice);
      billDate.reset();
      setCheckoutError("");
      setShowPaymentModal(false);

      if (response.invoice.status === "PARTIAL") {
        successNotification(
          "Partial Payment Recorded",
          `${response.invoice.invoiceNumber} • Paid ${formatCurrency(
            respPaid,
          )} • Balance ${formatCurrency(respBalance)}`,
        );
      } else {
        successNotification("Invoice Created", response.invoice.invoiceNumber);
      }

      if (response.invoice.status !== "CANCELLED") {
        handlePrint(newInvoice);
      }

      setSelectedCustomer(null);
      setCustomerMode("existing");
      setWalkInName("");
      setWalkInPhone("");
      setAmountReceived(0);
      setCart([]);
      setServerCart(null);
      setNotes("");
      setLastDueDate(null);

      queryClient.invalidateQueries({ queryKey: ["billing-pos-products"] });
      queryClient.invalidateQueries({ queryKey: ["billing-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["billing-daily-summary"] });
      queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
      queryClient.invalidateQueries({ queryKey: ["billing-outstanding"] });
      queryClient.invalidateQueries({ queryKey: ["billing-payments"] });
      queryClient.invalidateQueries({ queryKey: ["billing-closing-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["billing-closing-payments"] });
    },
    onError: (err: any) => {
      setIsProcessing(false);
      const message =
        err?.response?.data?.message ??
        err?.message ??
        "Could not create invoice";
      const detail = Array.isArray(message) ? message.join(" ") : message;
      setCheckoutError(detail);
      errorNotification("Checkout Failed", detail);
    },
  });

  // ─── Keyboard shortcuts (replaces useKeyboardShortcuts hook) ───────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (activeTab !== "pos") return;

      if (e.key === "F2") {
        e.preventDefault();
        setShowCustomerPicker(true);
      } else if (e.key === "F3") {
        e.preventDefault();
        productSearchRef.current?.focus();
      } else if (e.key === "F4" && cart.length > 0) {
        e.preventDefault();
        handleProcessPayment();
      } else if (e.key === "F8" && cart.length > 0) {
        e.preventDefault();
        void handleHoldBill();
      } else if (e.key === "Escape") {
        setShowCustomerPicker(false);
        setShowQuickAdd(false);
        setShowPaymentModal(false);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeTab,
    cart.length,
    billDate.value,
    selectedCustomer,
    grandTotal,
    serverCart,
    customerMode,
    walkInName,
    walkInPhone,
    notes,
    heldBills.length,
    isHolding,
    resumingId,
    isProcessing,
  ]);

  const tabs: TabDef[] = [
    {
      key: "pos",
      label: "Quick Billing",
      icon: <HiBanknotes className="w-4 h-4" />,
    },
    {
      key: "invoices",
      label: "Invoices",
      icon: <HiClipboardDocumentList className="w-4 h-4" />,
      badge:
        (invoicesData as any)?.stats?.totalAll ?? invoicesData?.meta?.total,
    },
    {
      key: "payments",
      label: "Payments",
      icon: <HiCreditCard className="w-4 h-4" />,
    },
    {
      key: "outstanding",
      label: "Outstanding",
      icon: <HiOutlineExclamation className="w-4 h-4" />,
      badge: outstandingData?.data?.length,
    },
    {
      key: "collection",
      label: "Daily Summary",
      icon: <HiMiniChartBarSquare className="w-4 h-4" />,
    },
  ];

  const openExport = (type: ExportType) => {
    setExportDefaultType(type);
    setShowExport(true);
  };

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setCustomerMode("existing");
    setShowCustomerPicker(false);
    updateCartSettingsMutation.mutate({
      customerId: customer.id,
      invoiceType: "SALE",
      walkInName: undefined,
      walkInPhone: undefined,
    });
    setCustomers((prev) =>
      prev.find((c) => c.id === customer.id) ? prev : [customer, ...prev],
    );
    successNotification("Customer Selected", customer.name);
    const waiting = heldBills.find((b) => b.settings.customerId === customer.id);
    if (waiting) {
      warningNotification(
        "Held Bill Waiting",
        `${customer.name} has a bill held at ${heldTime(waiting.heldAt)} (${itemsLabel(
          waiting.itemCount,
        )} · ${formatCurrency(waiting.totalAmount)}). Open Held bills to resume it.`,
      );
    }
  };

  const handleClearCustomer = () => {
    setSelectedCustomer(null);
    setCustomerMode("existing");
    updateCartSettingsMutation.mutate({
      customerId: null,
      invoiceType: "SALE",
      walkInName: undefined,
      walkInPhone: undefined,
    });
  };

  const handleSetWalkIn = () => {
    if (!walkInName.trim()) {
      errorNotification("Name Required", "Enter customer name");
      return;
    }
    const walkIn: Customer = {
      id: `walkin-${Date.now()}`,
      customerId: "WALK-IN",
      name: walkInName.trim(),
      phone: walkInPhone.trim() || "—",
      email: "",
      type: "Walk-in",
      status: "Active",
      outstanding: 0,
      address: "",
      pricing: [],
      depositJars: 0,
      depositCans: 0,
      isWalkIn: true,
    };
    setSelectedCustomer(walkIn);
    setCustomerMode("walkin");
    updateCartSettingsMutation.mutate({
      customerId: null,
      invoiceType: "WALK_IN",
      walkInName: walkInName.trim(),
      walkInPhone: walkInPhone.trim() || undefined,
    });
    successNotification("Walk-in Set", walkInName.trim());
  };

  /** Everything needed to rebuild the current bill later, or null if the cart is empty. */
  const buildHeldBill = (): HeldBill | null => {
    if (!serverCart || cart.length === 0) return null;
    const customer =
      selectedCustomer ??
      (serverCart.customer ? customerFromCart(serverCart.customer) : null);
    return {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `held-${Date.now()}`,
      ownerKey: heldOwnerKey,
      heldAt: new Date().toISOString(),
      customer,
      customerMode,
      walkInName,
      walkInPhone,
      notes,
      billDateOption: billDate.option,
      billDate: billDate.value,
      settings: {
        customerId:
          serverCart.invoiceType === "WALK_IN"
            ? null
            : (serverCart.customerId ?? null),
        invoiceType: serverCart.invoiceType === "WALK_IN" ? "WALK_IN" : "SALE",
        walkInName: serverCart.walkInName ?? undefined,
        walkInPhone: serverCart.walkInPhone ?? undefined,
        gstEnabled: Boolean(serverCart.gstEnabled),
        gstRate:
          serverCart.gstRate !== undefined && serverCart.gstRate !== null
            ? Number(serverCart.gstRate)
            : undefined,
        discount: Number(serverCart.discount) || 0,
      },
      items: toHeldItems(serverCart.items ?? []),
      itemCount:
        Number(serverCart.itemCount) ||
        cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
      totalAmount: Number(serverCart.totalAmount) || 0,
    };
  };

  const heldBillName = (bill: HeldBill) =>
    bill.customer?.name || bill.walkInName || "No customer";

  /** Empty the POS for the next customer (the server cart is cleared separately). */
  const resetPosForNextCustomer = () => {
    setShowPaymentModal(false);
    setSelectedCustomer(null);
    setCustomerMode("existing");
    setWalkInName("");
    setWalkInPhone("");
    setNotes("");
    setAmountReceived(0);
    setPaymentMode("cash");
    setLastDueDate(null);
    setCheckoutError("");
    setCart([]);
    setServerCart(null);
    billDate.reset();
  };

  const handleHoldBill = async () => {
    if (isHolding || resumingId || isProcessing) return;
    const bill = buildHeldBill();
    if (!bill) {
      errorNotification("Nothing to Hold", "Add products to the cart first");
      return;
    }
    if (heldBills.length >= MAX_HELD_BILLS) {
      errorNotification(
        "Too Many Held Bills",
        `You can hold up to ${MAX_HELD_BILLS} bills. Resume or discard one first.`,
      );
      return;
    }

    setIsHolding(true);
    // Save first: if clearing the server cart fails, the bill is still in the cart.
    holdBill(bill);
    try {
      await clearCartApi();
      resetPosForNextCustomer();
      await queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
      successNotification(
        "Bill Held",
        `${heldBillName(bill)} · ${itemsLabel(bill.itemCount)} · ${formatCurrency(
          bill.totalAmount,
        )}. Ready for the next customer.`,
      );
    } catch (err) {
      removeHeldBill(bill.id);
      errorNotification("Hold Failed", apiErrorMessage(err, "Could not hold the bill"));
    } finally {
      setIsHolding(false);
    }
  };

  const handleResumeHeldBill = async (bill: HeldBill) => {
    if (resumingId || isHolding || isProcessing) return;
    setResumingId(bill.id);

    // Swap: park the bill in progress first so resuming never loses it.
    const parked = cart.length > 0 ? buildHeldBill() : null;
    if (parked) holdBill(parked);

    try {
      const { cart: freshCart, failed, repriced } = await restoreHeldBill(bill);
      removeHeldBill(bill.id);

      // The customer's balance may have changed while the bill was held.
      const freshCustomer = freshCart?.customer;
      let customer = bill.customer;
      if (customer && !customer.isWalkIn && freshCustomer) {
        customer = {
          ...customer,
          outstanding: Number(freshCustomer.outstandingBalance) || 0,
        };
      } else if (!customer && freshCustomer) {
        customer = customerFromCart(freshCustomer);
      }

      setShowPaymentModal(false);
      setSelectedCustomer(customer);
      setCustomerMode(bill.customerMode);
      setWalkInName(bill.walkInName);
      setWalkInPhone(bill.walkInPhone);
      setNotes(bill.notes);
      setAmountReceived(0);
      setLastDueDate(null);
      setCheckoutError("");
      // "Today" follows the calendar; a date picked on purpose is kept.
      if (bill.billDateOption === "today") {
        billDate.reset();
      } else {
        billDate.setOption("custom");
        billDate.setCustomDate(bill.billDate);
      }
      await queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
      setShowHeldBills(false);

      const name = heldBillName(bill);
      successNotification(
        "Bill Resumed",
        parked
          ? `${name} is back. ${heldBillName(parked)}'s bill was held.`
          : `${name} · ${itemsLabel(
              Number(freshCart?.itemCount ?? bill.itemCount) || 0,
            )} back in the cart`,
      );
      if (failed.length > 0) {
        warningNotification(
          `${itemsLabel(failed.length)} not restored`,
          `${failed.map((f) => `${f.name}: ${f.reason}`).join(" • ")}. Add them again if needed.`,
          false,
        );
      }
      if (repriced.length > 0) {
        warningNotification(
          "Rates Updated",
          repriced
            .map(
              (r) =>
                `${r.name}: ${formatCurrency(r.from)} → ${formatCurrency(r.to)}`,
            )
            .join(" • "),
        );
      }
    } catch (err) {
      // The held bill stays in the list; refresh the cart to show its real state.
      void queryClient.invalidateQueries({ queryKey: ["billing-cart"] });
      errorNotification(
        "Resume Failed",
        `${apiErrorMessage(err, "Could not restore the bill")}. The held bill is still saved, try again.`,
      );
    } finally {
      setResumingId(null);
    }
  };

  const handleDiscardHeldBill = (bill: HeldBill) => {
    removeHeldBill(bill.id);
    successNotification("Held Bill Discarded", heldBillName(bill));
  };

  const handleProcessPayment = () => {
    const dateError = validateBillDate(billDate.resolveDate());
    if (dateError) {
      errorNotification("Check Bill Date", dateError);
      return;
    }
    if (!selectedCustomer) {
      errorNotification("No Customer", "Select a customer first (F2)");
      return;
    }
    if (selectedCustomer.isWalkIn && !serverCart?.walkInName) {
      errorNotification(
        "Walk-in Not Set",
        "Click 'Set Walk-in' before proceeding",
      );
      return;
    }
    if (cart.length === 0) {
      errorNotification("Cart Empty", "Add products before proceeding");
      return;
    }
    setAmountReceived(grandTotal);
    setShowPaymentModal(true);
  };

  const handleConfirmPayment = (
    reference?: string,
    dueDate?: string,
    splits?: {
      mode: "CASH" | "UPI" | "BANK_TRANSFER";
      amount: number;
      referenceId?: string;
    }[],
    extraPayment?: number,
  ) => {
    if (isProcessing) return;
    const invoiceDate = billDate.resolveDate();
    const dateError = validateBillDate(invoiceDate);
    if (dateError) {
      setCheckoutError(dateError);
      return;
    }
    setCheckoutError("");
    setIsProcessing(true);
    setLastExtraPayment(extraPayment || 0);
    setPrevOutstanding(selectedCustomer?.outstanding ?? 0);

    if (splits && splits.length > 0) {
      const paidNow = splits.reduce((s, p) => s + p.amount, 0);
      const isPartial = paidNow < grandTotal;
      const finalDueDate = isPartial
        ? (dueDate ??
          new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString())
        : null;
      setLastDueDate(finalDueDate);

      checkoutMutation.mutate({
        invoiceDate,
        payments: splits,
        dueDate: finalDueDate ?? undefined,
        extraPayment: extraPayment || undefined,
      });
      return;
    }

    const isPartial = amountReceived > 0 && amountReceived < grandTotal;
    const finalDueDate =
      paymentMode === "credit" || isPartial
        ? (dueDate ??
          new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString())
        : null;
    setLastDueDate(finalDueDate);

    checkoutMutation.mutate({
      invoiceDate,
      paymentMode: paymentMode.toUpperCase(),
      referenceId: reference || undefined,
      amountPaid: isPartial ? amountReceived : undefined,
      dueDate: finalDueDate ?? undefined,
      extraPayment: extraPayment || undefined,
    });
  };

  const handlePrint = (invoice?: Invoice) => {
    if (invoice) setGeneratedInvoice(invoice);
    setTimeout(() => window.print(), 300);
  };

  const handleViewInvoice = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setShowInvoiceDetail(true);
  };

  const handleRecordPaymentFromInvoice = (invoice: Invoice) => {
    setShowInvoiceDetail(false);
    setShowAddPayment(true);
    setPaymentCustomer(invoice.customerDbId ?? "");
    setPaymentInvoice(invoice.invoiceNo);
    setPaymentAmount(invoice.balanceAmount);
  };

  const handleRecordPaymentFromOutstanding = (customer: Customer) => {
    setShowAddPayment(true);
    setPaymentCustomer(customer.id);
    setPaymentAmount(customer.outstanding);
  };

  const handleViewInvoicesFromOutstanding = (customer: Customer) => {
    setActiveTab("invoices");
    setInvoiceCustomer(customer);
    setInvoiceSource(outstandingSource);
    setInvoiceStatusFilter("all");
    setInvoiceSearch("");
    setInvoiceDateRange(null);
  };

  const handleCancelInvoice = (invoice: Invoice) => {
    if (invoice.status === "Paid") {
      errorNotification("Cannot Cancel", "Paid invoices cannot be cancelled");
      return;
    }
    cancelInvoiceMutation.mutate(invoice.id);
  };

  const handleSubmitPayment = () => {
    const inv = invoices.find((i) => i.invoiceNo === paymentInvoice);

    // A customer is required only when no invoice is selected.
    if ((!paymentCustomer && !inv) || paymentAmount <= 0) {
      errorNotification(
        "Missing Fields",
        "Select an invoice or customer and enter a valid amount",
      );
      return;
    }

    createPaymentMutation.mutate(
      {
        customerId: paymentCustomer || undefined,
        invoiceId: inv?.id || undefined,
        amount: paymentAmount,
        paymentMode: PAYMENT_MODE_MAP[paymentMethod] ?? "CASH",
        referenceId: paymentReference || undefined,
        notes: paymentNotes || undefined,
      },
      {
        onSuccess: () => {
          successNotification(
            "Payment Recorded",
            formatCurrency(paymentAmount),
          );

          setShowAddPayment(false);
          setPaymentCustomer("");
          setPaymentInvoice("");
          setPaymentAmount(0);
          setPaymentReference("");
          setPaymentNotes("");
        },
      },
    );
  };

  const handleCustomerCreated = (created: any) => {
    const mapped: Customer = {
      id: created.id,
      customerId: created.customerCode ?? created.id,
      name: created.name,
      phone: created.phone,
      email: created.email ?? "",
      gstNumber: created.gstNumber ?? undefined,
      type:
        created.type === "RESIDENTIAL"
          ? "Residential"
          : created.type === "COMMERCIAL"
            ? "Commercial"
            : created.type === "INDUSTRIAL"
              ? "Industrial"
              : "Residential",
      status: "Active",
      outstanding: created.outstandingBalance ?? 0,
      address: [created.addressLine1, created.addressLine2, created.city]
        .filter(Boolean)
        .join(", "),
      pricing: [],
      depositJars: 0,
      depositCans: 0,
    };

    setCustomers((prev) => [mapped, ...prev]);
    setSelectedCustomer(mapped);
    setCustomerMode("existing");

    updateCartSettingsMutation.mutate({
      customerId: mapped.id,
      invoiceType: "SALE",
    });
  };

  return (
    <div className="min-h-screen space-y-10">
      <CustomPageHeader
        icon={<HiReceiptPercent className="text-white" size={20} />}
        title="Billing & POS"
        subtitle="Quick billing, invoices, payments & collections"
        iconBg="bg-[var(--brand-primary)]"
      />
      {generatedInvoice && (
        <div id="print-area">
          <ThermalReceipt invoice={generatedInvoice} />

          <hr className="tear-line" />

          <GatePass invoice={generatedInvoice} />
        </div>
      )}

      <div className="print:hidden">
        <PageHeader
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          today={today}
          todayTotal={todayTotal}
        />

        {activeTab === "pos" && (
          <POSTab
            billDate={{
              value: billDate.value,
              today: billDate.today,
              option: billDate.option,
              error: billDate.error,
              onOptionChange: (option) => {
                billDate.setOption(option);
                setCheckoutError("");
              },
              onDateChange: (value) => {
                billDate.setCustomDate(value);
                setCheckoutError("");
              },
            }}
            selectedCustomer={selectedCustomer}
            products={filteredProducts}
            isLoadingProducts={isLoadingProducts}
            productSearch={productSearch}
            customerMode={customerMode}
            walkInName={walkInName}
            walkInPhone={walkInPhone}
            onCustomerModeChange={setCustomerMode}
            onWalkInNameChange={setWalkInName}
            onWalkInPhoneChange={setWalkInPhone}
            onSetWalkIn={handleSetWalkIn}
            onClearCustomer={handleClearCustomer}
            onOpenPicker={() => setShowCustomerPicker(true)}
            onOpenQuickAdd={() => setShowQuickAdd(true)}
            onProductSearchChange={setProductSearch}
            onAddToCart={addToCart}
            productSearchRef={productSearchRef}
            getEffectivePrice={getEffectivePrice}
            onUpdateRate={updateRate}
            onResetRate={resetRate}
            cart={cart}
            notes={notes}
            discount={discount}
            includeGST={includeGST}
            subtotal={subtotal}
            gstAmount={gstAmount}
            grandTotal={grandTotal}
            totalItems={totalItems}
            onUpdateQty={updateQuantity}
            onSetQty={setQuantity}
            onRemove={removeFromCart}
            onClearCart={clearCart}
            onNotesChange={setNotes}
            onDiscountChange={(amount) =>
              updateCartSettingsMutation.mutate({ discount: amount })
            }
            onPay={handleProcessPayment}
            onIncludeGSTChange={(enabled) =>
              updateCartSettingsMutation.mutate({ gstEnabled: enabled, ...(fixedProductGst ? { gstRate } : {}) })
            }
            heldCount={heldBills.length}
            onHold={() => void handleHoldBill()}
            onOpenHeld={() => setShowHeldBills(true)}
            isHolding={isHolding}
          />
        )}

        {activeTab === "invoices" && (
          <InvoicesTab
            invoices={invoices}
            stats={invoiceStats}
            search={invoiceSearch}
            statusFilter={invoiceStatusFilter}
            customerName={invoiceCustomer?.name}
            onClearCustomer={() => setInvoiceCustomer(null)}
            sourceFilter={invoiceSource}
            onSourceFilterChange={setInvoiceSource}
            onDateRangeChange={setInvoiceDateRange}
            dateRange={invoiceDateRange}
            onDelete={handleDeleteInvoice}
            onSearchChange={setInvoiceSearch}
            onStatusFilterChange={setInvoiceStatusFilter}
            onView={handleViewInvoice}
            onPrint={(inv) => handlePrint(inv)}
            onExport={() => openExport("invoices")}
            userRole={user?.role}
            onCorrect={setCorrectTarget}
          />
        )}

        <CorrectInvoiceModal
          open={!!correctTarget}
          invoice={correctTarget}
          onClose={() => setCorrectTarget(null)}
        />

        <DeleteInvoiceModal
          open={!!deleteTarget}
          invoice={deleteTarget}
          isDeleting={deleteInvoiceMutation.isPending}
          onConfirm={confirmDeleteInvoice}
          onClose={() => setDeleteTarget(null)}
        />

        {activeTab === "payments" && (
          <PaymentsTab
            payments={filteredPayments}
            totalCash={paymentsKpis.cash}
            totalUPI={paymentsKpis.upi}
            totalBank={paymentsKpis.bank}
            totalAmount={paymentsKpis.total}
            paymentsCount={paymentsKpis.count}
            search={paymentsSearch}
            modeFilter={paymentsModeFilter}
            sourceFilter={paymentsSource}
            onSourceFilterChange={setPaymentsSource}
            dateRange={paymentsDateRange}
            onSearchChange={setPaymentsSearch}
            onModeFilterChange={setPaymentsModeFilter}
            onDateRangeChange={setPaymentsDateRange}
            onAddPayment={() => setShowAddPayment(true)}
            onExport={() => openExport("payments")}
            userRole={user?.role}
            onEdit={(payment) => openPaymentAction(payment, "edit")}
            onDelete={(payment) => openPaymentAction(payment, "delete")}
          />
        )}

        {user?.role === "SUPER_ADMIN" && paymentActionTarget && (
          <PaymentActionModal
            target={paymentActionTarget}
            isPending={paymentActionMutation.isPending}
            onClose={() => { if (!paymentActionInFlight.current) setPaymentActionTarget(null); }}
            onSave={submitPaymentAction}
            onDelete={() => submitPaymentAction()}
          />
        )}

        {activeTab === "outstanding" && (
          <OutstandingTab
            onExport={() => openExport("outstanding")}
            customers={outstandingRows}
            totalOutstanding={outstandingView?.summary?.totalOutstanding ?? 0}
            highRiskCount={outstandingView?.summary?.highRiskCount ?? 0}
            customersWithDuesCount={
              outstandingView?.summary?.customersWithDues ?? 0
            }
            avgOverdueDays={outstandingView?.summary?.avgOverdueDays ?? 0}
            totalCount={outstandingView?.meta?.total ?? 0}
            page={outstandingPage}
            pageSize={OUTSTANDING_PAGE_SIZE}
            onPageChange={setOutstandingPage}
            filter={outstandingFilter}
            search={outstandingSearch}
            sortBy={outstandingSortBy}
            onFilterChange={setOutstandingFilter}
            onSearchChange={setOutstandingSearch}
            onSortChange={setOutstandingSortBy}
            onRecordPayment={handleRecordPaymentFromOutstanding}
            onViewInvoices={handleViewInvoicesFromOutstanding}
            sourceFilter={outstandingSource}
            onSourceFilterChange={(v) => {
              setOutstandingSource(v);
              setOutstandingPage(1);
            }}
            isLoading={outstandingSource !== "all" && isLoadingBySource}
          />
        )}

        {activeTab === "collection" && (
          <CollectionTab
            sourceFilter={collectionSource}
            onSourceFilterChange={(v) => {
              setCollectionSource(v);
              setCollectionPage(1);
            }}
            onExport={() => openExport("summary")}
            dateRange={collectionDateRange}
            onDateRangeChange={(r) => {
              setCollectionDateRange(r);
              setCollectionPage(1);
            }}
            companyName={
              (user as any)?.companyName ?? (user as any)?.company?.name ?? ""
            }
            expenses={expenseRows}
            totalExpenses={totalExpensesAmount}
            cashExpenses={cashExpensesAmount}
            dayInvoices={closingInvoices}
            allPayments={closingPayments}
            pettyCashTransactions={closingPettyCash}
            selectedPayments={payments}
            selectedCash={dailySummary?.payments?.CASH ?? 0}
            selectedUPI={dailySummary?.payments?.UPI ?? 0}
            selectedBank={dailySummary?.payments?.BANK_TRANSFER ?? 0}
            selectedTotal={dailySummary?.payments?.total ?? 0}
            totalOutstanding={
              collectionSource === "all"
                ? totalOutstanding
                : collectionDues?.summary?.totalOutstanding
            }
            invoiceCount={dailySummary?.invoices?.count ?? 0}
            invoicedTotal={dailySummary?.invoices?.totalBilled ?? 0}
            creditSales={dailySummary?.creditSales ?? 0}
            paymentsTotal={paymentsData?.meta?.total ?? 0}
            page={collectionPage}
            pageSize={COLLECTION_PAGE_SIZE}
            onPageChange={setCollectionPage}
            searchValue={collectionSearch}
            modeFilter={collectionModeFilter}
            onSearchChange={(q) => {
              setCollectionSearch(q);
              setCollectionPage(1);
            }}
            onModeChange={(m) => {
              setCollectionModeFilter(m);
              setCollectionPage(1);
            }}
          />
        )}

        <CustomerPickerModal
          open={showCustomerPicker}
          onSelect={handleSelectCustomer}
          onClose={() => setShowCustomerPicker(false)}
          onOpenQuickAdd={() => setShowQuickAdd(true)}
        />
        <QuickAddCustomerModal
          open={showQuickAdd}
          onClose={() => setShowQuickAdd(false)}
          onCreated={handleCustomerCreated}
        />
        <PaymentModal
          invoiceDate={billDate.value}
          billDateError={billDate.error}
          checkoutError={checkoutError}
          open={showPaymentModal}
          isProcessing={isProcessing}
          selectedCustomer={selectedCustomer}
          paymentMode={paymentMode}
          amountReceived={amountReceived}
          grandTotal={grandTotal}
          onPaymentModeChange={setPaymentMode}
          onAmountReceivedChange={setAmountReceived}
          onConfirm={handleConfirmPayment}
          onClose={() => setShowPaymentModal(false)}
          onHold={() => void handleHoldBill()}
          isHolding={isHolding}
        />
        {showHeldBills && (
          <HeldBillsModal
            open={showHeldBills}
            bills={heldBills}
            resumingId={resumingId}
            current={
              cart.length > 0
                ? {
                    name:
                      selectedCustomer?.name ||
                      serverCart?.customer?.name ||
                      walkInName ||
                      "No customer",
                    itemCount: totalItems,
                    total: grandTotal,
                  }
                : null
            }
            onResume={(bill) => void handleResumeHeldBill(bill)}
            onDiscard={handleDiscardHeldBill}
            onClose={() => setShowHeldBills(false)}
          />
        )}
        <InvoiceDetailDrawer
          open={showInvoiceDetail}
          invoice={detailedInvoice}
          onClose={() => setShowInvoiceDetail(false)}
          onPrint={(inv) => handlePrint(inv)}
          onRecordPayment={handleRecordPaymentFromInvoice}
          onCancel={handleCancelInvoice}
        />
        <AddPaymentDrawer
          open={showAddPayment}
          paymentCustomer={paymentCustomer}
          paymentInvoice={paymentInvoice}
          paymentAmount={paymentAmount}
          paymentMethod={paymentMethod}
          paymentReference={paymentReference}
          paymentNotes={paymentNotes}
          onCustomerChange={setPaymentCustomer}
          onInvoiceChange={setPaymentInvoice}
          onAmountChange={setPaymentAmount}
          onMethodChange={setPaymentMethod}
          onReferenceChange={setPaymentReference}
          onNotesChange={setPaymentNotes}
          onSubmit={handleSubmitPayment}
          onClose={() => {
            setShowAddPayment(false);
            setPaymentCustomer("");
            setPaymentInvoice("");
            setPaymentAmount(0);
          }}
        />
        <ExportDrawer
          open={showExport}
          onClose={() => setShowExport(false)}
          defaultReportType={exportDefaultType}
          outstandingCustomers={(outstandingData?.data ?? []).map((c: any) => ({
            id: c.id,
            customerCode: c.customerCode ?? c.id,
            name: c.name,
            phone: c.phone ?? "",
            type: c.type ?? "RESIDENTIAL",
            outstandingBalance: c.outstandingBalance ?? 0,
            overdueDays: c.overdueDays ?? 0,
            riskLevel: c.riskLevel ?? undefined,
            lastPaid: c.lastPaid ?? null,
          }))}
          summaryData={{
            cash: dailySummary?.payments?.CASH ?? 0,
            upi: dailySummary?.payments?.UPI ?? 0,
            bank: dailySummary?.payments?.BANK_TRANSFER ?? 0,
            totalCollected: dailySummary?.payments?.total ?? 0,
            invoiceCount: dailySummary?.invoices?.count ?? 0,
            totalBilled: dailySummary?.invoices?.totalBilled ?? 0,
            creditSales: dailySummary?.creditSales ?? 0,
            pending:
              (dailySummary?.invoices?.totalBilled ?? 0) -
                (dailySummary?.payments?.total ?? 0) >
              0
                ? (dailySummary?.invoices?.totalBilled ?? 0) -
                  (dailySummary?.payments?.total ?? 0)
                : 0,
            dateFrom: collectionDateRange?.[0]?.format("YYYY-MM-DD"),
            dateTo: collectionDateRange?.[1]?.format("YYYY-MM-DD"),
          }}
          paymentsData={filteredPayments.map((p) => ({
            paymentNo: p.paymentNo,
            date: p.date,
            time: p.time,
            customerName: p.customerName,
            invoiceNo: p.invoiceNo,
            amount: p.amount,
            mode: p.mode,
            reference: p.reference,
            notes: p.notes,
          }))}
          paymentsPeriodLabel={
            paymentsDateRange?.[0] && paymentsDateRange?.[1]
              ? `${paymentsDateRange[0].format(
                  "DD MMM YYYY",
                )} – ${paymentsDateRange[1].format("DD MMM YYYY")}`
              : undefined
          }
        />
      </div>
    </div>
  );
};

export default BillingPage;
