import { useEffect, useState } from "react";
import {
  HiOutlineTruck,
  HiOutlineDocumentText,
  HiOutlineUsers,
  HiOutlineCalendar,
} from "react-icons/hi";
import { loginVariables } from "../../../config/brandPalette";
import LoginForm, { LAST_TENANT_KEY } from "../components/LoginForm";
import { TENANT_CONFIG } from "../constants/constants";
import type { TenantId } from "../types/Auth";

const getInitialTenant = (): TenantId => {
  try {
    const saved = localStorage.getItem(LAST_TENANT_KEY);
    if (saved && saved in TENANT_CONFIG) return saved as TenantId;
  } catch {
    /* storage unavailable */
  }
  return "sri-balaji-aqua";
};

const HIGHLIGHTS = [
  {
    icon: HiOutlineTruck,
    title: "Deliveries, organized",
    description: "Every customer and route for the day, in one view.",
  },
  {
    icon: HiOutlineDocumentText,
    title: "Billing in seconds",
    description: "Create invoices, take payments and print receipts fast.",
  },
  {
    icon: HiOutlineUsers,
    title: "Your team, in sync",
    description: "Everyone works from the same up-to-date numbers.",
  },
];

const LoginPage = () => {
  const [tenant, setTenant] = useState<TenantId>(getInitialTenant);
  const [today] = useState(() =>
    new Date().toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
  );
  const config = TENANT_CONFIG[tenant];
  const isBeverage = tenant === "royal-beverage";

  useEffect(() => {
    document.title = `Sign in · ${config.name}`;
  }, [config.name]);

  return (
    <main
      style={loginVariables(tenant)}
      data-company={tenant}
      className="login-page relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-[var(--login-canvas)] px-4 py-6 transition-colors duration-300 sm:px-8 sm:py-10"
    >
      {/* Soft background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[var(--login-tint)] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-[var(--login-tint)] blur-3xl"
      />

      <div className="login-rise relative grid w-full max-w-[1040px] overflow-hidden rounded-[28px] border border-white bg-white shadow-[0_30px_80px_-30px_rgba(5,42,76,0.28)] lg:grid-cols-[1fr_1.02fr]">
        <LoginForm tenant={tenant} onTenantChange={setTenant} />

        <aside
          aria-label={`About ${config.name}`}
          className="relative hidden overflow-hidden bg-[var(--login-ink)] p-10 text-[color:var(--login-on-primary)] transition-colors duration-300 lg:flex lg:flex-col xl:p-12"
        >
          {/* Decorative bubbles and waves */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <span className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/[0.07]" />
            <span className="absolute right-24 top-28 h-6 w-6 rounded-full bg-white/[0.12]" />
            <span className="absolute right-12 top-44 h-3 w-3 rounded-full bg-white/[0.18]" />
            <svg
              className="absolute bottom-0 left-0 w-full opacity-[0.12]"
              viewBox="0 0 600 160"
              preserveAspectRatio="none"
            >
              <path
                d="M0 80 C 100 40, 200 120, 300 80 S 500 40, 600 80 V160 H0 Z"
                fill="currentColor"
              />
              <path
                d="M0 110 C 120 70, 220 150, 330 110 S 520 80, 600 110 V160 H0 Z"
                fill="currentColor"
                opacity="0.6"
              />
            </svg>
          </div>

          <div className="relative flex items-center gap-2 self-start rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium">
            <HiOutlineCalendar size={14} aria-hidden="true" />
            {today}
          </div>

          <div className="relative my-auto py-10">
            <p className="mb-3 text-sm font-semibold text-[var(--login-highlight)]">
              {config.name}
            </p>
            <h2 className="text-[38px] font-bold leading-[1.12] tracking-tight">
              {isBeverage ? "Every crate," : "Every can,"}
              <br />
              <span className="text-[var(--login-highlight)]">every customer.</span>
            </h2>
            <p className="mt-4 max-w-sm text-[15px] leading-7 opacity-90">
              {isBeverage
                ? config.description
                : "From the first delivery to the last payment, run your whole day from one friendly place."}
            </p>

            <ul className="mt-8 space-y-3">
              {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
                <li
                  key={title}
                  className="flex items-center gap-3.5 rounded-2xl bg-white/[0.08] p-3.5 ring-1 ring-inset ring-white/10 backdrop-blur-sm"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.14]">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{title}</h3>
                    <p className="mt-0.5 text-xs leading-5 opacity-85">{description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative text-xs font-medium opacity-85">
            {config.tagline} · Less admin, more flow.
          </p>
        </aside>
      </div>

      <footer className="relative mt-6 text-center text-xs leading-5 text-slate-500">
        <p>
          © {new Date().getFullYear()} {isBeverage ? config.name : "Balaji Aqua"} · Business management
        </p>
        <p className="mt-0.5">
          Developed by <span className="font-semibold text-slate-600">Jai</span>
        </p>
      </footer>
    </main>
  );
};

export default LoginPage;
