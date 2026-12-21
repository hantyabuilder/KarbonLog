import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Square,
  X,
} from 'lucide-react';
import type { DmrvState, ProjectProfile } from '../types/dmrv.ts';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';

type PanelTab = 'ringkasan' | 'audit' | 'laporan';

interface RightMetricsPanelProps {
  project: ProjectProfile;
  dmrvState: DmrvState;
  onToggleEvidence: (evidenceId: string) => void;
  onDownloadReportMd: () => void;
  onDownloadAuditCsv: () => void;
  onOpenReportPreview: () => void;
  onCloseMobile?: () => void;
}

function formatNum(value: number): string {
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const RightMetricsPanel: React.FC<RightMetricsPanelProps> = ({
  project,
  dmrvState,
  onToggleEvidence,
  onDownloadReportMd,
  onDownloadAuditCsv,
  onOpenReportPreview,
  onCloseMobile,
}) => {
  const [tab, setTab] = useState<PanelTab>('ringkasan');
  const { metrics, audit, normalizedLogs, monitoringReportMd } = dmrvState;

  const maxEmission = metrics
    ? Math.max(
        metrics.baselineEmissions,
        metrics.projectEmissions,
        metrics.leakageEmissions,
        metrics.netReduction,
        1
      )
    : 1;

  const evidenceDone = audit
    ? audit.evidenceChecklist.filter((e) => e.terpenuhi).length
    : 0;
  const evidenceTotal = audit ? audit.evidenceChecklist.length : 0;

  return (
    <aside className="flex h-full w-full flex-col border-l border-white/[0.08] bg-[#0F1715]">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-[#F1F5F4]">
            Metrik tCO2e &amp; Ekspor Dokumen
          </h2>
          <p className="text-[11.5px] text-[#7E928C]">
            Ringkasan kalkulasi &amp; kesiapan SRN PPI
          </p>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup panel metrik"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9AB0A8] hover:bg-white/5 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Segmented Tabs */}
      <div className="border-b border-white/[0.08] px-4 py-2.5">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0B1210] p-1">
          {(
            [
              { id: 'ringkasan', label: 'Ringkasan' },
              { id: 'audit', label: 'Audit LVV' },
              { id: 'laporan', label: 'Laporan SRN' },
            ] as Array<{ id: PanelTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`whitespace-nowrap rounded-md px-2 py-1.5 text-[12px] font-medium transition-colors ${
                tab === item.id
                  ? 'bg-[#192823] text-[#F2F7F5]'
                  : 'text-[#839790] hover:text-[#D5E1DD]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Panel Content */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {tab === 'ringkasan' && (
          <div className="space-y-4">
            {/* Hero Metric: Net Emission Reduction */}
            <div className="rounded-xl border border-emerald-500/25 bg-[#0C1814] p-4">
              <div className="text-[11.5px] font-medium text-[#98B3A9]">
                Estimasi Pengurangan Bersih
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-[30px] font-semibold tracking-tight text-emerald-300 tabular-nums">
                  {metrics ? formatNum(metrics.netReduction) : '—'}
                </span>
                <span className="font-mono text-[12.5px] text-[#8DA89E]">
                  {metrics?.unit || 'tCO2e'}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#829990]">
                <span>{metrics ? metrics.tier : 'Menunggu kalkulasi Agen 2'}</span>
                {normalizedLogs.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {normalizedLogs.length} batch log
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Baseline vs Project vs Leakage */}
            <div className="rounded-xl border border-white/[0.08] bg-[#0B1210] p-4">
              <div className="mb-3 text-[12px] font-semibold text-[#DCE6E3]">
                Emisi Baseline vs. Proyek
              </div>
              {metrics ? (
                <div className="space-y-3">
                  {[
                    {
                      label: 'Emisi Baseline',
                      val: metrics.baselineEmissions,
                      barClass: 'bg-sky-400',
                    },
                    {
                      label: 'Emisi Proyek',
                      val: metrics.projectEmissions,
                      barClass: 'bg-amber-400',
                    },
                    {
                      label: 'Kebocoran (Leakage)',
                      val: metrics.leakageEmissions,
                      barClass: 'bg-rose-400',
                    },
                  ].map((row) => {
                    const widthPct = Math.max(
                      row.val > 0 ? 4 : 0,
                      Math.min(100, (row.val / maxEmission) * 100)
                    );
                    return (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-[#A8B9B3]">{row.label}</span>
                          <span className="font-mono text-[#E8F0ED] tabular-nums">
                            {formatNum(row.val)} tCO2e
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[12px] leading-relaxed text-[#7F938C]">
                  Perbandingan Baseline, Proyek, dan Kebocoran akan tampil setelah Agen 2 menyelesaikan perhitungan.
                </p>
              )}
            </div>

            {/* LVV Readiness Status */}
            <div className="rounded-xl border border-white/[0.08] bg-[#0B1210] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#DCE6E3]">
                  Status Kesiapan Audit LVV
                </span>
                {audit && (
                  <span className="font-mono text-[13px] font-semibold text-[#F1F5F4] tabular-nums">
                    {audit.readinessScore}/100
                  </span>
                )}
              </div>

              {audit ? (
                <div className="mt-2 space-y-2">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        audit.readinessScore >= 80
                          ? 'bg-emerald-400'
                          : audit.readinessScore >= 60
                          ? 'bg-amber-400'
                          : 'bg-rose-400'
                      }`}
                      style={{ width: `${audit.readinessScore}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <span
                      className={`font-medium ${
                        audit.readinessScore >= 80
                          ? 'text-emerald-300'
                          : audit.readinessScore >= 60
                          ? 'text-amber-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {audit.statusLabel}
                    </span>
                    <span className="text-[#8CA099]">
                      Risiko double counting: {audit.doubleCountingRisk}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 text-[11.5px] text-[#839790]">
                    <span className="tabular-nums">
                      {audit.carFindings.length} temuan CAR
                    </span>
                    <span className="tabular-nums">
                      Bukti {evidenceDone}/{evidenceTotal} terpenuhi
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-1.5 text-[12px] leading-relaxed text-[#7F938C]">
                  Menunggu tinjauan audit independen dari Agen 3.
                </p>
              )}
            </div>

            {/* Emission Factors Compact List */}
            {metrics && metrics.emissionFactors.length > 0 && (
              <div className="rounded-xl border border-white/[0.08] bg-[#0B1210] p-4">
                <div className="mb-2.5 text-[12px] font-semibold text-[#DCE6E3]">
                  Faktor Emisi Utama
                </div>
                <div className="divide-y divide-white/[0.06]">
                  {metrics.emissionFactors.slice(0, 6).map((ef, idx) => (
                    <div key={`${ef.parameter}-${idx}`} className="py-2 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12px] text-[#D0DCD8]">{ef.parameter}</span>
                        <span className="shrink-0 font-mono text-[11.5px] text-emerald-300 tabular-nums">
                          {ef.nilai} {ef.satuan}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#7D918A]">
                        {ef.sumber} · {ef.tier}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'audit' && (
          <div className="space-y-4">
            {!audit ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#0B1210] p-4 text-[12.5px] leading-relaxed text-[#879B94]">
                Belum ada hasil audit LVV. Jalankan proses 4 agen atau kirim{' '}
                <span className="font-mono text-amber-300">@Agen3-AuditorLVV</span>{' '}
                di chatbox.
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-white/[0.08] bg-[#0B1210] p-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[12px] font-semibold text-[#DCE6E3]">
                      Skor Kesiapan LVV
                    </span>
                    <span className="font-mono text-[20px] font-semibold text-amber-300 tabular-nums">
                      {audit.readinessScore}/100
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-[#9DB0AA]">
                    {audit.ringkasan}
                  </p>
                </div>

                {/* CAR Findings */}
                <div className="space-y-2.5">
                  <h3 className="text-[12px] font-semibold text-[#DCE6E3]">
                    Temuan Koreksi (CAR) · {audit.carFindings.length}
                  </h3>
                  {audit.carFindings.length === 0 ? (
                    <p className="text-[12px] text-[#839690]">
                      Tidak ada temuan CAR signifikan saat ini.
                    </p>
                  ) : (
                    audit.carFindings.map((car) => (
                      <div
                        key={car.id}
                        className="rounded-lg border border-white/[0.08] bg-[#0B1210] p-3"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="font-mono font-semibold text-[#E8F0ED]">
                            {car.id} · {car.kategori}
                          </span>
                          <span
                            className={`font-medium ${
                              car.tingkat === 'Kritis'
                                ? 'text-rose-300'
                                : car.tingkat === 'Mayor'
                                ? 'text-amber-300'
                                : 'text-sky-300'
                            }`}
                          >
                            {car.tingkat}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[12px] leading-relaxed text-[#CBD8D3]">
                          {car.temuan}
                        </p>
                        <p className="mt-1 text-[11.5px] leading-relaxed text-[#8AA098]">
                          Tindak lanjut: {car.rekomendasi}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                {/* Interactive Evidence Checklist */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <h3 className="font-semibold text-[#DCE6E3]">
                      Checklist Bukti Wajib
                    </h3>
                    <span className="font-mono text-[11px] text-[#839790] tabular-nums">
                      {evidenceDone}/{evidenceTotal}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {audit.evidenceChecklist.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onToggleEvidence(item.id)}
                        className="flex w-full items-start gap-2.5 rounded-lg border border-white/[0.07] bg-[#0B1210] p-2.5 text-left transition-colors hover:border-white/15"
                      >
                        {item.terpenuhi ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#6F847D]" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-[12px] font-medium ${
                              item.terpenuhi
                                ? 'text-[#899E97] line-through'
                                : 'text-[#E3ECE9]'
                            }`}
                          >
                            {item.dokumen}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#7D918A]">
                            {item.wajib ? 'Wajib' : 'Opsional'} · {item.keterangan}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'laporan' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#DCE6E3]">
                Pratinjau Monitoring Report
              </span>
              <button
                type="button"
                onClick={onOpenReportPreview}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-emerald-300 hover:text-emerald-200 whitespace-nowrap"
              >
                <ExternalLink className="h-3 w-3" />
                Layar Penuh
              </button>
            </div>

            {monitoringReportMd ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#0B1210] p-3.5">
                <MarkdownRenderer content={monitoringReportMd} compact />
              </div>
            ) : (
              <div className="rounded-xl border border-white/[0.08] bg-[#0B1210] p-4 text-[12.5px] leading-relaxed text-[#879B94]">
                Draf Laporan Pemantauan SRN PPI akan tampil setelah Agen 4 menyelesaikan perangkuman data proyek{' '}
                <span className="text-[#D4E0DC]">{project.name || 'Anda'}</span>.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Export Buttons & Disclaimer */}
      <div className="space-y-3 border-t border-white/[0.08] bg-[#0D1513] p-4">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onDownloadReportMd}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-3.5 py-2 text-[12.5px] font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/20 whitespace-nowrap"
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Unduh Laporan Pemantauan (.md)</span>
          </button>

          <button
            type="button"
            onClick={onDownloadAuditCsv}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/12 bg-[#121D1A] px-3.5 py-2 text-[12.5px] font-medium text-[#D6E2DE] transition-colors hover:bg-white/[0.06] whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Unduh Log Audit (.csv)</span>
            <Download className="h-3 w-3 shrink-0 opacity-70" />
          </button>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] p-2.5 text-[11px] leading-relaxed text-[#C9BA98]">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
          <p>
            Perhitungan ini merupakan alat bantu pencatatan mandiri (dMRV). Besaran kredit karbon sah (<strong className="font-semibold text-amber-200">SPE-GRK</strong>) tetap ditetapkan melalui verifikasi resmi LVV dan registri nasional (SRN PPI).
          </p>
        </div>
      </div>
    </aside>
  );
};
