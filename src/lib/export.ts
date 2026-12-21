import type { AuditReport, CarbonMetrics, NormalizedLogRow, ProjectProfile } from '../types/dmrv.ts';
import { SECTOR_LABELS } from './agents.ts';

function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function slugifyFilename(name: string): string {
  const base = (name || 'karbonlog-proyek')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || 'karbonlog-proyek';
}

export function buildAuditCsv(
  project: ProjectProfile,
  logs: NormalizedLogRow[],
  metrics: CarbonMetrics | null,
  audit: AuditReport | null
): string {
  const rows: string[][] = [];

  rows.push(['Bagian', 'Field', 'Nilai', 'Catatan']);
  rows.push(['Profil Proyek', 'Nama Proyek', project.name || '-', '']);
  rows.push(['Profil Proyek', 'Lokasi', project.location || '-', '']);
  rows.push(['Profil Proyek', 'Sektor Mitigasi', SECTOR_LABELS[project.sector], '']);
  rows.push(['Profil Proyek', 'Periode Pemantauan', project.period || '-', '']);
  rows.push(['Disclaimer', 'Status', 'Alat bantu dMRV mandiri', 'Besaran kredit karbon sah (SPE-GRK) ditetapkan melalui verifikasi resmi LVV dan registri nasional SRN PPI.']);
  rows.push([]);

  if (metrics) {
    rows.push(['Ringkasan GRK', 'Emisi Baseline', String(metrics.baselineEmissions), metrics.unit]);
    rows.push(['Ringkasan GRK', 'Emisi Proyek', String(metrics.projectEmissions), metrics.unit]);
    rows.push(['Ringkasan GRK', 'Kebocoran (Leakage)', String(metrics.leakageEmissions), metrics.unit]);
    rows.push(['Ringkasan GRK', 'Pengurangan Bersih (Net)', String(metrics.netReduction), `${metrics.unit} (${metrics.tier})`]);
    rows.push(['Ringkasan GRK', 'Metodologi', metrics.methodology, metrics.confidenceNote]);
    rows.push([]);
  }

  rows.push(['Log Aktivitas Terstruktur']);
  rows.push([
    'Batch ID',
    'Tanggal',
    'Lokasi/Koordinat',
    'Aktivitas',
    'Kuantitas',
    'Satuan',
    'Output Utama',
    'Status Bukti',
    'Catatan',
  ]);
  for (const log of logs) {
    rows.push([
      log.batchId,
      log.tanggal,
      log.lokasi,
      log.aktivitas,
      String(log.kuantitas),
      log.satuan,
      log.outputUtama ?? '-',
      log.statusBukti,
      log.catatan,
    ]);
  }
  rows.push([]);

  if (audit) {
    rows.push(['Ringkasan Audit LVV', 'Skor Kesiapan', `${audit.readinessScore}/100`, audit.statusLabel]);
    rows.push(['Ringkasan Audit LVV', 'Risiko Double Counting', audit.doubleCountingRisk, audit.ringkasan]);
    rows.push([]);
    rows.push(['Temuan CAR']);
    rows.push(['ID', 'Tingkat', 'Kategori', 'Temuan', 'Rekomendasi', 'Batch Terkait']);
    for (const car of audit.carFindings) {
      rows.push([
        car.id,
        car.tingkat,
        car.kategori,
        car.temuan,
        car.rekomendasi,
        car.referensiBatch ?? '-',
      ]);
    }
    rows.push([]);
    rows.push(['Checklist Bukti Wajib']);
    rows.push(['ID', 'Dokumen', 'Wajib', 'Terpenuhi', 'Keterangan']);
    for (const ev of audit.evidenceChecklist) {
      rows.push([
        ev.id,
        ev.dokumen,
        ev.wajib ? 'Ya' : 'Opsional',
        ev.terpenuhi ? 'Sudah' : 'Belum',
        ev.keterangan,
      ]);
    }
  }

  return rows.map((row) => row.map(sanitizeCsvCell).join(',')).join('\r\n');
}

export function buildFallbackReportMarkdown(
  project: ProjectProfile,
  logs: NormalizedLogRow[],
  metrics: CarbonMetrics | null,
  audit: AuditReport | null
): string {
  const today = new Date().toISOString().slice(0, 10);
  const net = metrics ? metrics.netReduction.toFixed(2) : 'Belum dihitung';
  const base = metrics ? metrics.baselineEmissions.toFixed(2) : '-';
  const proj = metrics ? metrics.projectEmissions.toFixed(2) : '-';
  const leak = metrics ? metrics.leakageEmissions.toFixed(2) : '-';

  const logRows = logs.length
    ? logs
        .map(
          (l) =>
            `| ${l.batchId} | ${l.tanggal} | ${l.aktivitas} | ${l.kuantitas} ${l.satuan} | ${l.outputUtama ?? '-'} | ${l.statusBukti} |`
        )
        .join('\n')
    : '| - | - | Belum ada log terstruktur | - | - | - |';

  const carRows =
    audit && audit.carFindings.length
      ? audit.carFindings
          .map((c) => `- **${c.id} (${c.tingkat})**: ${c.temuan} *Rekomendasi:* ${c.rekomendasi}`)
          .join('\n')
      : '- Belum ada temuan CAR tercatat.';

  return `# Laporan Pemantauan Pengurangan Emisi GRK (Draf dMRV)

**Tanggal Penyusunan:** ${today}
**Nama Proyek:** ${project.name || '-'}
**Lokasi:** ${project.location || '-'}
**Sektor Mitigasi:** ${SECTOR_LABELS[project.sector]}
**Periode Pemantauan:** ${project.period || '-'}

---

## 1. Ringkasan Proyek
${project.methodologyNote || 'Pencatatan operasional aksi mitigasi perubahan iklim menggunakan ruang kerja KarbonLog Multi-Agent dMRV Studio.'}

## 2. Perhitungan Pengurangan Emisi GRK
| Komponen | Nilai (tCO2e) |
| --- | ---: |
| Emisi Baseline | ${base} |
| Emisi Proyek | ${proj} |
| Kebocoran (Leakage) | ${leak} |
| **Pengurangan / Serapan Bersih** | **${net}** |

## 3. Data Aktivitas Tervalidasi
| Batch ID | Tanggal | Aktivitas | Kuantitas | Output | Status Bukti |
| --- | --- | --- | --- | --- | --- |
${logRows}

## 4. Ringkasan Audit Kesiapan LVV
- **Skor Kesiapan:** ${audit ? `${audit.readinessScore}/100 (${audit.statusLabel})` : 'Belum diaudit'}
- **Risiko Double Counting:** ${audit ? audit.doubleCountingRisk : '-'}

${carRows}

---

> **Disclaimer Regulasi:** Dokumen ini disusun oleh alat bantu pencatatan mandiri (*Digital MRV*) KarbonLog Studio. Angka estimasi pengurangan emisi (\`tCO2e\`) bukan merupakan sertifikat kredit karbon resmi; besaran **SPE-GRK** yang sah ditetapkan melalui proses validasi/verifikasi independen oleh **LVV** terakreditasi dan pencatatan pada **SRN PPI**.
`;
}
