import React from "react";
import { Button } from "antd";
import { HiOutlineTrash } from "react-icons/hi";
import CustomModal from "../../../components/common/CustomModal";
import { formatDate } from "../utils/jarFormat";
import type { JarEntry } from "../types/JarTracking";
import { EntryPill, JarCounts } from "./JarPills";

interface Props {
  row: JarEntry;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const DeleteJarEntryModal: React.FC<Props> = ({ row, deleting, onClose, onConfirm }) => (
  <CustomModal
    open
    onClose={onClose}
    size="md"
    title="Delete this entry?"
    subtitle={`${row.place} · ${formatDate(row.date)}`}
    icon={<HiOutlineTrash className="w-5 h-5" />}
    iconTone="red"
    footer={
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} className="!rounded-xl !h-10">
          Keep entry
        </Button>
        <Button type="primary" danger loading={deleting} onClick={onConfirm} className="!rounded-xl !h-10 !font-semibold">
          Delete entry
        </Button>
      </div>
    }
  >
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <EntryPill type={row.type} />
        <JarCounts entry={row} />
      </div>
      <p className="text-sm text-slate-600">
        The jar counts will be worked out again without it. This can't be undone.
      </p>
    </div>
  </CustomModal>
);

export default DeleteJarEntryModal;
