import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarRange, CheckCircle2, Loader2, RefreshCw, Save } from 'lucide-react';
import { Button, Input, Surface } from './ui';
import { ExportToolbar } from './ExportToolbar';
import { api } from '../lib/api';
import { getPromesWeekGrid } from '../lib/calendarMath';
import { exportPromesDocx, exportPromesPdf } from '../lib/exportDoc';
import type {
  CalendarDoc,
  DocFontFamily,
  DocTemplateStyle,
  PromesDoc,
  PromesRow,
  ProtaDoc,
  TeacherProfile,
} from '../types/sipar';

interface PromesViewProps {
  activeProfile: TeacherProfile | undefined;
  calendars: CalendarDoc[];
  selectedCalendarId: string | null;
  protaDocs: ProtaDoc[];
  selectedProtaId: string | null;
  promesDocs: PromesDoc[];
  onRefreshPromes: () => Promise<void>;
  onNextStep: () => void;
}

function buildRowsFromProta(
  prota: ProtaDoc | undefined,
  calendar: CalendarDoc | undefined,
  semester: 1 | 2
): PromesRow[] {
  if (!prota) return [];
  const items = prota.items.filter((i) => i.semester === semester);
  const grid = getPromesWeekGrid(calendar, semester);
  const activeSlots = grid.months.flatMap((m) => m.weeks).filter((w) => !w.isBlocked);
  let slotCursor = 0;
  const jpPerWeek = Math.max(1, prota.jpPerWeek || 2);

  return items.map((it) => {
    const neededWeeks = Math.max(1, Math.round(it.jp / jpPerWeek));
    const weeks: Record<string, boolean> = {};
    for (let k = 0; k < neededWeeks && slotCursor < activeSlots.length; k++) {
      weeks[activeSlots[slotCursor].key] = true;
      slotCursor++;
    }
    return {
      id: `pr-${it.id}`,
      bab: it.bab,
      tujuanPembelajaran: it.tujuanPembelajaran,
      jp: it.jp,
      weeks,
      keterangan: '',
    };
  });
}

export function PromesView({
  activeProfile,
  calendars,
  selectedCalendarId,
  protaDocs,
  selectedProtaId,
  promesDocs,
  onRefreshPromes,
  onNextStep,
}: PromesViewProps) {
  const [semester, setSemester] = useState<1 | 2>(1);
  const activeCal = calendars.find((c) => c.id === selectedCalendarId) || calendars[0];
  const activeProta = protaDocs.find((p) => p.id === selectedProtaId) || protaDocs[0];

  const [doc, setDoc] = useState<PromesDoc>(() => {
    const existing = promesDocs.find(
      (d) => d.semester === 1 && (!activeProta || d.protaId === activeProta.id)
    );
    if (existing) return JSON.parse(JSON.stringify(existing));
    return {
      id: '',
      profileId: activeProfile?.id ?? '',
      protaId: activeProta?.id ?? '',
      calendarId: activeCal?.id ?? '',
      title: `Program Semester 1 — ${activeProta?.subjectName ?? 'Mapel'}`,
      subjectName: activeProta?.subjectName ?? "Al-Qur'an Hadis",
      jenjang: activeProta?.jenjang ?? activeProfile?.jenjang ?? 'MTs',
      fase: activeProta?.fase ?? 'Fase D',
      kelas: activeProta?.kelas ?? 'Kelas 7',
      semester: 1,
      rows: buildRowsFromProta(activeProta, activeCal, 1),
      updatedAt: new Date().toISOString(),
    };
  });

  const [templateStyle, setTemplateStyle] = useState<DocTemplateStyle>('kop_madrasah');
  const [fontFamily, setFontFamily] = useState<DocFontFamily>('times');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const switchSemester = (smt: 1 | 2) => {
    setSemester(smt);
    const existing = promesDocs.find(
      (d) => d.semester === smt && (!activeProta || d.protaId === activeProta.id)
    );
    if (existing) {
      setDoc(JSON.parse(JSON.stringify(existing)));
    } else {
      setDoc({
        id: '',
        profileId: activeProfile?.id ?? '',
        protaId: activeProta?.id ?? '',
        calendarId: activeCal?.id ?? '',
        title: `Program Semester ${smt} — ${activeProta?.subjectName ?? 'Mapel'}`,
        subjectName: activeProta?.subjectName ?? "Al-Qur'an Hadis",
        jenjang: activeProta?.jenjang ?? activeProfile?.jenjang ?? 'MTs',
        fase: activeProta?.fase ?? 'Fase D',
        kelas: activeProta?.kelas ?? 'Kelas 7',
        semester: smt,
        rows: buildRowsFromProta(activeProta, activeCal, smt),
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const grid = useMemo(() => getPromesWeekGrid(activeCal, semester), [activeCal, semester]);
  const flatWeeks = useMemo(() => grid.months.flatMap((m) => m.weeks), [grid]);
  const activeSlotKeys = useMemo(() => flatWeeks.filter((w) => !w.isBlocked).map((w) => w.key), [flatWeeks]);

  const toggleWeek = (rowIdx: number, weekKey: string, isBlocked: boolean) => {
    if (isBlocked) return;
    const nextRows = [...doc.rows];
    const row = nextRows[rowIdx];
    nextRows[rowIdx] = {
      ...row,
      weeks: { ...row.weeks, [weekKey]: !row.weeks[weekKey] },
    };
    setDoc({ ...doc, rows: nextRows });
  };

  const shiftRowWeeks = (rowIdx: number, delta: -1 | 1) => {
    const row = doc.rows[rowIdx];
    const nextWeeks: Record<string, boolean> = {};
    Object.entries(row.weeks).forEach(([k, val]) => {
      if (!val) return;
      const pos = activeSlotKeys.indexOf(k);
      if (pos !== -1) {
        const targetPos = Math.min(activeSlotKeys.length - 1, Math.max(0, pos + delta));
        nextWeeks[activeSlotKeys[targetPos]] = true;
      }
    });
    const nextRows = [...doc.rows];
    nextRows[rowIdx] = { ...row, weeks: nextWeeks };
    setDoc({ ...doc, rows: nextRows });
  };

  const syncFromProta = () => {
    setDoc({
      ...doc,
      protaId: activeProta?.id ?? doc.protaId,
      calendarId: activeCal?.id ?? doc.calendarId,
      subjectName: activeProta?.subjectName ?? doc.subjectName,
      jenjang: activeProta?.jenjang ?? doc.jenjang,
      fase: activeProta?.fase ?? doc.fase,
      kelas: activeProta?.kelas ?? doc.kelas,
      rows: buildRowsFromProta(activeProta, activeCal, semester),
    });
    setNotice(`Matriks Promes Semester ${semester} berhasil diturunkan ulang dari Prota & Kalender.`);
  };

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.savePromes({ ...doc, semester, profileId: activeProfile?.id ?? doc.profileId });
      setDoc(res.item);
      await onRefreshPromes();
      setNotice(`Program Semester ${semester === 1 ? 'Ganjil' : 'Genap'} berhasil disimpan.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan Promes.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarRange className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Program Semester (Promes)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Matriks pelaksanaan per minggu. Kolom abu-abu otomatis diblokir berdasarkan minggu tidak efektif di Kalender.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportToolbar
            templateStyle={templateStyle}
            fontFamily={fontFamily}
            onChangeTemplate={setTemplateStyle}
            onChangeFont={setFontFamily}
            onExportDocx={() => exportPromesDocx(doc, activeCal, activeProfile, templateStyle, fontFamily)}
            onExportPdf={() => exportPromesPdf(doc, activeCal, activeProfile, templateStyle, fontFamily)}
          />
          <Button onClick={handleSave} disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Promes</span>
          </Button>
          <Button variant="secondary" onClick={onNextStep}>
            <span>Lanjut ke ATP</span>
          </Button>
        </div>
      </div>

      {/* Semester Toggle & Sync */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => switchSemester(1)}
            className={`px-4 py-2 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
              semester === 1
                ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Semester 1 (Ganjil)
          </button>
          <button
            type="button"
            onClick={() => switchSemester(2)}
            className={`px-4 py-2 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
              semester === 2
                ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Semester 2 (Genap)
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {doc.subjectName} · {doc.jenjang} · {doc.kelas}
          </span>
          <Button variant="outline" size="sm" onClick={syncFromProta}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tarik Ulang dari Prota</span>
          </Button>
        </div>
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

      {/* Matrix Table */}
      <Surface className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                <th rowSpan={2} className="py-2.5 px-3 text-left min-w-[200px] border-r border-slate-200 dark:border-slate-700">
                  Bab / Materi Pokok
                </th>
                <th rowSpan={2} className="py-2.5 px-2 text-center w-14 border-r border-slate-200 dark:border-slate-700">
                  JP
                </th>
                <th rowSpan={2} className="py-2.5 px-2 text-center w-20 border-r border-slate-200 dark:border-slate-700">
                  Geser
                </th>
                {grid.months.map((m) => (
                  <th
                    key={m.monthKey}
                    colSpan={m.weeks.length}
                    className="py-2 px-1 text-center font-semibold border-r border-slate-200 dark:border-slate-700 text-emerald-900 dark:text-emerald-300"
                  >
                    {m.monthLabel.split(' ')[0]}
                  </th>
                ))}
                <th rowSpan={2} className="py-2.5 px-3 text-left min-w-[130px]">
                  Keterangan
                </th>
              </tr>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                {flatWeeks.map((w) => (
                  <th
                    key={w.key}
                    title={w.isBlocked ? w.reason : `${w.monthLabel} Minggu ${w.weekNum}`}
                    className={`py-1.5 w-7 text-center font-mono-num border-r border-slate-200 dark:border-slate-700 ${
                      w.isBlocked ? 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400' : ''
                    }`}
                  >
                    {w.weekNum}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {doc.rows.length === 0 ? (
                <tr>
                  <td colSpan={4 + flatWeeks.length} className="py-8 text-center text-slate-500">
                    Belum ada Bab pada Semester {semester} di Prota. Tambahkan Bab di Prota lalu klik "Tarik Ulang dari Prota".
                  </td>
                </tr>
              ) : (
                doc.rows.map((row, rIdx) => (
                  <tr key={row.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-2 px-3 font-medium text-slate-900 dark:text-white border-r border-slate-200 dark:border-slate-800">
                      {row.bab}
                    </td>
                    <td className="py-2 px-2 text-center font-mono-num border-r border-slate-200 dark:border-slate-800">
                      {row.jp}
                    </td>
                    <td className="py-2 px-1 text-center border-r border-slate-200 dark:border-slate-800">
                      <div className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          title="Geser 1 minggu ke kiri"
                          onClick={() => shiftRowWeeks(rIdx, -1)}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <ArrowLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Geser 1 minggu ke kanan"
                          onClick={() => shiftRowWeeks(rIdx, 1)}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    {flatWeeks.map((w) => {
                      const checked = !w.isBlocked && Boolean(row.weeks[w.key]);
                      return (
                        <td
                          key={w.key}
                          onClick={() => toggleWeek(rIdx, w.key, w.isBlocked)}
                          title={w.isBlocked ? `Diblokir: ${w.reason}` : `Klik untuk menandai ${w.monthLabel} M${w.weekNum}`}
                          className={`text-center border-r border-slate-200 dark:border-slate-800 select-none ${
                            w.isBlocked
                              ? 'bg-slate-200 dark:bg-slate-800 cursor-not-allowed'
                              : checked
                              ? 'bg-emerald-600 text-white font-bold cursor-pointer hover:bg-emerald-700'
                              : 'cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                          }`}
                        >
                          {checked ? '✓' : ''}
                        </td>
                      );
                    })}
                    <td className="py-1.5 px-2">
                      <Input
                        value={row.keterangan}
                        onChange={(e) => {
                          const next = [...doc.rows];
                          next[rIdx] = { ...row, keterangan: e.target.value };
                          setDoc({ ...doc, rows: next });
                        }}
                        className="h-7 text-xs"
                        placeholder="Catatan..."
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  );
}
