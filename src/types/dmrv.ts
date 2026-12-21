export type AgentId = 'agen1' | 'agen2' | 'agen3' | 'agen4';
export type MentionTarget = 'all' | AgentId;

export type MitigationSector =
  | 'biomassa-biochar'
  | 'energi-terbarukan'
  | 'kehutanan-agroforestri';

export interface ProjectProfile {
  name: string;
  location: string;
  sector: MitigationSector;
  period: string;
  rawLogs: string;
  methodologyNote: string;
}

export interface NormalizedLogRow {
  batchId: string;
  tanggal: string;
  lokasi: string;
  aktivitas: string;
  kuantitas: number;
  satuan: string;
  outputUtama?: string;
  statusBukti: 'Lengkap' | 'Kurang Bukti' | 'Perlu Klarifikasi';
  catatan: string;
}

export interface EmissionFactorItem {
  parameter: string;
  nilai: string;
  satuan: string;
  sumber: string;
  tier: string;
}

export interface CarbonMetrics {
  baselineEmissions: number;
  projectEmissions: number;
  leakageEmissions: number;
  netReduction: number;
  unit: string;
  methodology: string;
  tier: string;
  confidenceNote: string;
  emissionFactors: EmissionFactorItem[];
}

export interface AuditFinding {
  id: string;
  tingkat: 'Kritis' | 'Mayor' | 'Minor';
  kategori: string;
  temuan: string;
  rekomendasi: string;
  referensiBatch?: string;
}

export interface EvidenceChecklistItem {
  id: string;
  dokumen: string;
  wajib: boolean;
  keterangan: string;
  terpenuhi: boolean;
}

export interface AuditReport {
  readinessScore: number;
  statusLabel: string;
  ringkasan: string;
  doubleCountingRisk: 'Rendah' | 'Sedang' | 'Tinggi';
  carFindings: AuditFinding[];
  evidenceChecklist: EvidenceChecklistItem[];
}

export interface DmrvState {
  normalizedLogs: NormalizedLogRow[];
  metrics: CarbonMetrics | null;
  audit: AuditReport | null;
  monitoringReportMd: string;
  lastUpdated: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent' | 'system';
  agentId?: AgentId;
  mention?: MentionTarget;
  content: string;
  timestamp: string;
  engineLabel?: string;
  isError?: boolean;
}

export type EngineMode = 'gemini' | 'local';

export interface LocalEngineConfig {
  baseUrl: string;
  model: string;
  timeoutSec: number;
}

export interface EngineSettings {
  mode: EngineMode;
  local: LocalEngineConfig;
}

export interface AgentMeta {
  id: AgentId;
  mentionTag: string;
  shortName: string;
  code: string;
  name: string;
  role: string;
  accentHex: string;
  avatarBg: string;
  avatarText: string;
  labelClass: string;
  borderTint: string;
}

export interface AgentApiPayload {
  agentId: AgentId;
  project: ProjectProfile;
  dmrvState: DmrvState;
  userPrompt: string;
  chatHistory: Array<{
    role: 'user' | 'agent';
    speaker: string;
    content: string;
  }>;
  mode: 'pipeline' | 'chat';
}

export interface AgentApiResponse {
  agentId: AgentId;
  markdown: string;
  structured: {
    normalizedLogs?: NormalizedLogRow[];
    metrics?: CarbonMetrics;
    audit?: AuditReport;
    monitoringReportMd?: string;
  };
  engineLabel: string;
}
