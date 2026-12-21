import type { MitigationSector, ProjectProfile } from '../types/dmrv.ts';

export const SAMPLE_PROJECTS: Record<MitigationSector, ProjectProfile> = {
  'biomassa-biochar': {
    name: 'Sentra Pirolisis Biochar Sekam & Tempurung Wonosari',
    location: 'Desa Karangrejo, Kab. Gunungkidul, DI Yogyakarta',
    sector: 'biomassa-biochar',
    period: 'Kuartal IV 2026 (Okt–Des 2026)',
    methodologyNote: 'Baseline pembakaran terbuka & penumpukan residu pertanian; karbon biochar diaplikasikan ke lahan pertanian mitra.',
    rawLogs: `tanggal,batch_id,koordinat,bahan_baku,input_ton,kadar_air_pct,biochar_ton,bio_oil_liter,energi_bantu,transport_km,bukti_pendukung
2026-10-08,PYR-2610-01,-7.9672 110.6015,Sekam padi kering,18.5,11.2,4.8,310,Listrik 42 kWh; Solar 18 L,12,Slip timbang #ST-401 + Foto geotag
2026-10-19,PYR-2610-02,-7.9672 110.6015,Tempurung kelapa,22.0,9.5,6.9,460,Listrik 55 kWh; LPG 12 kg,28,Slip timbang #ST-409 + Lab sampel #BC-12
2026-11-04,PYR-2611-03,-7.9672 110.6015,Sekam padi kering,19800 kg,14.8,5.1,290,Listrik 48 kWh; Solar 20 L,14,Foto geotag saja (slip timbang menyusul)
2026-11-18,PYR-2611-04,-7.9672 110.6015,Tongkol jagung & serbuk gergaji,24.5,12.0,10.2,380,Listrik 61 kWh; Solar 25 L,35,Slip timbang #ST-425 + BA aplikasi lahan
2026-12-03,PYR-2612-05,-7.9672 110.6015,Tempurung kelapa,20.0,10.1,6.2,415,Listrik 50 kWh; LPG 10 kg,22,Slip timbang #ST-438 + Foto geotag + Resi pengiriman`,
  },
  'energi-terbarukan': {
    name: 'PLTS Atap & Biogas Komunal Koperasi Susu Lembang',
    location: 'Desa Cikole, Kab. Bandung Barat, Jawa Barat',
    sector: 'energi-terbarukan',
    period: 'Semester II 2026 (Jul–Des 2026)',
    methodologyNote: 'Substitusi listrik grid Jawa-Madura-Bali dan gas LPG pemanas pasteurisasi.',
    rawLogs: `tanggal,batch_id,koordinat,unit_sumber,produksi_energi,konsumsi_bantu,pengganti_fosil,bukti_pendukung
2026-07-31,RET-2607-01,-6.8168 107.6191,PLTS Atap 80 kWp,10450 kWh,Listrik standby 85 kWh,Grid PLN Jamali,Log inverter CSV + Foto kWh meter
2026-08-31,RET-2608-02,-6.8168 107.6191,PLTS Atap 80 kWp,11280 kWh,Listrik standby 90 kWh,Grid PLN Jamali,Log inverter CSV + Foto kWh meter
2026-09-30,RET-2609-03,-6.8168 107.6191,Digester Biogas 60 m3,1420 m3 biogas,Pompa listrik 160 kWh,LPG 640 kg,Meter aliran gas (belum kalibrasi ulang)
2026-10-31,RET-2610-04,-6.8168 107.6191,PLTS Atap 80 kWp,9840 kWh,Listrik standby 82 kWh,Grid PLN Jamali,Log inverter CSV saja
2026-11-30,RET-2611-05,-6.8168 107.6191,Digester Biogas 60 m3,1680 m3 biogas,Pompa listrik 175 kWh,LPG 760 kg,Log tekanan + BA pemeliharaan`,
  },
  'kehutanan-agroforestri': {
    name: 'Rehabilitasi & Agroforestri Kopi-Pohon Penaung Tanggamus',
    location: 'Pekon Air Naningan, Kab. Tanggamus, Lampung',
    sector: 'kehutanan-agroforestri',
    period: 'Tahun Pemantauan 2026 (Jan–Des 2026)',
    methodologyNote: 'Penanaman multispesies kayu keras + penaung kopi di lahan terdegradasi non-hutan lindung.',
    rawLogs: `tanggal,batch_id,koordinat,luas_ha,spesies_pohon,jumlah_bibit,survival_rate_pct,dbh_rata_cm,gangguan_kebakaran,bukti_pendukung
2026-02-14,AGF-2602-01,-5.3621 104.6789,14.5,Sengon & Alpukat,4350 pohon,91,4.2,Tidak ada,Poligon SHP + Foto geotag plot A
2026-04-20,AGF-2604-02,-5.3654 104.6822,12.0,Durian & Kayu Afrika,3600 pohon,86,3.8,Tidak ada,Berita acara tanam desa (poligon SHP belum lengkap)
2026-08-11,AGF-2608-03,-5.3680 104.6850,18.2,Gamal & Kopi Robusta,7280 pohon,89,3.5,Tidak ada,Foto geotag + Daftar hadir kelompok tani
2026-11-09,AGF-2611-04,-5.3621 104.6789,14.5,Sulaman Sengon,420 pohon,94,4.8,Tidak ada,Log survai transek #TR-04`,
  },
};
