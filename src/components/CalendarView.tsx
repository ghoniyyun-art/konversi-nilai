import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { Button, FieldLabel, Input, Select, Surface } from './ui';
import { ExportToolbar } from './ExportToolbar';
import { api } from '../lib/api';
import {
  computeEffectiveMonthRows,
  formatMonthLabel,
  isDateEffective,
  toDateStr,
} from '../lib/calendarMath';
import { exportCalendarDocx, exportCalendarPdf } from '../lib/exportDoc';
import {
  DEFAULT_CALENDAR_EVENTS,
  type CalendarDoc,
  type CalendarEvent,
  type CalendarEventType,
  type DocFontFamily,
  type DocTemplateStyle,
  type Jenjang,
  type TeacherProfile,
} from '../types/sipar';

interface CalendarViewProps {
  activeProfile: TeacherProfile | undefined;
  calendars: CalendarDoc[];
  selectedCalendarId: string | null;
  onSelectCalendar: (id: string) => void;
  onRefreshCalendars: () => Promise<void>;
  onNextStep: () => void;
}

function makeDefaultCalendar(profile: TeacherProfile | undefined): CalendarDoc {
  const workdays = profile?.defaultWorkdays ?? 6;
  const sem1Start = '2025-07-14';
  const sem1End = '2025-12-20';
  const sem2Start = '2026-01-05';
  const sem2End = '2026-06-20';
  const events = DEFAULT_CALENDAR_EVENTS;
  return {
    id: '',
    profileId: profile?.id ?? '',
    title: `Kalender Pendidikan ${profile?.academicYear ?? '2025/2026'}`,
    academicYear: profile?.academicYear ?? '2025/2026',
    jenjang: profile?.jenjang ?? 'MTs',
    workdaysPerWeek: workdays,
    sem1Start,
    sem1End,
    sem2Start,
    sem2End,
    events,
    monthRows: computeEffectiveMonthRows(sem1Start, sem1End, sem2Start, sem2End, workdays, events),
    updatedAt: new Date().toISOString(),
  };
}

export function CalendarView({
  activeProfile,
  calendars,
  selectedCalendarId,
  onSelectCalendar,
  onRefreshCalendars,
  onNextStep,
}: CalendarViewProps) {
  const initial = useMemo(() => {
    const found = calendars.find((c) => c.id === selectedCalendarId) || calendars[0];
    return found ? JSON.parse(JSON.stringify(found)) : makeDefaultCalendar(activeProfile);
  }, [calendars, selectedCalendarId, activeProfile]);

  const [cal, setCal] = useState<CalendarDoc>(initial);
  const [templateStyle, setTemplateStyle] = useState<DocTemplateStyle>('kop_madrasah');
  const [fontFamily, setFontFamily] = useState<DocFontFamily>('times');
  const [viewMonthIdx, setViewMonthIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // New event form
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState<CalendarEventType>('libur_madrasah');
  const [evStart, setEvStart] = useState('2025-08-18');
  const [evEnd, setEvEnd] = useState('2025-08-18');
  const [evEffective, setEvEffective] = useState(false);

  const recompute = (next: CalendarDoc, resetManual = false): CalendarDoc => {
    const rows = computeEffectiveMonthRows(
      next.sem1Start,
      next.sem1End,
      next.sem2Start,
      next.sem2End,
      next.workdaysPerWeek,
      next.events,
      resetManual ? [] : next.monthRows
    );
    return { ...next, monthRows: rows };
  };

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const saved = await api.saveCalendar({ ...cal, profileId: activeProfile?.id ?? cal.profileId });
      setCal(saved.calendar);
      onSelectCalendar(saved.calendar.id);
      await onRefreshCalendars();
      setNotice('Kalender pendidikan & rincian minggu efektif berhasil disimpan.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kalender.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evStart || !evEnd) return;
    const newEv: CalendarEvent = {
      id: `ev-${Date.now()}`,
      title: evTitle.trim(),
      type: evType,
      startDate: evStart,
      endDate: evEnd < evStart ? evStart : evEnd,
      isEffective: evEffective,
    };
    const next = recompute({ ...cal, events: [...cal.events, newEv].sort((a, b) => a.startDate.localeCompare(b.startDate)) });
    setCal(next);
    setEvTitle('');
  };

  const handleRemoveEvent = (id: string) => {
    const next = recompute({ ...cal, events: cal.events.filter((e) => e.id !== id) });
    setCal(next);
  };

  const activeMonth = cal.monthRows[viewMonthIdx] || cal.monthRows[0];

  const calendarDays = useMemo(() => {
    if (!activeMonth) return [];
    const [y, m] = activeMonth.monthKey.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const mondayOffset = (firstDay.getDay() + 6) % 7; // Mon=0..Sun=6
    const cells: Array<{ date: Date | null }> = [];
    for (let i = 0; i < mondayOffset; i++) cells.push({ date: null });
    for (let d = 1; d <= daysInMonth; d++) cells.push({ date: new Date(y, m - 1, d) });
    return cells;
  }, [activeMonth]);

  const sem1Totals = useMemo(() => {
    const rows = cal.monthRows.filter((r) => r.semester === 1);
    return {
      weeks: rows.reduce((a, b) => a + b.totalWeeks, 0),
      ineff: rows.reduce((a, b) => a + b.ineffectiveWeeks, 0),
      eff: rows.reduce((a, b) => a + b.effectiveWeeks, 0),
      days: rows.reduce((a, b) => a + b.effectiveDays, 0),
    };
  }, [cal.monthRows]);

  const sem2Totals = useMemo(() => {
    const rows = cal.monthRows.filter((r) => r.semester === 2);
    return {
      weeks: rows.reduce((a, b) => a + b.totalWeeks, 0),
      ineff: rows.reduce((a, b) => a + b.ineffectiveWeeks, 0),
      eff: rows.reduce((a, b) => a + b.effectiveWeeks, 0),
      days: rows.reduce((a, b) => a + b.effectiveDays, 0),
    };
  }, [cal.monthRows]);

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Kalender Pendidikan & Rincian Minggu Efektif</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Menjadi dasar otomatis perhitungan JP Prota dan pemblokiran minggu tidak efektif pada Promes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportToolbar
            templateStyle={templateStyle}
            fontFamily={fontFamily}
            onChangeTemplate={setTemplateStyle}
            onChangeFont={setFontFamily}
            onExportDocx={() => exportCalendarDocx(cal, activeProfile, templateStyle, fontFamily)}
            onExportPdf={() => exportCalendarPdf(cal, activeProfile, templateStyle, fontFamily)}
          />
          <Button onClick={handleSave} disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Kalender</span>
          </Button>
          <Button variant="secondary" onClick={onNextStep}>
            <span>Lanjut ke Prota</span>
          </Button>
        </div>
      </div>

      {/* Saved calendar switcher */}
      {calendars.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Kalender tersimpan:</span>
          {calendars.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCal(JSON.parse(JSON.stringify(c)));
                onSelectCalendar(c.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                cal.id === c.id
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              {c.title} ({c.workdaysPerWeek} hari)
            </button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCal(makeDefaultCalendar(activeProfile))}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat Kalender Baru</span>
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
        <div className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Parameter Form */}
      <Surface className="p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <FieldLabel label="Judul Kalender" />
            <Input value={cal.title} onChange={(e) => setCal({ ...cal, title: e.target.value })} />
          </div>
          <div>
            <FieldLabel label="Tahun Ajaran" />
            <Input value={cal.academicYear} onChange={(e) => setCal({ ...cal, academicYear: e.target.value })} />
          </div>
          <div>
            <FieldLabel label="Jenjang" />
            <Select value={cal.jenjang} onChange={(e) => setCal({ ...cal, jenjang: e.target.value as Jenjang })}>
              <option value="RA">RA</option>
              <option value="MI">MI</option>
              <option value="MTs">MTs</option>
              <option value="MA">MA</option>
            </Select>
          </div>
          <div className="lg:col-span-2">
            <FieldLabel label="Hari Belajar per Pekan" />
            <Select
              value={String(cal.workdaysPerWeek)}
              onChange={(e) => setCal(recompute({ ...cal, workdaysPerWeek: Number(e.target.value) === 5 ? 5 : 6 }))}
            >
              <option value="6">6 Hari Belajar (Senin–Sabtu)</option>
              <option value="5">5 Hari Belajar (Senin–Jumat)</option>
            </Select>
          </div>
          <div>
            <FieldLabel label="Mulai Smt 1" />
            <Input
              type="date"
              value={cal.sem1Start}
              onChange={(e) => setCal(recompute({ ...cal, sem1Start: e.target.value }))}
            />
          </div>
          <div>
            <FieldLabel label="Akhir Smt 1" />
            <Input
              type="date"
              value={cal.sem1End}
              onChange={(e) => setCal(recompute({ ...cal, sem1End: e.target.value }))}
            />
          </div>
          <div>
            <FieldLabel label="Mulai Smt 2" />
            <Input
              type="date"
              value={cal.sem2Start}
              onChange={(e) => setCal(recompute({ ...cal, sem2Start: e.target.value }))}
            />
          </div>
          <div>
            <FieldLabel label="Akhir Smt 2" />
            <Input
              type="date"
              value={cal.sem2End}
              onChange={(e) => setCal(recompute({ ...cal, sem2End: e.target.value }))}
            />
          </div>
          <div className="lg:col-span-2 flex items-end">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setCal(recompute(cal, true))}
            >
              <RefreshCw className="w-4 h-4" />
              <span>Hitung Ulang Otomatis</span>
            </Button>
          </div>
        </div>
      </Surface>

      {/* Main Split: Colored Monthly Calendar + Events Manager */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <Surface className="p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {activeMonth ? activeMonth.monthLabel : 'Kalender Bulanan'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeMonth ? `Semester ${activeMonth.semester} · ${activeMonth.effectiveWeeks} minggu efektif (${activeMonth.effectiveDays} hari efektif)` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={viewMonthIdx <= 0}
                  onClick={() => setViewMonthIdx((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Select
                  className="h-8 text-xs w-40"
                  value={String(viewMonthIdx)}
                  onChange={(e) => setViewMonthIdx(Number(e.target.value))}
                >
                  {cal.monthRows.map((m, i) => (
                    <option key={m.monthKey} value={i}>
                      {formatMonthLabel(m.monthKey)}
                    </option>
                  ))}
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={viewMonthIdx >= cal.monthRows.length - 1}
                  onClick={() => setViewMonthIdx((i) => Math.min(cal.monthRows.length - 1, i + 1))}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
                <div key={d} className="py-1.5">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((cell, idx) => {
                if (!cell.date) {
                  return <div key={`empty-${idx}`} className="h-16 rounded-lg bg-slate-50/50 dark:bg-slate-950/30" />;
                }
                const info = isDateEffective(
                  cell.date,
                  cal.sem1Start,
                  cal.sem1End,
                  cal.sem2Start,
                  cal.sem2End,
                  cal.workdaysPerWeek,
                  cal.events
                );
                const hasEv = info.events.length > 0;
                const isHoliday = hasEv && info.events.some((e) => !e.isEffective);
                const isEffActivity = hasEv && info.events.every((e) => e.isEffective);

                let boxClass = 'bg-slate-100 text-slate-400 dark:bg-slate-800/50 dark:text-slate-500';
                if (info.inSemester && info.effective && !isEffActivity) {
                  boxClass = 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800/70';
                } else if (isEffActivity) {
                  boxClass = 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800';
                } else if (isHoliday) {
                  boxClass = 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800/80';
                }

                return (
                  <div
                    key={toDateStr(cell.date)}
                    title={info.events.map((e) => e.title).join(', ') || (info.effective ? 'Hari Efektif KBM' : 'Akhir Pekan / Non-KBM')}
                    className={`h-16 p-1.5 rounded-lg border border-transparent flex flex-col justify-between overflow-hidden ${boxClass}`}
                  >
                    <div className="text-xs font-semibold font-mono-num">{cell.date.getDate()}</div>
                    {hasEv && (
                      <div className="text-[10px] leading-tight line-clamp-2 font-medium">
                        {info.events[0].title}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-200 border border-emerald-400 inline-block" /> Hari Efektif
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-200 border border-rose-400 inline-block" /> Libur / Ujian (Non-KBM)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-200 border border-amber-400 inline-block" /> Kegiatan Efektif Madrasah
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-200 dark:bg-slate-700 inline-block" /> Akhir Pekan / Luar Semester
              </span>
            </div>
          </Surface>
        </div>

        {/* Events Manager */}
        <div className="lg:col-span-5 space-y-4">
          <Surface className="p-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">
              Tambah Hari Libur / Agenda Madrasah
            </h2>
            <form onSubmit={handleAddEvent} className="space-y-3">
              <div>
                <FieldLabel label="Nama Hari Libur / Kegiatan (PTS, ASAS, Ramadan, Maulid, dll)" required />
                <Input
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Contoh: Pesantren Kilat Ramadan"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel label="Kategori" />
                  <Select value={evType} onChange={(e) => setEvType(e.target.value as CalendarEventType)}>
                    <option value="libur_nasional">Libur Nasional</option>
                    <option value="cuti_bersama">Cuti Bersama</option>
                    <option value="libur_semester">Libur Semester</option>
                    <option value="libur_madrasah">Libur Madrasah</option>
                    <option value="kegiatan_madrasah">Kegiatan Madrasah</option>
                  </Select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={evEffective}
                      onChange={(e) => setEvEffective(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-700"
                    />
                    <span>Tetap dihitung efektif</span>
                  </label>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel label="Tanggal Mulai" />
                  <Input type="date" value={evStart} onChange={(e) => setEvStart(e.target.value)} required />
                </div>
                <div>
                  <FieldLabel label="Tanggal Selesai" />
                  <Input type="date" value={evEnd} onChange={(e) => setEvEnd(e.target.value)} required />
                </div>
              </div>
              <Button type="submit" variant="secondary" className="w-full">
                <Plus className="w-4 h-4" />
                <span>Tambahkan ke Kalender</span>
              </Button>
            </form>
          </Surface>

          <Surface className="p-4 max-h-[300px] overflow-y-auto">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
              Daftar Agenda & Libur ({cal.events.length})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {cal.events.map((ev) => (
                <div key={ev.id} className="py-2 flex items-start justify-between gap-2 text-xs">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{ev.title}</div>
                    <div className="text-slate-500 dark:text-slate-400 font-mono-num">
                      {ev.startDate === ev.endDate ? ev.startDate : `${ev.startDate} s.d. ${ev.endDate}`}
                      {' · '}
                      <span className={ev.isEffective ? 'text-amber-700 dark:text-amber-400' : 'text-rose-700 dark:text-rose-400'}>
                        {ev.isEffective ? 'Efektif' : 'Non-Efektif'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveEvent(ev.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Hapus agenda"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </Surface>
        </div>
      </div>

      {/* Table: Rincian Minggu Efektif (Editable manual override) */}
      <Surface className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Tabel Rincian Minggu Efektif
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dihitung otomatis dari kalender di atas dan dapat dikoreksi manual bila ada penyesuaian madrasah.
            </p>
          </div>
          <div className="text-xs font-mono-num text-emerald-800 dark:text-emerald-300 font-semibold">
            Smt 1: {sem1Totals.eff} minggu · Smt 2: {sem2Totals.eff} minggu · Total: {sem1Totals.eff + sem2Totals.eff} minggu
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-3 px-4">Smt</th>
                <th className="py-3 px-4">Bulan</th>
                <th className="py-3 px-4 text-right">Jml Minggu</th>
                <th className="py-3 px-4 text-right">Tidak Efektif</th>
                <th className="py-3 px-4 text-right">Minggu Efektif</th>
                <th className="py-3 px-4 text-right">Hari Efektif</th>
                <th className="py-3 px-4">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {cal.monthRows.map((row, idx) => (
                <tr key={row.monthKey} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-2 px-4 text-xs font-medium">Smt {row.semester}</td>
                  <td className="py-2 px-4 text-xs font-semibold text-slate-900 dark:text-white">{row.monthLabel}</td>
                  <td className="py-2 px-4 text-right">
                    <input
                      type="number"
                      min={0}
                      max={6}
                      value={row.totalWeeks}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        const nextRows = [...cal.monthRows];
                        nextRows[idx] = {
                          ...row,
                          totalWeeks: val,
                          effectiveWeeks: Math.max(0, val - row.ineffectiveWeeks),
                          manualOverride: true,
                        };
                        setCal({ ...cal, monthRows: nextRows });
                      }}
                      className="w-16 h-8 text-right px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num text-xs"
                    />
                  </td>
                  <td className="py-2 px-4 text-right">
                    <input
                      type="number"
                      min={0}
                      max={6}
                      value={row.ineffectiveWeeks}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        const nextRows = [...cal.monthRows];
                        nextRows[idx] = {
                          ...row,
                          ineffectiveWeeks: val,
                          effectiveWeeks: Math.max(0, row.totalWeeks - val),
                          manualOverride: true,
                        };
                        setCal({ ...cal, monthRows: nextRows });
                      }}
                      className="w-16 h-8 text-right px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num text-xs"
                    />
                  </td>
                  <td className="py-2 px-4 text-right">
                    <input
                      type="number"
                      min={0}
                      max={6}
                      value={row.effectiveWeeks}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        const nextRows = [...cal.monthRows];
                        nextRows[idx] = {
                          ...row,
                          effectiveWeeks: val,
                          manualOverride: true,
                        };
                        setCal({ ...cal, monthRows: nextRows });
                      }}
                      className="w-16 h-8 text-right px-2 rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/40 font-mono-num text-xs font-semibold text-emerald-900 dark:text-emerald-200"
                    />
                  </td>
                  <td className="py-2 px-4 text-right">
                    <input
                      type="number"
                      min={0}
                      max={31}
                      value={row.effectiveDays}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        const nextRows = [...cal.monthRows];
                        nextRows[idx] = { ...row, effectiveDays: val, manualOverride: true };
                        setCal({ ...cal, monthRows: nextRows });
                      }}
                      className="w-16 h-8 text-right px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num text-xs"
                    />
                  </td>
                  <td className="py-2 px-4">
                    <Input
                      value={row.notes}
                      onChange={(e) => {
                        const nextRows = [...cal.monthRows];
                        nextRows[idx] = { ...row, notes: e.target.value, manualOverride: true };
                        setCal({ ...cal, monthRows: nextRows });
                      }}
                      className="h-8 text-xs"
                      placeholder="Catatan..."
                    />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-emerald-50/70 dark:bg-emerald-950/30 border-t border-slate-200 dark:border-slate-800 text-xs font-semibold">
              <tr>
                <td className="py-2.5 px-4" colSpan={2}>Rekap Semester 1 (Ganjil)</td>
                <td className="py-2.5 px-4 text-right font-mono-num">{sem1Totals.weeks}</td>
                <td className="py-2.5 px-4 text-right font-mono-num">{sem1Totals.ineff}</td>
                <td className="py-2.5 px-4 text-right font-mono-num text-emerald-800 dark:text-emerald-300">{sem1Totals.eff}</td>
                <td className="py-2.5 px-4 text-right font-mono-num">{sem1Totals.days}</td>
                <td className="py-2.5 px-4" />
              </tr>
              <tr>
                <td className="py-2.5 px-4" colSpan={2}>Rekap Semester 2 (Genap)</td>
                <td className="py-2.5 px-4 text-right font-mono-num">{sem2Totals.weeks}</td>
                <td className="py-2.5 px-4 text-right font-mono-num">{sem2Totals.ineff}</td>
                <td className="py-2.5 px-4 text-right font-mono-num text-emerald-800 dark:text-emerald-300">{sem2Totals.eff}</td>
                <td className="py-2.5 px-4 text-right font-mono-num">{sem2Totals.days}</td>
                <td className="py-2.5 px-4" />
              </tr>
              <tr className="bg-emerald-100/70 dark:bg-emerald-900/40">
                <td className="py-3 px-4" colSpan={2}>Total Satu Tahun Ajaran</td>
                <td className="py-3 px-4 text-right font-mono-num">{sem1Totals.weeks + sem2Totals.weeks}</td>
                <td className="py-3 px-4 text-right font-mono-num">{sem1Totals.ineff + sem2Totals.ineff}</td>
                <td className="py-3 px-4 text-right font-mono-num text-emerald-900 dark:text-emerald-200">{sem1Totals.eff + sem2Totals.eff}</td>
                <td className="py-3 px-4 text-right font-mono-num">{sem1Totals.days + sem2Totals.days}</td>
                <td className="py-3 px-4" />
              </tr>
            </tfoot>
          </table>
        </div>
      </Surface>
    </div>
  );
}
