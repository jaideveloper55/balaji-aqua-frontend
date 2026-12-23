import React from "react";
import { COMPANY_INFO } from "../constants/Mockdata";

/**
 * Shared building blocks for 80mm thermal prints (bill + gate pass).
 * Thermal heads print pure black only, so hierarchy comes from size,
 * weight, spacing, rules and inverted (black) bands — never colour or grey.
 */

const INK = "#000";

export const money = (n: number | null | undefined) => {
  const v = typeof n === "number" && !Number.isNaN(n) ? n : 0;
  return `₹${v.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const phones = COMPANY_INFO.phone
  .split(",")
  .map((p) => p.trim())
  .filter(Boolean);

export const paperStyle: React.CSSProperties = {
  width: "80mm",
  boxSizing: "border-box",
  padding: "4mm 3mm",
  margin: "0 auto",
  background: "#fff",
  color: "#000",
  fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif",
  fontSize: "11.5px",
  fontWeight: 600,
  lineHeight: 1.4,
  fontVariantNumeric: "tabular-nums",
};

/** Small spaced caps used for every label and section title. */
export { INK };

export const capsStyle: React.CSSProperties = {
  fontSize: "9.5px",
  fontWeight: 700,
  letterSpacing: "1.2px",
  textTransform: "uppercase",
};

export const ShopHeader: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div style={{ textAlign: "center" }}>
    <div
      style={{
        fontSize: "18px",
        fontWeight: 800,
        lineHeight: 1.15,
        color: INK,
      }}
    >
      {COMPANY_INFO.name}
    </div>
    {!compact && COMPANY_INFO.tagline && (
      <div style={{ ...capsStyle, fontWeight: 600, marginTop: "2px" }}>
        {COMPANY_INFO.tagline}
      </div>
    )}
    {!compact && (
      <div style={{ fontSize: "10px", marginTop: "5px", lineHeight: 1.35 }}>
        {COMPANY_INFO.address}
      </div>
    )}
    <div style={{ fontSize: "10px", marginTop: "3px", lineHeight: 1.35 }}>
      Ph: {phones.join(" · ")}
    </div>
  </div>
);

export const Divider: React.FC<{
  variant?: "dashed" | "solid" | "thick";
  gap?: number;
}> = ({ variant = "dashed", gap = 7 }) => (
  <div
    style={{
      borderTop:
        variant === "thick"
          ? `2px solid ${INK}`
          : `1px ${variant === "solid" ? "solid" : "dashed"} #000`,
      margin: `${gap}px 0`,
    }}
  />
);

/** Full-width black band with white text — the strongest emphasis on paper. */
export const InvertBand: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ children, style }) => (
  <div
    className="tp-invert"
    style={{
      background: INK,
      color: "#fff",
      borderRadius: "3px",
      padding: "5px 8px",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Centered section title flanked by rules: ──── PAYMENT ──── */
export const SectionTitle: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: "6px",
      margin: "9px 0 5px",
    }}
  >
    <span style={{ flex: 1, borderTop: `1px solid ${INK}` }} />
    <span style={{ ...capsStyle, color: INK }}>{children}</span>
    <span style={{ flex: 1, borderTop: `1px solid ${INK}` }} />
  </div>
);

export const Row: React.FC<{
  label: React.ReactNode;
  value: React.ReactNode;
  strong?: boolean;
  size?: number;
}> = ({ label, value, strong, size = 11.5 }) => (
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "baseline",
      gap: "8px",
      fontSize: `${size}px`,
      fontWeight: strong ? 800 : 600,
      padding: "1.5px 0",
    }}
  >
    <span style={{ flexShrink: 0 }}>{label}</span>
    <span style={{ textAlign: "right", wordBreak: "break-word" }}>{value}</span>
  </div>
);

/** Label-over-value pair for the bill details grid. */
export const Field: React.FC<{
  label: string;
  value: React.ReactNode;
  align?: "left" | "right";
}> = ({ label, value, align = "left" }) => (
  <div style={{ textAlign: align, minWidth: 0 }}>
    <div style={capsStyle}>{label}</div>
    <div
      style={{
        fontSize: "12px",
        fontWeight: 700,
        lineHeight: 1.3,
        wordBreak: "break-word",
      }}
    >
      {value}
    </div>
  </div>
);
