import { useState } from "react";
import { HiOutlineArrowRight, HiOutlineCheckCircle, HiOutlineTruck, HiOutlineDocumentText, HiOutlineUsers } from "react-icons/hi";
import { loginVariables } from "../../../config/brandPalette";
import LoginForm from "../components/LoginForm";
import { TENANT_CONFIG } from "../constants/constants";
import type { TenantId } from "../types/Auth";

const LoginPage = () => {
  const [tenant, setTenant] = useState<TenantId>("sri-balaji-aqua");
  const config = TENANT_CONFIG[tenant];

  return (
    <main style={loginVariables(tenant)} data-company={tenant} className="login-page min-h-[100svh] bg-[var(--login-canvas)] px-4 py-6 sm:px-8 sm:py-10 flex flex-col items-center justify-center">
      <div className="w-full max-w-[1080px] overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-[0_24px_80px_-24px_rgba(5,42,76,0.2)] grid lg:grid-cols-[1.05fr_1fr]">
        <LoginForm tenant={tenant} onTenantChange={setTenant} />
        <aside aria-label="Your business workspace" className="relative hidden overflow-hidden bg-[var(--login-ink)] p-10 text-[color:var(--login-on-primary)] lg:flex lg:flex-col xl:p-12">
          <div className="relative flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[var(--login-highlight)] uppercase">
            <span className="h-2 w-2 rounded-full bg-[var(--login-highlight)]" />Your everyday business companion
          </div>
          <div className="relative my-auto py-12">
            <p className="mb-4 text-sm font-medium text-[var(--login-highlight)]">{config.name}</p>
            <h2 className="text-[40px] font-bold leading-[1.15] tracking-tight">{tenant === "royal-beverage" ? "Beverage" : "A fresh start."}<br /><span className="text-[var(--login-highlight)]">{tenant === "royal-beverage" ? "distribution." : "A smoother day."}</span></h2>
            <p className="mt-5 max-w-sm text-sm leading-7 text-[color:var(--login-on-primary)]">{tenant === "royal-beverage" ? config.description : "From your first delivery to your last payment, keep your daily operations flowing in one place."}</p>
            <div className="mt-9 space-y-3">
              {[
                { icon: HiOutlineTruck, title: "Deliveries, organized", description: "Keep customers and daily deliveries in view." },
                { icon: HiOutlineDocumentText, title: "Billing, simplified", description: "Manage invoices and payments with ease." },
                { icon: HiOutlineUsers, title: "Your team, connected", description: "One workspace for your everyday operations." },
              ].map(({ icon: Icon, title, description }) => (
                <div key={title} className="flex gap-3.5 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--login-tint)] text-[var(--login-highlight)]"><Icon size={21} aria-hidden="true" /></span>
                  <div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-xs leading-5 text-[color:var(--login-on-primary)]">{description}</p></div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative flex items-center justify-between border-t border-white/15 pt-5 text-xs text-[color:var(--login-on-primary)]">
            <span className="flex items-center gap-2"><HiOutlineCheckCircle size={17} className="text-[var(--login-highlight)]" aria-hidden="true" />Less admin. More flow.</span><HiOutlineArrowRight size={18} aria-hidden="true" />
          </div>
        </aside>
      </div>
      <footer className="mt-6 text-center text-xs leading-5 text-slate-500">
        <p>{tenant === "royal-beverage" ? config.name : "Balaji Aqua"} · Business management</p><p className="mt-1">Developed by <span className="font-semibold text-slate-600">Jai</span></p>
      </footer>
    </main>
  );
};

export default LoginPage;
