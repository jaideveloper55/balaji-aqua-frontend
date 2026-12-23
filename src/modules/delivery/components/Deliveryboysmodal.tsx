import { Button, Spin } from "antd";
import { Link } from "react-router-dom";
import {
  HiOutlinePhone,
  HiOutlineUserAdd,
  HiOutlineUserGroup,
} from "react-icons/hi";
import CustomModal from "../../../components/common/CustomModal";
import CustomEmpty from "../../../components/common/CustomEmpty";
import type { DeliveryBoy } from "../types/Orders";

interface Props {
  open: boolean;
  onClose: () => void;
  boys: DeliveryBoy[];
  loading?: boolean;
  /** The person may create accounts (Super Admin or Admin). */
  canAdd: boolean;
  /** The person may open User Access to edit or remove accounts (Super Admin). */
  canManage: boolean;
  onAdd: () => void;
}

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const Deliveryboysmodal = ({
  open,
  onClose,
  boys,
  loading,
  canAdd,
  canManage,
  onAdd,
}: Props) => (
  <CustomModal
    open={open}
    onClose={onClose}
    title="Delivery Boys"
    subtitle={
      boys.length === 0
        ? "Nobody can be assigned orders yet"
        : `${boys.length} ${boys.length === 1 ? "person" : "people"} can be assigned orders`
    }
    icon={<HiOutlineUserGroup size={22} />}
    size="lg"
    footer={
      <div className="flex items-center justify-between gap-3">
        {canManage ? (
          <Link
            to="/admin/uam"
            onClick={onClose}
            className="text-xs font-semibold text-[color:var(--brand-primary)] hover:underline"
          >
            Edit or remove in User Access
          </Link>
        ) : (
          <p className="text-xs text-slate-500">
            {canAdd
              ? "To edit or remove someone, ask your Super Admin."
              : "Ask an Admin to add delivery boys."}
          </p>
        )}
        <div className="flex gap-2">
          <Button onClick={onClose} className="!rounded-xl !h-9">
            Close
          </Button>
          {canAdd && (
            <Button
              type="primary"
              icon={<HiOutlineUserAdd size={15} />}
              onClick={onAdd}
              className="!rounded-xl !h-9 !font-semibold"
            >
              Add Delivery Boy
            </Button>
          )}
        </div>
      </div>
    }
  >
    {loading ? (
      <div className="flex justify-center py-12">
        <Spin />
      </div>
    ) : boys.length === 0 ? (
      <CustomEmpty
        icon={<HiOutlineUserGroup size={26} />}
        title="No delivery boys yet"
        description={
          canAdd
            ? "Add the people who deliver your orders. They sign in on their phone to see and bill their deliveries."
            : "An Admin needs to add the people who deliver your orders."
        }
        actionLabel={canAdd ? "Add Delivery Boy" : undefined}
        actionIcon={<HiOutlineUserAdd size={16} />}
        onAction={canAdd ? onAdd : undefined}
        size="sm"
      />
    ) : (
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {boys.map((b) => (
          <li key={b.id} className="flex items-center gap-3 px-4 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-sm font-bold text-white">
              {initials(b.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                {b.name}
              </p>
              {b.phone ? (
                <a
                  href={`tel:${b.phone}`}
                  className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[color:var(--brand-primary)]"
                >
                  <HiOutlinePhone size={12} />
                  {b.phone}
                </a>
              ) : (
                <p className="mt-0.5 text-xs text-slate-400">No phone number</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    )}
  </CustomModal>
);

export default Deliveryboysmodal;
