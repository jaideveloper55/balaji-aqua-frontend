import { useEffect, useMemo, useState } from "react";
import { Button, Popconfirm, Tag, Tooltip } from "antd";
import {
  HiOutlineClock,
  HiOutlinePause,
  HiOutlinePlay,
  HiOutlineTrash,
  HiOutlineShoppingBag,
  HiOutlineCurrencyRupee,
  HiOutlineInformationCircle,
  HiOutlinePhone,
} from "react-icons/hi";

import CustomModal from "../../../../components/common/CustomModal";
import CustomStatCard from "../../../../components/common/CustomStatCard";
import CustomEmpty from "../../../../components/common/CustomEmpty";
import SearchInput from "../../../../components/common/SearchInput";
import { formatCurrency, getInitials } from "../../utils/Helpers";
import { getKolkataDate } from "../../utils/billDate";
import type { HeldBill } from "../../store/heldBills.store";

interface Props {
  open: boolean;
  bills: HeldBill[];
  /** The bill being restored right now, if any. */
  resumingId: string | null;
  /** What is in the POS now: it gets held first when another bill is resumed. */
  current: { name: string; itemCount: number; total: number } | null;
  onResume: (bill: HeldBill) => void;
  onDiscard: (bill: HeldBill) => void;
  onClose: () => void;
}

const kolkataDay = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(iso));

const clockTime = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));

const dayLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  }).format(new Date(iso));

const heldAgo = (iso: string, now: number) => {
  const mins = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ${mins % 60 ? `${mins % 60} min ` : ""}ago`;
  return `${Math.floor(hours / 24)} d ago`;
};

/** Short age for the stat card: "<1m", "12m", "2h 5m", "3d". */
const shortAge = (iso: string, now: number) => {
  const mins = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "<1m";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return mins % 60 ? `${hours}h ${mins % 60}m` : `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
};

const billName = (bill: HeldBill) =>
  bill.customer?.name || bill.walkInName || "No customer";

const itemsPreview = (bill: HeldBill) =>
  bill.items.map((i) => `${i.productName} × ${i.quantity}`).join(", ");

const HeldBillsModal = ({
  open,
  bills,
  resumingId,
  current,
  onResume,
  onDiscard,
  onClose,
}: Props) => {
  const [search, setSearch] = useState("");
  const [now, setNow] = useState(() => Date.now());

  // Keep "5 min ago" honest while the list is open. The page mounts this
  // modal only while it is open, so search and the clock start fresh each time.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const today = getKolkataDate();
  const busy = resumingId !== null;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bills;
    return bills.filter(
      (b) =>
        billName(b).toLowerCase().includes(q) ||
        (b.customer?.phone ?? b.walkInPhone ?? "").includes(q) ||
        b.items.some((i) => i.productName.toLowerCase().includes(q)),
    );
  }, [bills, search]);

  const totalValue = bills.reduce((s, b) => s + b.totalAmount, 0);
  const oldest = bills.reduce<HeldBill | null>(
    (o, b) => (!o || b.heldAt < o.heldAt ? b : o),
    null,
  );

  return (
    <CustomModal
      open={open}
      onClose={busy ? () => undefined : onClose}
      title="Held bills"
      subtitle="Park a bill, serve the next customer, then pick it up here"
      icon={<HiOutlinePause className="w-5 h-5" />}
      size="2xl"
      closeOnOverlayClick={!busy}
      closeOnEsc={!busy}
    >
      {bills.length === 0 ? (
        <CustomEmpty
          icon={<HiOutlinePause size={26} />}
          title="No held bills"
          description="While billing, press Hold (F8) to park the bill and serve the next customer. It will wait here."
          size="sm"
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <CustomStatCard
              icon={<HiOutlinePause className="w-5 h-5" />}
              label="Held bills"
              value={bills.length}
              color="var(--brand-primary)"
              bg="var(--brand-soft)"
            />
            <CustomStatCard
              icon={<HiOutlineCurrencyRupee className="w-5 h-5" />}
              label="Waiting value"
              value={formatCurrency(totalValue)}
              color="#059669"
              bg="#ecfdf5"
            />
            <CustomStatCard
              icon={<HiOutlineClock className="w-5 h-5" />}
              label="Oldest hold"
              value={oldest ? shortAge(oldest.heldAt, now) : "—"}
              hint={oldest ? `Held at ${clockTime(oldest.heldAt)}` : undefined}
              color="#d97706"
              bg="#fffbeb"
            />
          </div>

          {current && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[color:var(--brand-200)] bg-[var(--brand-soft)] px-4 py-3">
              <HiOutlineInformationCircle className="w-5 h-5 shrink-0 text-[color:var(--brand-primary)] mt-px" />
              <p className="text-[12px] leading-relaxed text-slate-700">
                Resuming a bill will first hold the bill in progress for{" "}
                <strong>{current.name}</strong> ({current.itemCount} item
                {current.itemCount === 1 ? "" : "s"} · {formatCurrency(current.total)}),
                so nothing is lost.
              </p>
            </div>
          )}

          {bills.length > 3 && (
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search by customer, phone or product"
              expandOnFocus={false}
            />
          )}

          {visible.length === 0 ? (
            <CustomEmpty
              icon={<HiOutlineShoppingBag size={22} />}
              title="No held bill matches"
              description="Try another name, phone number or product."
              tone="slate"
              size="sm"
            />
          ) : (
            <ul className="space-y-2.5" aria-label="Held bills">
              {visible.map((bill) => {
                const name = billName(bill);
                const phone = bill.customer?.phone ?? bill.walkInPhone;
                const fromEarlierDay = kolkataDay(bill.heldAt) < today;
                const isResuming = resumingId === bill.id;
                return (
                  <li
                    key={bill.id}
                    className={`group rounded-2xl border bg-white px-4 py-3.5 transition-all ${
                      isResuming
                        ? "border-[color:var(--brand-400)] shadow-md"
                        : "border-slate-200 hover:border-[color:var(--brand-300)] hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-[var(--brand-soft)] text-[color:var(--brand-primary)] flex items-center justify-center text-[13px] font-bold shrink-0 uppercase">
                        {getInitials(name) || "?"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-[14px] text-slate-900 truncate">
                            {name}
                          </span>
                          {bill.settings.invoiceType === "WALK_IN" && (
                            <Tag className="!m-0 !text-[10px]" color="purple">
                              Walk-in
                            </Tag>
                          )}
                          {fromEarlierDay && (
                            <Tooltip title="Held on an earlier day. Prices and stock are checked again when you resume.">
                              <Tag className="!m-0 !text-[10px]" color="warning">
                                From {dayLabel(bill.heldAt)}
                              </Tag>
                            </Tooltip>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5 text-[11px] text-slate-500">
                          {phone && phone !== "—" && (
                            <span className="inline-flex items-center gap-1">
                              <HiOutlinePhone className="w-3 h-3" />
                              {phone}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <HiOutlineClock className="w-3 h-3" />
                            {clockTime(bill.heldAt)} · {heldAgo(bill.heldAt, now)}
                          </span>
                        </div>
                        <Tooltip title={itemsPreview(bill)} placement="bottomLeft">
                          <p className="mt-1 text-[11px] text-slate-400 truncate max-w-[360px]">
                            {itemsPreview(bill)}
                          </p>
                        </Tooltip>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[16px] font-bold text-slate-900 tabular-nums">
                          {formatCurrency(bill.totalAmount)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {bill.itemCount} item{bill.itemCount === 1 ? "" : "s"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-slate-100">
                      <Popconfirm
                        title="Discard this held bill?"
                        description={`${name}'s ${bill.itemCount} item${bill.itemCount === 1 ? "" : "s"} will be removed. This can't be undone.`}
                        okText="Discard"
                        okButtonProps={{ danger: true }}
                        cancelText="Keep"
                        onConfirm={() => onDiscard(bill)}
                        disabled={busy}
                      >
                        <Button
                          size="small"
                          type="text"
                          danger
                          icon={<HiOutlineTrash className="w-3.5 h-3.5" />}
                          disabled={busy}
                          aria-label={`Discard held bill for ${name}`}
                        >
                          Discard
                        </Button>
                      </Popconfirm>
                      <Button
                        size="small"
                        type="primary"
                        icon={<HiOutlinePlay className="w-3.5 h-3.5" />}
                        loading={isResuming}
                        disabled={busy && !isResuming}
                        onClick={() => onResume(bill)}
                        aria-label={`Resume held bill for ${name}`}
                      >
                        {isResuming ? "Restoring…" : current ? "Swap & resume" : "Resume"}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </CustomModal>
  );
};

export default HeldBillsModal;
