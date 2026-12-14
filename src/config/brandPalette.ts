import type { CSSProperties } from "react";
import type { TenantId } from "../modules/auth/types/Auth";

export const brandPalettes = {
  "sri-balaji-aqua": {
    primary: "#1B4EF5", hover: "#1641CE", canvas: "#F0F9FF", onPrimary: "#FFFFFF",
    link: "#03699E", highlight: "#E0F5FF", tint: "#38BDF826", focus: "#0284C7",
  },
  "royal-beverage": {
    primary: "#36ADA3", hover: "#309E95", canvas: "#F1FAF9", onPrimary: "#082B28",
    link: "#126B64", highlight: "#073632", tint: "#0C655E19", focus: "#13796F",
  },
} satisfies Record<TenantId, Record<string, string>>;

export function loginVariables(tenant: TenantId): CSSProperties {
  const palette = brandPalettes[tenant];
  return {
    "--login-ink": palette.primary,
    "--login-on-primary": palette.onPrimary,
    "--login-hover": palette.hover,
    "--login-canvas": palette.canvas,
    "--login-link": palette.link,
    "--login-highlight": palette.highlight,
    "--login-tint": palette.tint,
    "--login-focus": palette.focus,
  } as CSSProperties;
}
