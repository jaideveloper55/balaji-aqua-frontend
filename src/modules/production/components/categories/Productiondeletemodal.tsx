import React from "react";
import { HiOutlineTrash, HiOutlineExclamationCircle } from "react-icons/hi";
import CustomModal from "../../../../components/common/CustomModal";

interface Props {
  open: boolean;
  /** What is being deleted, e.g. "Batch". */
  itemType: string;
  /** The record's name, e.g. its batch number. */
  itemName: string;
  /** Rows of the "This will" list. */
  effects: { label: string; value: string | number }[];
  deleting?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Delete confirmation shared by batches and quality checks. */
const ProductionDeleteModal: React.FC<Props> = ({
  open,
  itemType,
  itemName,
  effects,
  deleting,
  onConfirm,
  onClose,
}) => {
  return (
    <CustomModal
      open={open}
      onClose={onClose}
      title={`Delete ${itemType}`}
      subtitle={itemName}
      icon={<HiOutlineTrash className="w-5 h-5" />}
      iconTone="red"
      size="md"
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[13px] font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="px-4 py-2 text-[13px] font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            <HiOutlineTrash className="w-4 h-4" />
            {deleting ? "Deleting…" : "Delete Permanently"}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-xl p-4">
          <HiOutlineExclamationCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <p className="text-[13px] text-red-700">
            Permanently delete {itemType.toLowerCase()} <strong>{itemName}</strong>? This action cannot
            be undone.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">This will</p>
          <ul className="text-[13px] text-gray-700 divide-y divide-gray-100">
            {effects.map((r) => (
              <li key={r.label} className="flex justify-between items-center py-2">
                <span>{r.label}</span>
                <span className="font-semibold text-gray-900">{r.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </CustomModal>
  );
};

export default ProductionDeleteModal;
