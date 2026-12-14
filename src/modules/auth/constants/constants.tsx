import { brandPalettes } from "../../../config/brandPalette";
import type { TenantId } from "../types/Auth";

export interface TenantFeature {
  icon: string;
  title: string;
  desc: string;
}

export interface TenantConfig {
  id: TenantId;
  name: string;
  shortName: string;
  tagline: string;

  // Color theme
  accent: string;
  accentHover: string;
  accentSoft: string;
  gradientFrom: string;
  gradientVia: string;
  gradientTo: string;

  // Marketing copy
  description: string;
  features: TenantFeature[];
}

function authTheme(palette: (typeof brandPalettes)[TenantId]) {
  return {
    accent: palette.primary,
    accentHover: palette.hover,
    accentSoft: palette.tint,
    gradientFrom: palette.primary,
    gradientVia: palette.primary,
    gradientTo: palette.hover,
  };
}

// ─── CONFIGS ──────────────────────────────────────────────────────────────
export const TENANT_CONFIG: Record<TenantId, TenantConfig> = {
  "sri-balaji-aqua": {
    id: "sri-balaji-aqua",
    name: "Sri Balaji Aqua Water",
    shortName: "Aqua",
    tagline: "Premium Water Solutions",
    ...authTheme(brandPalettes["sri-balaji-aqua"]),
    description:
      "End-to-end water delivery management — billing, routing, and customer ops in one unified platform.",
    features: [
      { icon: "truck", title: "Live Tracking", desc: "Real-time delivery GPS" },
      { icon: "droplet", title: "Smart Routes", desc: "AI route optimization" },
      { icon: "chart", title: "Auto Billing", desc: "Invoicing & payments" },
      { icon: "phone", title: "Self Service", desc: "Customer portal" },
    ],
  },
  "royal-beverage": {
    id: "royal-beverage",
    name: "Royal Beverage",
    shortName: "Beverage",
    tagline: "Refreshing Drinks Division",
    ...authTheme(brandPalettes["royal-beverage"]),
    description:
      "Complete beverage distribution — inventory, dispatch, and real-time delivery tracking at scale.",
    features: [
      { icon: "cube", title: "Multi-SKU", desc: "Full inventory control" },
      { icon: "package", title: "Fleet Ops", desc: "Dispatch management" },
      { icon: "trending", title: "Analytics", desc: "Sales dashboards" },
      { icon: "handshake", title: "Network", desc: "Dealer & distributor" },
    ],
  },
};

export const TENANT_LIST = Object.values(TENANT_CONFIG);
