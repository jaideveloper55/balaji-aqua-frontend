import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  HiOutlineExclamationCircle,
  HiOutlineArrowRight,
  HiOutlineMail,
  HiOutlineLockClosed,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiCheckCircle,
  HiOutlineShieldCheck,
} from "react-icons/hi";
import { TENANT_CONFIG, TENANT_LIST } from "../constants/constants";
import { brandPalettes } from "../../../config/brandPalette";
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

export const LAST_TENANT_KEY = "login:lastTenant";
const LAST_EMAIL_KEY = "login:lastEmail";

const inputClassName =
  "w-full rounded-xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-base text-slate-900 placeholder:text-slate-400 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus:border-[var(--login-focus)] focus:outline-none focus:ring-4 focus:ring-[var(--login-tint)] disabled:bg-slate-50 aria-[invalid=true]:border-red-400 aria-[invalid=true]:focus:ring-red-100";
const linkClassName =
  "rounded text-sm font-semibold text-[var(--login-link)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--login-focus)] focus-visible:ring-offset-4";

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const readStorage = (key: string) => {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};

// The axios interceptor rejects with the server's response body (often
// { message }) or with the original error, so turn both into plain words.
const toFriendlyError = (error: unknown): string => {
  const raw =
    error && typeof error === "object" && "message" in error
      ? (error as { message: unknown }).message
      : undefined;
  const message = Array.isArray(raw) ? raw.join(" ") : typeof raw === "string" ? raw : "";

  if (/network error/i.test(message)) {
    return "We can't reach the server. Check your internet connection and try again.";
  }
  if (/timeout/i.test(message)) {
    return "The server is taking too long to respond. Please try again in a moment.";
  }
  if (/invalid|incorrect|unauthori[sz]ed|credential/i.test(message)) {
    return "That email and password don't match. Please check and try again.";
  }
  return message || "We couldn't sign you in. Please try again.";
};

const LoginForm = ({ tenant, onTenantChange }: LoginFormProps) => {
  const config = TENANT_CONFIG[tenant];
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [greeting] = useState(getGreeting);
  const [rememberedEmail] = useState(() => readStorage(LAST_EMAIL_KEY));

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<LoginFormValues>({
    defaultValues: { email: rememberedEmail, password: "" },
    mode: "onTouched",
  });

  // Returning users already have their email filled in, so start at the password.
  useEffect(() => {
    setFocus(rememberedEmail ? "password" : "email");
  }, [rememberedEmail, setFocus]);

  const login = useMutation({
    mutationKey: ["login"],
    mutationFn: (data: LoginFormValues) => loginApi(data).then((res) => res.data),
    onSuccess: (data, variables) => {
      try {
        localStorage.setItem(LAST_EMAIL_KEY, variables.email);
        localStorage.setItem(LAST_TENANT_KEY, tenant);
      } catch {
        /* storage unavailable (private mode) — nothing to remember */
      }
      useAuthStore.getState().setAuth(data);
      navigate("/admin/customers");
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    if (login.isPending) return;
    login.mutate({ email: data.email.trim(), password: data.password });
  };

  const handleCapsLock = (event: React.KeyboardEvent<HTMLInputElement>) =>
    setCapsLockOn(event.getModifierState?.("CapsLock") ?? false);

  const apiErrorMessage = login.isError ? toFriendlyError(login.error) : "";
  const passwordHintId = [
    errors.password && "login-password-error",
    capsLockOn && "login-capslock",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      aria-labelledby="login-heading"
      className="flex w-full min-w-0 flex-col px-6 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-12"
    >
      {tenant === "royal-beverage" ? (
        <div className="mb-6 flex items-center gap-3 text-[var(--login-link)]">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--login-ink)] font-serif text-lg italic text-[var(--login-highlight)]"
          >
            RB
          </span>
          <span className="font-serif text-xl font-semibold">{config.name}</span>
        </div>
      ) : (
        <img
          src="/images/balaji-aqua-logo.png"
          alt="SBA Balaji Aqua"
          width={768}
          height={768}
          className="-ml-2 mb-4 h-20 w-20 object-contain sm:h-24 sm:w-24"
        />
      )}

      <div className="mb-7">
        <p className="text-sm font-medium text-slate-500">
          {greeting} <span aria-hidden="true">👋</span>
        </p>
        <h1
          id="login-heading"
          className="mt-1 text-3xl font-bold tracking-tight text-slate-900"
        >
          Welcome back
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Sign in to pick up right where you left off.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
        aria-busy={login.isPending}
      >
        <fieldset disabled={login.isPending}>
          <legend className="mb-2 text-sm font-semibold text-slate-700">
            Choose your company
          </legend>
          <div className="grid grid-cols-1 gap-2.5 min-[440px]:grid-cols-2 min-[440px]:gap-3">
            {TENANT_LIST.map((company) => {
              const selected = company.id === tenant;
              const palette = brandPalettes[company.id];
              const initials = company.name
                .split(" ")
                .filter((w) => /^[A-Z]/.test(w))
                .slice(0, 2)
                .map((w) => w[0])
                .join("");
              return (
                <label
                  key={company.id}
                  className={`relative flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border p-3 transition-all duration-150 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[var(--login-tint)] ${
                    selected
                      ? "border-[var(--login-focus)] bg-[var(--login-canvas)] shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="login-company"
                    value={company.id}
                    checked={selected}
                    onChange={() => onTenantChange(company.id)}
                    aria-label={company.name}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    style={{ background: palette.primary, color: palette.onPrimary }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                  >
                    {initials}
                  </span>
                  <span className="min-w-0 flex-1 pr-4 text-sm font-semibold leading-snug text-slate-800">
                    {company.name}
                  </span>
                  {selected && (
                    <HiCheckCircle
                      size={18}
                      aria-hidden="true"
                      className="absolute right-2 top-2 text-[var(--login-focus)]"
                    />
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor="login-email" className="mb-2 block text-sm font-semibold text-slate-700">
            Email address
          </label>
          <div className="relative">
            <HiOutlineMail
              size={19}
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-[15px] text-slate-400"
            />
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@company.com"
              className={inputClassName}
              disabled={login.isPending}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              {...register("email", {
                required: "Please enter your email address.",
                validate: (value) =>
                  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ||
                  "That doesn't look like an email address — e.g. name@company.com",
              })}
            />
          </div>
          {errors.email && (
            <p id="login-email-error" role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-red-600">
              <HiOutlineExclamationCircle aria-hidden="true" className="shrink-0" />
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="login-password" className="text-sm font-semibold text-slate-700">
              Password
            </label>
            <Link to="/forgot-password" className={linkClassName}>
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <HiOutlineLockClosed
              size={19}
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-[15px] text-slate-400"
            />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              className={`${inputClassName} pr-14`}
              disabled={login.isPending}
              aria-invalid={!!errors.password}
              aria-describedby={passwordHintId || undefined}
              onKeyUp={handleCapsLock}
              onKeyDown={handleCapsLock}
              {...register("password", {
                required: "Please enter your password.",
                onBlur: () => setCapsLockOn(false),
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              aria-controls="login-password"
              className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--login-focus)]"
            >
              {showPassword ? (
                <HiOutlineEyeOff size={20} aria-hidden="true" />
              ) : (
                <HiOutlineEye size={20} aria-hidden="true" />
              )}
            </button>
          </div>
          {capsLockOn && (
            <p id="login-capslock" role="status" className="mt-2 text-sm font-medium text-amber-700">
              Caps Lock is on
            </p>
          )}
          {errors.password && (
            <p id="login-password-error" role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-red-600">
              <HiOutlineExclamationCircle aria-hidden="true" className="shrink-0" />
              {errors.password.message}
            </p>
          )}
        </div>

        {apiErrorMessage && (
          <div
            role="alert"
            className="login-shake flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm leading-5 text-red-700"
          >
            <HiOutlineExclamationCircle size={19} aria-hidden="true" className="mt-0.5 shrink-0" />
            <p>{apiErrorMessage}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={login.isPending}
          className="group flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--login-ink)] px-5 py-3.5 text-[15px] font-semibold text-[color:var(--login-on-primary)] shadow-[0_8px_20px_-8px_var(--login-ink)] transition-all duration-150 hover:bg-[var(--login-hover)] hover:shadow-[0_12px_24px_-8px_var(--login-ink)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--login-focus)] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-75"
        >
          {login.isPending ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
              Signing you in…
            </>
          ) : (
            <>
              Sign in to {config.shortName}
              <HiOutlineArrowRight
                size={18}
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        New here?{" "}
        <Link to="/register" className={linkClassName}>
          Create an account
        </Link>
      </p>

      <p className="mt-8 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-5 text-center text-xs leading-5 text-slate-500">
        <HiOutlineShieldCheck size={15} aria-hidden="true" className="shrink-0" />
        Secure sign-in · Need help? Ask your admin.
      </p>
    </section>
  );
};

export default LoginForm;
