import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  HiCheckCircle,
  HiOutlineKey,
  HiXCircle,
} from "react-icons/hi";
import CustomModal from "../../../components/common/CustomModal";
import CustomInput from "../../../components/common/CustomInput";
import type { UamUser } from "../types/Uam";

interface FormValues {
  newPassword: string;
  confirmPassword: string;
}

interface Props {
  user: UamUser | null;
  isSaving: boolean;
  onConfirm: (newPassword: string) => void;
  onClose: () => void;
}

const EMPTY: FormValues = { newPassword: "", confirmPassword: "" };

// Same rules as the server
const RULES = [
  { label: "8 to 32 characters", test: (v: string) => v.length >= 8 && v.length <= 32 },
  { label: "A capital letter (A-Z)", test: (v: string) => /[A-Z]/.test(v) },
  { label: "A small letter (a-z)", test: (v: string) => /[a-z]/.test(v) },
  { label: "A number or symbol", test: (v: string) => /[\d\W]/.test(v) },
];

const meetsRules = (v: string) => RULES.every((r) => r.test(v));

// Super Admin sets a new password for someone who forgot theirs
const ResetPasswordModal = ({ user, isSaving, onConfirm, onClose }: Props) => {
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: EMPTY });
  const password = watch("newPassword");
  const again = watch("confirmPassword");

  // Never carry a typed password over to the next user
  useEffect(() => {
    reset(EMPTY);
  }, [user?.id, reset]);

  if (!user) return null;

  const submit = handleSubmit((v) => onConfirm(v.newPassword));
  const matches = !!again && again === password;
  const ready = meetsRules(password) && matches;

  return (
    <CustomModal
      open
      onClose={onClose}
      title="Reset password"
      subtitle={`${user.firstName} ${user.lastName} · ${user.email}`}
      icon={<HiOutlineKey size={22} />}
      iconTone="blue"
      closeOnOverlayClick={!isSaving}
      closeOnEsc={!isSaving}
      showCloseButton={!isSaving}
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium text-sm transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={isSaving || !ready}
            className="px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-[color:var(--brand-on-primary)] font-semibold text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? "Saving..." : "Reset password"}
          </button>
        </div>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <CustomInput
          name="newPassword"
          control={control}
          errors={errors}
          type="password"
          label="New password"
          placeholder="Type a new password"
          iconType="lock"
          size="large"
          autoComplete="new-password"
          autoFocus
          isrequired
          rules={{ validate: (v: string) => meetsRules(v) || "Complete the points below" }}
        />

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5" aria-live="polite">
          {RULES.map((r) => {
            const done = r.test(password);
            return (
              <li
                key={r.label}
                className={`flex items-center gap-1.5 text-[12px] ${done ? "text-emerald-600" : "text-slate-500"}`}
              >
                <HiCheckCircle
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 ${done ? "text-emerald-500" : "text-slate-300"}`}
                />
                {r.label}
                <span className="sr-only">{done ? " done" : " not yet"}</span>
              </li>
            );
          })}
        </ul>

        <CustomInput
          name="confirmPassword"
          control={control}
          errors={errors}
          type="password"
          label="Type it again"
          placeholder="Repeat the new password"
          iconType="lock"
          size="large"
          autoComplete="new-password"
          isrequired
          rules={{
            validate: (value: string, values: FormValues) =>
              value === values.newPassword || "Passwords do not match",
          }}
        />
        {again && (
          <p
            aria-live="polite"
            className={`-mt-2 flex items-center gap-1.5 text-[12px] font-medium ${matches ? "text-emerald-600" : "text-amber-600"}`}
          >
            {matches ? <HiCheckCircle className="h-4 w-4" /> : <HiXCircle className="h-4 w-4" />}
            {matches ? "Passwords match" : "Passwords do not match yet"}
          </p>
        )}

        <p className="text-[12px] text-slate-400">
          Tell {user.firstName} the new password. It works from their next
          sign-in.
        </p>
        <button type="submit" hidden />
      </form>
    </CustomModal>
  );
};

export default ResetPasswordModal;
