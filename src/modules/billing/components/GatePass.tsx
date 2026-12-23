import React from "react";
import { Invoice } from "../types/billing";
import { formatBillDate } from "../utils/billDate";
import {
  capsStyle,
  Divider,
  INK,
  Field,
  InvertBand,
  ShopHeader,
  paperStyle,
} from "./ReceiptParts";

interface Props {
  invoice: Invoice;
}

/** Gate pass: identity + quantities only. No rates, no amounts. */
const GatePass: React.FC<Props> = ({ invoice }) => {
  const totalQty = invoice.items.reduce((sum, item) => sum + item.qty, 0);
  const billDate = invoice.invoiceDate
    ? formatBillDate(invoice.invoiceDate)
    : invoice.date;

  return (
    <div id="gate-pass" style={paperStyle}>
      <ShopHeader compact />

      <InvertBand
        style={{
          textAlign: "center",
          fontSize: "15px",
          fontWeight: 800,
          letterSpacing: "4px",
          marginTop: "8px",
        }}
      >
        GATE PASS
      </InvertBand>

      {/* Bill number large: it is what the gate checks against */}
      <div style={{ textAlign: "center", margin: "8px 0 6px" }}>
        <div style={capsStyle}>Bill No</div>
        <div
          style={{
            fontSize: "16px",
            fontWeight: 800,
            letterSpacing: "0.5px",
            color: INK,
          }}
        >
          {invoice.invoiceNo}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.25fr 1fr",
          columnGap: "8px",
        }}
      >
        <Field label="Customer" value={invoice.customerName} />
        <Field label="Date" value={billDate} align="right" />
      </div>
      {invoice.eventName && (
        <div style={{ marginTop: "6px" }}>
          <Field
            label="Event"
            value={
              invoice.eventNumber
                ? `${invoice.eventName} (${invoice.eventNumber})`
                : invoice.eventName
            }
          />
        </div>
      )}

      {/* ── ITEMS with tick boxes for the gate check ── */}
      <Divider variant="thick" gap={8} />
      <div
        style={{
          ...capsStyle,
          color: INK,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <span>✓ &nbsp;Item</span>
        <span>Qty</span>
      </div>
      <Divider variant="solid" gap={4} />

      {invoice.items.map((item, idx) => (
        <div
          key={idx}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "7px",
            padding: "5px 0",
            borderBottom:
              idx < invoice.items.length - 1 ? "1px dotted #000" : "none",
          }}
        >
          <span
            style={{
              width: "11px",
              height: "11px",
              border: `1.5px solid ${INK}`,
              borderRadius: "2px",
              flexShrink: 0,
            }}
          />
          <span
            style={{
              flex: 1,
              fontSize: "13px",
              fontWeight: 700,
              wordBreak: "break-word",
            }}
          >
            {item.product}
          </span>
          <span style={{ fontSize: "16px", fontWeight: 800 }}>{item.qty}</span>
        </div>
      ))}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          border: `2px solid ${INK}`,
          borderRadius: "4px",
          padding: "5px 8px",
          marginTop: "7px",
        }}
      >
        <span
          style={{
            ...capsStyle,
            color: INK,
            fontSize: "11px",
            letterSpacing: "2px",
          }}
        >
          Total Qty
        </span>
        <span style={{ fontSize: "20px", fontWeight: 800 }}>{totalQty}</span>
      </div>

      {/* ── SIGN-OFF ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          columnGap: "14px",
          marginTop: "26px",
          textAlign: "center",
        }}
      >
        {["Checked by", "Received by"].map((label) => (
          <div key={label}>
            <div style={{ borderTop: "1px solid #000", paddingTop: "3px" }} />
            <div style={capsStyle}>{label}</div>
          </div>
        ))}
      </div>

      <Divider gap={9} />
      <div style={{ textAlign: "center", fontSize: "10.5px" }}>
        Goods verified at gate · Not a bill
      </div>
    </div>
  );
};

export default GatePass;
