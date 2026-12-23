import React from "react";
import { useNavigate } from "react-router-dom";
import {
  HiOutlineReceiptTax,
  HiOutlineUserAdd,
  HiOutlineCube,
  HiOutlineCollection,
  HiChevronRight,
} from "react-icons/hi";
import { useOrgConfig } from "../../../config/OrgThemeContext";
import { useAuthStore } from "../../../store/auth.store";

const ACTIONS = [
  {
    label: "New Bill",
    sub: "Quick billing",
    icon: <HiOutlineReceiptTax size={18} />,
    color: "#059669",
    bg: "#ecfdf5",
    to: "/admin/billing-pos",
  },
  {
    label: "Add Customer",
    sub: "New account",
    icon: <HiOutlineUserAdd size={18} />,
    color: "#2563eb",
    bg: "#eff6ff",
    to: "/admin/customers",
  },
  {
    label: "Stock In",
    sub: "Update inventory",
    icon: <HiOutlineCube size={18} />,
    color: "#d97706",
    bg: "#fffbeb",
    to: "/admin/inventory",
  },
  {
    label: "Products",
    sub: "Manage catalogue",
    icon: <HiOutlineCollection size={18} />,
    color: "#7c3aed",
    bg: "#f5f3ff",
    to: "/admin/products",
  },
];

const Quickactionsfooter: React.FC = () => {
  const navigate = useNavigate();
  const { menuItems } = useOrgConfig();
  const role = useAuthStore((s) => s.user?.role);
  const enabledMenuKeys = useAuthStore((s) => s.enabledMenuKeys);

  // Same rule as the sidebar: only offer pages this user can open.
  const allowed = new Set(
    menuItems
      .filter((m) => {
        if (m.roles && (!role || !m.roles.includes(role))) return false;
        if (role === "SUPER_ADMIN") return true;
        return !m.menuKey || enabledMenuKeys.includes(m.menuKey);
      })
      .map((m) => m.href),
  );
  const actions = ACTIONS.filter((a) => allowed.has(a.to));

  if (actions.length === 0) return null;

  return (
    <div>
      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">
        Quick actions
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={() => navigate(a.to)}
            className="group flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3.5 hover:border-[color:var(--brand-primary)] hover:shadow-sm transition-all text-left"
          >
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: a.bg, color: a.color }}
            >
              {a.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-slate-800">{a.label}</p>
              <p className="text-[11px] text-slate-500">{a.sub}</p>
            </div>
            <HiChevronRight
              size={16}
              className="text-slate-300 group-hover:text-[color:var(--brand-primary)] transition-colors"
            />
          </button>
        ))}
      </div>
    </div>
  );
};

export default Quickactionsfooter;
