import React, { useState } from "react";
import { Button, Input } from "antd";
import { HiOutlinePause } from "react-icons/hi";
import CustomModal from "../../../../components/common/CustomModal";
import type { ProductionBatch } from "../../types/Production";

interface Props {
  batch: ProductionBatch;
  saving?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

// One tap for the usual reasons; typing is only needed for something unusual.
const QUICK_REASONS = ["Power cut", "Machine breakdown", "RO membrane failure", "Out of material"];

const HaltBatchModal: React.FC<Props> = ({ batch, saving, onClose, onConfirm }) => {
  const [reason, setReason] = useState("");
  const valid = reason.trim().length >= 3;

  return (
    <CustomModal
      open
      onClose={onClose}
      size="md"
      title="Halt Batch"
      subtitle={`${batch.batchNo} · ${batch.product}`}
      icon={<HiOutlinePause className="w-5 h-5" />}
      iconTone="amber"
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} disabled={saving} className="!rounded-xl !h-10">
            Keep running
          </Button>
          <Button
            type="primary"
            danger
            loading={saving}
            disabled={!valid}
            onClick={() => onConfirm(reason.trim())}
            className="!rounded-xl !h-10 !font-semibold"
          >
            Halt batch
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-sm font-bold text-slate-800">Why did it stop?</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                reason === r
                  ? "border-amber-500 bg-amber-50 text-amber-800"
                  : "border-slate-200 text-slate-600 hover:border-amber-300"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <Input.TextArea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Or type the reason"
          aria-label="Reason for halting"
          maxLength={200}
          showCount
          rows={3}
        />
        <p className="text-xs text-slate-500">You can resume the batch from its menu later.</p>
      </div>
    </CustomModal>
  );
};

export default HaltBatchModal;
