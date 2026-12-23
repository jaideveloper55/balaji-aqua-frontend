import { useEffect, useRef, useState } from "react";
import { Button, Spin } from "antd";
import { HiOutlineDownload, HiOutlinePrinter, HiOutlineRefresh } from "react-icons/hi";
import { TbFileTypePdf } from "react-icons/tb";
import type jsPDF from "jspdf";
import CustomModal from "./CustomModal";
import CustomEmpty from "./CustomEmpty";

interface CustomPdfPreviewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /**
   * Builds the document. Called each time the modal opens, so it always
   * reflects the current screen (filters, period, …).
   */
  build: () => Promise<{ pdf: jsPDF; fileName: string }>;
}

/**
 * Shows a generated PDF before printing — what you see is exactly what
 * prints. "Print" opens the browser print dialog for the PDF only (never
 * the app screen), "Download" saves the same file.
 */
const CustomPdfPreviewModal = ({
  open,
  onClose,
  title,
  subtitle,
  build,
}: CustomPdfPreviewModalProps) => {
  const [url, setUrl] = useState<string | null>(null);
  const [doc, setDoc] = useState<{ pdf: jsPDF; fileName: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    setUrl(null);
    setDoc(null);
    setError(null);

    build()
      .then((result) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(result.pdf.output("blob"));
        setDoc(result);
        setUrl(objectUrl);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Something went wrong.");
        }
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // `build` is recreated on every render by callers; re-run only on open
    // or when the user retries.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, attempt]);

  const handlePrint = () => {
    const win = frameRef.current?.contentWindow;
    try {
      win?.focus();
      win?.print();
    } catch {
      // Some browsers block printing an embedded PDF: open it in a tab,
      // where the browser's own viewer has a print button.
      if (url) window.open(url, "_blank", "noopener");
    }
  };

  const handleDownload = () => doc?.pdf.save(doc.fileName);

  return (
    <CustomModal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={<TbFileTypePdf size={22} />}
      size="5xl"
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500 hidden sm:block">
            This is exactly what will print.
          </p>
          <div className="flex gap-2 ml-auto">
            <Button onClick={onClose} className="!rounded-xl !h-9">
              Close
            </Button>
            <Button
              icon={<HiOutlineDownload size={15} />}
              onClick={handleDownload}
              disabled={!doc}
              className="!rounded-xl !h-9"
            >
              Download PDF
            </Button>
            <Button
              type="primary"
              icon={<HiOutlinePrinter size={15} />}
              onClick={handlePrint}
              disabled={!url}
              className="!rounded-xl !h-9 !font-semibold"
            >
              Print
            </Button>
          </div>
        </div>
      }
    >
      <div className="h-[62vh] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
        {error ? (
          <div className="h-full flex items-center justify-center">
            <CustomEmpty
              icon={<TbFileTypePdf size={26} />}
              title="Couldn't build the document"
              description={error}
              tone="red"
              actionLabel="Try again"
              actionIcon={<HiOutlineRefresh size={15} />}
              onAction={() => setAttempt((a) => a + 1)}
            />
          </div>
        ) : url ? (
          <iframe
            ref={frameRef}
            src={url}
            title={`${title} preview`}
            className="w-full h-full border-0"
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-3">
            <Spin size="large" />
            <p className="text-sm text-slate-500">Preparing document…</p>
          </div>
        )}
      </div>
    </CustomModal>
  );
};

export default CustomPdfPreviewModal;
