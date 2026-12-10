import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Loader2, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { Button, FieldLabel, Input, Select, Surface, Textarea } from './ui';
import { ExportToolbar } from './ExportToolbar';
import { RichTextEditor } from './RichTextEditor';
import { api } from '../lib/api';
import { exportAssessmentDocx, exportAssessmentPdf } from '../lib/exportStage6to8';
import {
  JENJANG_META,
  type AssessmentDoc,
  type AttitudeObservationRow,
  type DocFontFamily,
  type DocTemplateStyle,
  type EssayQuestion,
  type Jenjang,
  type KbcReferenceData,
  type KisiKisiRow,
  type PgQuestion,
  type ShortQuestion,
  type Subject,
  type TeacherProfile,
  type TeachingModule,
} from '../types/sipar';

interface AssessmentsViewProps {
  activeProfile: TeacherProfile | undefined;
  subjects: Subject[];
  kbcRef: KbcReferenceData;
  modules: TeachingModule[];
  assessments: AssessmentDoc[];
  onRefreshAssessments: () => Promise<void>;
  onNextStep: () => void;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function createEmptyAssessment(
  profile: TeacherProfile | undefined,
  subjects: Subject[],
  kbcRef: KbcReferenceData,
  mod?: TeachingModule
): AssessmentDoc {
  const jenjang: Jenjang = mod?.jenjang ?? profile?.jenjang ?? 'MTs';
  const subjName = mod?.subjectName ?? subjects[0]?.name ?? "Al-Qur'an Hadis";
  const subj = subjects.find((s) => s.name === subjName);
  const tp = mod ? stripHtml(mod.desain.tujuanPembelajaranHtml) : 'Peserta didik mampu memahami konsep pokok materi serta mengamalkan nilai kasih sayang KBC.';
  const pancaCinta = mod?.temaKbc.pancaCinta.length
    ? mod.temaKbc.pancaCinta
    : [kbcRef.pancaCinta[0]?.name ?? 'Cinta Allah Swt. dan Rasul-Nya'];
  const dpl = mod?.dpl.length ? mod.dpl : [kbcRef.dplList[0]?.name ?? 'Keimanan dan Ketakwaan kepada Tuhan YME'];

  return {
    id: '',
    profileId: profile?.id ?? '',
    moduleId: mod?.id ?? '',
    title: mod ? `Instrumen Penilaian: ${mod.title}` : `Paket Penilaian ${subjName}`,
    subjectName: subjName,
    jenjang,
    fase: mod?.fase ?? JENJANG_META[jenjang].fasi[0],
    kelas: mod?.kelas ?? JENJANG_META[jenjang].kelas[0],
    isArabicSubject: mod?.isArabicSubject ?? Boolean(subj?.isArabic),
    templateStyle: mod?.templateStyle ?? 'kop_madrasah',
    fontFamily: mod?.fontFamily ?? 'times',
    tujuanPembelajaran: tp,
    pancaCinta,
    dpl,
    kisiKisi: [
      {
        id: `kk-${Date.now()}`,
        tp,
        indikator: 'Disajikan ilustrasi/kasus, peserta didik dapat menganalisis penerapan nilai materi dengan tepat.',
        bentuk: 'PG',
        level: 'L2 (Penerapan)',
        noSoal: '1',
      },
    ],
    soalPg: [
      {
        id: `pg-${Date.now()}`,
        soal: 'Contoh soal pilihan ganda yang mengaitkan pemahaman materi dengan sikap kasih sayang (rahmah)...',
        opsiA: 'Pilihan jawaban A',
        opsiB: 'Pilihan jawaban B',
        opsiC: 'Pilihan jawaban C',
        opsiD: 'Pilihan jawaban D',
        kunci: 'A',
        pembahasan: 'Penjelasan singkat mengapa opsi A tepat.',
      },
    ],
    soalIsian: [
      {
        id: `is-${Date.now()}`,
        soal: 'Tuliskan satu bentuk penerapan sikap cinta dalam kehidupan madrasah...',
        kunci: 'Menghormati guru dan menolong teman dengan tulus',
      },
    ],
    soalUraian: [
      {
        id: `ur-${Date.now()}`,
        soal: 'Analisislah bagaimana cara menerapkan nilai materi pembelajaran hari ini untuk menjaga keharmonisan kelas!',
        pedomanSkor: 'Skor 4: analisis logis dan konkret; Skor 3: analisis cukup jelas; Skor 2: jawaban umum; Skor 1: kurang tepat.',
        skorMaks: 4,
      },
    ],
    rubrikHtml: '<table><thead><tr><th>Kriteria</th><th>Sangat Baik (4)</th><th>Baik (3)</th><th>Cukup (2)</th><th>Perlu Bimbingan (1)</th></tr></thead><tbody><tr><td>Pemahaman Konsep</td><td>Tepat dan mendalam</td><td>Tepat</td><td>Sebagian tepat</td><td>Perlu pendampingan</td></tr><tr><td>Integrasi Nilai KBC</td><td>Konsisten memberi teladan</td><td>Menunjukkan sikap baik</td><td>Mulai tampak</td><td>Perlu pembiasaan</td></tr></tbody></table>',
    observasiSikap: [
      {
        id: `obs-${Date.now()}`,
        aspekKbcDpl: `${pancaCinta[0]} / ${dpl[0]}`,
        indikator: 'Menunjukkan tutur kata santun, menjaga kebersihan kelas, dan menghargai teman saat berdiskusi.',
        skala: '4 (Membudaya) - 1 (Belum Tampak)',
      },
    ],
    penilaianDiriHtml: '<ul><li>Saya mengawali dan mengakhiri belajar dengan doa serta rasa syukur: [ ] Ya / [ ] Perlu latihan</li><li>Saya mendengarkan pendapat teman dengan sabar dan penuh kasih sayang: [ ] Ya / [ ] Perlu latihan</li></ul>',
    penilaianSejawatHtml: '<p><strong>Nama Teman:</strong> ................... | Apakah temanmu aktif membantu kelompok dan berbicara santun? Berikan catatan apresiasi!</p>',
    penilaianProyekHtml: '<p>Peserta didik menyusun karya/aksi nyata bertema Panca Cinta kemudian mempresentasikannya di depan kelas.</p>',
    isAiDraft: false,
    updatedAt: new Date().toISOString(),
  };
}

export function AssessmentsView({
  activeProfile,
  subjects,
  kbcRef,
  modules,
  assessments,
  onRefreshAssessments,
  onNextStep,
}: AssessmentsViewProps) {
  const initialDoc = useMemo<AssessmentDoc>(() => {
    if (assessments[0]) return JSON.parse(JSON.stringify(assessments[0]));
    return createEmptyAssessment(activeProfile, subjects, kbcRef, modules[0]);
  }, [assessments, activeProfile, subjects, kbcRef, modules]);

  const [doc, setDoc] = useState<AssessmentDoc>(initialDoc);
  const [subTab, setSubTab] = useState<'kisi' | 'pg' | 'isian_uraian' | 'sikap_rubrik'>('kisi');
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pancaCintaNames = kbcRef.pancaCinta.map((p) => p.name);
  const contextInfo = `Penilaian Mapel ${doc.subjectName} (${doc.jenjang} ${doc.kelas}), TP: ${doc.tujuanPembelajaran}`;

  const handleLinkModule = (modId: string) => {
    const mod = modules.find((m) => m.id === modId);
    if (!mod) {
      setDoc({ ...doc, moduleId: '' });
      return;
    }
    setDoc({
      ...doc,
      moduleId: mod.id,
      title: `Instrumen Penilaian: ${mod.title}`,
      subjectName: mod.subjectName,
      jenjang: mod.jenjang,
      fase: mod.fase,
      kelas: mod.kelas,
      isArabicSubject: mod.isArabicSubject,
      tujuanPembelajaran: stripHtml(mod.desain.tujuanPembelajaranHtml),
      pancaCinta: mod.temaKbc.pancaCinta,
      dpl: mod.dpl,
    });
  };

  const handleAiGenerate = async () => {
    setAiBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.aiAssessmentGenerate({
        subjectName: doc.subjectName,
        jenjang: doc.jenjang,
        fase: doc.fase,
        kelas: doc.kelas,
        isArabicSubject: doc.isArabicSubject,
        tujuanPembelajaran: doc.tujuanPembelajaran,
        pancaCinta: doc.pancaCinta,
        dpl: doc.dpl,
      });

      const d = res.draft as Partial<AssessmentDoc>;
      const validBentuk = new Set<KisiKisiRow['bentuk']>(['PG', 'Isian', 'Uraian', 'Praktik']);
      const validLevel = new Set<KisiKisiRow['level']>(['L1 (Pemahaman)', 'L2 (Penerapan)', 'L3 (Penalaran)']);

      const kisiKisi: KisiKisiRow[] = Array.isArray(d.kisiKisi)
        ? d.kisiKisi.map((k, idx) => {
            const rawLevel = String(k.level || '');
            const mappedLevel: KisiKisiRow['level'] = validLevel.has(rawLevel as KisiKisiRow['level'])
              ? (rawLevel as KisiKisiRow['level'])
              : rawLevel.includes('3')
              ? 'L3 (Penalaran)'
              : rawLevel.includes('2')
              ? 'L2 (Penerapan)'
              : 'L1 (Pemahaman)';
            return {
              id: `kk-${Date.now()}-${idx}`,
              tp: String(k.tp || doc.tujuanPembelajaran),
              indikator: String(k.indikator || ''),
              bentuk: validBentuk.has(k.bentuk) ? k.bentuk : 'PG',
              level: mappedLevel,
              noSoal: String(k.noSoal || idx + 1),
            };
          })
        : doc.kisiKisi;

      const soalPg: PgQuestion[] = Array.isArray(d.soalPg)
        ? d.soalPg.map((q, idx) => ({
            id: `pg-${Date.now()}-${idx}`,
            soal: String(q.soal || ''),
            opsiA: String(q.opsiA || ''),
            opsiB: String(q.opsiB || ''),
            opsiC: String(q.opsiC || ''),
            opsiD: String(q.opsiD || ''),
            kunci: (['A', 'B', 'C', 'D'].includes(String(q.kunci).toUpperCase())
              ? String(q.kunci).toUpperCase()
              : 'A') as 'A' | 'B' | 'C' | 'D',
            pembahasan: String(q.pembahasan || ''),
          }))
        : doc.soalPg;

      const soalIsian: ShortQuestion[] = Array.isArray(d.soalIsian)
        ? d.soalIsian.map((q, idx) => ({
            id: `is-${Date.now()}-${idx}`,
            soal: String(q.soal || ''),
            kunci: String(q.kunci || ''),
          }))
        : doc.soalIsian;

      const soalUraian: EssayQuestion[] = Array.isArray(d.soalUraian)
        ? d.soalUraian.map((q, idx) => ({
            id: `ur-${Date.now()}-${idx}`,
            soal: String(q.soal || ''),
            pedomanSkor: String(q.pedomanSkor || ''),
            skorMaks: Number(q.skorMaks) || 4,
          }))
        : doc.soalUraian;

      const observasiSikap: AttitudeObservationRow[] = Array.isArray(d.observasiSikap)
        ? d.observasiSikap.map((o, idx) => ({
            id: `obs-${Date.now()}-${idx}`,
            aspekKbcDpl: String(o.aspekKbcDpl || ''),
            indikator: String(o.indikator || ''),
            skala: String(o.skala || '1-4'),
          }))
        : doc.observasiSikap;

      setDoc((prev) => ({
        ...prev,
        kisiKisi,
        soalPg,
        soalIsian,
        soalUraian,
        rubrikHtml: String(d.rubrikHtml || prev.rubrikHtml),
        observasiSikap,
        penilaianDiriHtml: String(d.penilaianDiriHtml || prev.penilaianDiriHtml),
        penilaianSejawatHtml: String(d.penilaianSejawatHtml || prev.penilaianSejawatHtml),
        penilaianProyekHtml: String(d.penilaianProyekHtml || prev.penilaianProyekHtml),
        isAiDraft: true,
      }));
      setNotice('Paket instrumen penilaian KBC & HOTS berhasil disusun AI — mohon periksa kembali setiap butir soal sebelum dicetak.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyusun Instrumen Penilaian.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.saveAssessment({ ...doc, profileId: activeProfile?.id ?? doc.profileId });
      setDoc(res.item);
      await onRefreshAssessments();
      setNotice('Instrumen Penilaian berhasil disimpan.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan Instrumen Penilaian.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!id) return;
    setBusy(true);
    try {
      await api.deleteAssessment(id);
      await onRefreshAssessments();
      setDoc(createEmptyAssessment(activeProfile, subjects, kbcRef, modules[0]));
      setNotice('Instrumen Penilaian dihapus.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus instrumen.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardCheck className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Bank Instrumen Penilaian & Asesmen KBC</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Kisi-kisi soal, Pilihan Ganda, Isian, Uraian HOTS, rubrik proyek, serta observasi akhlak Panca Cinta & DPL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportToolbar
            templateStyle={doc.templateStyle}
            fontFamily={doc.fontFamily}
            onChangeTemplate={(templateStyle: DocTemplateStyle) => setDoc({ ...doc, templateStyle })}
            onChangeFont={(fontFamily: DocFontFamily) => setDoc({ ...doc, fontFamily })}
            onExportDocx={() => exportAssessmentDocx(doc, activeProfile)}
            onExportPdf={() => exportAssessmentPdf(doc, activeProfile)}
          />
          <Button onClick={handleSave} disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Penilaian</span>
          </Button>
          <Button variant="secondary" onClick={onNextStep}>
            <span>Lanjut ke Catatan Kelas</span>
          </Button>
        </div>
      </div>

      {/* Saved switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Instrumen tersimpan:</span>
        {assessments.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setDoc(JSON.parse(JSON.stringify(a)))}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
              doc.id === a.id
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {a.subjectName} · {a.kelas}
          </button>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setDoc(createEmptyAssessment(activeProfile, subjects, kbcRef, modules[0]))}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Instrumen Baru</span>
        </Button>
        {doc.id && (
          <Button type="button" variant="ghost" size="sm" onClick={() => handleDelete(doc.id)} className="text-rose-600 hover:text-rose-700">
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus</span>
          </Button>
        )}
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

      {/* Header metadata & AI Trigger */}
      <Surface className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <FieldLabel label="Tautkan Modul Ajar" />
            <Select value={doc.moduleId} onChange={(e) => handleLinkModule(e.target.value)}>
              <option value="">-- Susun Mandiri --</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title} ({m.subjectName} · {m.kelas})
                </option>
              ))}
            </Select>
          </div>
          <div className="lg:col-span-2">
            <FieldLabel label="Judul Paket Penilaian" />
            <Input value={doc.title} onChange={(e) => setDoc({ ...doc, title: e.target.value })} />
          </div>
          <div>
            <FieldLabel label="Kelas" />
            <Select value={doc.kelas} onChange={(e) => setDoc({ ...doc, kelas: e.target.value })}>
              {JENJANG_META[doc.jenjang].kelas.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <FieldLabel label="Tujuan Pembelajaran (Acuan Soal & Kisi-Kisi)" />
            <Textarea
              rows={2}
              value={doc.tujuanPembelajaran}
              onChange={(e) => setDoc({ ...doc, tujuanPembelajaran: e.target.value })}
            />
          </div>
          <div className="flex flex-col justify-between gap-2">
            <div>
              <FieldLabel label="Fokus Panca Cinta" />
              <Select
                value={doc.pancaCinta[0] ?? ''}
                onChange={(e) => setDoc({ ...doc, pancaCinta: e.target.value ? [e.target.value] : [] })}
              >
                {kbcRef.pancaCinta.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-center justify-between gap-2">
              {doc.isAiDraft ? (
                <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  Draf AI — mohon periksa kembali
                </span>
              ) : (
                <span />
              )}
              <Button type="button" variant="secondary" disabled={aiBusy} onClick={handleAiGenerate}>
                {aiBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Susun Paket Penilaian dengan AI</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          {[
            { key: 'kisi', label: `Kisi-Kisi Soal (${doc.kisiKisi.length})` },
            { key: 'pg', label: `Pilihan Ganda (${doc.soalPg.length})` },
            { key: 'isian_uraian', label: `Isian & Uraian (${doc.soalIsian.length + doc.soalUraian.length})` },
            { key: 'sikap_rubrik', label: 'Sikap KBC, Rubrik & Proyek' },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setSubTab(t.key as typeof subTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                subTab === t.key
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Surface>

      {/* SUBTAB 1: KISI-KISI */}
      {subTab === 'kisi' && (
        <Surface className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Tabel Kisi-Kisi Soal</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setDoc({
                  ...doc,
                  kisiKisi: [
                    ...doc.kisiKisi,
                    {
                      id: `kk-${Date.now()}`,
                      tp: doc.tujuanPembelajaran,
                      indikator: '',
                      bentuk: 'PG',
                      level: 'L2 (Penerapan)',
                      noSoal: String(doc.kisiKisi.length + 1),
                    },
                  ],
                })
              }
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Baris</span>
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-3 w-64">Tujuan Pembelajaran</th>
                  <th className="py-3 px-3">Indikator Soal</th>
                  <th className="py-3 px-3 w-28">Bentuk</th>
                  <th className="py-3 px-3 w-40">Level Kognitif</th>
                  <th className="py-3 px-3 w-24">No. Soal</th>
                  <th className="py-3 px-3 w-12 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {doc.kisiKisi.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="py-2.5 px-3">
                      <Textarea
                        rows={2}
                        className="text-xs"
                        value={row.tp}
                        onChange={(e) => {
                          const next = [...doc.kisiKisi];
                          next[idx] = { ...row, tp: e.target.value };
                          setDoc({ ...doc, kisiKisi: next });
                        }}
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <Textarea
                        rows={2}
                        className="text-xs"
                        value={row.indikator}
                        onChange={(e) => {
                          const next = [...doc.kisiKisi];
                          next[idx] = { ...row, indikator: e.target.value };
                          setDoc({ ...doc, kisiKisi: next });
                        }}
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <Select
                        className="h-9 text-xs"
                        value={row.bentuk}
                        onChange={(e) => {
                          const next = [...doc.kisiKisi];
                          next[idx] = { ...row, bentuk: e.target.value as KisiKisiRow['bentuk'] };
                          setDoc({ ...doc, kisiKisi: next });
                        }}
                      >
                        <option value="PG">PG</option>
                        <option value="Isian">Isian</option>
                        <option value="Uraian">Uraian</option>
                        <option value="Praktik">Praktik</option>
                      </Select>
                    </td>
                    <td className="py-2.5 px-3">
                      <Select
                        className="h-9 text-xs"
                        value={row.level}
                        onChange={(e) => {
                          const next = [...doc.kisiKisi];
                          next[idx] = { ...row, level: e.target.value as KisiKisiRow['level'] };
                          setDoc({ ...doc, kisiKisi: next });
                        }}
                      >
                        <option value="L1 (Pemahaman)">L1 (Pemahaman)</option>
                        <option value="L2 (Penerapan)">L2 (Penerapan)</option>
                        <option value="L3 (Penalaran)">L3 (Penalaran)</option>
                      </Select>
                    </td>
                    <td className="py-2.5 px-3">
                      <Input
                        className="h-9 text-xs font-mono-num"
                        value={row.noSoal}
                        onChange={(e) => {
                          const next = [...doc.kisiKisi];
                          next[idx] = { ...row, noSoal: e.target.value };
                          setDoc({ ...doc, kisiKisi: next });
                        }}
                      />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDoc({ ...doc, kisiKisi: doc.kisiKisi.filter((x) => x.id !== row.id) })}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Surface>
      )}

      {/* SUBTAB 2: PILIHAN GANDA */}
      {subTab === 'pg' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Daftar Soal Pilihan Ganda</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setDoc({
                  ...doc,
                  soalPg: [
                    ...doc.soalPg,
                    { id: `pg-${Date.now()}`, soal: '', opsiA: '', opsiB: '', opsiC: '', opsiD: '', kunci: 'A', pembahasan: '' },
                  ],
                })
              }
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Soal PG</span>
            </Button>
          </div>
          {doc.soalPg.map((q, idx) => (
            <Surface key={q.id} className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 font-mono-num">
                  Soal PG Nomor {idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => setDoc({ ...doc, soalPg: doc.soalPg.filter((x) => x.id !== q.id) })}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <Textarea
                rows={2}
                placeholder="Tulis pertanyaan (mendukung teks Arab berharakat)..."
                value={q.soal}
                onChange={(e) => {
                  const next = [...doc.soalPg];
                  next[idx] = { ...q, soal: e.target.value };
                  setDoc({ ...doc, soalPg: next });
                }}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['opsiA', 'opsiB', 'opsiC', 'opsiD'] as const).map((field, oIdx) => (
                  <div key={field} className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 w-5">{['A', 'B', 'C', 'D'][oIdx]}.</span>
                    <Input
                      className="h-9 text-xs"
                      value={q[field]}
                      onChange={(e) => {
                        const next = [...doc.soalPg];
                        next[idx] = { ...q, [field]: e.target.value };
                        setDoc({ ...doc, soalPg: next });
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                <div>
                  <FieldLabel label="Kunci Jawaban" />
                  <Select
                    className="h-9 text-xs"
                    value={q.kunci}
                    onChange={(e) => {
                      const next = [...doc.soalPg];
                      next[idx] = { ...q, kunci: e.target.value as 'A' | 'B' | 'C' | 'D' };
                      setDoc({ ...doc, soalPg: next });
                    }}
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </Select>
                </div>
                <div className="sm:col-span-3">
                  <FieldLabel label="Pembahasan Singkat" />
                  <Input
                    className="h-9 text-xs"
                    value={q.pembahasan}
                    onChange={(e) => {
                      const next = [...doc.soalPg];
                      next[idx] = { ...q, pembahasan: e.target.value };
                      setDoc({ ...doc, soalPg: next });
                    }}
                  />
                </div>
              </div>
            </Surface>
          ))}
        </div>
      )}

      {/* SUBTAB 3: ISIAN & URAIAN */}
      {subTab === 'isian_uraian' && (
        <div className="space-y-6">
          <Surface className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Soal Isian Singkat</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setDoc({
                    ...doc,
                    soalIsian: [...doc.soalIsian, { id: `is-${Date.now()}`, soal: '', kunci: '' }],
                  })
                }
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Isian</span>
              </Button>
            </div>
            {doc.soalIsian.map((q, idx) => (
              <div key={q.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="sm:col-span-7">
                  <FieldLabel label={`Isian ${idx + 1}`} />
                  <Input
                    className="h-9 text-xs"
                    value={q.soal}
                    onChange={(e) => {
                      const next = [...doc.soalIsian];
                      next[idx] = { ...q, soal: e.target.value };
                      setDoc({ ...doc, soalIsian: next });
                    }}
                  />
                </div>
                <div className="sm:col-span-4">
                  <FieldLabel label="Kunci Jawaban" />
                  <Input
                    className="h-9 text-xs"
                    value={q.kunci}
                    onChange={(e) => {
                      const next = [...doc.soalIsian];
                      next[idx] = { ...q, kunci: e.target.value };
                      setDoc({ ...doc, soalIsian: next });
                    }}
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end pt-6">
                  <button
                    type="button"
                    onClick={() => setDoc({ ...doc, soalIsian: doc.soalIsian.filter((x) => x.id !== q.id) })}
                    className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </Surface>

          <Surface className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Soal Uraian HOTS & Pedoman Penskoran</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setDoc({
                    ...doc,
                    soalUraian: [...doc.soalUraian, { id: `ur-${Date.now()}`, soal: '', pedomanSkor: '', skorMaks: 4 }],
                  })
                }
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Uraian</span>
              </Button>
            </div>
            {doc.soalUraian.map((q, idx) => (
              <div key={q.id} className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Uraian {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => setDoc({ ...doc, soalUraian: doc.soalUraian.filter((x) => x.id !== q.id) })}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <Textarea
                  rows={2}
                  className="text-xs"
                  placeholder="Pertanyaan uraian HOTS..."
                  value={q.soal}
                  onChange={(e) => {
                    const next = [...doc.soalUraian];
                    next[idx] = { ...q, soal: e.target.value };
                    setDoc({ ...doc, soalUraian: next });
                  }}
                />
                <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                  <div className="sm:col-span-5">
                    <FieldLabel label="Pedoman Penskoran" />
                    <Input
                      className="h-9 text-xs"
                      value={q.pedomanSkor}
                      onChange={(e) => {
                        const next = [...doc.soalUraian];
                        next[idx] = { ...q, pedomanSkor: e.target.value };
                        setDoc({ ...doc, soalUraian: next });
                      }}
                    />
                  </div>
                  <div>
                    <FieldLabel label="Skor Maks" />
                    <Input
                      type="number"
                      min={1}
                      className="h-9 text-xs font-mono-num"
                      value={q.skorMaks}
                      onChange={(e) => {
                        const next = [...doc.soalUraian];
                        next[idx] = { ...q, skorMaks: Math.max(1, Number(e.target.value) || 4) };
                        setDoc({ ...doc, soalUraian: next });
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </Surface>
        </div>
      )}

      {/* SUBTAB 4: SIKAP KBC, RUBRIK & PROYEK */}
      {subTab === 'sikap_rubrik' && (
        <div className="space-y-6">
          <Surface className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Lembar Observasi Sikap / Akhlak (Panca Cinta & DPL)
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setDoc({
                    ...doc,
                    observasiSikap: [
                      ...doc.observasiSikap,
                      { id: `obs-${Date.now()}`, aspekKbcDpl: doc.pancaCinta[0] || 'Cinta Ilmu', indikator: '', skala: '1-4' },
                    ],
                  })
                }
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Aspek</span>
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-3 px-3 w-56">Aspek Panca Cinta / DPL</th>
                    <th className="py-3 px-3">Indikator Perilaku yang Diamati</th>
                    <th className="py-3 px-3 w-48">Skala Penilaian</th>
                    <th className="py-3 px-3 w-12 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {doc.observasiSikap.map((row, idx) => (
                    <tr key={row.id} className="align-top">
                      <td className="py-2.5 px-3">
                        <Input
                          className="h-9 text-xs"
                          value={row.aspekKbcDpl}
                          onChange={(e) => {
                            const next = [...doc.observasiSikap];
                            next[idx] = { ...row, aspekKbcDpl: e.target.value };
                            setDoc({ ...doc, observasiSikap: next });
                          }}
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <Textarea
                          rows={2}
                          className="text-xs"
                          value={row.indikator}
                          onChange={(e) => {
                            const next = [...doc.observasiSikap];
                            next[idx] = { ...row, indikator: e.target.value };
                            setDoc({ ...doc, observasiSikap: next });
                          }}
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <Input
                          className="h-9 text-xs"
                          value={row.skala}
                          onChange={(e) => {
                            const next = [...doc.observasiSikap];
                            next[idx] = { ...row, skala: e.target.value };
                            setDoc({ ...doc, observasiSikap: next });
                          }}
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setDoc({ ...doc, observasiSikap: doc.observasiSikap.filter((x) => x.id !== row.id) })
                          }
                          className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>

          <RichTextEditor
            label="Rubrik Penilaian Keterampilan / Proyek"
            value={doc.rubrikHtml}
            onChange={(html) => setDoc({ ...doc, rubrikHtml: html })}
            contextInfo={contextInfo}
            isAiDraft={doc.isAiDraft}
            isArabicSubject={doc.isArabicSubject}
            pancaCintaOptions={pancaCintaNames}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <RichTextEditor
              label="Instrumen Penilaian Diri Siswa"
              value={doc.penilaianDiriHtml}
              onChange={(html) => setDoc({ ...doc, penilaianDiriHtml: html })}
              contextInfo={contextInfo}
              isAiDraft={doc.isAiDraft}
              isArabicSubject={doc.isArabicSubject}
              pancaCintaOptions={pancaCintaNames}
            />
            <RichTextEditor
              label="Instrumen Penilaian Teman Sejawat"
              value={doc.penilaianSejawatHtml}
              onChange={(html) => setDoc({ ...doc, penilaianSejawatHtml: html })}
              contextInfo={contextInfo}
              isAiDraft={doc.isAiDraft}
              isArabicSubject={doc.isArabicSubject}
              pancaCintaOptions={pancaCintaNames}
            />
          </div>
          <RichTextEditor
            label="Panduan Penilaian Proyek / Praktik / Unjuk Kerja"
            value={doc.penilaianProyekHtml}
            onChange={(html) => setDoc({ ...doc, penilaianProyekHtml: html })}
            contextInfo={contextInfo}
            isAiDraft={doc.isAiDraft}
            isArabicSubject={doc.isArabicSubject}
            pancaCintaOptions={pancaCintaNames}
          />
        </div>
      )}
    </div>
  );
}
