import React, { RefObject } from "react";
import { Spin, Switch } from "antd";
import { CartItem, Customer, CustomerMode, Invoice } from "../../types/billing";
import type { POSProduct } from "../../api/billing.api";
import CustomerBar from "../pos/Customerbar";
import ProductGrid from "../pos/Productgrid";
import CartPanel from "../pos/Cartpanel";
import type { BillDateControlProps } from "../pos/BillDateControl";

interface Props {
  billDate: BillDateControlProps;
  selectedCustomer: Customer | null;
  customerMode: CustomerMode;
  walkInName: string;
  walkInPhone: string;
  onCustomerModeChange: (m: CustomerMode) => void;
  onWalkInNameChange: (v: string) => void;
  onWalkInPhoneChange: (v: string) => void;
  onSetWalkIn: () => void;
  onClearCustomer: () => void;
  onOpenPicker: () => void;
  onOpenQuickAdd: () => void;
  products: POSProduct[];
  isLoadingProducts: boolean;
  productSearch: string;
  onProductSearchChange: (v: string) => void;
  onAddToCart: (p: POSProduct) => void;
  productSearchRef: RefObject<HTMLInputElement | null>;
  onUpdateRate: (id: string, rate: number) => void;
  onResetRate: (id: string) => void;
  getEffectivePrice: (p: POSProduct) => { price: number; isCustom: boolean };
  cart: CartItem[];
  notes: string;
  discount: number;
  includeGST: boolean;
  subtotal: number;
  gstAmount: number;
  grandTotal: number;
  totalItems: number;
  showInvoiceSuccess: boolean;
  generatedInvoice: Invoice | null;
  onUpdateQty: (id: string, delta: number) => void;
  onSetQty: (id: string, qty: number) => void;
  onRemove: (id: string) => void;
  onClearCart: () => void;
  onNotesChange: (v: string) => void;
  onDiscountChange: (v: number) => void;
  onPay: () => void;
  onPrint: () => void;
  onShare: () => void;
  onNewSale: () => void;
  onIncludeGSTChange: (v: boolean) => void;
}

const POSTab: React.FC<Props> = (p) => {
  return (
    <div className="flex flex-col lg:flex-row lg:h-[calc(100dvh-130px)] min-h-0">
      <div className="w-full lg:w-1/2 flex flex-col min-h-[420px] lg:min-h-0 py-5 overflow-hidden lg:border-r border-gray-100">
        <CustomerBar
          selectedCustomer={p.selectedCustomer}
          customerMode={p.customerMode}
          walkInName={p.walkInName}
          walkInPhone={p.walkInPhone}
          onCustomerModeChange={p.onCustomerModeChange}
          onWalkInNameChange={p.onWalkInNameChange}
          onWalkInPhoneChange={p.onWalkInPhoneChange}
          onSetWalkIn={p.onSetWalkIn}
          onClearCustomer={p.onClearCustomer}
          onOpenPicker={p.onOpenPicker}
          onOpenQuickAdd={p.onOpenQuickAdd}
        />

        <div className="flex-1 min-h-0 relative flex flex-col overflow-hidden">
          {p.isLoadingProducts && (
            <div
              className="absolute inset-0 z-10 flex flex-col items-center
                justify-center bg-white/70 backdrop-blur-[1px]"
            >
              <Spin size="large" />
              <p className="text-[12px] text-slate-400 mt-3 font-medium">
                Loading products...
              </p>
            </div>
          )}
          <ProductGrid
            products={p.products}
            productSearch={p.productSearch}
            onSearchChange={p.onProductSearchChange}
            onAddToCart={p.onAddToCart}
            cart={p.cart}
            searchRef={p.productSearchRef}
            getEffectivePrice={p.getEffectivePrice}
          />
        </div>

        <div className="bg-white border-t border-gray-100 px-5 py-2.5 flex items-center justify-end shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-gray-500">GST 18%</span>
            <Switch
              size="small"
              checked={p.includeGST}
              onChange={p.onIncludeGSTChange}
            />
          </div>
        </div>
      </div>

      <CartPanel
        billDate={p.billDate}
        cart={p.cart}
        selectedCustomer={p.selectedCustomer}
        notes={p.notes}
        discount={p.discount}
        includeGST={p.includeGST}
        subtotal={p.subtotal}
        gstAmount={p.gstAmount}
        grandTotal={p.grandTotal}
        totalItems={p.totalItems}
        showInvoiceSuccess={p.showInvoiceSuccess}
        generatedInvoice={p.generatedInvoice}
        onUpdateRate={p.onUpdateRate}
        onResetRate={p.onResetRate}
        onUpdateQty={p.onUpdateQty}
        onSetQty={p.onSetQty}
        onRemove={p.onRemove}
        onClearCart={p.onClearCart}
        onNotesChange={p.onNotesChange}
        onDiscountChange={p.onDiscountChange}
        onPay={p.onPay}
        onPrint={p.onPrint}
        onShare={p.onShare}
        onNewSale={p.onNewSale}
      />
    </div>
  );
};

export default POSTab;
