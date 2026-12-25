import React from "react";
import { Tooltip } from "antd";
import type { CustomerJarStatus, JarEntry, JarEntryType } from "../types/JarTracking";
import { ENTRY_META, STATUS_META } from "../constants/jarConstants";

const PILL =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap";

export const StatusPill: React.FC<{ status: CustomerJarStatus }> = ({ status }) => {
  const meta = STATUS_META[status];
  return (
    <Tooltip title={meta.help}>
      <span className={`${PILL} ${meta.className}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
        {meta.label}
      </span>
    </Tooltip>
  );
};

export const EntryPill: React.FC<{ type: JarEntryType }> = ({ type }) => (
  <span className={`${PILL} ${ENTRY_META[type].className}`}>{ENTRY_META[type].label}</span>
);

/** "15 given · 14 collected", or "2 damaged". */
export const JarCounts: React.FC<{ entry: JarEntry }> = ({ entry }) => {
  const parts =
    entry.type === "visit"
      ? [
          { n: entry.given, text: "given" },
          { n: entry.collected, text: "collected" },
        ].filter((p) => p.n > 0)
      : [{ n: entry.quantity, text: entry.type }];

  return (
    <span className="text-[13px] text-slate-600 tabular-nums">
      {parts.map((p, i) => (
        <React.Fragment key={p.text}>
          {i > 0 && <span className="text-slate-300"> · </span>}
          <span className="whitespace-nowrap">
            <strong className="text-slate-900">{p.n}</strong> {p.text}
          </span>
        </React.Fragment>
      ))}
    </span>
  );
};
