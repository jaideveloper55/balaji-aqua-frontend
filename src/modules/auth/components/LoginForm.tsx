import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { HiOutlineExclamationCircle, HiOutlineArrowRight, HiOutlineMail, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeOff, HiOutlineChevronDown } from "react-icons/hi";
import { TENANT_CONFIG, TENANT_LIST } from "../constants/constants";
import type { TenantId } from "../types/Auth";
import { loginApi } from "../api/auth.api";
import { useAuthStore } from "../../../store/auth.store";

interface LoginFormValues {
  email: string;
  password: string;
}

interface LoginFormProps {
  tenant: TenantId;
  onTenantChange: (id: TenantId) => void;
}

const inputClassName = "w-full rounded-xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[var(--login-focus)] focus:outline-none focus:ring-4 focus:ring-[var(--login-tint)] disabled:bg-slate-50";
const linkClassName = "rounded text-sm font-semibold text-[var(--login-link)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--login-focus)] focus-visible:ring-offset-4";

const LoginForm = ({ tenant, onTenantChange }: LoginFormProps) => {
  const config = TENANT_CONFIG[tenant];
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormValues>({
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  const login = useMutation({
    mutationKey: ["login"],
    mutationFn: (data: LoginFormValues) => loginApi(data).then((res) => res.data),
    onSuccess: (data) => {
      useAuthStore.getState().setAuth(data);
      navigate("/admin/customers");
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    if (login.isPending) return;
    login.mutate({ email: data.email.trim(), password: data.password });
  };

  const apiErrorMessage = login.isError
    ? login.error instanceof Error ? login.error.message : "Unable to sign in. Please try again."
    : "";

  return (
    <section aria-labelledby="login-heading" className="w-full min-w-0 px-6 py-8 sm:px-10 sm:py-10 lg:px-12">
      {tenant === "royal-beverage" ? (
        <div className="mx-auto -mt-3 mb-2 flex h-36 flex-col items-center justify-center text-[var(--login-ink)] sm:h-40">
          <span aria-hidden="true" className="rounded-full bg-[var(--login-ink)] px-4 py-3 font-serif text-2xl italic text-[var(--login-highlight)]">RB</span>
          <span className="mt-2 font-serif text-2xl font-semibold">{config.name}</span>
        </div>
      ) : (
        <img src="/images/balaji-aqua-logo.png" alt="SBA Balaji Aqua" width={768} height={768}
        className="mx-auto -mt-3 mb-2 h-36 w-36 object-contain sm:h-40 sm:w-40" />
      )}
      <div className="mb-7">
        <h1 id="login-heading" className="text-3xl font-bold tracking-tight text-[var(--login-link)]">Welcome back</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Sign in to manage your business. Let’s get your day flowing.</p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate aria-busy={login.isPending}>
        <div>
          <label htmlFor="login-company" className="mb-2 block text-sm font-semibold text-slate-700">Company</label>
          <div className="relative">
            <select id="login-company" value={tenant} onChange={(event) => onTenantChange(event.target.value as TenantId)} disabled={login.isPending}
              className="min-h-12 w-full appearance-none rounded-xl border border-slate-300 bg-slate-50 py-3 pl-4 pr-10 text-sm font-medium text-slate-800 focus:border-[var(--login-focus)] focus:outline-none focus:ring-4 focus:ring-[var(--login-tint)]">
              {TENANT_LIST.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
            </select>
            <HiOutlineChevronDown aria-hidden="true" className="pointer-events-none absolute right-4 top-4 text-slate-500" />
          </div>
        </div>
        <div>
          <label htmlFor="login-email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label>
          <div className="relative">
            <HiOutlineMail size={19} aria-hidden="true" className="pointer-events-none absolute left-4 top-4 text-slate-400" />
            <input id="login-email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="you@company.com"
              className={inputClassName} disabled={login.isPending} aria-invalid={!!errors.email} aria-describedby={errors.email ? "login-email-error" : undefined}
              {...register("email", {
                required: "Enter your email address.",
                validate: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) || "Enter a valid email address.",
              })} />
          </div>
          {errors.email && <p id="login-email-error" role="alert" className="mt-2 text-sm text-red-600">{errors.email.message}</p>}
        </div>
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="login-password" className="text-sm font-semibold text-slate-700">Password</label>
            <Link to="/forgot-password" className={linkClassName}>Forgot password?</Link>
          </div>
          <div className="relative">
            <HiOutlineLockClosed size={19} aria-hidden="true" className="pointer-events-none absolute left-4 top-4 text-slate-400" />
            <input id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password"
              className={`${inputClassName} pr-14`} disabled={login.isPending} aria-invalid={!!errors.password} aria-describedby={errors.password ? "login-password-error" : undefined}
              {...register("password", { required: "Enter your password." })} />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} aria-controls="login-password"
              className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--login-focus)]">
              {showPassword ? <HiOutlineEyeOff size={20} aria-hidden="true" /> : <HiOutlineEye size={20} aria-hidden="true" />}
            </button>
          </div>
          {errors.password && <p id="login-password-error" role="alert" className="mt-2 text-sm text-red-600">{errors.password.message}</p>}
        </div>
        {apiErrorMessage && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <HiOutlineExclamationCircle size={19} aria-hidden="true" className="mt-0.5 shrink-0" /><p>{apiErrorMessage}</p>
          </div>
        )}
        <button type="submit" disabled={login.isPending}
          className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-[var(--login-ink)] px-5 py-3.5 text-sm font-semibold text-[color:var(--login-on-primary)] shadow-sm transition-colors hover:bg-[var(--login-hover)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--login-focus)] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70">
          {login.isPending ? <><span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Signing in…</> : <>Sign in to {config.shortName}<HiOutlineArrowRight size={18} aria-hidden="true" /></>}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">New here? <Link to="/register" className={linkClassName}>Create an account</Link></p>
      <p className="mt-6 border-t border-slate-100 pt-5 text-center text-xs leading-5 text-slate-500">Need help signing in? Contact your system administrator.</p>
    </section>
  );
};

export default LoginForm;
