import React from "react";
import { Invoice } from "../types/billing";
import { COMPANY_INFO } from "../constants/Mockdata";
import { formatBillDate, formatRecordedOn } from "../utils/billDate";
import {
  capsStyle,
  Divider,
  INK,
  Field,
  InvertBand,
  money,
  Row,
  SectionTitle,
  ShopHeader,
  paperStyle,
} from "./ReceiptParts";

interface Props {
  invoice: Invoice;
}

const STATUS_STAMP: Record<Invoice["status"], string> = {
  Paid: "✓ PAID IN FULL",
  Partial: "PARTIALLY PAID",
  Pending: "PAYMENT DUE",
  Overdue: "PAYMENT OVERDUE",
  Cancelled: "CANCELLED",
};

const ThermalReceipt: React.FC<Props> = ({ invoice }) => {
  const totalQty = invoice.items.reduce((sum, item) => sum + item.qty, 0);
  const customerGstNumber = invoice.customerGstNumber?.trim();
  const showGstNumbers =
    !!customerGstNumber && invoice.customerType !== "Walk-in";
  const billDate = invoice.invoiceDate
    ? formatBillDate(invoice.invoiceDate)
    : invoice.date;
  const recordedOn = invoice.createdAt
    ? formatRecordedOn(invoice.createdAt)
    : "";
  const extraPaid = invoice.extraPaymentCollected ?? 0;
  const totalReceived =
    invoice.totalReceived ?? invoice.paidAmount + extraPaid;
  const hasAccount = typeof invoice.outstandingAfter === "number";
  const accountDue = invoice.outstandingAfter ?? 0;

  return (
    <div id="thermal-receipt" style={paperStyle}>
      <ShopHeader />

      {showGstNumbers && (
        <div style={{ textAlign: "center", marginTop: "5px", fontSize: "10.5px" }}>
          <span style={capsStyle}>GSTIN </span>
          <span style={{ fontWeight: 800, letterSpacing: "0.5px" }}>
            {COMPANY_INFO.gstNumber}
          </span>
        </div>
      )}

      <SectionTitle>Bill Receipt</SectionTitle>

      {/* ── BILL DETAILS: 2×2 grid, label above value ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.25fr 1fr",
          rowGap: "6px",
          columnGap: "8px",
        }}
      >
        <Field label="Bill No" value={invoice.invoiceNo} />
        <Field label="Date" value={billDate} align="right" />
        <Field label="Customer" value={invoice.customerName} />
        <Field
          label="Payment"
          value={invoice.paymentMode || "—"}
          align="right"
        />
      </div>
      {invoice.customerPhone && (
        <Row label="Phone" value={invoice.customerPhone} size={10.5} />
      )}
      {showGstNumbers && (
        <Row label="Cust. GSTIN" value={customerGstNumber} size={10.5} />
      )}
      {invoice.eventName && (
        <Row
          label="Event"
          value={
            invoice.eventNumber
              ? `${invoice.eventName} (${invoice.eventNumber})`
              : invoice.eventName
          }
          size={10.5}
        />
      )}

      {/* ── ITEMS: name on its own line, qty × rate underneath ── */}
      <Divider variant="thick" gap={8} />
      <div
        style={{
          ...capsStyle,
          color: INK,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <span>Item</span>
        <span>Amount</span>
      </div>
      <Divider variant="solid" gap={4} />

      {invoice.items.map((item, idx) => (
        <div
          key={idx}
          style={{
            padding: "4px 0",
            borderBottom:
              idx < invoice.items.length - 1 ? "1px dotted #000" : "none",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "8px",
              fontSize: "12.5px",
              fontWeight: 800,
            }}
          >
            <span style={{ wordBreak: "break-word" }}>{item.product}</span>
            <span style={{ flexShrink: 0 }}>{money(item.total)}</span>
          </div>
          <div style={{ fontSize: "10.5px", marginTop: "1px" }}>
            {item.qty} × {money(item.price)}
          </div>
        </div>
      ))}

      {/* ── TOTALS ── */}
      <Divider variant="solid" gap={6} />
      <Row
        label={`Subtotal (${invoice.items.length} item${
          invoice.items.length === 1 ? "" : "s"
        }, qty ${totalQty})`}
        value={money(invoice.subtotal)}
      />
      {invoice.gst > 0 && (
        <Row
          label={invoice.gstRate == null ? "GST" : `GST @ ${invoice.gstRate}%`}
          value={money(invoice.gst)}
        />
      )}
      {invoice.discount > 0 && (
        <Row label="Discount" value={`− ${money(invoice.discount)}`} />
      )}

      <InvertBand
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: "7px",
        }}
      >
        <span style={{ ...capsStyle, fontSize: "11px", letterSpacing: "2px" }}>
          Bill Total
        </span>
        <span style={{ fontSize: "19px", fontWeight: 800 }}>
          {money(invoice.grandTotal)}
        </span>
      </InvertBand>

      {/* ── STATUS STAMP ── */}
      <div style={{ textAlign: "center", marginTop: "8px" }}>
        <span
          style={{
            display: "inline-block",
            border: `2px solid ${INK}`,
            color: INK,
            borderRadius: "4px",
            padding: "2px 10px",
            fontSize: "11px",
            fontWeight: 800,
            letterSpacing: "1.5px",
          }}
        >
          {STATUS_STAMP[invoice.status] ?? invoice.status.toUpperCase()}
        </span>
      </div>

      {/* ── PAYMENT ── */}
      <SectionTitle>Payment</SectionTitle>
      {typeof invoice.previousOutstanding === "number" &&
        invoice.previousOutstanding !== 0 && (
          <Row
            label="Previous due"
            value={money(invoice.previousOutstanding)}
          />
        )}
      {extraPaid > 0 && (
        <>
          <Row label="Paid for this bill" value={money(invoice.paidAmount)} />
          <Row label="Paid toward old dues" value={money(extraPaid)} />
        </>
      )}
      <Row
        label={`Received${invoice.paymentMode ? ` · ${invoice.paymentMode}` : ""}`}
        value={money(totalReceived)}
        strong
        size={13}
      />
      {invoice.balanceAmount > 0 && (
        <Row label="Balance on this bill" value={money(invoice.balanceAmount)} />
      )}

      {hasAccount && accountDue !== 0 && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            border: `1.5px dashed ${INK}`,
            borderRadius: "4px",
            padding: "5px 8px",
            marginTop: "6px",
          }}
        >
          <span style={{ ...capsStyle, color: INK }}>
            {accountDue < 0 ? "Account credit" : "Total account due"}
          </span>
          <span style={{ fontSize: "14px", fontWeight: 800 }}>
            {money(Math.abs(accountDue))}
          </span>
        </div>
      )}

      {/* ── FOOTER ── */}
      <Divider gap={9} />
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: "13px", fontWeight: 800, color: INK }}>
          Thank you! Visit again
        </div>
        <div style={{ fontSize: "10px", marginTop: "2px" }}>
          Please keep this bill for your records
        </div>
        {recordedOn && (
          <div style={{ fontSize: "9.5px", marginTop: "5px" }}>
            Recorded {recordedOn}
          </div>
        )}
      </div>
    </div>
  );
};

export default ThermalReceipt;
