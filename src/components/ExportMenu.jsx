import React, { useEffect, useRef, useState } from "react";
import { Download, FileText, FileSpreadsheet, ChevronDown, LoaderCircle } from "lucide-react";

const OPTIONS = [
  { format: "pdf", label: "PDF document", Icon: FileText },
  { format: "xlsx", label: "Excel workbook", Icon: FileSpreadsheet },
  { format: "csv", label: "CSV file", Icon: Download },
];

/**
 * "Export" button with a PDF / Excel / CSV menu.
 * <ExportMenu onExport={async (format) => ...} />  (throw an Error to show its message)
 */
const ExportMenu = ({ onExport, label = "Export Report", className = "" }) => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const run = async (format) => {
    setOpen(false);
    setBusy(format);
    setError("");
    try {
      await onExport(format);
    } catch (err) {
      setError(err.message || "Export failed");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className={`relative inline-block ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={!!busy}
        className="flex items-center gap-2 border border-red-900/50 hover:bg-red-950/30 text-red-500 px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wide transition-colors cursor-pointer disabled:opacity-60"
      >
        {busy ? <LoaderCircle size={14} className="animate-spin" /> : <Download size={14} />}
        {busy ? `Preparing ${busy.toUpperCase()}...` : label}
        <ChevronDown size={13} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-48 bg-[#0e121a] border border-[#1b212f] rounded-xl shadow-2xl overflow-hidden">
          {OPTIONS.map(({ format, label: text, Icon }) => (
            <button
              key={format}
              type="button"
              onClick={() => run(format)}
              className="w-full flex items-center gap-2.5 px-4 py-3 text-xs text-neutral-200 hover:bg-[#1b212f] text-left cursor-pointer"
            >
              <Icon size={14} className="text-red-500" /> {text}
            </button>
          ))}
        </div>
      )}
      {error && <p className="absolute right-0 mt-1 w-64 text-right text-[10px] font-bold text-red-500">{error}</p>}
    </div>
  );
};

export default ExportMenu;
