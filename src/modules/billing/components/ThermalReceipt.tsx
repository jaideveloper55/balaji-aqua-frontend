import React from "react";
import { Invoice } from "../types/billing";
import { formatCurrency } from "../utils/Helpers";
import { COMPANY_INFO } from "../constants/Mockdata";
import { formatBillDate, formatRecordedOn } from "../utils/billDate";

interface Props {
  invoice: Invoice;
}

const ThermalReceipt: React.FC<Props> = ({ invoice }) => {
  const totalQty = invoice.items.reduce((sum, item) => sum + item.qty, 0);
  const customerGstNumber = invoice.customerGstNumber?.trim();
  const showGstNumbers = !!customerGstNumber && invoice.customerType !== "Walk-in";

  return (
    <div
      id="thermal-receipt"
      style={{
        width: "80mm",
        padding: "4mm 3mm",
        margin: "0 auto",
        background: "#fff",
        color: "#000",
        fontFamily: "'Courier New', monospace",
        fontSize: "12px",
        fontWeight: 600,
        lineHeight: 1.45,
      }}
    >
      {/* ── SHOP HEADER (centered, like the printed bill) ── */}
      <div style={{ textAlign: "center", fontWeight: 700, fontSize: "15px" }}>
        {COMPANY_INFO.name}
      </div>
      <div style={{ textAlign: "center", fontSize: "11px" }}>
        {COMPANY_INFO.address}
      </div>
      <div style={{ textAlign: "center", fontSize: "11px" }}>
        Phone : {COMPANY_INFO.phone}
      </div>
      {showGstNumbers && (
        <div
          style={{
            textAlign: "center",
            marginTop: "6px",
            padding: "5px 3px",
            border: "1px solid #000",
            borderRadius: "4px",
          }}
        >
          <div style={{ fontSize: "10px", letterSpacing: "1px" }}>
            COMPANY GSTIN
          </div>
          <div style={{ fontSize: "12px", fontWeight: 700, whiteSpace: "nowrap" }}>
            {COMPANY_INFO.gstNumber}
          </div>
        </div>
      )}

      {/* A dashed line = the perforated divider look on thermal paper */}
      <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

      {/* ── BILL META ── */}
      <Row label="Bill No:" value={invoice.invoiceNo} />
      <Row label="Customer:" value={invoice.customerName} />
      {showGstNumbers && (
        <Row label="Customer GSTIN:" value={customerGstNumber!} />
      )}
      <Row
        label="Bill date:"
        value={
          invoice.invoiceDate
            ? formatBillDate(invoice.invoiceDate)
            : invoice.date
        }
      />
      {invoice.createdAt && (
        <Row label="Recorded on:" value={formatRecordedOn(invoice.createdAt)} />
      )}

      <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

      {/* ── ITEM TABLE HEADER ── */}
      <div style={{ display: "flex", fontWeight: 700, fontSize: "11px" }}>
        <span style={{ flex: 2 }}>Item</span>
        <span style={{ flex: 1, textAlign: "right" }}>Qty</span>
        <span style={{ flex: 1.2, textAlign: "right" }}>Rate</span>
        <span style={{ flex: 1.4, textAlign: "right" }}>Amt</span>
      </div>
      <div style={{ borderTop: "1px solid #000", margin: "3px 0" }} />

      {/* ── ITEMS (loops your cart items) ── */}
      {invoice.items.map((item, idx) => (
        <div
          key={idx}
          style={{ display: "flex", fontSize: "11px", marginBottom: "3px" }}
        >
          <span style={{ flex: 2 }}>{item.product}</span>
          <span style={{ flex: 1, textAlign: "right" }}>{item.qty}</span>
          <span style={{ flex: 1.2, textAlign: "right" }}>
            {item.price.toFixed(2)}
          </span>
          <span style={{ flex: 1.4, textAlign: "right" }}>
            {item.total.toFixed(2)}
          </span>
        </div>
      ))}

      <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

      {/* ── TOTALS ── */}
      <Row
        label={`Total Qty: ${totalQty}`}
        value={`Sub: ${invoice.subtotal.toFixed(2)}`}
      />

      {invoice.gst > 0 && (
        <Row label={invoice.gstRate == null ? "GST" : `GST ${invoice.gstRate}%`} value={invoice.gst.toFixed(2)} />
      )}

      {/* Discount line ONLY if there was one */}
      {invoice.discount > 0 && (
        <Row label="Discount" value={`-${invoice.discount.toFixed(2)}`} />
      )}

      <div style={{ borderTop: "1px solid #000", margin: "5px 0" }} />

      {/* Bill amount — the big bold number, like your physical receipt */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontWeight: 700,
          fontSize: "15px",
        }}
      >
        <span>BILL AMOUNT:</span>
        <span>{formatCurrency(invoice.grandTotal)}</span>
      </div>

      <div style={{ borderTop: "1px solid #000", margin: "5px 0" }} />

      {/* ── PAYMENT (Tendered / Balance, exactly like Image 1) ── */}

      {typeof invoice.previousOutstanding === "number" && (
        <Row
          label="Previous Due:"
          value={invoice.previousOutstanding.toFixed(2)}
        />
      )}

      {(invoice.extraPaymentCollected ?? 0) > 0 && (
        <>
          <Row label="This Bill:" value={invoice.paidAmount.toFixed(2)} />
          <Row
            label="Old Dues Paid:"
            value={invoice.extraPaymentCollected!.toFixed(2)}
          />
          <div style={{ borderTop: "1px dashed #000", margin: "4px 0" }} />
        </>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontWeight: 700,
          fontSize: "13px",
        }}
      >
        <span>TOTAL RECEIVED:</span>
        <span>
          {(
            invoice.totalReceived ??
            invoice.paidAmount + (invoice.extraPaymentCollected ?? 0)
          ).toFixed(2)}
        </span>
      </div>

      {/* Unpaid portion of THIS bill */}
      {invoice.balanceAmount > 0 && (
        <Row label="Bill Balance:" value={invoice.balanceAmount.toFixed(2)} />
      )}

      {/* Where the customer's account stands now */}
      {typeof invoice.outstandingAfter === "number" && (
        <Row
          label={
            invoice.outstandingAfter < 0
              ? "Account Credit:"
              : "Remaining Account Due:"
          }
          value={Math.abs(invoice.outstandingAfter).toFixed(2)}
        />
      )}

      <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
      <div style={{ textAlign: "center", fontSize: "12px" }}>
        -: Thank You Visit Again :-
      </div>
    </div>
  );
};

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      fontSize: "11px",
    }}
  >
    <span>{label}</span>
    <span>{value}</span>
  </div>
);

export default ThermalReceipt;
