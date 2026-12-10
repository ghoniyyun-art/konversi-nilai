import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardList, Loader2, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { Button, FieldLabel, Input, Select, Surface, Textarea } from './ui';
import { ExportToolbar } from './ExportToolbar';
import { api } from '../lib/api';
import { exportProtaDocx, exportProtaPdf } from '../lib/exportDoc';
import {
  JENJANG_META,
  type CalendarDoc,
  type CapaianPembelajaran,
  type DocFontFamily,
  type DocTemplateStyle,
  type Jenjang,
  type KbcReferenceData,
  type ProtaDoc,
  type ProtaItem,
  type Subject,
  type TeacherProfile,
} from '../types/sipar';

interface ProtaViewProps {
  activeProfile: TeacherProfile | undefined;
  subjects: Subject[];
  cpItems: CapaianPembelajaran[];
  kbcRef: KbcReferenceData;
  calendars: CalendarDoc[];
  selectedCalendarId: string | null;
  protaDocs: ProtaDoc[];
  selectedProtaId: string | null;
  onSelectProta: (id: string) => void;
  onRefreshProta: () => Promise<void>;
  onNextStep: () => void;
}

export function ProtaView({
  activeProfile,
  subjects,
  cpItems,
  kbcRef,
  calendars,
  selectedCalendarId,
  protaDocs,
  selectedProtaId,
  onSelectProta,
  onRefreshProta,
  onNextStep,
}: ProtaViewProps) {
  const defaultJenjang = activeProfile?.jenjang ?? 'MTs';
  const defaultCalendar = calendars.find((c) => c.id === selectedCalendarId) || calendars[0];

  const initialDoc = useMemo<ProtaDoc>(() => {
    const found = protaDocs.find((p) => p.id === selectedProtaId) || protaDocs[0];
    if (found) return JSON.parse(JSON.stringify(found));
    return {
      id: '',
      profileId: activeProfile?.id ?? '',
      calendarId: defaultCalendar?.id ?? '',
      title: `Program Tahunan ${subjects[0]?.name ?? "Al-Qur'an Hadis"}`,
      subjectName: subjects[0]?.name ?? "Al-Qur'an Hadis",
      jenjang: defaultJenjang,
      fase: JENJANG_META[defaultJenjang].fasi[0],
      kelas: JENJANG_META[defaultJenjang].kelas[0],
      jpPerWeek: subjects[0]?.jpPerWeek ?? 2,
      items: [
        {
          id: `pi-${Date.now()}`,
          semester: 1,
          bab: 'Bab 1: Pemahaman Dasar & Nilai Kasih Sayang',
          tujuanPembelajaran: 'Peserta didik mampu memahami konsep pokok materi serta mengaitkannya dengan rasa syukur dan kasih sayang.',
          jp: 12,
          pancaCinta: [kbcRef.pancaCinta[0]?.name ?? 'Cinta Allah Swt. dan Rasul-Nya'],
          dpl: [kbcRef.dplList[0]?.name ?? 'Keimanan dan Ketakwaan kepada Tuhan YME'],
        },
      ],
      updatedAt: new Date().toISOString(),
    };
  }, [protaDocs, selectedProtaId, activeProfile, defaultCalendar, subjects, defaultJenjang, kbcRef]);

  const [doc, setDoc] = useState<ProtaDoc>(initialDoc);
  const [templateStyle, setTemplateStyle] = useState<DocTemplateStyle>('kop_madrasah');
  const [fontFamily, setFontFamily] = useState<DocFontFamily>('times');
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const linkedCal = calendars.find((c) => c.id === doc.calendarId) || defaultCalendar;

  const calMetrics = useMemo(() => {
    if (!linkedCal) {
      return { sem1Weeks: 18, sem2Weeks: 18, totalWeeks: 36 };
    }
    const sem1Weeks = linkedCal.monthRows.filter((r) => r.semester === 1).reduce((a, b) => a + b.effectiveWeeks, 0);
    const sem2Weeks = linkedCal.monthRows.filter((r) => r.semester === 2).reduce((a, b) => a + b.effectiveWeeks, 0);
    return { sem1Weeks, sem2Weeks, totalWeeks: sem1Weeks + sem2Weeks };
  }, [linkedCal]);

  const targetSem1Jp = calMetrics.sem1Weeks * doc.jpPerWeek;
  const targetSem2Jp = calMetrics.sem2Weeks * doc.jpPerWeek;
  const targetTotalJp = calMetrics.totalWeeks * doc.jpPerWeek;

  const currentSem1Jp = doc.items.filter((i) => i.semester === 1).reduce((a, b) => a + Number(b.jp || 0), 0);
  const currentSem2Jp = doc.items.filter((i) => i.semester === 2).reduce((a, b) => a + Number(b.jp || 0), 0);
  const currentTotalJp = currentSem1Jp + currentSem2Jp;
  const jpDiff = currentTotalJp - targetTotalJp;

  const handleSubjectSelect = (name: string) => {
    const found = subjects.find((s) => s.name === name);
    setDoc({
      ...doc,
      subjectName: name,
      jpPerWeek: found?.jpPerWeek ?? doc.jpPerWeek,
      title: `Program Tahunan ${name}`,
    });
  };

  const handleJenjangSelect = (j: Jenjang) => {
    setDoc({
      ...doc,
      jenjang: j,
      fase: JENJANG_META[j].fasi[0],
      kelas: JENJANG_META[j].kelas[0],
    });
  };

  const handleAiSuggest = async () => {
    setAiBusy(true);
    setError(null);
    setNotice(null);
    try {
      const relevantCps = cpItems
        .filter((c) => c.subjectName === doc.subjectName && (c.jenjang === doc.jenjang || c.fase === doc.fase))
        .map((c) => `${c.elemen}: ${c.cpText}`);

      const suggested = await api.aiProtaSuggest({
        subjectName: doc.subjectName,
        jenjang: doc.jenjang,
        fase: doc.fase,
        kelas: doc.kelas,
        totalTargetJp: targetTotalJp,
        sem1TargetJp: targetSem1Jp,
        sem2TargetJp: targetSem2Jp,
        cpTexts: relevantCps,
        pancaCintaNames: kbcRef.pancaCinta.map((p) => p.name),
        dplNames: kbcRef.dplList.map((d) => d.name),
      });

      const items: ProtaItem[] = suggested.items.map((it, i) => ({
        id: `pi-${Date.now()}-${i}`,
        semester: Number(it.semester) === 2 ? 2 : 1,
        bab: it.bab,
        tujuanPembelajaran: it.tujuanPembelajaran,
        jp: Number(it.jp) || 4,
        pancaCinta: it.pancaCinta?.slice(0, 2) || [],
        dpl: it.dpl?.slice(0, 3) || [],
      }));

      setDoc({ ...doc, items });
      setNotice('Draf Prota berhasil disusun AI dari CP & Panca Cinta — mohon periksa dan sesuaikan alokasi JP.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyusun rekomendasi Prota.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.saveProta({ ...doc, profileId: activeProfile?.id ?? doc.profileId });
      setDoc(res.item);
      onSelectProta(res.item.id);
      await onRefreshProta();
      setNotice('Program Tahunan (Prota) berhasil disimpan.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan Prota.');
    } finally {
      setBusy(false);
    }
  };

  const addRow = (semester: 1 | 2) => {
    setDoc({
      ...doc,
      items: [
        ...doc.items,
        {
          id: `pi-${Date.now()}`,
          semester,
          bab: 'Bab Baru',
          tujuanPembelajaran: '',
          jp: doc.jpPerWeek * 2,
          pancaCinta: [kbcRef.pancaCinta[0]?.name ?? 'Cinta Ilmu'],
          dpl: [kbcRef.dplList[2]?.name ?? 'Penalaran Kritis'],
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Program Tahunan (Prota)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Distribusi Bab dan JP satu tahun ajaran yang divalidasi otomatis terhadap minggu efektif kalender.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportToolbar
            templateStyle={templateStyle}
            fontFamily={fontFamily}
            onChangeTemplate={setTemplateStyle}
            onChangeFont={setFontFamily}
            onExportDocx={() => exportProtaDocx(doc, activeProfile, templateStyle, fontFamily)}
            onExportPdf={() => exportProtaPdf(doc, activeProfile, templateStyle, fontFamily)}
          />
          <Button onClick={handleSave} disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Prota</span>
          </Button>
          <Button variant="secondary" onClick={onNextStep}>
            <span>Lanjut ke Promes</span>
          </Button>
        </div>
      </div>

      {/* Prota Selector */}
      {protaDocs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Prota tersimpan:</span>
          {protaDocs.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setDoc(JSON.parse(JSON.stringify(p)));
                onSelectProta(p.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                doc.id === p.id
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              {p.subjectName} · {p.kelas}
            </button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setDoc({
                ...doc,
                id: '',
                title: `Program Tahunan Baru`,
              })
            }
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Prota Baru</span>
          </Button>
        </div>
      )}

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

      {/* Parameters + Validation Summary */}
      <Surface className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <FieldLabel label="Mata Pelajaran" />
            <Select value={doc.subjectName} onChange={(e) => handleSubjectSelect(e.target.value)}>
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel label="Jenjang" />
            <Select value={doc.jenjang} onChange={(e) => handleJenjangSelect(e.target.value as Jenjang)}>
              <option value="RA">RA</option>
              <option value="MI">MI</option>
              <option value="MTs">MTs</option>
              <option value="MA">MA</option>
            </Select>
          </div>
          <div>
            <FieldLabel label="Fase" />
            <Select value={doc.fase} onChange={(e) => setDoc({ ...doc, fase: e.target.value })}>
              {JENJANG_META[doc.jenjang].fasi.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </Select>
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
          <div>
            <FieldLabel label="Alokasi JP / Pekan" />
            <Input
              type="number"
              min={1}
              max={16}
              value={doc.jpPerWeek}
              onChange={(e) => setDoc({ ...doc, jpPerWeek: Math.max(1, Number(e.target.value) || 2) })}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="text-slate-600 dark:text-slate-400">
              Acuan Kalender: <strong className="text-slate-900 dark:text-white font-mono-num">{calMetrics.totalWeeks} minggu efektif</strong> ({calMetrics.sem1Weeks} Smt 1 + {calMetrics.sem2Weeks} Smt 2)
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              Target JP: <strong className="text-slate-900 dark:text-white font-mono-num">{targetTotalJp} JP</strong> ({targetSem1Jp} + {targetSem2Jp})
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              Terisi: <strong className="font-mono-num text-emerald-700 dark:text-emerald-400">{currentTotalJp} JP</strong>
            </span>
          </div>
          <Button type="button" variant="secondary" disabled={aiBusy} onClick={handleAiSuggest}>
            {aiBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>Susun Prota dengan AI (dari CP)</span>
          </Button>
        </div>

        {/* Validation Warning */}
        {jpDiff !== 0 ? (
          <div className="px-3.5 py-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Selisih JP terdeteksi: Total Prota ({currentTotalJp} JP) {jpDiff > 0 ? `lebih ${jpDiff} JP` : `kurang ${Math.abs(jpDiff)} JP`} dari target Kalender Pendidikan ({targetTotalJp} JP). Sesuaikan JP per bab agar seimbang.
            </span>
          </div>
        ) : (
          <div className="px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Validasi JP tepat: Total {currentTotalJp} JP sesuai dengan {calMetrics.totalWeeks} minggu efektif x {doc.jpPerWeek} JP/pekan.</span>
          </div>
        )}
      </Surface>

      {/* Prota Table */}
      <Surface className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Daftar Bab / Lingkup Materi ({doc.items.length} baris)
          </h2>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => addRow(1)}>
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Bab Smt 1</span>
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => addRow(2)}>
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Bab Smt 2</span>
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-3 px-3 w-24">Semester</th>
                <th className="py-3 px-3 w-56">Bab / Lingkup Materi</th>
                <th className="py-3 px-3">Tujuan Pembelajaran</th>
                <th className="py-3 px-3 w-52">Panca Cinta & DPL</th>
                <th className="py-3 px-3 w-24 text-right">JP</th>
                <th className="py-3 px-3 w-12 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {doc.items.map((item, idx) => (
                <tr key={item.id} className="align-top">
                  <td className="py-2.5 px-3">
                    <Select
                      className="h-9 text-xs"
                      value={String(item.semester)}
                      onChange={(e) => {
                        const next = [...doc.items];
                        next[idx] = { ...item, semester: Number(e.target.value) === 2 ? 2 : 1 };
                        setDoc({ ...doc, items: next });
                      }}
                    >
                      <option value="1">Smt 1</option>
                      <option value="2">Smt 2</option>
                    </Select>
                  </td>
                  <td className="py-2.5 px-3">
                    <Textarea
                      rows={2}
                      className="text-xs"
                      value={item.bab}
                      onChange={(e) => {
                        const next = [...doc.items];
                        next[idx] = { ...item, bab: e.target.value };
                        setDoc({ ...doc, items: next });
                      }}
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <Textarea
                      rows={2}
                      className="text-xs"
                      value={item.tujuanPembelajaran}
                      onChange={(e) => {
                        const next = [...doc.items];
                        next[idx] = { ...item, tujuanPembelajaran: e.target.value };
                        setDoc({ ...doc, items: next });
                      }}
                    />
                  </td>
                  <td className="py-2.5 px-3 space-y-1.5">
                    <Select
                      className="h-8 text-xs"
                      value={item.pancaCinta[0] ?? ''}
                      onChange={(e) => {
                        const next = [...doc.items];
                        next[idx] = { ...item, pancaCinta: e.target.value ? [e.target.value] : [] };
                        setDoc({ ...doc, items: next });
                      }}
                    >
                      <option value="">Pilih Panca Cinta...</option>
                      {kbcRef.pancaCinta.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </Select>
                    <Select
                      className="h-8 text-xs"
                      value={item.dpl[0] ?? ''}
                      onChange={(e) => {
                        const next = [...doc.items];
                        next[idx] = { ...item, dpl: e.target.value ? [e.target.value] : [] };
                        setDoc({ ...doc, items: next });
                      }}
                    >
                      <option value="">Pilih DPL utama...</option>
                      {kbcRef.dplList.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="py-2.5 px-3">
                    <Input
                      type="number"
                      min={1}
                      max={60}
                      className="h-9 text-right font-mono-num text-xs"
                      value={item.jp}
                      onChange={(e) => {
                        const next = [...doc.items];
                        next[idx] = { ...item, jp: Math.max(1, Number(e.target.value) || 0) };
                        setDoc({ ...doc, items: next });
                      }}
                    />
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDoc({ ...doc, items: doc.items.filter((x) => x.id !== item.id) })}
                      className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Hapus baris"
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
    </div>
  );
}
