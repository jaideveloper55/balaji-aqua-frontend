import React from "react";
import { Link } from "react-router-dom";
import TenantSelector, { IconDroplet } from "./TenantSelector";
import { TENANT_CONFIG } from "../constants/constants";
import type { TenantId } from "../types/Auth";

interface ForgotPasswordFormProps {
  tenant: TenantId;
  onTenantChange: (id: TenantId) => void;
}

// There is no email or SMS reset: a Super Admin sets the new password
const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({
  tenant,
  onTenantChange,
}) => {
  const config = TENANT_CONFIG[tenant];

  return (
    <div className="flex flex-col justify-center w-full max-w-[510px] p-10">
      <div className="mb-7">
        <div className="flex items-center gap-2.5 mb-5 lg:hidden">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{
              background: `linear-gradient(135deg, ${config.gradientFrom}, ${config.gradientTo})`,
            }}
          >
            <IconDroplet size={16} className="text-white" />
          </div>
          <span className="font-extrabold text-sm text-slate-800">
            {config.name}
          </span>
        </div>

        <h1
          className="font-black tracking-tight leading-tight text-slate-900"
          style={{ fontSize: "clamp(20px, 2.2vw, 26px)" }}
        >
          Forgot your password?
        </h1>
        <p className="text-sm mt-1.5 font-medium text-slate-500">
          Your Super Admin can set a new one for you.
        </p>
      </div>

      <div className="mb-6">
        <TenantSelector value={tenant} onChange={onTenantChange} />
      </div>

      <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-600">
        <li>Ask your Super Admin to reset your password.</li>
        <li>
          They open <strong>User Access Management</strong> and press the key
          button next to your name.
        </li>
        <li>Sign in with the new password they give you.</li>
      </ol>

      <Link
        to="/login"
        className="mt-6 flex justify-center rounded-xl py-3 text-sm font-bold text-white"
        style={{ background: config.accent }}
      >
        Back to sign in
      </Link>
    </div>
  );
};

export default ForgotPasswordForm;
