import React, { useEffect, useState } from 'react';
import { Check, Cloud, HardDrive, RefreshCw, X } from 'lucide-react';
import type { EngineSettings } from '../types/dmrv.ts';
import { testLocalEndpoint } from '../lib/engine.ts';

interface EngineSettingsModalProps {
  open: boolean;
  settings: EngineSettings;
  geminiConfigured: boolean | null;
  onClose: () => void;
  onSave: (next: EngineSettings) => void;
}

const LOCAL_PRESETS = [
  {
    label: 'Ollama',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:14b',
  },
  {
    label: 'llama-server',
    baseUrl: 'http://localhost:8080/v1',
    model: 'local-model',
  },
  {
    label: 'LM Studio',
    baseUrl: 'http://localhost:1234/v1',
    model: 'local-model',
  },
];

export const EngineSettingsModal: React.FC<EngineSettingsModalProps> = ({
  open,
  settings,
  geminiConfigured,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<EngineSettings>(settings);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    models: string[];
  } | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(settings);
      setTestResult(null);
    }
  }, [open, settings]);

  if (!open) return null;

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testLocalEndpoint(draft.local);
      setTestResult(result);
      if (result.ok && result.models.length > 0 && !draft.local.model.trim()) {
        setDraft((prev) => ({
          ...prev,
          local: { ...prev.local, model: result.models[0] },
        }));
      }
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Gagal menguji koneksi.',
        models: [],
      });
    } finally {
      setTesting(false);
    }
  };

  const handleApply = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="engine-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-white/10 bg-[#101A17] text-[#E6ECEA] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 id="engine-modal-title" className="text-[16px] font-semibold text-[#F4F8F7]">
              Pengaturan Engine AI
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#8FA19B]">
              Pilih layanan cloud bawaan atau endpoint lokal OpenAI-compatible untuk operasi offline.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9CB0A9] transition-colors hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          {/* Engine Mode Selector */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDraft((prev) => ({ ...prev, mode: 'gemini' }))}
              className={`flex flex-col items-start rounded-lg border p-4 text-left transition-colors ${
                draft.mode === 'gemini'
                  ? 'border-emerald-400/70 bg-emerald-500/10'
                  : 'border-white/10 bg-[#0C1412] hover:border-white/20'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <Cloud
                  className={`h-4 w-4 ${
                    draft.mode === 'gemini' ? 'text-emerald-300' : 'text-[#8FA19B]'
                  }`}
                />
                {draft.mode === 'gemini' && (
                  <Check className="h-4 w-4 text-emerald-300" />
                )}
              </div>
              <span className="mt-2.5 text-[13.5px] font-semibold text-[#F1F5F4]">
                Gemini Cloud (Bawaan)
              </span>
              <span className="mt-1 text-[12px] leading-snug text-[#94A6A0]">
                {geminiConfigured === false
                  ? 'Memerlukan konfigurasi server.'
                  : 'Terhubung melalui server aplikasi untuk 4 agen secara cepat.'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDraft((prev) => ({ ...prev, mode: 'local' }))}
              className={`flex flex-col items-start rounded-lg border p-4 text-left transition-colors ${
                draft.mode === 'local'
                  ? 'border-emerald-400/70 bg-emerald-500/10'
                  : 'border-white/10 bg-[#0C1412] hover:border-white/20'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <HardDrive
                  className={`h-4 w-4 ${
                    draft.mode === 'local' ? 'text-emerald-300' : 'text-[#8FA19B]'
                  }`}
                />
                {draft.mode === 'local' && (
                  <Check className="h-4 w-4 text-emerald-300" />
                )}
              </div>
              <span className="mt-2.5 text-[13.5px] font-semibold text-[#F1F5F4]">
                Endpoint Lokal (Offline)
              </span>
              <span className="mt-1 text-[12px] leading-snug text-[#94A6A0]">
                Hubungkan langsung browser ke llama-server, Ollama, atau LM Studio.
              </span>
            </button>
          </div>

          {draft.mode === 'local' && (
            <div className="space-y-4 rounded-lg border border-white/10 bg-[#0C1412] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12.5px] font-medium text-[#C8D4D0]">
                  Konfigurasi OpenAI-Compatible
                </span>
                <div className="flex items-center gap-1.5">
                  {LOCAL_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          local: {
                            ...prev.local,
                            baseUrl: preset.baseUrl,
                            model: preset.model,
                          },
                        }))
                      }
                      className="rounded-md border border-white/10 px-2.5 py-1 text-[11.5px] font-medium text-[#B8C6C1] transition-colors hover:border-emerald-400/50 hover:text-emerald-200 whitespace-nowrap"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="block">
                  <span className="mb-1 block text-[12px] text-[#9FB1AB]">
                    Base URL (OpenAI v1)
                  </span>
                  <input
                    type="url"
                    value={draft.local.baseUrl}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        local: { ...prev.local, baseUrl: e.target.value },
                      }))
                    }
                    placeholder="http://localhost:11434/v1"
                    className="w-full rounded-lg border border-white/10 bg-[#101A17] px-3 py-2 font-mono text-[12.5px] text-[#EEF3F1] placeholder-[#5F726C] focus:border-emerald-400 focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-[12px] text-[#9FB1AB]">
                      Nama Model
                    </span>
                    <input
                      type="text"
                      value={draft.local.model}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          local: { ...prev.local, model: e.target.value },
                        }))
                      }
                      placeholder="qwen2.5:14b"
                      className="w-full rounded-lg border border-white/10 bg-[#101A17] px-3 py-2 font-mono text-[12.5px] text-[#EEF3F1] placeholder-[#5F726C] focus:border-emerald-400 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[12px] text-[#9FB1AB]">
                      Batas Waktu (dtk)
                    </span>
                    <input
                      type="number"
                      min={15}
                      max={300}
                      value={draft.local.timeoutSec}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          local: {
                            ...prev.local,
                            timeoutSec: Number(e.target.value) || 90,
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-white/10 bg-[#101A17] px-3 py-2 font-mono text-[12.5px] text-[#EEF3F1] tabular-nums focus:border-emerald-400 focus:outline-none"
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleTest}
                  disabled={testing}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2 text-[12.5px] font-medium text-[#DCE5E2] transition-colors hover:bg-white/5 disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
                  {testing ? 'Menguji...' : 'Tes Koneksi'}
                </button>
                <span className="text-[11.5px] text-[#7F938C]">
                  Aktifkan CORS lokal (mis. <code className="font-mono text-[#A6B7B1]">OLLAMA_ORIGINS=*</code>).
                </span>
              </div>

              {testResult && (
                <div
                  className={`rounded-lg border px-3 py-2 text-[12px] ${
                    testResult.ok
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                      : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  <p>{testResult.message}</p>
                  {testResult.models.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {testResult.models.slice(0, 6).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              local: { ...prev.local, model: m },
                            }))
                          }
                          className="rounded border border-emerald-400/30 bg-[#0C1412] px-2 py-0.5 font-mono text-[11px] text-emerald-200 hover:bg-emerald-500/20"
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {draft.mode === 'gemini' && (
            <div className="rounded-lg border border-white/10 bg-[#0C1412] px-4 py-3 text-[12.5px] leading-relaxed text-[#9EB0AA]">
              Mode cloud memproses keempat agen spesialis melalui endpoint server aplikasi menggunakan model Gemini cepat. Tidak ada konfigurasi kunci tambahan yang perlu dimasukkan pada antarmuka ini.
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-white/10 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 px-4 py-2 text-[13px] font-medium text-[#C2CFCB] transition-colors hover:bg-white/5 whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-[13px] font-semibold text-[#071410] transition-colors hover:bg-emerald-400 whitespace-nowrap"
          >
            Simpan Pengaturan
          </button>
        </div>
      </div>
    </div>
  );
};
