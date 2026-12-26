import type { ReactNode } from "react";
import { Button } from "antd";
import CustomModal from "../../../components/common/CustomModal";

interface Props {
  title: string;
  message: string;
  icon: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** "Are you sure?" for actions that can't be undone. */
const Confirmmodal = ({
  title,
  message,
  icon,
  confirmLabel,
  cancelLabel,
  loading,
  onConfirm,
  onClose,
}: Props) => (
  <CustomModal
    open
    onClose={onClose}
    size="md"
    title={title}
    icon={icon}
    iconTone="red"
    footer={
      <div className="flex justify-end gap-2">
        <Button size="large" className="!rounded-xl" disabled={loading} onClick={onClose}>
          {cancelLabel}
        </Button>
        <Button
          size="large"
          type="primary"
          danger
          className="!rounded-xl"
          loading={loading}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    }
  >
    <p className="text-sm text-slate-600">{message}</p>
  </CustomModal>
);

export default Confirmmodal;
