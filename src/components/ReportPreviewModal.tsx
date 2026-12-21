import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';

interface ReportPreviewModalProps {
  open: boolean;
  title: string;
  markdown: string;
  onClose: () => void;
  onDownload: () => void;
}

export const ReportPreviewModal: React.FC<ReportPreviewModalProps> = ({
  open,
  title,
  markdown,
  onClose,
  onDownload,
}) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-preview-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-xl border border-white/10 bg-[#0F1916] shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
          <div className="min-w-0">
            <h2
              id="report-preview-title"
              className="truncate text-[16px] font-semibold text-[#F4F8F7]"
            >
              Pratinjau Laporan Pemantauan SRN PPI
            </h2>
            <p className="truncate text-[12px] text-[#8FA19B]">{title || 'Draf Laporan dMRV'}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[12.5px] font-medium text-[#D5E1DD] transition-colors hover:bg-white/5 whitespace-nowrap"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Disalin' : 'Salin Markdown'}
            </button>
            <button
              type="button"
              onClick={onDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-[12.5px] font-semibold text-[#071410] transition-colors hover:bg-emerald-400 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh (.md)
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9CB0A9] transition-colors hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="mx-auto max-w-3xl">
            <MarkdownRenderer content={markdown} />
          </div>
        </div>
      </div>
    </div>
  );
};
