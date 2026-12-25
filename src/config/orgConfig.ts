import { brandPalettes } from "./brandPalette";
import {
  AiOutlineHome,

  AiOutlineTeam,
} from "react-icons/ai";
import {
  BsDroplet,
  BsPeopleFill,
  BsBox,
  BsReceipt,
  BsClipboardData,
  BsWallet2,
  BsCup,
  BsCalendarEvent,
  BsShieldLock,
  BsGraphUp,
} from "react-icons/bs";
import { TbBottle } from "react-icons/tb";
import type { IconType } from "react-icons";
import type { MenuKey } from "../modules/uam/types/Uam";

export interface MenuItem {
  id: string;
  icon: IconType;
  label: string;
  href: string;
  group: string;
  roles?: ("SUPER_ADMIN" | "ADMIN" | "STAFF" | "DELIVERY_BOY")[];
  menuKey?: MenuKey;
}

export interface QuickLink {
  href: string;
  icon: IconType;
  label: string;
}

export interface OrgTheme {
  primary: string;
  onPrimary: string;
  primaryHover: string;
  primarySoft: string;
  gradientFrom: string;
  gradientTo: string;
  activeBg: string;
  activeShadow: string;
  hoverBg: string;
  pillBg: string;
  pillText: string;
  accentText: string;
  dropdownHoverBg: string;
  dropdownHoverText: string;
  iconGroupHover: string;
}

export interface OrgConfig {
  gstRate: number;
  fixedProductGst?: boolean;
  id: string;
  name: string;
  subtitle: string;
  tagline: string;
  logoIcon: IconType;
  theme: OrgTheme;
  menuItems: MenuItem[];
  groups: string[];
  quickLinks: QuickLink[];
}

// ── Balaji Aqua — Water Plant ─────────────────────────────────────
function orgTheme(
  palette: (typeof brandPalettes)[keyof typeof brandPalettes],
): OrgTheme {
  return {
    primary: palette.primary,
    onPrimary: palette.onPrimary,
    primaryHover: palette.hover,
    primarySoft: palette.canvas,
    gradientFrom: "from-[var(--brand-primary)]",
    gradientTo: "to-[var(--brand-primary)]",
    activeBg: "bg-[var(--brand-primary)]",
    activeShadow:
      "shadow-[color:color-mix(in_srgb,var(--brand-primary)_25%,transparent)]",
    hoverBg: "hover:bg-[var(--brand-soft)]",
    pillBg: "bg-[var(--brand-soft)]",
    pillText: "text-[color:var(--brand-primary)]",
    accentText: "text-[color:var(--brand-primary)]",
    dropdownHoverBg: "hover:bg-[var(--brand-soft)]",
    dropdownHoverText: "hover:text-[color:var(--brand-primary)]",
    iconGroupHover: "group-hover/item:text-[color:var(--brand-primary)]",
  };
}

const waterPlantConfig: OrgConfig = {
  id: "balaji-aqua",
  gstRate: 5,
  fixedProductGst: true,
  name: "Balaji Aqua",
  subtitle: "Water Plant ERP",
  tagline: "Balaji Aqua Water Plant — ERP Dashboard",
  logoIcon: BsDroplet,
  theme: orgTheme(brandPalettes["sri-balaji-aqua"]),
  groups: [
    "Main",
    "Operations",
    "Billing",
    "HR",
    "Finance",
    "Analytics",
    "Admin",
  ],
  menuItems: [
    {
      id: "dashboard",
      icon: AiOutlineHome,
      label: "Dashboard",
      href: "/admin/dashboard",
      group: "Main",
      menuKey: "DASHBOARD",
    },
    {
      id: "customers",
      icon: BsPeopleFill,
      label: "Customer Management",
      href: "/admin/customers",
      group: "Operations",
      menuKey: "CUSTOMER_MANAGEMENT",
    },
    {
      id: "products",
      icon: BsBox,
      label: "Product Management",
      href: "/admin/products",
      group: "Operations",
      menuKey: "PRODUCT_MANAGEMENT",
    },
    {
      id: "production",
      icon: BsGraphUp,
      label: "Production Batches",
      href: "/admin/production",
      group: "Operations",
      menuKey: "PRODUCTION",
      roles: ["SUPER_ADMIN", "ADMIN", "STAFF"], 
    },
    {
      id: "jar-tracking",
      icon: TbBottle,
      label: "Jar Tracking",
      href: "/admin/jar-tracking",
      group: "Operations",
      menuKey: "JAR_TRACKING",
      roles: ["SUPER_ADMIN", "ADMIN", "STAFF"], // same as the API
    },
    {
      id: "billing-pos",
      icon: BsReceipt,
      label: "Billing & POS",
      href: "/admin/billing-pos",
      group: "Billing",
      menuKey: "BILLING_POS",
    },
    {
      id: "event-orders",
      icon: BsCalendarEvent,
      label: "Event / Function Orders",
      href: "/admin/event-orders",
      group: "Billing",
      menuKey: "EVENT_ORDERS",
    },
    // {
    //   id: "delivery",
    //   icon: BsTruck,
    //   label: "Delivery Management",
    //   href: "/admin/delivery",
    //   group: "Operations",
    //   menuKey: "DELIVERY",
    // },

    {
      id: "inventory",
      icon: BsClipboardData,
      label: "Inventory Management",
      href: "/admin/inventory",
      group: "Billing",
      menuKey: "INVENTORY",
    },
    {
      id: "expenses",
      icon: BsWallet2,
      label: "Expense Management",
      href: "/admin/expenses",
      group: "Finance",
      menuKey: "EXPENSES",
    },
    // Reports is hidden until it's connected to real data.
    // {
    //   id: "reports",
    //   icon: AiOutlineBarChart,
    //   label: "Reports",
    //   href: "/admin/reports",
    //   group: "Analytics",
    //   // No REPORTS MenuKey in UAM yet — restrict to Super Admin until
    //   // the backend adds one and the page is wired to real data.
    //   roles: ["SUPER_ADMIN"],
    // },
    {
      id: "uam",
      icon: BsShieldLock,
      label: "User Access Management",
      href: "/admin/uam",
      group: "Admin",
      roles: ["SUPER_ADMIN"],
    },
  ],
  quickLinks: [
    { href: "/admin/dashboard", icon: AiOutlineHome, label: "Dashboard" },
    { href: "/admin/customers", icon: BsPeopleFill, label: "Customers" },
    { href: "/admin/billing-pos", icon: BsReceipt, label: "Billing & POS" },
    // { href: "/admin/reports", icon: AiOutlineBarChart, label: "Reports" },
    { href: "/admin/employees", icon: AiOutlineTeam, label: "Employees" },
  ],
};

// ── Royal Beverage — Refreshing Drinks ────────────────────────────

const beverageConfig: OrgConfig = {
  id: "royal-beverage",
  gstRate: 18,
  name: "Royal Beverage",
  subtitle: "Beverage ERP",
  tagline: "Royal Beverage — Distribution Dashboard",
  logoIcon: BsCup,

  theme: orgTheme(brandPalettes["royal-beverage"]),

  groups: [
    "Main",
    "Operations",
    "Billing",
    "HR",
    "Finance",
    "Analytics",
    "Admin",
  ],

  // menuItems: [
  //   {
  //     id: "dashboard",
  //     icon: AiOutlineHome,
  //     label: "Dashboard",
  //     href: "/admin/dashboard",
  //     group: "Main",
  //   },
  //   {
  //     id: "products",
  //     icon: BsBoxSeam,
  //     label: "SKU Management",
  //     href: "/admin/products",
  //     group: "Inventory",
  //   },
  //   {
  //     id: "inventory",
  //     icon: BsClipboardData,
  //     label: "Stock & Warehouse",
  //     href: "/admin/inventory",
  //     group: "Inventory",
  //   },
  //   {
  //     id: "production",
  //     icon: BsGraphUp,
  //     label: "Production Batches",
  //     href: "/admin/production",
  //     group: "Inventory",
  //   },
  //   {
  //     id: "customers",
  //     icon: BsPeopleFill,
  //     label: "Dealer Network",
  //     href: "/admin/customers",
  //     group: "Sales",
  //   },
  //   {
  //     id: "orders",
  //     icon: BsCart3,
  //     label: "Orders & Dispatch",
  //     href: "/admin/orders",
  //     group: "Sales",
  //   },
  //   {
  //     id: "billing-pos",
  //     icon: BsReceipt,
  //     label: "Billing & Invoicing",
  //     href: "/admin/billing-pos",
  //     group: "Sales",
  //   },
  //   {
  //     id: "delivery",
  //     icon: BsTruck,
  //     label: "Fleet & Logistics",
  //     href: "/admin/delivery",
  //     group: "Fleet",
  //   },
  //   {
  //     id: "routes",
  //     icon: BsBuilding,
  //     label: "Route Management",
  //     href: "/admin/routes",
  //     group: "Fleet",
  //   },
  //   {
  //     id: "employees",
  //     icon: AiOutlineTeam,
  //     label: "Employee Management",
  //     href: "/admin/employees",
  //     group: "HR",
  //   },
  //   {
  //     id: "attendance",
  //     icon: AiOutlineCalendar,
  //     label: "Attendance & Overtime",
  //     href: "/admin/attendance",
  //     group: "HR",
  //   },
  //   {
  //     id: "salary",
  //     icon: AiOutlineDollar,
  //     label: "Salary Management",
  //     href: "/admin/salary",
  //     group: "HR",
  //   },
  //   {
  //     id: "expenses",
  //     icon: BsWallet2,
  //     label: "Expense Tracking",
  //     href: "/admin/expenses",
  //     group: "Analytics",
  //   },
  //   {
  //     id: "reports",
  //     icon: AiOutlineBarChart,
  //     label: "Reports & Analytics",
  //     href: "/admin/reports",
  //     group: "Analytics",
  //   },
  // ],
  menuItems: [
    {
      id: "dashboard",
      icon: AiOutlineHome,
      label: "Dashboard",
      href: "/admin/dashboard",
      group: "Main",
      menuKey: "DASHBOARD",
    },
    {
      id: "customers",
      icon: BsPeopleFill,
      label: "Dealer Management",
      href: "/admin/customers",
      group: "Operations",
      menuKey: "CUSTOMER_MANAGEMENT",
    },
    {
      id: "products",
      icon: BsBox,
      label: "SKU Management",
      href: "/admin/products",
      group: "Operations",
      menuKey: "PRODUCT_MANAGEMENT",
    },

    {
      id: "production",
      icon: BsGraphUp,
      label: "Production Batches",
      href: "/admin/production",
      group: "Operations",
      menuKey: "PRODUCTION",
      roles: ["SUPER_ADMIN", "ADMIN", "STAFF"], // same as the API
    },
    {
      id: "billing-pos",
      icon: BsReceipt,
      label: "Billing & Invoicing",
      href: "/admin/billing-pos",
      group: "Billing",
      menuKey: "BILLING_POS",
    },
    {
      id: "event-orders",
      icon: BsCalendarEvent,
      label: "Event / Function Orders",
      href: "/admin/event-orders",
      group: "Billing",
      menuKey: "EVENT_ORDERS",
    },
    {
      id: "inventory",
      icon: BsClipboardData,
      label: "Inventory Management",
      href: "/admin/inventory",
      group: "Billing",
      menuKey: "INVENTORY",
    },

    {
      id: "expenses",
      icon: BsWallet2,
      label: "Expense Management",
      href: "/admin/expenses",
      group: "Finance",
      menuKey: "EXPENSES",
    },

    {
      id: "uam",
      icon: BsShieldLock,
      label: "User Access Management",
      href: "/admin/uam",
      group: "Admin",
      roles: ["SUPER_ADMIN"],
    },
  ],

  quickLinks: [
    {
      href: "/admin/dashboard",
      icon: AiOutlineHome,
      label: "Dashboard",
    },
    {
      href: "/admin/customers",
      icon: BsPeopleFill,
      label: "Dealers",
    },
    {
      href: "/admin/billing-pos",
      icon: BsReceipt,
      label: "Billing",
    },
    // {
    //   href: "/admin/reports",
    //   icon: AiOutlineBarChart,
    //   label: "Reports",
    // },
    {
      href: "/admin/employees",
      icon: AiOutlineTeam,
      label: "Employees",
    },
  ],
};

export const ORG_CONFIGS: Record<string, OrgConfig> = {
  "balaji-aqua": waterPlantConfig,
  "royal-beverage": beverageConfig,
};

export const getOrgConfig = (orgId?: string | null): OrgConfig => {
  return ORG_CONFIGS[orgId || ""] ?? waterPlantConfig;
};
