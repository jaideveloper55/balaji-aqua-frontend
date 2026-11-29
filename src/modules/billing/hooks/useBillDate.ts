import { useEffect, useState } from "react";
import { getKolkataDate, getYesterday, validateBillDate } from "../utils/billDate";

export type BillDateOption = "today" | "yesterday" | "custom";

export function useBillDate() {
  const [today, setToday] = useState(getKolkataDate);
  const [option, setOption] = useState<BillDateOption>("today");
  const [customDate, setCustomDate] = useState(getKolkataDate);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      const current = getKolkataDate();
      setToday(current);
      const nextMidnight = new Date(`${current}T00:00:00+05:30`).getTime() + 86_400_000;
      timer = setTimeout(refresh, Math.max(50, nextMidnight - Date.now() + 50));
    };
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const resolveDate = () => {
    const current = getKolkataDate();
    return option === "today" ? current : option === "yesterday" ? getYesterday(current) : customDate;
  };
  const value = option === "today" ? today : option === "yesterday" ? getYesterday(today) : customDate;

  return {
    today, option, value,
    error: validateBillDate(value, today),
    setOption, setCustomDate, resolveDate,
    reset: () => {
      const current = getKolkataDate();
      setToday(current);
      setOption("today");
      setCustomDate(current);
    },
  };
}
