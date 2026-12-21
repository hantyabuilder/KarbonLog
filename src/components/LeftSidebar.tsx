import React, { useRef } from 'react';
import { FileSpreadsheet, Play, Upload, X } from 'lucide-react';
import type { MitigationSector, ProjectProfile } from '../types/dmrv.ts';
import { SECTOR_LABELS } from '../lib/agents.ts';

interface LeftSidebarProps {
  project: ProjectProfile;
  isProcessing: boolean;
  onChange: (next: ProjectProfile) => void;
  onLoadSample: (sector: MitigationSector) => void;
  onRunPipeline: () => void;
  onCloseMobile?: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  project,
  isProcessing,
  onChange,
  onLoadSample,
  onRunPipeline,
  onCloseMobile,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCsvUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (content.trim()) {
        onChange({ ...project, rawLogs: content.trim() });
      }
    };
    reader.readAsText(file, 'utf-8');
    event.target.value = '';
  };

  const lineCount = project.rawLogs
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0).length;

  return (
    <aside className="flex h-full w-full flex-col border-r border-white/[0.08] bg-[#0F1715]">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-[#F1F5F4]">
            Profil Proyek &amp; Log Lapangan
          </h2>
          <p className="text-[11.5px] text-[#7E928C]">
            Input operasional untuk 4 agen dMRV
          </p>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup panel input"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9AB0A8] hover:bg-white/5 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        <label className="block">
          <span className="mb-1.5 block text-[12px] font-medium text-[#B8C7C2]">
            Nama &amp; Lokasi Proyek
          </span>
          <input
            type="text"
            value={project.name}
            onChange={(e) => onChange({ ...project, name: e.target.value })}
            placeholder="Contoh: Sentra Pirolisis Biochar Wonosari"
            className="w-full rounded-lg border border-white/10 bg-[#0B1210] px-3 py-2 text-[12.5px] text-[#ECF2F0] placeholder-[#5B6E68] focus:border-emerald-400 focus:outline-none"
          />
          <input
            type="text"
            value={project.location}
            onChange={(e) => onChange({ ...project, location: e.target.value })}
            placeholder="Desa / Kabupaten / Provinsi"
            className="mt-2 w-full rounded-lg border border-white/10 bg-[#0B1210] px-3 py-2 text-[12.5px] text-[#ECF2F0] placeholder-[#5B6E68] focus:border-emerald-400 focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[12px] font-medium text-[#B8C7C2]">
            Sektor Mitigasi
          </span>
          <select
            value={project.sector}
            onChange={(e) =>
              onChange({
                ...project,
                sector: e.target.value as MitigationSector,
              })
            }
            className="w-full rounded-lg border border-white/10 bg-[#0B1210] px-3 py-2 text-[12.5px] text-[#ECF2F0] focus:border-emerald-400 focus:outline-none"
          >
            {(Object.keys(SECTOR_LABELS) as MitigationSector[]).map((sectorKey) => (
              <option key={sectorKey} value={sectorKey} className="bg-[#0F1715]">
                {SECTOR_LABELS[sectorKey]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[12px] font-medium text-[#B8C7C2]">
            Periode Pemantauan
          </span>
          <input
            type="text"
            value={project.period}
            onChange={(e) => onChange({ ...project, period: e.target.value })}
            placeholder="Contoh: Kuartal IV 2026 (Okt–Des 2026)"
            className="w-full rounded-lg border border-white/10 bg-[#0B1210] px-3 py-2 text-[12.5px] text-[#ECF2F0] placeholder-[#5B6E68] focus:border-emerald-400 focus:outline-none"
          />
        </label>

        <div className="border-t border-white/[0.07] pt-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[#B8C7C2]">
              Log Data Operasional Lapangan
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-emerald-300 transition-colors hover:text-emerald-200 whitespace-nowrap"
            >
              <Upload className="h-3 w-3" />
              Unggah .csv
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              onChange={handleCsvUpload}
              className="hidden"
            />
          </div>

          <textarea
            value={project.rawLogs}
            onChange={(e) => onChange({ ...project, rawLogs: e.target.value })}
            rows={8}
            placeholder="Tempel teks bebas log harian/bulanan atau CSV (tanggal, batch_id, lokasi/koordinat, tonase/kWh/pohon, bukti pendukung)..."
            className="w-full resize-y rounded-lg border border-white/10 bg-[#0B1210] px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-[#DDE7E4] placeholder-[#5B6E68] focus:border-emerald-400 focus:outline-none"
          />
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#7D918A]">
            <span className="tabular-nums">{lineCount} baris data</span>
            <span>Mendukung teks bebas &amp; CSV</span>
          </div>
        </div>

        {/* Sample loader */}
        <div className="space-y-2 rounded-lg border border-white/[0.08] bg-[#0B1210]/80 p-3">
          <button
            type="button"
            onClick={() => onLoadSample('biomassa-biochar')}
            disabled={isProcessing}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[12px] font-medium text-emerald-200 transition-colors hover:bg-emerald-500/18 disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Muat Contoh Log Pirolisis Biomassa &amp; Biochar</span>
          </button>

          <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] text-[#839690]">
            <span>Contoh sektor lain:</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onLoadSample('energi-terbarukan')}
                disabled={isProcessing}
                className="underline decoration-white/20 underline-offset-2 hover:text-emerald-200"
              >
                PLTS/Biogas
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onLoadSample('kehutanan-agroforestri')}
                disabled={isProcessing}
                className="underline decoration-white/20 underline-offset-2 hover:text-emerald-200"
              >
                Agroforestri
              </button>
            </div>
          </div>
        </div>

        <label className="block">
          <span className="mb-1 block text-[11.5px] font-medium text-[#8FA19B]">
            Catatan Metodologi (Opsional)
          </span>
          <input
            type="text"
            value={project.methodologyNote}
            onChange={(e) =>
              onChange({ ...project, methodologyNote: e.target.value })
            }
            placeholder="Mis. baseline pembakaran terbuka, grid Jamali..."
            className="w-full rounded-lg border border-white/10 bg-[#0B1210] px-3 py-2 text-[12px] text-[#DCE6E3] placeholder-[#5B6E68] focus:border-emerald-400 focus:outline-none"
          />
        </label>
      </div>

      <div className="border-t border-white/[0.08] bg-[#0D1513] p-4">
        <button
          type="button"
          onClick={onRunPipeline}
          disabled={isProcessing || !project.rawLogs.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-[13px] font-semibold text-[#061410] transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
        >
          <Play className="h-3.5 w-3.5 fill-current shrink-0" />
          <span className="truncate">
            {isProcessing ? 'Memproses 4 Agen...' : 'Proses Pencatatan & Hitung tCO2e'}
          </span>
        </button>
      </div>
    </aside>
  );
};
