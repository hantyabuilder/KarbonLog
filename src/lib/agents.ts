import type {
  AgentApiPayload,
  AgentId,
  AgentMeta,
  AuditReport,
  CarbonMetrics,
  MentionTarget,
  MitigationSector,
  NormalizedLogRow,
} from '../types/dmrv.ts';

export const SECTOR_LABELS: Record<MitigationSector, string> = {
  'biomassa-biochar': 'Biomassa & Biochar Pirolisis',
  'energi-terbarukan': 'Energi Terbarukan Surya/Biogas',
  'kehutanan-agroforestri': 'Kehutanan & Agroforestri',
};

export const AGENTS: Record<AgentId, AgentMeta> = {
  agen1: {
    id: 'agen1',
    mentionTag: '@Agen1-DataLapangan',
    shortName: 'Agen 1',
    code: 'D1',
    name: 'Agen 1 · Field Data & Telemetry Normalizer',
    role: 'Pengurai & Validasi Data Lapangan',
    accentHex: '#38BDF8',
    avatarBg: 'bg-sky-500/15',
    avatarText: 'text-sky-300',
    labelClass: 'text-sky-300',
    borderTint: 'border-sky-500/25',
  },
  agen2: {
    id: 'agen2',
    mentionTag: '@Agen2-KalkulatorCO2e',
    shortName: 'Agen 2',
    code: 'G2',
    name: 'Agen 2 · GHG Emission Calculator',
    role: 'Kalkulator Emisi & Serapan Karbon',
    accentHex: '#34D399',
    avatarBg: 'bg-emerald-500/15',
    avatarText: 'text-emerald-300',
    labelClass: 'text-emerald-300',
    borderTint: 'border-emerald-500/25',
  },
  agen3: {
    id: 'agen3',
    mentionTag: '@Agen3-AuditorLVV',
    shortName: 'Agen 3',
    code: 'L3',
    name: 'Agen 3 · LVV Audit Reviewer',
    role: 'Auditor Kesiapan Verifikasi & Anti-Double-Counting',
    accentHex: '#FBBF24',
    avatarBg: 'bg-amber-500/15',
    avatarText: 'text-amber-300',
    labelClass: 'text-amber-300',
    borderTint: 'border-amber-500/25',
  },
  agen4: {
    id: 'agen4',
    mentionTag: '@Agen4-LaporanSRN',
    shortName: 'Agen 4',
    code: 'S4',
    name: 'Agen 4 · SRN PPI Report Drafter',
    role: 'Penyusun Laporan Pemantauan Resmi',
    accentHex: '#A78BFA',
    avatarBg: 'bg-violet-500/15',
    avatarText: 'text-violet-300',
    labelClass: 'text-violet-300',
    borderTint: 'border-violet-500/25',
  },
};

export const AGENT_ORDER: AgentId[] = ['agen1', 'agen2', 'agen3', 'agen4'];

export const MENTION_OPTIONS: Array<{
  id: MentionTarget;
  tag: string;
  label: string;
}> = [
  { id: 'all', tag: '@SemuaTim', label: 'Semua Tim (4 Agen)' },
  { id: 'agen1', tag: '@Agen1-DataLapangan', label: 'Data Lapangan' },
  { id: 'agen2', tag: '@Agen2-KalkulatorCO2e', label: 'Kalkulator CO2e' },
  { id: 'agen3', tag: '@Agen3-AuditorLVV', label: 'Auditor LVV' },
  { id: 'agen4', tag: '@Agen4-LaporanSRN', label: 'Laporan SRN' },
];

export const QUICK_CHIPS: Array<{
  label: string;
  mention: MentionTarget;
  prompt: string;
}> = [
  {
    label: 'Cek Temuan Audit LVV',
    mention: 'agen3',
    prompt:
      'Audit ulang data log dan hasil kalkulasi saat ini. Sorot lonjakan angka tidak wajar, potensi double counting, dan daftar temuan CAR paling kritis beserta bukti wajib yang harus dilengkapi.',
  },
  {
    label: 'Ubah Faktor Emisi ke IPCC Tier 2',
    mention: 'agen2',
    prompt:
      'Perbarui kalkulasi pengurangan emisi GRK dengan pendekatan IPCC Tier 2 (gunakan parameter karakteristik bahan baku/jaringan listrik yang lebih spesifik seperti kadar air, rasio H/Corg untuk biochar, atau faktor grid regional Indonesia) dan bandingkan delta tCO2e terhadap estimasi sebelumnya.',
  },
  {
    label: 'Tambahkan Log Batch Baru',
    mention: 'agen1',
    prompt:
      'Saya ingin menambahkan batch pencatatan operasional baru untuk periode berikutnya. Validasi contoh format batch berikut atau pandu saya menguraikan kolom wajib (timestamp, koordinat GPS, nomor batch, berat/output, bukti pendukung) untuk ditambahkan ke log terstruktur.',
  },
  {
    label: 'Siapkan Ringkasan untuk Donor/CSR',
    mention: 'agen4',
    prompt:
      'Susun ringkasan eksekutif yang padat, lugas, dan kredibel untuk laporan kepada mitra Donor atau divisi CSR (mencakup dampak tCO2e bersih, manfaat sosial-ekonomi lokal, status kesiapan verifikasi LVV, serta disclaimer bahwa SPE-GRK sah ditetapkan melalui registri resmi).',
  },
];

export function buildAgentSystemInstruction(agentId: AgentId): string {
  const common = `Anda adalah spesialis di dalam tim multi-agen "KarbonLog Multi-Agent dMRV Studio".
Gunakan Bahasa Indonesia yang profesional, lugas, presisi teknis, dan berorientasi praktik MRV karbon di Indonesia (mengacu prinsip umum SRN PPI, pedoman IPCC 2006/2019, dan standar pemeriksaan LVV).
Selalu sertakan catatan metodologis yang transparan dan jangan mengklaim angka estimasi sebagai kredit karbon SPE-GRK resmi.
Jangan gunakan HTML mentah; gunakan Markdown rapi (heading, bold, bullet, tabel Markdown).
Saat diminta menyertakan blok data terstruktur, tempatkan TEPAT SATU blok JSON di bagian paling akhir jawaban di dalam pagar kode \`\`\`json-dmrv ... \`\`\` dengan sintaks JSON valid tanpa komentar.`;

  if (agentId === 'agen1') {
    return `${common}
PERAN ANDA: Agen 1 — Field Data & Telemetry Normalizer (Pengurai & Validasi Data Lapangan).
TUGAS:
1. Baca log operasional mentah (teks bebas atau CSV) terkait tonase biomassa, hasil produksi biochar/bio-oil, kWh listrik terbarukan, atau jumlah pohon tertanam & koordinat lokasi.
2. Bersihkan dan seragamkan satuan ukur (mis. kg -> ton, MWh -> kWh atau konsisten dengan basis kalkulasi).
3. Periksa kelengkapan bukti pendukung wajib: timestamp/tanggal, koordinat/lokasi, nomor batch unik, dan bukti transaksi/timbang.
4. Tandai secara eksplisit baris yang kurang bukti, duplikat batch, atau memiliki rasio rendemen (mis. biochar/biomassa) yang tampak tidak lazim.
5. Sajikan "Tabel Log Aktivitas Terstruktur" dalam Markdown, diikuti catatan validasi singkat.

Di bagian paling akhir respons, WAJIB sertakan blok \`\`\`json-dmrv dengan skema berikut:
{
  "normalizedLogs": [
    {
      "batchId": "string",
      "tanggal": "YYYY-MM-DD",
      "lokasi": "string",
      "aktivitas": "string",
      "kuantitas": 0,
      "satuan": "string",
      "outputUtama": "string",
      "statusBukti": "Lengkap | Kurang Bukti | Perlu Klarifikasi",
      "catatan": "string"
    }
  ]
}`;
  }

  if (agentId === 'agen2') {
    return `${common}
PERAN ANDA: Agen 2 — GHG Emission & Carbon Sequestration Calculator (Kalkulator Emisi & Serapan Karbon).
TUGAS:
1. Hitung estimasi pengurangan emisi Gas Rumah Kaca (dalam satuan tCO2e) berdasarkan log aktivitas tervalidasi dari Agen 1 dan/atau log lapangan.
2. Pisahkan secara eksplisit:
   - Emisi Baseline (skenario tanpa proyek, mis. pembakaran terbuka biomassa, emisi grid listrik PLN, atau dekomposisi lahan)
   - Emisi Proyek (listrik/solar/LPG yang dipakai selama operasi pirolisis, transportasi, pengolahan)
   - Kebocoran / Leakage (mis. pengalihan residu biomassa, transportasi jarak jauh, risiko pergeseran aktivitas)
   - Serapan / Pengurangan Bersih (Net Emission Reduction = Baseline - Proyek - Kebocoran; atau untuk biochar: karbon terfiksasi permanen × rasio stabilitas F_perm × 44/12 - emisi proyek - leakage)
3. Jelaskan secara rinci rumus, faktor emisi (EF), sumber referensi (mis. IPCC 2006/2019 Refinement, Puro/Verra/SRN PPI prinsip umum, faktor grid regional), dan Tier metodologi (Tier 1 default atau Tier 2 jika diminta pengguna).
4. Sajikan Tabel Rincian Perhitungan tCO2e dan Tabel Faktor Emisi dalam Markdown. Pastikan konsistensi aritmatika agar angka tabel sama persis dengan JSON.

Di bagian paling akhir respons, WAJIB sertakan blok \`\`\`json-dmrv dengan skema berikut:
{
  "metrics": {
    "baselineEmissions": 0,
    "projectEmissions": 0,
    "leakageEmissions": 0,
    "netReduction": 0,
    "unit": "tCO2e",
    "methodology": "string",
    "tier": "IPCC Tier 1 | IPCC Tier 2",
    "confidenceNote": "string",
    "emissionFactors": [
      { "parameter": "string", "nilai": "string", "satuan": "string", "sumber": "string", "tier": "string" }
    ]
  }
}`;
  }

  if (agentId === 'agen3') {
    return `${common}
PERAN ANDA: Agen 3 — LVV Audit & Anti-Double-Counting Reviewer (Auditor Kesiapan Verifikasi).
TUGAS:
1. Audit secara kritis data Agen 1 dan kalkulasi Agen 2 layaknya auditor independen Lembaga Validasi dan Verifikasi (LVV).
2. Periksa:
   - Anomali kuantitas atau lonjakan rendemen yang tidak wajar antar-batch
   - Potensi klaim ganda (double counting) baik pada bahan baku, energi listrik, maupun lokasi/lahan
   - Konsistensi unit dan aritmatika Baseline vs Proyek vs Leakage vs Net
   - Kelengkapan dokumen bukti lapangan (slip timbang, foto geotag, hasil uji lab H/Corg biochar, log meter kWh terkalibrasi, berita acara penanaman)
3. Berikan Skor Kesiapan Audit LVV realistis (0-100) berdasarkan kualitas bukti nyata di log yang masuk (jangan selalu memberi nilai tinggi jika ada bukti kurang!).
4. Susun daftar Corrective Action Requests (CAR) dengan tingkat Kritis / Mayor / Minor serta Checklist Bukti Wajib.

Di bagian paling akhir respons, WAJIB sertakan blok \`\`\`json-dmrv dengan skema berikut:
{
  "audit": {
    "readinessScore": 0,
    "statusLabel": "Perlu Klarifikasi | Siap Pra-Verifikasi | Siap Audit LVV",
    "ringkasan": "string",
    "doubleCountingRisk": "Rendah | Sedang | Tinggi",
    "carFindings": [
      {
        "id": "CAR-01",
        "tingkat": "Kritis | Mayor | Minor",
        "kategori": "string",
        "temuan": "string",
        "rekomendasi": "string",
        "referensiBatch": "string"
      }
    ],
    "evidenceChecklist": [
      {
        "id": "EV-01",
        "dokumen": "string",
        "wajib": true,
        "keterangan": "string",
        "terpenuhi": false
      }
    ]
  }
}`;
  }

  return `${common}
PERAN ANDA: Agen 4 — SRN PPI Monitoring Report Drafter (Penyusun Laporan Pemantauan Resmi).
TUGAS:
1. Merangkum seluruh temuan Agen 1, Agen 2, dan Agen 3 menjadi draf Laporan Capaian Aksi Mitigasi / Monitoring Report formal dalam Bahasa Indonesia yang terstruktur rapi, siap ditinjau untuk unggah ke portal SRN PPI dan lampiran dokumen LVV.
2. Bagian wajib di dalam dokumen laporan:
   - 1. Ringkasan Proyek & Identitas Pemantauan
   - 2. Metodologi, Batas Proyek & Pendekatan Tier
   - 3. Ringkasan Data Aktivitas Pemantauan
   - 4. Perhitungan Pengurangan Emisi GRK (tCO2e)
   - 5. Hasil Tinjauan Mutu, Risiko Klaim Ganda & Temuan CAR
   - 6. Pernyataan Penjaminan Mutu & Disclaimer Regulasi (tegaskan bahwa ini draf alat bantu pencatatan mandiri dMRV dan SPE-GRK sah ditetapkan melalui verifikasi LVV dan registri nasional)
3. Jika pengguna meminta ringkasan khusus (mis. untuk Donor/CSR), berikan ringkasan tersebut secara jelas di respons Markdown Anda, dan tetap perbarui/sertakan draf laporan Markdown terstruktur jika relevan.

Di bagian paling akhir respons, WAJIB sertakan blok \`\`\`json-dmrv dengan skema berikut:
{
  "monitoringReportMd": "string markdown lengkap dokumen laporan pemantauan SRN PPI"
}`;
}

export function buildAgentUserPrompt(payload: AgentApiPayload): string {
  const { agentId, project, dmrvState, userPrompt, chatHistory, mode } = payload;

  const recentHistory = chatHistory
    .slice(-8)
    .map((m) => `[${m.speaker}]: ${m.content.slice(0, 1200)}`)
    .join('\n\n');

  const logsSummary =
    dmrvState.normalizedLogs.length > 0
      ? JSON.stringify(dmrvState.normalizedLogs, null, 2)
      : '(Belum ada log tervalidasi dari Agen 1)';

  const metricsSummary = dmrvState.metrics
    ? JSON.stringify(dmrvState.metrics, null, 2)
    : '(Belum ada kalkulasi tCO2e dari Agen 2)';

  const auditSummary = dmrvState.audit
    ? JSON.stringify(dmrvState.audit, null, 2)
    : '(Belum ada audit LVV dari Agen 3)';

  const header = `=== PROFIL PROYEK ===
Nama Proyek: ${project.name || '(Belum diisi)'}
Lokasi: ${project.location || '(Belum diisi)'}
Sektor Mitigasi: ${SECTOR_LABELS[project.sector]}
Periode Pemantauan: ${project.period || '(Belum diisi)'}
Catatan Metodologi: ${project.methodologyNote || '-'}

=== LOG OPERASIONAL MENTAH ===
${project.rawLogs || '(Kosong)'}`;

  let contextBlock = '';
  if (agentId === 'agen1') {
    contextBlock = `\n=== STATUS LOG SAAT INI ===\n${logsSummary}`;
  } else if (agentId === 'agen2') {
    contextBlock = `\n=== LOG TERVALIDASI (AGEN 1) ===\n${logsSummary}\n\n=== KALKULASI SEBELUMNYA ===\n${metricsSummary}`;
  } else if (agentId === 'agen3') {
    contextBlock = `\n=== LOG TERVALIDASI (AGEN 1) ===\n${logsSummary}\n\n=== KALKULASI GRK (AGEN 2) ===\n${metricsSummary}`;
  } else {
    contextBlock = `\n=== LOG TERVALIDASI (AGEN 1) ===\n${logsSummary}\n\n=== KALKULASI GRK (AGEN 2) ===\n${metricsSummary}\n\n=== HASIL AUDIT LVV (AGEN 3) ===\n${auditSummary}`;
  }

  const historyBlock = recentHistory
    ? `\n=== RIWAYAT DISKUSI TERBARU ===\n${recentHistory}`
    : '';

  const instructionLine =
    mode === 'pipeline'
      ? `\n=== TUGAS EKSEKUSI ===\nJalankan analisis lengkap Anda sebagai ${AGENTS[agentId].name} untuk memproses data proyek di atas. Berikan output Markdown lengkap beserta blok \`\`\`json-dmrv di akhir.`
      : `\n=== PESAN PENGGUNA ===\n${userPrompt}\n\nTanggapi pesan pengguna sesuai keahlian Anda sebagai ${AGENTS[agentId].name}, rujuk data proyek terkini di atas, dan sertakan pembaruan blok \`\`\`json-dmrv di akhir jika ada data terstruktur yang berubah atau dikonfirmasi.`;

  return `${header}${contextBlock}${historyBlock}${instructionLine}`;
}

export interface ParsedAgentOutput {
  markdown: string;
  structured: {
    normalizedLogs?: NormalizedLogRow[];
    metrics?: CarbonMetrics;
    audit?: AuditReport;
    monitoringReportMd?: string;
  };
}

export function extractStructuredOutput(
  agentId: AgentId,
  rawText: string
): ParsedAgentOutput {
  const fenceRegex = /```json-dmrv\s*([\s\S]*?)```/i;
  const fallbackJsonRegex = /```json\s*(\{[\s\S]*?\})\s*```/i;

  let match = rawText.match(fenceRegex);
  if (!match) {
    match = rawText.match(fallbackJsonRegex);
  }

  let markdown = rawText;
  const structured: ParsedAgentOutput['structured'] = {};

  if (match && match[1]) {
    try {
      const parsed = JSON.parse(match[1].trim()) as Record<string, unknown>;
      markdown = rawText.replace(match[0], '').trim();

      if (agentId === 'agen1' && Array.isArray(parsed.normalizedLogs)) {
        structured.normalizedLogs = parsed.normalizedLogs
          .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
          .map((r, idx) => ({
            batchId: String(r.batchId ?? `BATCH-${idx + 1}`),
            tanggal: String(r.tanggal ?? '-'),
            lokasi: String(r.lokasi ?? '-'),
            aktivitas: String(r.aktivitas ?? '-'),
            kuantitas: Number.isFinite(Number(r.kuantitas)) ? Number(r.kuantitas) : 0,
            satuan: String(r.satuan ?? '-'),
            outputUtama: r.outputUtama ? String(r.outputUtama) : undefined,
            statusBukti:
              r.statusBukti === 'Lengkap' ||
              r.statusBukti === 'Kurang Bukti' ||
              r.statusBukti === 'Perlu Klarifikasi'
                ? r.statusBukti
                : 'Perlu Klarifikasi',
            catatan: String(r.catatan ?? ''),
          }));
      }

      if (agentId === 'agen2' && parsed.metrics && typeof parsed.metrics === 'object') {
        const m = parsed.metrics as Record<string, unknown>;
        const baseline = Number(m.baselineEmissions);
        const project = Number(m.projectEmissions);
        const leakage = Number(m.leakageEmissions);
        const net = Number(m.netReduction);
        structured.metrics = {
          baselineEmissions: Number.isFinite(baseline) ? baseline : 0,
          projectEmissions: Number.isFinite(project) ? project : 0,
          leakageEmissions: Number.isFinite(leakage) ? leakage : 0,
          netReduction: Number.isFinite(net)
            ? net
            : Math.max(0, (baseline || 0) - (project || 0) - (leakage || 0)),
          unit: String(m.unit ?? 'tCO2e'),
          methodology: String(m.methodology ?? 'Estimasi dMRV'),
          tier: String(m.tier ?? 'IPCC Tier 1'),
          confidenceNote: String(m.confidenceNote ?? ''),
          emissionFactors: Array.isArray(m.emissionFactors)
            ? m.emissionFactors
                .filter((f): f is Record<string, unknown> => !!f && typeof f === 'object')
                .map((f) => ({
                  parameter: String(f.parameter ?? '-'),
                  nilai: String(f.nilai ?? '-'),
                  satuan: String(f.satuan ?? '-'),
                  sumber: String(f.sumber ?? '-'),
                  tier: String(f.tier ?? '-'),
                }))
            : [],
        };
      }

      if (agentId === 'agen3' && parsed.audit && typeof parsed.audit === 'object') {
        const a = parsed.audit as Record<string, unknown>;
        const score = Number(a.readinessScore);
        const clampedScore = Number.isFinite(score)
          ? Math.min(100, Math.max(0, Math.round(score)))
          : 0;
        structured.audit = {
          readinessScore: clampedScore,
          statusLabel: String(
            a.statusLabel ??
              (clampedScore >= 80
                ? 'Siap Audit LVV'
                : clampedScore >= 60
                ? 'Siap Pra-Verifikasi'
                : 'Perlu Klarifikasi')
          ),
          ringkasan: String(a.ringkasan ?? ''),
          doubleCountingRisk:
            a.doubleCountingRisk === 'Rendah' ||
            a.doubleCountingRisk === 'Sedang' ||
            a.doubleCountingRisk === 'Tinggi'
              ? a.doubleCountingRisk
              : 'Sedang',
          carFindings: Array.isArray(a.carFindings)
            ? a.carFindings
                .filter((c): c is Record<string, unknown> => !!c && typeof c === 'object')
                .map((c, idx) => ({
                  id: String(c.id ?? `CAR-${String(idx + 1).padStart(2, '0')}`),
                  tingkat:
                    c.tingkat === 'Kritis' ||
                    c.tingkat === 'Mayor' ||
                    c.tingkat === 'Minor'
                      ? c.tingkat
                      : 'Mayor',
                  kategori: String(c.kategori ?? 'Umum'),
                  temuan: String(c.temuan ?? ''),
                  rekomendasi: String(c.rekomendasi ?? ''),
                  referensiBatch: c.referensiBatch ? String(c.referensiBatch) : undefined,
                }))
            : [],
          evidenceChecklist: Array.isArray(a.evidenceChecklist)
            ? a.evidenceChecklist
                .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object')
                .map((e, idx) => ({
                  id: String(e.id ?? `EV-${String(idx + 1).padStart(2, '0')}`),
                  dokumen: String(e.dokumen ?? ''),
                  wajib: Boolean(e.wajib ?? true),
                  keterangan: String(e.keterangan ?? ''),
                  terpenuhi: Boolean(e.terpenuhi ?? false),
                }))
            : [],
        };
      }

      if (agentId === 'agen4' && typeof parsed.monitoringReportMd === 'string') {
        structured.monitoringReportMd = parsed.monitoringReportMd.trim();
      }
    } catch {
      // Keep original markdown if JSON extraction fails
    }
  }

  // Fallback for Agen 4 if model placed full markdown outside JSON block
  if (agentId === 'agen4' && !structured.monitoringReportMd && markdown.length > 200) {
    structured.monitoringReportMd = markdown;
  }

  return { markdown: markdown || rawText, structured };
}
