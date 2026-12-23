import React from "react";

interface CustomSectionCardProps {
  title: string;
  subtitle?: React.ReactNode;
  icon: React.ReactNode;
  /** Tailwind classes for the icon tile. Defaults to the brand tint. */
  iconBg?: string;
  /** Tailwind text colour for the icon. Defaults to the brand colour. */
  iconColor?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

/**
 * White card with an icon + title header and an optional action on the
 * right. Stretches to the height of its grid cell so side-by-side panels
 * line up.
 */
const CustomSectionCard: React.FC<CustomSectionCardProps> = ({
  title,
  subtitle,
  icon,
  iconBg = "bg-[var(--brand-soft)] ring-1 ring-[color:var(--brand-100)]",
  iconColor = "text-[color:var(--brand-primary)]",
  action,
  children,
  className = "",
  bodyClassName = "",
}) => (
  <section
    className={`h-full flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden ${className}`}
  >
    <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}
        >
          <span className={`flex ${iconColor}`}>{icon}</span>
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-800 leading-tight truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </header>
    <div className={`flex-1 p-5 ${bodyClassName}`}>{children}</div>
  </section>
);

export default CustomSectionCard;
