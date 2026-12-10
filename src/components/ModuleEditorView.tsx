import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Copy,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button, FieldLabel, Input, Select, Surface } from './ui';
import { ExportToolbar } from './ExportToolbar';
import { RichTextEditor } from './RichTextEditor';
import { api } from '../lib/api';
import { exportModuleDocx, exportModulePdf } from '../lib/exportDoc';
import {
  JENJANG_META,
  type AtpDoc,
  type AtpRow,
  type Jenjang,
  type KbcReferenceData,
  type LearningMeeting,
  type ProtaDoc,
  type Subject,
  type TeacherProfile,
  type TeachingModule,
} from '../types/sipar';

interface ModuleEditorViewProps {
  activeProfile: TeacherProfile | undefined;
  subjects: Subject[];
  kbcRef: KbcReferenceData;
  protaDocs: ProtaDoc[];
  atpDocs: AtpDoc[];
  modules: TeachingModule[];
  seedFromAtp: { atp: AtpDoc; row: AtpRow } | null;
  onClearSeed: () => void;
  onRefreshModules: () => Promise<void>;
}

export function createEmptyModule(
  profile: TeacherProfile | undefined,
  subjects: Subject[],
  kbcRef: KbcReferenceData,
  seed?: { atp: AtpDoc; row: AtpRow } | null
): TeachingModule {
  const subjectName = seed?.atp.subjectName ?? subjects[0]?.name ?? "Al-Qur'an Hadis";
  const subjObj = subjects.find((s) => s.name === subjectName);
  const jenjang = seed?.atp.jenjang ?? profile?.jenjang ?? 'MTs';
  const fase = seed?.atp.fase ?? JENJANG_META[jenjang].fasi[0];
  const kelas = seed?.atp.kelas ?? JENJANG_META[jenjang].kelas[0];

  return {
    id: '',
    profileId: profile?.id ?? '',
    atpId: seed?.atp.id ?? '',
    title: seed ? `Modul Ajar: ${seed.row.materiPokok}` : `Modul Ajar ${subjectName}`,
    subjectName,
    jenjang,
    fase,
    kelas,
    semester: 1,
    alokasiWaktu: seed?.row.alokasiWaktu ?? '2 x 40 menit (2 JP)',
    templateStyle: 'kop_madrasah',
    fontFamily: 'times',
    isArabicSubject: Boolean(subjObj?.isArabic),
    identitas: {
      madrasah: profile?.madrasah ?? 'Madrasah',
      penyusun: profile?.name ?? 'Guru Madrasah',
      nipPenyusun: profile?.nip ?? '-',
      tahunAjaran: profile?.academicYear ?? '2025/2026',
      mapel: subjectName,
      faseKelasSemester: `${fase} / ${kelas} / Semester 1`,
      alokasiWaktu: seed?.row.alokasiWaktu ?? '2 x 40 menit (2 JP)',
    },
    kesiapan: {
      pengetahuanAwalHtml: '<p>Peserta didik telah memiliki pemahaman dasar tentang materi prasyarat melalui pengalaman keseharian di madrasah dan keluarga.</p>',
      minatHtml: '<p>Peserta didik antusias terhadap pembelajaran berbasis kisah teladan, diskusi kelompok, dan media visual kontekstual.</p>',
      gayaBelajarHtml: '<p><strong>Visual:</strong> Peta konsep & infografis; <strong>Auditori:</strong> Penjelasan lisan, murottal/diskusi; <strong>Kinestetik:</strong> Simulasi, praktik langsung & permainan edukatif.</p>',
      kebutuhanKhususHtml: '<p>Pendampingan bertahap (scaffolding) bagi peserta didik yang memerlukan bimbingan tambahan serta pengayaan tantangan bagi yang cepat memahami.</p>',
    },
    temaKbc: {
      pancaCinta: seed?.row.pancaCinta?.length ? seed.row.pancaCinta : [kbcRef.pancaCinta[0]?.name ?? 'Cinta Allah Swt. dan Rasul-Nya'],
      materiInsersiHtml: seed?.row.materiInsersi ? `<p>${seed.row.materiInsersi}</p>` : '<p>Menumbuhkan rasa syukur, kasih sayang kepada sesama, dan adab menuntut ilmu.</p>',
    },
    dpl: seed?.row.dpl?.length ? seed.row.dpl : [kbcRef.dplList[0]?.name ?? 'Keimanan dan Ketakwaan kepada Tuhan YME', kbcRef.dplList[2]?.name ?? 'Penalaran Kritis'],
    desain: {
      capaianPembelajaranHtml: seed?.row.cp ? `<p>${seed.row.cp}</p>` : '<p>Sesuai Capaian Pembelajaran Kemenag RI pada fase terkait.</p>',
      lintasDisiplinHtml: '<p>Terhubung dengan nilai Akidah Akhlak, Bahasa Indonesia (literasi komunikasi santun), dan kepedulian sosial.</p>',
      tujuanPembelajaranHtml: seed?.row.tp ? `<p>${seed.row.tp}</p>` : '<p>Peserta didik mampu memahami dan mengamalkan konsep utama materi dengan penuh kesadaran dan kasih sayang.</p>',
      topikPembelajaranHtml: seed?.row.materiPokok ? `<p>${seed.row.materiPokok}</p>` : `<p>${subjectName} — Topik Inti</p>`,
      praktikPedagogisHtml: '<p>Pembelajaran Mendalam (Deep Learning) dengan model Inquiry / Problem-Based Learning yang berkesadaran, bermakna, dan menggembirakan.</p>',
      kemitraanHtml: '<p>Kolaborasi guru, orang tua/wali dalam pembiasaan di rumah, serta lingkungan madrasah.</p>',
      lingkunganBelajarHtml: '<p>Ruang kelas kondusif, bersih, aman, inklusif, dan bebas perundungan (ramah anak).</p>',
      pemanfaatanDigitalHtml: '<p>Slide interaktif, audio/video pembelajaran, dan kuis reflektif digital sesuai kebutuhan.</p>',
    },
    pertemuan: [
      {
        id: `m-${Date.now()}`,
        pertemuanKe: 1,
        judulPertemuan: seed?.row.materiPokok || 'Eksplorasi Konsep & Pemaknaan KBC',
        memahamiMenit: 15,
        memahamiHtml: '<p>Salam, doa bersama dengan penuh kesadaran (mindful), apersepsi pemantik yang menyentuh hati, dan penyampaian tujuan belajar serta nilai cinta KBC.</p>',
        mengaplikasiMenit: 50,
        mengaplikasiHtml: '<p>Peserta didik berdiskusi kelompok menganalisis materi pokok, mengaitkan dengan realitas kehidupan (meaningful), dan mempresentasikan hasilnya dengan santun.</p>',
        merefleksiMenit: 15,
        merefleksiHtml: '<p>Refleksi pengalaman belajar dengan suasana hangat dan apresiatif (joyful), menyimpulkan nilai cinta yang dipraktikkan, serta doa penutup.</p>',
      },
    ],
    asesmen: {
      diagnostikHtml: '<p>Pertanyaan pemantik lisan atau kuis singkat awal untuk memetakan kesiapan belajar siswa.</p>',
      formatifHtml: '<p>Observasi keaktifan diskusi, sikap kasih sayang/kolaborasi, dan lembar kerja kelompok.</p>',
      sumatifHtml: '<p>Tes pemahaman konsep dan unjuk kerja/praktik penerapan di akhir bab.</p>',
      rubrikHtml: '<table><thead><tr><th>Kriteria</th><th>Mahir (4)</th><th>Cakap (3)</th><th>Berkembang (2)</th></tr></thead><tbody><tr><td>Pemahaman Konsep</td><td>Tepat, mendalam, mampu memberi contoh kontekstual</td><td>Tepat dan jelas</td><td>Memahami sebagian konsep</td></tr><tr><td>Sikap KBC (Cinta & Adab)</td><td>Konsisten menunjukkan empati, santun, dan syukur</td><td>Menunjukkan sikap baik selama KBM</td><td>Perlu bimbingan pembiasaan</td></tr></tbody></table>',
    },
    refleksi: {
      refleksiGuruHtml: '<p>Apakah kegiatan pembelajaran sudah menyentuh kesadaran hati peserta didik dan berjalan inklusif?</p>',
      refleksiPesertaDidikHtml: '<p>Nilai kebaikan dan rasa cinta apa yang paling berkesan dari pelajaran hari ini?</p>',
    },
    lampiran: {
      lkpdHtml: '<p><strong>LKPD — Lembar Kerja Peserta Didik:</strong> Tuliskan temuan kelompok Anda tentang materi hari ini dan satu aksi nyata kasih sayang yang akan dilakukan pekan ini.</p>',
      bahanBacaanHtml: '<p>Ringkasan materi ajar guru dan peserta didik sesuai buku teks Kemenag RI.</p>',
      rubrikSoalHtml: '<p>Latihan 3–5 butir soal HOTS terintegrasi konteks kehidupan madrasah.</p>',
    },
    aiDraftSections: {},
    updatedAt: new Date().toISOString(),
  };
}

export function ModuleEditorView({
  activeProfile,
  subjects,
  kbcRef,
  protaDocs,
  atpDocs,
  modules,
  seedFromAtp,
  onClearSeed,
  onRefreshModules,
}: ModuleEditorViewProps) {
  const [mod, setMod] = useState<TeachingModule>(() =>
    seedFromAtp
      ? createEmptyModule(activeProfile, subjects, kbcRef, seedFromAtp)
      : modules[0]
      ? JSON.parse(JSON.stringify(modules[0]))
      : createEmptyModule(activeProfile, subjects, kbcRef, null)
  );

  const [selectedAtpSourceId, setSelectedAtpSourceId] = useState<string>(seedFromAtp?.atp.id || atpDocs[0]?.id || '');
  const [selectedRowId, setSelectedRowId] = useState<string>(seedFromAtp?.row.id || '');
  const [busy, setBusy] = useState(false);
  const [aiAllBusy, setAiAllBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(
    seedFromAtp ? `Siap menyusun Modul Ajar dari baris ATP "${seedFromAtp.row.materiPokok}". Tekan "Generate Modul Lengkap dengan AI" atau edit langsung.` : null
  );
  const [error, setError] = useState<string | null>(null);

  const sourceAtp = atpDocs.find((a) => a.id === selectedAtpSourceId) || atpDocs[0];
  const activeRows = sourceAtp?.rows || [];
  const pancaNames = useMemo(() => kbcRef.pancaCinta.map((p) => p.name), [kbcRef]);

  const contextSummary = `${mod.subjectName} | ${mod.jenjang} ${mod.fase} ${mod.kelas} | Topik: ${mod.title} | Panca Cinta: ${mod.temaKbc.pancaCinta.join(', ')}`;

  const handleGenerateFullWithAi = async () => {
    setAiAllBusy(true);
    setError(null);
    setNotice(null);
    try {
      const pickedRow = activeRows.find((r) => r.id === selectedRowId) || seedFromAtp?.row;
      const pickedProta = protaDocs.find((p) => p.subjectName === mod.subjectName)?.items[0];
      const pancaContext = kbcRef.pancaCinta
        .map((p) => `${p.name}: ${p.insersiList.slice(0, 2).join('; ')}`)
        .join('\n');

      const res = await api.aiModuleGenerate({
        subjectName: mod.subjectName,
        jenjang: mod.jenjang,
        fase: mod.fase,
        kelas: mod.kelas,
        semester: mod.semester,
        alokasiWaktu: pickedRow?.alokasiWaktu || mod.alokasiWaktu,
        isArabicSubject: mod.isArabicSubject,
        tp: pickedRow?.tp || pickedProta?.tujuanPembelajaran || mod.desain.tujuanPembelajaranHtml.replace(/<[^>]+>/g, ''),
        cp: pickedRow?.cp || mod.desain.capaianPembelajaranHtml.replace(/<[^>]+>/g, ''),
        materiPokok: pickedRow?.materiPokok || pickedProta?.bab || mod.title,
        pancaCinta: pickedRow?.pancaCinta?.length ? pickedRow.pancaCinta : mod.temaKbc.pancaCinta,
        materiInsersi: pickedRow?.materiInsersi || mod.temaKbc.materiInsersiHtml.replace(/<[^>]+>/g, ''),
        dpl: pickedRow?.dpl?.length ? pickedRow.dpl : mod.dpl,
        pancaCintaContext: pancaContext,
      });

      const d = res.moduleDraft as Record<string, unknown>;
      const pertemuanRaw = Array.isArray(d.pertemuan) ? d.pertemuan : [];
      const pertemuan: LearningMeeting[] = pertemuanRaw.map((p: Record<string, unknown>, idx: number) => ({
        id: `m-${Date.now()}-${idx}`,
        pertemuanKe: Number(p.pertemuanKe) || idx + 1,
        judulPertemuan: String(p.judulPertemuan || `Pertemuan ${idx + 1}`),
        memahamiMenit: Number(p.memahamiMenit) || 15,
        memahamiHtml: String(p.memahamiHtml || ''),
        mengaplikasiMenit: Number(p.mengaplikasiMenit) || 50,
        mengaplikasiHtml: String(p.mengaplikasiHtml || ''),
        merefleksiMenit: Number(p.merefleksiMenit) || 15,
        merefleksiHtml: String(p.merefleksiHtml || ''),
      }));

      setMod((prev) => ({
        ...prev,
        title: String(d.title || prev.title),
        kesiapan: (d.kesiapan as TeachingModule['kesiapan']) || prev.kesiapan,
        temaKbc: (d.temaKbc as TeachingModule['temaKbc']) || prev.temaKbc,
        dpl: Array.isArray(d.dpl) ? (d.dpl as string[]).slice(0, 3) : prev.dpl,
        desain: (d.desain as TeachingModule['desain']) || prev.desain,
        pertemuan: pertemuan.length > 0 ? pertemuan : prev.pertemuan,
        asesmen: (d.asesmen as TeachingModule['asesmen']) || prev.asesmen,
        refleksi: (d.refleksi as TeachingModule['refleksi']) || prev.refleksi,
        lampiran: (d.lampiran as TeachingModule['lampiran']) || prev.lampiran,
        aiDraftSections: { all: true },
      }));

      onClearSeed();
      setNotice('Draf AI Modul Ajar KBC Deep Learning (bagian B–I) selesai dibuat — mohon periksa dan sesuaikan sebelum disimpan.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyusun modul ajar dengan AI.');
    } finally {
      setAiAllBusy(false);
    }
  };

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.saveModule({ ...mod, profileId: activeProfile?.id ?? mod.profileId });
      setMod(res.item);
      await onRefreshModules();
      setNotice('Modul Ajar KBC berhasil disimpan.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan Modul Ajar.');
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = async () => {
    const copy: TeachingModule = {
      ...JSON.parse(JSON.stringify(mod)),
      id: '',
      title: `${mod.title} (Salinan)`,
    };
    setMod(copy);
    setNotice('Modul berhasil diduplikasi. Silakan ubah topik/pertemuan lalu klik Simpan Modul.');
  };

  const toggleMulti = (field: 'pancaCinta' | 'dpl', val: string, max: number) => {
    if (field === 'pancaCinta') {
      const curr = mod.temaKbc.pancaCinta;
      const next = curr.includes(val) ? curr.filter((x) => x !== val) : curr.length < max ? [...curr, val] : curr;
      setMod({ ...mod, temaKbc: { ...mod.temaKbc, pancaCinta: next } });
    } else {
      const curr = mod.dpl;
      const next = curr.includes(val) ? curr.filter((x) => x !== val) : curr.length < max ? [...curr, val] : curr;
      setMod({ ...mod, dpl: next });
    }
  };

  const markDraft = (key: string) => {
    setMod((prev) => ({
      ...prev,
      aiDraftSections: { ...prev.aiDraftSections, [key]: true },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Modul Ajar / RPP (KBC - Deep Learning)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Format lengkap A–I dengan dukungan teks Arab RTL, kontrol kualitas AI per bagian, dan ekspor Word/PDF A4 berkop madrasah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportToolbar
            templateStyle={mod.templateStyle}
            fontFamily={mod.fontFamily}
            onChangeTemplate={(s) => setMod({ ...mod, templateStyle: s })}
            onChangeFont={(f) => setMod({ ...mod, fontFamily: f })}
            onExportDocx={() => exportModuleDocx(mod, activeProfile)}
            onExportPdf={() => exportModulePdf(mod, activeProfile)}
          />
          <Button variant="outline" onClick={handleDuplicate} title="Gandakan modul untuk pertemuan/bab lain">
            <Copy className="w-4 h-4" />
            <span>Duplikat</span>
          </Button>
          <Button onClick={handleSave} disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Modul</span>
          </Button>
        </div>
      </div>

      {/* Saved Modules Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Modul tersimpan:</span>
        {modules.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMod(JSON.parse(JSON.stringify(m)))}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              mod.id === m.id
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {m.title}
          </button>
        ))}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setMod(createEmptyModule(activeProfile, subjects, kbcRef, null))}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Modul Baru</span>
        </Button>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* AI Generator Panel from ATP */}
      <Surface className="p-5 bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 min-w-[260px]">
            <div>
              <FieldLabel label="Pilih Dokumen ATP Acuan" />
              <Select
                value={selectedAtpSourceId}
                onChange={(e) => {
                  setSelectedAtpSourceId(e.target.value);
                  setSelectedRowId('');
                }}
              >
                <option value="">-- Buat Manual / Tanpa ATP --</option>
                {atpDocs.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.subjectName} ({a.kelas})
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <FieldLabel label="Pilih Baris TP / Materi Pokok dari ATP" />
              <Select
                value={selectedRowId}
                onChange={(e) => {
                  const r = activeRows.find((x) => x.id === e.target.value);
                  setSelectedRowId(e.target.value);
                  if (r && sourceAtp) {
                    setMod(createEmptyModule(activeProfile, subjects, kbcRef, { atp: sourceAtp, row: r }));
                  }
                }}
              >
                <option value="">-- Pilih baris TP dari ATP --</option>
                {activeRows.map((r) => (
                  <option key={r.id} value={r.id}>
                    Alur {r.alurUrut}: {r.materiPokok} ({r.alokasiWaktu})
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <Button type="button" variant="primary" disabled={aiAllBusy} onClick={handleGenerateFullWithAi}>
            {aiAllBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>Generate Modul Lengkap dengan AI</span>
          </Button>
        </div>
        {mod.aiDraftSections.all && (
          <div className="mt-2.5 text-xs text-amber-700 dark:text-amber-400 font-medium">
            Draf AI — mohon periksa kembali setiap bagian atau gunakan tombol Perbaiki / Perpendek / Perpanjang / Ganti nuansa KBC.
          </div>
        )}
      </Surface>

      {/* SECTION A: IDENTITAS MODUL */}
      <Surface className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">A. Identitas Modul</h2>
          <label className="flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={mod.isArabicSubject}
              onChange={(e) => setMod({ ...mod, isArabicSubject: e.target.checked })}
              className="rounded border-slate-300 text-emerald-700"
            />
            <span>Mode PAI / Bahasa Arab (dukungan teks Arab RTL di editor & ekspor)</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <FieldLabel label="Judul Modul Ajar" />
            <Input value={mod.title} onChange={(e) => setMod({ ...mod, title: e.target.value })} />
          </div>
          <div>
            <FieldLabel label="Mata Pelajaran" />
            <Select
              value={mod.subjectName}
              onChange={(e) => {
                const s = subjects.find((x) => x.name === e.target.value);
                setMod({
                  ...mod,
                  subjectName: e.target.value,
                  isArabicSubject: Boolean(s?.isArabic),
                  identitas: { ...mod.identitas, mapel: e.target.value },
                });
              }}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel label="Semester" />
            <Select
              value={String(mod.semester)}
              onChange={(e) => {
                const smt = Number(e.target.value) === 2 ? 2 : 1;
                setMod({
                  ...mod,
                  semester: smt,
                  identitas: { ...mod.identitas, faseKelasSemester: `${mod.fase} / ${mod.kelas} / Semester ${smt}` },
                });
              }}
            >
              <option value="1">Semester 1 (Ganjil)</option>
              <option value="2">Semester 2 (Genap)</option>
            </Select>
          </div>

          <div>
            <FieldLabel label="Nama Madrasah" />
            <Input
              value={mod.identitas.madrasah}
              onChange={(e) => setMod({ ...mod, identitas: { ...mod.identitas, madrasah: e.target.value } })}
            />
          </div>
          <div>
            <FieldLabel label="Penyusun" />
            <Input
              value={mod.identitas.penyusun}
              onChange={(e) => setMod({ ...mod, identitas: { ...mod.identitas, penyusun: e.target.value } })}
            />
          </div>
          <div>
            <FieldLabel label="Jenjang & Kelas" />
            <div className="grid grid-cols-2 gap-2">
              <Select
                value={mod.jenjang}
                onChange={(e) => {
                  const j = e.target.value as Jenjang;
                  const f = JENJANG_META[j].fasi[0];
                  const k = JENJANG_META[j].kelas[0];
                  setMod({
                    ...mod,
                    jenjang: j,
                    fase: f,
                    kelas: k,
                    identitas: { ...mod.identitas, faseKelasSemester: `${f} / ${k} / Semester ${mod.semester}` },
                  });
                }}
              >
                <option value="RA">RA</option>
                <option value="MI">MI</option>
                <option value="MTs">MTs</option>
                <option value="MA">MA</option>
              </Select>
              <Select
                value={mod.kelas}
                onChange={(e) =>
                  setMod({
                    ...mod,
                    kelas: e.target.value,
                    identitas: {
                      ...mod.identitas,
                      faseKelasSemester: `${mod.fase} / ${e.target.value} / Semester ${mod.semester}`,
                    },
                  })
                }
              >
                {JENJANG_META[mod.jenjang].kelas.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel label="Alokasi Waktu" />
            <Input
              value={mod.identitas.alokasiWaktu}
              onChange={(e) =>
                setMod({
                  ...mod,
                  alokasiWaktu: e.target.value,
                  identitas: { ...mod.identitas, alokasiWaktu: e.target.value },
                })
              }
            />
          </div>
        </div>
      </Surface>

      {/* SECTION B: KESIAPAN PESERTA DIDIK */}
      <Surface className="p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">B. Identifikasi Kesiapan Peserta Didik</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <RichTextEditor
            label="Pengetahuan Awal"
            value={mod.kesiapan.pengetahuanAwalHtml}
            onChange={(html) => setMod({ ...mod, kesiapan: { ...mod.kesiapan, pengetahuanAwalHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['kesiapan_awal'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('kesiapan_awal')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Minat Belajar"
            value={mod.kesiapan.minatHtml}
            onChange={(html) => setMod({ ...mod, kesiapan: { ...mod.kesiapan, minatHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['kesiapan_minat'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('kesiapan_minat')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Gaya Belajar (Visual / Auditori / Kinestetik)"
            value={mod.kesiapan.gayaBelajarHtml}
            onChange={(html) => setMod({ ...mod, kesiapan: { ...mod.kesiapan, gayaBelajarHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['kesiapan_gaya'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('kesiapan_gaya')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Kebutuhan Khusus / Diferensiasi"
            value={mod.kesiapan.kebutuhanKhususHtml}
            onChange={(html) => setMod({ ...mod, kesiapan: { ...mod.kesiapan, kebutuhanKhususHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['kesiapan_khusus'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('kesiapan_khusus')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
        </div>
      </Surface>

      {/* SECTION C & D: TEMA KBC & DPL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Surface className="lg:col-span-7 p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            C. Tema Kurikulum Berbasis Cinta (KBC)
          </h2>
          <div>
            <FieldLabel label="Pilih 1–2 Topik Panca Cinta yang Relevan" />
            <div className="flex flex-wrap gap-2 mt-1">
              {kbcRef.pancaCinta.map((pc) => {
                const active = mod.temaKbc.pancaCinta.includes(pc.name);
                return (
                  <button
                    key={pc.id}
                    type="button"
                    onClick={() => toggleMulti('pancaCinta', pc.name, 2)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                      active
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {pc.number}. {pc.name}
                  </button>
                );
              })}
            </div>
          </div>

          <RichTextEditor
            label="Materi Insersi Nilai Cinta"
            value={mod.temaKbc.materiInsersiHtml}
            onChange={(html) => setMod({ ...mod, temaKbc: { ...mod.temaKbc, materiInsersiHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['insersi'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('insersi')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
        </Surface>

        <Surface className="lg:col-span-5 p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            D. Dimensi Profil Lulusan (DPL)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pilih 2–3 dimensi profil lulusan yang dituju pada modul ini ({mod.dpl.length}/3 dipilih).
          </p>
          <div className="space-y-2 pt-1">
            {kbcRef.dplList.map((d) => {
              const active = mod.dpl.includes(d.name);
              return (
                <label
                  key={d.id}
                  className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                    active
                      ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-400 dark:border-amber-700 text-slate-900 dark:text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleMulti('dpl', d.name, 3)}
                    className="mt-0.5 rounded border-slate-300 text-amber-600"
                  />
                  <div>
                    <div className="font-semibold">{d.name}</div>
                    <div className="text-slate-500 dark:text-slate-400 mt-0.5">{d.description}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </Surface>
      </div>

      {/* SECTION E: DESAIN PEMBELAJARAN */}
      <Surface className="p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">E. Desain Pembelajaran</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <RichTextEditor
            label="Capaian Pembelajaran (CP)"
            value={mod.desain.capaianPembelajaranHtml}
            onChange={(html) => setMod({ ...mod, desain: { ...mod.desain, capaianPembelajaranHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['desain_cp'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('desain_cp')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Tujuan Pembelajaran (TP)"
            value={mod.desain.tujuanPembelajaranHtml}
            onChange={(html) => setMod({ ...mod, desain: { ...mod.desain, tujuanPembelajaranHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['desain_tp'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('desain_tp')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Topik Pembelajaran"
            value={mod.desain.topikPembelajaranHtml}
            onChange={(html) => setMod({ ...mod, desain: { ...mod.desain, topikPembelajaranHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['desain_topik'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('desain_topik')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Lintas Disiplin Ilmu"
            value={mod.desain.lintasDisiplinHtml}
            onChange={(html) => setMod({ ...mod, desain: { ...mod.desain, lintasDisiplinHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['desain_lintas'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('desain_lintas')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Praktik Pedagogis (Model & Metode)"
            value={mod.desain.praktikPedagogisHtml}
            onChange={(html) => setMod({ ...mod, desain: { ...mod.desain, praktikPedagogisHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['desain_pedagogis'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('desain_pedagogis')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Kemitraan Pembelajaran (Orang Tua / Masyarakat)"
            value={mod.desain.kemitraanHtml}
            onChange={(html) => setMod({ ...mod, desain: { ...mod.desain, kemitraanHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['desain_kemitraan'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('desain_kemitraan')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Lingkungan Belajar"
            value={mod.desain.lingkunganBelajarHtml}
            onChange={(html) => setMod({ ...mod, desain: { ...mod.desain, lingkunganBelajarHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['desain_lingkungan'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('desain_lingkungan')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Pemanfaatan Digital"
            value={mod.desain.pemanfaatanDigitalHtml}
            onChange={(html) => setMod({ ...mod, desain: { ...mod.desain, pemanfaatanDigitalHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['desain_digital'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('desain_digital')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
        </div>
      </Surface>

      {/* SECTION F: PENGALAMAN BELAJAR PER PERTEMUAN */}
      <Surface className="p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              F. Pengalaman Belajar (Memahami · Mengaplikasi · Merefleksi)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Prinsip Deep Learning: Berkesadaran (mindful), Bermakna (meaningful), Menggembirakan (joyful).
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              setMod({
                ...mod,
                pertemuan: [
                  ...mod.pertemuan,
                  {
                    id: `m-${Date.now()}`,
                    pertemuanKe: mod.pertemuan.length + 1,
                    judulPertemuan: `Pertemuan Lanjutan ${mod.pertemuan.length + 1}`,
                    memahamiMenit: 15,
                    memahamiHtml: '<p>Apersepsi berkesadaran dan mengulas pembelajaran sebelumnya.</p>',
                    mengaplikasiMenit: 50,
                    mengaplikasiHtml: '<p>Aktivitas inti bermakna dan kolaboratif.</p>',
                    merefleksiMenit: 15,
                    merefleksiHtml: '<p>Refleksi menggembirakan dan penguatan nilai cinta KBC.</p>',
                  },
                ],
              })
            }
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Pertemuan</span>
          </Button>
        </div>

        {mod.pertemuan.map((p, idx) => (
          <div key={p.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-[240px]">
                <span className="text-xs font-mono-num font-bold text-emerald-800 dark:text-emerald-300 shrink-0">
                  Pertemuan #{p.pertemuanKe}
                </span>
                <Input
                  value={p.judulPertemuan}
                  onChange={(e) => {
                    const next = [...mod.pertemuan];
                    next[idx] = { ...p, judulPertemuan: e.target.value };
                    setMod({ ...mod, pertemuan: next });
                  }}
                  className="h-9 text-sm font-medium"
                />
              </div>
              {mod.pertemuan.length > 1 && (
                <button
                  type="button"
                  onClick={() => setMod({ ...mod, pertemuan: mod.pertemuan.filter((x) => x.id !== p.id) })}
                  className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Hapus pertemuan"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Durasi Memahami (menit):</span>
                  <Input
                    type="number"
                    min={5}
                    max={180}
                    value={p.memahamiMenit}
                    onChange={(e) => {
                      const next = [...mod.pertemuan];
                      next[idx] = { ...p, memahamiMenit: Number(e.target.value) || 15 };
                      setMod({ ...mod, pertemuan: next });
                    }}
                    className="w-20 h-7 text-xs font-mono-num"
                  />
                </div>
                <RichTextEditor
                  label={`1. Memahami (Kegiatan Awal · Berkesadaran / Mindful · ${p.memahamiMenit} menit)`}
                  value={p.memahamiHtml}
                  onChange={(html) => {
                    const next = [...mod.pertemuan];
                    next[idx] = { ...p, memahamiHtml: html };
                    setMod({ ...mod, pertemuan: next });
                  }}
                  contextInfo={`${contextSummary} | Pertemuan ${p.pertemuanKe}: ${p.judulPertemuan}`}
                  isAiDraft={mod.aiDraftSections[`p${idx}_memahami`] || mod.aiDraftSections.all}
                  onMarkAiDraft={() => markDraft(`p${idx}_memahami`)}
                  isArabicSubject={mod.isArabicSubject}
                  pancaCintaOptions={pancaNames}
                />
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Durasi Mengaplikasi (menit):</span>
                  <Input
                    type="number"
                    min={5}
                    max={240}
                    value={p.mengaplikasiMenit}
                    onChange={(e) => {
                      const next = [...mod.pertemuan];
                      next[idx] = { ...p, mengaplikasiMenit: Number(e.target.value) || 50 };
                      setMod({ ...mod, pertemuan: next });
                    }}
                    className="w-20 h-7 text-xs font-mono-num"
                  />
                </div>
                <RichTextEditor
                  label={`2. Mengaplikasi (Kegiatan Inti · Bermakna / Meaningful · ${p.mengaplikasiMenit} menit)`}
                  value={p.mengaplikasiHtml}
                  onChange={(html) => {
                    const next = [...mod.pertemuan];
                    next[idx] = { ...p, mengaplikasiHtml: html };
                    setMod({ ...mod, pertemuan: next });
                  }}
                  contextInfo={`${contextSummary} | Pertemuan ${p.pertemuanKe}: ${p.judulPertemuan}`}
                  isAiDraft={mod.aiDraftSections[`p${idx}_mengaplikasi`] || mod.aiDraftSections.all}
                  onMarkAiDraft={() => markDraft(`p${idx}_mengaplikasi`)}
                  isArabicSubject={mod.isArabicSubject}
                  pancaCintaOptions={pancaNames}
                  minHeight="140px"
                />
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Durasi Merefleksi (menit):</span>
                  <Input
                    type="number"
                    min={5}
                    max={120}
                    value={p.merefleksiMenit}
                    onChange={(e) => {
                      const next = [...mod.pertemuan];
                      next[idx] = { ...p, merefleksiMenit: Number(e.target.value) || 15 };
                      setMod({ ...mod, pertemuan: next });
                    }}
                    className="w-20 h-7 text-xs font-mono-num"
                  />
                </div>
                <RichTextEditor
                  label={`3. Merefleksi (Kegiatan Penutup · Menggembirakan / Joyful · ${p.merefleksiMenit} menit)`}
                  value={p.merefleksiHtml}
                  onChange={(html) => {
                    const next = [...mod.pertemuan];
                    next[idx] = { ...p, merefleksiHtml: html };
                    setMod({ ...mod, pertemuan: next });
                  }}
                  contextInfo={`${contextSummary} | Pertemuan ${p.pertemuanKe}: ${p.judulPertemuan}`}
                  isAiDraft={mod.aiDraftSections[`p${idx}_merefleksi`] || mod.aiDraftSections.all}
                  onMarkAiDraft={() => markDraft(`p${idx}_merefleksi`)}
                  isArabicSubject={mod.isArabicSubject}
                  pancaCintaOptions={pancaNames}
                />
              </div>
            </div>
          </div>
        ))}
      </Surface>

      {/* SECTION G: ASESMEN */}
      <Surface className="p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">G. Asesmen Pembelajaran & Rubrik</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <RichTextEditor
            label="Asesmen Awal (Diagnostik)"
            value={mod.asesmen.diagnostikHtml}
            onChange={(html) => setMod({ ...mod, asesmen: { ...mod.asesmen, diagnostikHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['asesmen_diag'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('asesmen_diag')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Asesmen Proses (Formatif)"
            value={mod.asesmen.formatifHtml}
            onChange={(html) => setMod({ ...mod, asesmen: { ...mod.asesmen, formatifHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['asesmen_form'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('asesmen_form')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Asesmen Akhir (Sumatif)"
            value={mod.asesmen.sumatifHtml}
            onChange={(html) => setMod({ ...mod, asesmen: { ...mod.asesmen, sumatifHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['asesmen_sum'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('asesmen_sum')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Rubrik Penilaian Singkat"
            value={mod.asesmen.rubrikHtml}
            onChange={(html) => setMod({ ...mod, asesmen: { ...mod.asesmen, rubrikHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['asesmen_rubrik'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('asesmen_rubrik')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
        </div>
      </Surface>

      {/* SECTION H: REFLEKSI */}
      <Surface className="p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">H. Refleksi Guru dan Peserta Didik</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <RichTextEditor
            label="Refleksi Guru"
            value={mod.refleksi.refleksiGuruHtml}
            onChange={(html) => setMod({ ...mod, refleksi: { ...mod.refleksi, refleksiGuruHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['ref_guru'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('ref_guru')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
          <RichTextEditor
            label="Refleksi Peserta Didik"
            value={mod.refleksi.refleksiPesertaDidikHtml}
            onChange={(html) => setMod({ ...mod, refleksi: { ...mod.refleksi, refleksiPesertaDidikHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['ref_siswa'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('ref_siswa')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
          />
        </div>
      </Surface>

      {/* SECTION I: LAMPIRAN */}
      <Surface className="p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">I. Lampiran (LKPD, Bahan Bacaan, Rubrik & Soal)</h2>
        <div className="space-y-4">
          <RichTextEditor
            label="Lampiran 1: Lembar Kerja Peserta Didik (LKPD)"
            value={mod.lampiran.lkpdHtml}
            onChange={(html) => setMod({ ...mod, lampiran: { ...mod.lampiran, lkpdHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['lamp_lkpd'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('lamp_lkpd')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
            minHeight="130px"
          />
          <RichTextEditor
            label="Lampiran 2: Bahan Bacaan Guru & Peserta Didik"
            value={mod.lampiran.bahanBacaanHtml}
            onChange={(html) => setMod({ ...mod, lampiran: { ...mod.lampiran, bahanBacaanHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['lamp_baca'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('lamp_baca')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
            minHeight="130px"
          />
          <RichTextEditor
            label="Lampiran 3: Rubrik & Latihan Soal"
            value={mod.lampiran.rubrikSoalHtml}
            onChange={(html) => setMod({ ...mod, lampiran: { ...mod.lampiran, rubrikSoalHtml: html } })}
            contextInfo={contextSummary}
            isAiDraft={mod.aiDraftSections['lamp_soal'] || mod.aiDraftSections.all}
            onMarkAiDraft={() => markDraft('lamp_soal')}
            isArabicSubject={mod.isArabicSubject}
            pancaCintaOptions={pancaNames}
            minHeight="130px"
          />
        </div>
      </Surface>
    </div>
  );
}
