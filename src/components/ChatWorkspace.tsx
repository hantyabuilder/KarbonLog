import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import type {
  AgentId,
  ChatMessage,
  MentionTarget,
} from '../types/dmrv.ts';
import {
  AGENT_ORDER,
  AGENTS,
  MENTION_OPTIONS,
  QUICK_CHIPS,
} from '../lib/agents.ts';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';

interface ChatWorkspaceProps {
  messages: ChatMessage[];
  activeAgent: AgentId | null;
  pipelineStepLabel: string | null;
  isProcessing: boolean;
  selectedMention: MentionTarget;
  onSelectMention: (target: MentionTarget) => void;
  onSendMessage: (text: string, mention: MentionTarget) => void;
  onQuickChip: (prompt: string, mention: MentionTarget) => void;
  onClearChat: () => void;
  onLoadSampleAndRun: () => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  messages,
  activeAgent,
  pipelineStepLabel,
  isProcessing,
  selectedMention,
  onSelectMention,
  onSendMessage,
  onQuickChip,
  onClearChat,
  onLoadSampleAndRun,
}) => {
  const [input, setInput] = useState('');
  const [filterAgent, setFilterAgent] = useState<MentionTarget>('all');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const visibleMessages =
    filterAgent === 'all'
      ? messages
      : messages.filter(
          (m) => m.role === 'user' || m.agentId === filterAgent
        );

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [visibleMessages.length, activeAgent]);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed || isProcessing) return;
    onSendMessage(trimmed, selectedMention);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const activeMentionTag =
    MENTION_OPTIONS.find((m) => m.id === selectedMention)?.tag ?? '@SemuaTim';

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col bg-[#0B1210]">
      {/* Chat Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0D1613] px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#090F0D] p-1">
          <button
            type="button"
            onClick={() => setFilterAgent('all')}
            className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
              filterAgent === 'all'
                ? 'bg-[#192823] text-[#F2F7F5]'
                : 'text-[#82968F] hover:text-[#D5E1DD]'
            }`}
          >
            Semua
          </button>
          {AGENT_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilterAgent(id)}
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                filterAgent === id
                  ? 'bg-[#192823] text-[#F2F7F5]'
                  : 'text-[#82968F] hover:text-[#D5E1DD]'
              }`}
            >
              {AGENTS[id].shortName}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#879B94] transition-colors hover:text-[#E6ECEA] disabled:opacity-40 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Bersihkan
            </button>
          )}
        </div>
      </div>

      {/* Chat Timeline */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8"
      >
        {visibleMessages.length === 0 && !isProcessing ? (
          <div className="mx-auto flex max-w-2xl flex-col items-start justify-center py-8 sm:py-14">
            <h1 className="text-balance text-[26px] font-semibold leading-tight tracking-tight text-[#F3F7F6] sm:text-[30px]">
              Ruang Kerja Kolaborasi 4 Agen dMRV Karbon
            </h1>
            <p className="mt-3 max-w-[62ch] text-[14.5px] leading-relaxed text-[#9DB0AA]">
              Masukkan log operasional proyek di panel kiri atau unggah file CSV. Keempat agen spesialis akan memvalidasi satuan data, menghitung estimasi pengurangan emisi dalam{' '}
              <span className="font-mono text-emerald-300">tCO2e</span>, memeriksa kesiapan audit LVV, dan menyusun draf Laporan Pemantauan SRN PPI secara berurutan.
            </p>

            <div className="mt-7 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
              {AGENT_ORDER.map((id) => {
                const agent = AGENTS[id];
                return (
                  <div
                    key={id}
                    className="rounded-xl border border-white/[0.08] bg-[#101A17] p-4"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold ${agent.avatarBg} ${agent.avatarText}`}
                      >
                        {agent.code}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold text-[#EEF3F1]">
                          {agent.shortName} · {agent.mentionTag.replace(/^@Agen\d+-/, '')}
                        </div>
                        <div className="truncate text-[11.5px] text-[#839690]">
                          {agent.role}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onLoadSampleAndRun}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-[13px] font-semibold text-[#061410] transition-colors hover:bg-emerald-400 whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4" />
                Muat Contoh Pirolisis &amp; Mulai Audit dMRV
              </button>
              <span className="text-[12px] text-[#7F938C]">
                Atau tempel log Anda di panel kiri lalu klik Proses Pencatatan.
              </span>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6">
            {visibleMessages.map((msg) => {
              if (msg.role === 'user') {
                const targetLabel =
                  MENTION_OPTIONS.find((m) => m.id === msg.mention)?.tag ??
                  '@SemuaTim';
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl border border-emerald-500/25 bg-[#12221C] px-4 py-3 text-[13.5px] leading-relaxed text-[#EDF5F2]">
                      <div className="mb-1 flex items-center justify-end gap-2 text-[11.5px] text-[#83A699]">
                        <span className="font-mono text-emerald-300">
                          {targetLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{msg.timestamp}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                );
              }

              const agent = msg.agentId ? AGENTS[msg.agentId] : AGENTS.agen1;
              return (
                <article
                  key={msg.id}
                  className={`rounded-xl border px-4 py-4 sm:px-5 ${
                    msg.isError
                      ? 'border-red-500/35 bg-red-950/20'
                      : 'border-white/[0.08] bg-[#101916]'
                  }`}
                >
                  <header className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold ${agent.avatarBg} ${agent.avatarText}`}
                      >
                        {agent.code}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 text-[13px]">
                          <span className={`font-semibold ${agent.labelClass}`}>
                            {agent.name}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#7D918A]">
                          <span>{agent.role}</span>
                          {msg.engineLabel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[11px] text-[#90A49D]">
                                {msg.engineLabel}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <time className="font-mono text-[11px] text-[#768A83] tabular-nums shrink-0">
                      {msg.timestamp}
                    </time>
                  </header>

                  {msg.isError ? (
                    <p className="text-[13px] leading-relaxed text-red-200">
                      {msg.content}
                    </p>
                  ) : (
                    <MarkdownRenderer content={msg.content} />
                  )}
                </article>
              );
            })}

            {isProcessing && activeAgent && (
              <div className="rounded-xl border border-emerald-500/25 bg-[#0F1B17] px-4 py-3.5 sm:px-5">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold ${AGENTS[activeAgent].avatarBg} ${AGENTS[activeAgent].avatarText}`}
                  >
                    {AGENTS[activeAgent].code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-[#EEF3F1]">
                      <span>{AGENTS[activeAgent].name}</span>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-300" />
                    </div>
                    <p className="text-[12px] text-[#8DA29B]">
                      {pipelineStepLabel || 'Menyusun analisis dan struktur data...'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Composer */}
      <div className="border-t border-white/[0.08] bg-[#0D1613] px-4 pb-4 pt-3 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-2.5">
          {/* 4 Quick Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={isProcessing}
                onClick={() => onQuickChip(chip.prompt, chip.mention)}
                className="whitespace-nowrap shrink-0 rounded-lg border border-white/10 bg-[#121D1A] px-3 py-1.5 text-[12px] font-medium text-[#C8D5D1] transition-colors hover:border-emerald-400/45 hover:bg-emerald-500/10 hover:text-emerald-200 disabled:opacity-45"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* @Mention Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="shrink-0 pr-1 text-[11.5px] text-[#7D918A]">
              Kirim ke:
            </span>
            {MENTION_OPTIONS.map((opt) => {
              const active = selectedMention === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectMention(opt.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2 py-1 font-mono text-[11.5px] transition-colors ${
                    active
                      ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-inset ring-emerald-400/40'
                      : 'text-[#899E97] hover:bg-white/[0.04] hover:text-[#DCE6E3]'
                  }`}
                >
                  {opt.tag}
                </button>
              );
            })}
          </div>

          {/* Text Input & Send */}
          <div className="flex items-end gap-2 rounded-xl border border-white/10 bg-[#0B1210] p-2 focus-within:border-emerald-400/60">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              disabled={isProcessing}
              placeholder={`Tanyakan atau beri koreksi ke ${activeMentionTag}...`}
              className="max-h-40 flex-1 resize-none bg-transparent px-2 py-1.5 text-[13.5px] leading-relaxed text-[#EDF3F1] placeholder-[#5F736C] focus:outline-none disabled:opacity-60"
            />
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isProcessing || !input.trim()}
              aria-label="Kirim pesan"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-[#061410] transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-[#6B7E77]"
            >
              <ArrowUp className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
