import React, { useEffect, useRef, useState } from 'react';
import { BarChart3, FileInput, Settings2 } from 'lucide-react';
import type {
  AgentId,
  ChatMessage,
  DmrvState,
  EngineSettings,
  MentionTarget,
  MitigationSector,
  ProjectProfile,
} from './types/dmrv.ts';
import { AGENT_ORDER, AGENTS } from './lib/agents.ts';
import { SAMPLE_PROJECTS } from './lib/samples.ts';
import { runAgentTask } from './lib/engine.ts';
import {
  buildAuditCsv,
  buildFallbackReportMarkdown,
  slugifyFilename,
  triggerFileDownload,
} from './lib/export.ts';
import { LeftSidebar } from './components/LeftSidebar.tsx';
import { ChatWorkspace } from './components/ChatWorkspace.tsx';
import { RightMetricsPanel } from './components/RightMetricsPanel.tsx';
import { EngineSettingsModal } from './components/EngineSettingsModal.tsx';
import { ReportPreviewModal } from './components/ReportPreviewModal.tsx';

const STORAGE_KEY = 'karbonlog_dmrv_studio_v1';

const EMPTY_DMRV: DmrvState = {
  normalizedLogs: [],
  metrics: null,
  audit: null,
  monitoringReportMd: '',
  lastUpdated: null,
};

const DEFAULT_ENGINE: EngineSettings = {
  mode: 'gemini',
  local: {
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:14b',
    timeoutSec: 90,
  },
};

function formatTime(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

interface PersistedPayload {
  project?: ProjectProfile;
  dmrvState?: DmrvState;
  messages?: ChatMessage[];
  engineSettings?: EngineSettings;
}

function loadPersisted(): PersistedPayload {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedPayload;
  } catch {
    return {};
  }
}

export default function App() {
  const initialRef = useRef<PersistedPayload | null>(null);
  if (initialRef.current === null) {
    initialRef.current = loadPersisted();
  }

  const [project, setProject] = useState<ProjectProfile>(
    initialRef.current.project ?? SAMPLE_PROJECTS['biomassa-biochar']
  );
  const [dmrvState, setDmrvState] = useState<DmrvState>(
    initialRef.current.dmrvState ?? EMPTY_DMRV
  );
  const [messages, setMessages] = useState<ChatMessage[]>(
    initialRef.current.messages ?? []
  );
  const [engineSettings, setEngineSettings] = useState<EngineSettings>(
    initialRef.current.engineSettings ?? DEFAULT_ENGINE
  );

  const [selectedMention, setSelectedMention] = useState<MentionTarget>('all');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeAgent, setActiveAgent] = useState<AgentId | null>(null);
  const [pipelineStepLabel, setPipelineStepLabel] = useState<string | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reportPreviewOpen, setReportPreviewOpen] = useState(false);
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);

  // Persist workspace locally for seamless offline & returning sessions
  useEffect(() => {
    try {
      const payload: PersistedPayload = {
        project,
        dmrvState,
        messages: messages.slice(-60),
        engineSettings,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [project, dmrvState, messages, engineSettings]);

  // Check server Gemini availability once
  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { geminiConfigured?: boolean }) => {
        setGeminiConfigured(Boolean(data.geminiConfigured));
      })
      .catch(() => {
        setGeminiConfigured(null);
      });
  }, []);

  const appendMessage = (msg: ChatMessage) => {
    setMessages((prev) => [...prev, msg]);
  };

  const executeAgentSequence = async (
    targetAgents: AgentId[],
    mode: 'pipeline' | 'chat',
    userText: string,
    targetProject: ProjectProfile,
    startingState: DmrvState,
    historySnapshot: ChatMessage[]
  ) => {
    setIsProcessing(true);
    let rollingState: DmrvState = { ...startingState };
    let rollingHistory = historySnapshot
      .filter((m) => !m.isError)
      .map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('agent' as const),
        speaker:
          m.role === 'user'
            ? 'Pengguna'
            : m.agentId
            ? AGENTS[m.agentId].shortName
            : 'Agen',
        content: m.content,
      }));

    let currentAgentId: AgentId = targetAgents[0];
    try {
      for (let i = 0; i < targetAgents.length; i++) {
        const agentId = targetAgents[i];
        currentAgentId = agentId;
        setActiveAgent(agentId);
        const stepHints: Record<AgentId, string> = {
          agen1: 'Mengurai log operasional, membersihkan satuan, dan mengecek bukti...',
          agen2: 'Menghitung emisi baseline, proyek, kebocoran, dan pengurangan bersih tCO2e...',
          agen3: 'Mengaudit anomali angka, risiko klaim ganda, dan daftar temuan CAR...',
          agen4: 'Menyusun draf Laporan Pemantauan SRN PPI dalam format Markdown...',
        };
        setPipelineStepLabel(
          targetAgents.length > 1
            ? `Langkah ${i + 1}/${targetAgents.length} · ${stepHints[agentId]}`
            : stepHints[agentId]
        );

        const response = await runAgentTask(
          {
            agentId,
            project: targetProject,
            dmrvState: rollingState,
            userPrompt: userText,
            chatHistory: rollingHistory,
            mode,
          },
          engineSettings
        );

        // Merge structured outputs progressively so right panel updates live
        rollingState = {
          normalizedLogs:
            response.structured.normalizedLogs ?? rollingState.normalizedLogs,
          metrics: response.structured.metrics ?? rollingState.metrics,
          audit: response.structured.audit ?? rollingState.audit,
          monitoringReportMd:
            response.structured.monitoringReportMd ??
            rollingState.monitoringReportMd,
          lastUpdated: new Date().toISOString(),
        };
        setDmrvState(rollingState);

        appendMessage({
          id: makeId(agentId),
          role: 'agent',
          agentId,
          content: response.markdown,
          timestamp: formatTime(),
          engineLabel: response.engineLabel,
        });

        rollingHistory = [
          ...rollingHistory,
          {
            role: 'agent',
            speaker: AGENTS[agentId].shortName,
            content: response.markdown,
          },
        ];
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat memproses permintaan agen.';
      appendMessage({
        id: makeId('err'),
        role: 'agent',
        agentId: currentAgentId,
        content: `${message} Anda dapat memeriksa pengaturan engine di pojok kanan atas untuk menggunakan Gemini Cloud atau endpoint lokal (llama-server / Ollama).`,
        timestamp: formatTime(),
        isError: true,
      });
    } finally {
      setActiveAgent(null);
      setPipelineStepLabel(null);
      setIsProcessing(false);
    }
  };

  const handleLoadSample = (sector: MitigationSector) => {
    const sample = SAMPLE_PROJECTS[sector];
    setProject({ ...sample });
  };

  const handleRunPipeline = async (overrideProject?: ProjectProfile) => {
    const targetProject = overrideProject ?? project;
    if (!targetProject.rawLogs.trim() || isProcessing) return;

    setMobileLeftOpen(false);
    const introPrompt = `Proses pencatatan operasional proyek "${
      targetProject.name || 'Proyek Mitigasi'
    }" (${targetProject.period}) secara menyeluruh: validasi log, hitung pengurangan emisi tCO2e, audit kesiapan LVV, dan susun draf Laporan Pemantauan SRN PPI.`;

    const userMsg: ChatMessage = {
      id: makeId('usr'),
      role: 'user',
      mention: 'all',
      content: introPrompt,
      timestamp: formatTime(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    await executeAgentSequence(
      AGENT_ORDER,
      'pipeline',
      introPrompt,
      targetProject,
      EMPTY_DMRV,
      nextHistory
    );
  };

  const handleLoadSampleAndRun = async () => {
    const sample = { ...SAMPLE_PROJECTS['biomassa-biochar'] };
    setProject(sample);
    await handleRunPipeline(sample);
  };

  const handleSendMessage = async (text: string, mention: MentionTarget) => {
    if (!text.trim() || isProcessing) return;

    const userMsg: ChatMessage = {
      id: makeId('usr'),
      role: 'user',
      mention,
      content: text.trim(),
      timestamp: formatTime(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);

    const targets: AgentId[] = mention === 'all' ? AGENT_ORDER : [mention];
    await executeAgentSequence(
      targets,
      'chat',
      text.trim(),
      project,
      dmrvState,
      nextHistory
    );
  };

  const handleQuickChip = async (prompt: string, mention: MentionTarget) => {
    setSelectedMention(mention);
    await handleSendMessage(prompt, mention);
  };

  const handleClearChat = () => {
    if (isProcessing) return;
    setMessages([]);
    setDmrvState(EMPTY_DMRV);
  };

  const handleToggleEvidence = (evidenceId: string) => {
    setDmrvState((prev) => {
      if (!prev.audit) return prev;
      return {
        ...prev,
        audit: {
          ...prev.audit,
          evidenceChecklist: prev.audit.evidenceChecklist.map((item) =>
            item.id === evidenceId
              ? { ...item, terpenuhi: !item.terpenuhi }
              : item
          ),
        },
      };
    });
  };

  const currentReportMarkdown =
    dmrvState.monitoringReportMd ||
    buildFallbackReportMarkdown(
      project,
      dmrvState.normalizedLogs,
      dmrvState.metrics,
      dmrvState.audit
    );

  const handleDownloadReportMd = () => {
    const filename = `laporan-pemantauan-srn-${slugifyFilename(project.name)}.md`;
    triggerFileDownload(
      currentReportMarkdown,
      filename,
      'text/markdown;charset=utf-8'
    );
  };

  const handleDownloadAuditCsv = () => {
    const csv = buildAuditCsv(
      project,
      dmrvState.normalizedLogs,
      dmrvState.metrics,
      dmrvState.audit
    );
    const filename = `log-audit-dmrv-${slugifyFilename(project.name)}.csv`;
    triggerFileDownload(csv, filename, 'text/csv;charset=utf-8');
  };

  const activeEngineButtonLabel =
    engineSettings.mode === 'local'
      ? `Lokal · ${engineSettings.local.model || 'OpenAI'}`
      : 'Gemini Cloud';

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0B1210] text-[#E6ECEA]">
      {/* Compact Top Bar (strict single-row 3-zone structure) */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0D1613] px-4 sm:px-5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              setMobileRightOpen(false);
              setMobileLeftOpen((v) => !v);
            }}
            aria-label="Buka panel input proyek"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#C6D4CF] hover:bg-white/5 lg:hidden shrink-0"
          >
            <FileInput className="h-4 w-4" />
          </button>
          <span className="truncate whitespace-nowrap text-[15px] font-semibold tracking-tight text-[#F3F7F6] sm:text-[16px]">
            KarbonLog Multi-Agent dMRV Studio
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-[12.5px] text-[#8DA29B]">
          <button
            type="button"
            onClick={() => setReportPreviewOpen(true)}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F1F5F4]"
          >
            Pratinjau SRN PPI
          </button>
          <button
            type="button"
            onClick={handleDownloadAuditCsv}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F1F5F4]"
          >
            Ekspor CSV
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#121D1A] px-3 py-1.5 text-[12px] font-medium text-[#E2ECE9] transition-colors hover:border-emerald-400/50 hover:text-emerald-200 whitespace-nowrap shrink-0"
          >
            <Settings2 className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
            <span className="hidden sm:inline">{activeEngineButtonLabel}</span>
            <span className="sm:hidden">Engine</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileLeftOpen(false);
              setMobileRightOpen((v) => !v);
            }}
            aria-label="Buka panel metrik dan ekspor"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#C6D4CF] hover:bg-white/5 lg:hidden shrink-0"
          >
            <BarChart3 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main 3-Column Chat-First Workspace */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left Column: Desktop */}
        <div className="hidden h-full w-[290px] shrink-0 lg:flex xl:w-[310px]">
          <LeftSidebar
            project={project}
            isProcessing={isProcessing}
            onChange={setProject}
            onLoadSample={handleLoadSample}
            onRunPipeline={() => handleRunPipeline()}
          />
        </div>

        {/* Left Column: Mobile Drawer */}
        {mobileLeftOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div className="h-full w-[88vw] max-w-[340px] shadow-2xl">
              <LeftSidebar
                project={project}
                isProcessing={isProcessing}
                onChange={setProject}
                onLoadSample={handleLoadSample}
                onRunPipeline={() => handleRunPipeline()}
                onCloseMobile={() => setMobileLeftOpen(false)}
              />
            </div>
            <button
              type="button"
              aria-label="Tutup latar belakang drawer"
              onClick={() => setMobileLeftOpen(false)}
              className="flex-1 bg-black/60"
            />
          </div>
        )}

        {/* Center Column: Wide Multi-Agent Chatbox */}
        <ChatWorkspace
          messages={messages}
          activeAgent={activeAgent}
          pipelineStepLabel={pipelineStepLabel}
          isProcessing={isProcessing}
          selectedMention={selectedMention}
          onSelectMention={setSelectedMention}
          onSendMessage={handleSendMessage}
          onQuickChip={handleQuickChip}
          onClearChat={handleClearChat}
          onLoadSampleAndRun={handleLoadSampleAndRun}
        />

        {/* Right Column: Desktop */}
        <div className="hidden h-full w-[310px] shrink-0 lg:flex xl:w-[350px]">
          <RightMetricsPanel
            project={project}
            dmrvState={dmrvState}
            onToggleEvidence={handleToggleEvidence}
            onDownloadReportMd={handleDownloadReportMd}
            onDownloadAuditCsv={handleDownloadAuditCsv}
            onOpenReportPreview={() => setReportPreviewOpen(true)}
          />
        </div>

        {/* Right Column: Mobile Drawer */}
        {mobileRightOpen && (
          <div className="fixed inset-0 z-40 flex justify-end lg:hidden">
            <button
              type="button"
              aria-label="Tutup latar belakang drawer"
              onClick={() => setMobileRightOpen(false)}
              className="flex-1 bg-black/60"
            />
            <div className="h-full w-[90vw] max-w-[360px] shadow-2xl">
              <RightMetricsPanel
                project={project}
                dmrvState={dmrvState}
                onToggleEvidence={handleToggleEvidence}
                onDownloadReportMd={handleDownloadReportMd}
                onDownloadAuditCsv={handleDownloadAuditCsv}
                onOpenReportPreview={() => {
                  setMobileRightOpen(false);
                  setReportPreviewOpen(true);
                }}
                onCloseMobile={() => setMobileRightOpen(false)}
              />
            </div>
          </div>
        )}
      </main>

      <EngineSettingsModal
        open={settingsOpen}
        settings={engineSettings}
        geminiConfigured={geminiConfigured}
        onClose={() => setSettingsOpen(false)}
        onSave={setEngineSettings}
      />

      <ReportPreviewModal
        open={reportPreviewOpen}
        title={project.name}
        markdown={currentReportMarkdown}
        onClose={() => setReportPreviewOpen(false)}
        onDownload={handleDownloadReportMd}
      />
    </div>
  );
}
