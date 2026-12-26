import { useState } from "react";

interface Props {
  name: string;
  position: number; // 1 = visited first
  total: number;
  onMove: (position: number) => void;
}

/** A stop's number. Type a new one and press Enter to move the stop there. */
const Stopnumber = ({ name, position, total, onMove }: Props) => {
  const [draft, setDraft] = useState<string>(); // undefined = not typing

  const commit = () => {
    const next = Math.min(Number(draft), total); // 99 on a short route = last
    if (next > 0 && next !== position) onMove(next);
    setDraft(undefined);
  };

  return (
    <input
      value={draft ?? position}
      inputMode="numeric"
      aria-label={`Stop number of ${name}`}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 4))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape" && draft !== undefined) {
          e.stopPropagation(); // undo the typing, don't close the form
          setDraft(undefined);
        }
      }}
      className="h-8 w-10 shrink-0 rounded-lg border border-blue-200 bg-blue-50 text-center text-sm font-bold tabular-nums text-blue-700 outline-none hover:border-blue-400 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100"
    />
  );
};

export default Stopnumber;
