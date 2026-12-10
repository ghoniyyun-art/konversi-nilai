import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Circle,
  Copy,
  FileDown,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react';
import { Button, FieldLabel, Input, Select, Surface } from './ui';
import { api } from '../lib/api';
import {
  exportAtpDocx,
  exportAtpPdf,
  exportCalendarDocx,
  exportCalendarPdf,
  exportModuleDocx,
  exportModulePdf,
  exportPromesDocx,
  exportPromesPdf,
  exportProtaDocx,
  exportProtaPdf,
} from '../lib/exportDoc';
import {
  exportAssessmentDocx,
  exportAssessmentPdf,
  exportMaterialDocx,
  exportMaterialPdf,
  exportSubjectBundleZip,
} from '../lib/exportStage6to8';
import type {
  AssessmentDoc,
  AtpDoc,
  CalendarDoc,
  ClassNotesDoc,
  MaterialDoc,
  PromesDoc,
  ProtaDoc,
  Subject,
  TeacherProfile,
  TeachingModule,
} from '../types/sipar';

export type AppNavRoute =
  | 'dashboard'
  | 'master'
  | 'kalender'
  | 'prota'
  | 'promes'
  | 'atp'
  | 'modul'
  | 'bahan_lkpd'
  | 'penilaian'
  | 'catatan_kelas'
  | 'kbc_ref';

type DocKind =
  | 'Kalender'
  | 'Prota'
  | 'Promes'
  | 'ATP / Silabus'
  | 'Modul Ajar'
  | 'Bahan Ajar & Media'
  | 'Penilaian'
  | 'Catatan Kelas';

interface DashboardAndLibraryViewProps {
  activeProfile: TeacherProfile | undefined;
  subjects: Subject[];
  calendars: CalendarDoc[];
  protaDocs: ProtaDoc[];
  promesDocs: PromesDoc[];
  atpDocs: AtpDoc[];
  modules: TeachingModule[];
  materials: MaterialDoc[];
  assessments: AssessmentDoc[];
  classNotes: ClassNotesDoc[];
  onNavigate: (nav: AppNavRoute) => void;
  onRefreshAll: () => Promise<void>;
}

interface UnifiedDocRow {
  id: string;
  kind: DocKind;
  nav: AppNavRoute;
  title: string;
  subjectName: string;
  meta: string;
  updatedAt: string;
  raw: unknown;
}

export function DashboardAndLibraryView({
  activeProfile,
  subjects,
  calendars,
  protaDocs,
  promesDocs,
  atpDocs,
  modules,
  materials,
  assessments,
  classNotes,
  onNavigate,
  onRefreshAll,
}: DashboardAndLibraryViewProps) {
  const availableSubjectNames = useMemo(() => {
    const set = new Set<string>();
    protaDocs.forEach((d) => d.subjectName && set.add(d.subjectName));
    promesDocs.forEach((d) => d.subjectName && set.add(d.subjectName));
    atpDocs.forEach((d) => d.subjectName && set.add(d.subjectName));
    modules.forEach((d) => d.subjectName && set.add(d.subjectName));
    materials.forEach((d) => d.subjectName && set.add(d.subjectName));
    assessments.forEach((d) => d.subjectName && set.add(d.subjectName));
    subjects.forEach((s) => set.add(s.name));
    return Array.from(set);
  }, [protaDocs, promesDocs, atpDocs, modules, materials, assessments, subjects]);

  const [selectedSubject, setSelectedSubject] = useState<string>(availableSubjectNames[0] ?? "Al-Qur'an Hadis");
  const [zipFormat, setZipFormat] = useState<'docx' | 'pdf'>('docx');
  const [zipScope, setZipScope] = useState<'inti_6' | 'lengkap'>('inti_6');
  const [zipBusy, setZipBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKind, setFilterKind] = useState<string>('Semua');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Checklist 6 Perangkat Utama + Penilaian untuk Mapel Terpilih
  const checklist = useMemo(() => {
    const calDoc = calendars[0];
    const protaDoc = protaDocs.find((d) => d.subjectName === selectedSubject);
    const promesDoc = promesDocs.find((d) => d.subjectName === selectedSubject);
    const atpDoc = atpDocs.find((d) => d.subjectName === selectedSubject);
    const modDoc = modules.find((d) => d.subjectName === selectedSubject);
    const matDoc = materials.find((d) => d.subjectName === selectedSubject);
    const assDoc = assessments.find((d) => d.subjectName === selectedSubject);

    return [
      {
        label: '1. Kalender Pendidikan & Rincian Minggu Efektif',
        done: Boolean(calDoc),
        nav: 'kalender' as AppNavRoute,
        kind: 'Kalender' as DocKind,
        doc: calDoc as unknown,
      },
      {
        label: '2. Program Tahunan (Prota)',
        done: Boolean(protaDoc),
        nav: 'prota' as AppNavRoute,
        kind: 'Prota' as DocKind,
        doc: protaDoc as unknown,
      },
      {
        label: '3. Program Semester (Promes)',
        done: Boolean(promesDoc),
        nav: 'promes' as AppNavRoute,
        kind: 'Promes' as DocKind,
        doc: promesDoc as unknown,
      },
      {
        label: '4. ATP / Silabus KBC',
        done: Boolean(atpDoc),
        nav: 'atp' as AppNavRoute,
        kind: 'ATP / Silabus' as DocKind,
        doc: atpDoc as unknown,
      },
      {
        label: '5. Modul Ajar / RPP (KBC - Deep Learning)',
        done: Boolean(modDoc),
        nav: 'modul' as AppNavRoute,
        kind: 'Modul Ajar' as DocKind,
        doc: modDoc as unknown,
      },
      {
        label: '6. Bahan Ajar & Media Pembelajaran',
        done: Boolean(matDoc),
        nav: 'bahan_lkpd' as AppNavRoute,
        kind: 'Bahan Ajar & Media' as DocKind,
        doc: matDoc as unknown,
      },
      {
        label: '7. Instrumen Penilaian & Kisi-Kisi (Opsional)',
        done: Boolean(assDoc),
        nav: 'penilaian' as AppNavRoute,
        kind: 'Penilaian' as DocKind,
        doc: assDoc as unknown,
      },
    ];
  }, [calendars, protaDocs, promesDocs, atpDocs, modules, materials, assessments, selectedSubject]);

  const coreChecklist = checklist.slice(0, 6);
  const coreDoneCount = coreChecklist.filter((c) => c.done).length;
  const readinessPct = Math.round((coreDoneCount / coreChecklist.length) * 100);

  const unifiedDocs = useMemo<UnifiedDocRow[]>(() => {
    const rows: UnifiedDocRow[] = [];
    calendars.forEach((d) =>
      rows.push({
        id: d.id,
        kind: 'Kalender',
        nav: 'kalender',
        title: d.title,
        subjectName: 'Semua Mapel',
        meta: `${d.jenjang} · TA ${d.academicYear}`,
        updatedAt: d.updatedAt,
        raw: d,
      })
    );
    protaDocs.forEach((d) =>
      rows.push({
        id: d.id,
        kind: 'Prota',
        nav: 'prota',
        title: d.title,
        subjectName: d.subjectName,
        meta: `${d.fase} · ${d.kelas}`,
        updatedAt: d.updatedAt,
        raw: d,
      })
    );
    promesDocs.forEach((d) =>
      rows.push({
        id: d.id,
        kind: 'Promes',
        nav: 'promes',
        title: d.title,
        subjectName: d.subjectName,
        meta: `${d.kelas} · Smt ${d.semester}`,
        updatedAt: d.updatedAt,
        raw: d,
      })
    );
    atpDocs.forEach((d) =>
      rows.push({
        id: d.id,
        kind: 'ATP / Silabus',
        nav: 'atp',
        title: d.title,
        subjectName: d.subjectName,
        meta: `${d.fase} · ${d.viewMode.toUpperCase()}`,
        updatedAt: d.updatedAt,
        raw: d,
      })
    );
    modules.forEach((d) =>
      rows.push({
        id: d.id,
        kind: 'Modul Ajar',
        nav: 'modul',
        title: d.title,
        subjectName: d.subjectName,
        meta: `${d.kelas} · Smt ${d.semester}`,
        updatedAt: d.updatedAt,
        raw: d,
      })
    );
    materials.forEach((d) =>
      rows.push({
        id: d.id,
        kind: 'Bahan Ajar & Media',
        nav: 'bahan_lkpd',
        title: d.title,
        subjectName: d.subjectName,
        meta: `${d.kelas} · ${d.mediaList.length} media`,
        updatedAt: d.updatedAt,
        raw: d,
      })
    );
    assessments.forEach((d) =>
      rows.push({
        id: d.id,
        kind: 'Penilaian',
        nav: 'penilaian',
        title: d.title,
        subjectName: d.subjectName,
        meta: `${d.kelas} · ${d.soalPg.length} PG`,
        updatedAt: d.updatedAt,
        raw: d,
      })
    );
    classNotes.forEach((d) =>
      rows.push({
        id: d.id,
        kind: 'Catatan Kelas',
        nav: 'catatan_kelas',
        title: d.title,
        subjectName: d.subjectName,
        meta: `${d.className} · ${d.students.length} siswa`,
        updatedAt: d.updatedAt,
        raw: d,
      })
    );

    return rows.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }, [calendars, protaDocs, promesDocs, atpDocs, modules, materials, assessments, classNotes]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedDocs.filter((row) => {
      if (filterKind !== 'Semua' && row.kind !== filterKind) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.subjectName.toLowerCase().includes(q) ||
        row.meta.toLowerCase().includes(q)
      );
    });
  }, [unifiedDocs, searchQuery, filterKind]);

  const handleQuickExport = async (
    kind: DocKind,
    raw: unknown,
    format: 'docx' | 'pdf',
    busyKey: string
  ) => {
    if (!raw || kind === 'Catatan Kelas') return;
    setActionBusy(busyKey);
    setError(null);
    setNotice(null);
    try {
      if (kind === 'Kalender') {
        const d = raw as CalendarDoc;
        if (format === 'docx') await exportCalendarDocx(d, activeProfile);
        else await exportCalendarPdf(d, activeProfile);
      } else if (kind === 'Prota') {
        const d = raw as ProtaDoc;
        if (format === 'docx') await exportProtaDocx(d, activeProfile);
        else await exportProtaPdf(d, activeProfile);
      } else if (kind === 'Promes') {
        const d = raw as PromesDoc;
        if (format === 'docx') await exportPromesDocx(d, calendars[0], activeProfile);
        else await exportPromesPdf(d, calendars[0], activeProfile);
      } else if (kind === 'ATP / Silabus') {
        const d = raw as AtpDoc;
        if (format === 'docx') await exportAtpDocx(d, activeProfile);
        else await exportAtpPdf(d, activeProfile);
      } else if (kind === 'Modul Ajar') {
        const d = raw as TeachingModule;
        if (format === 'docx') await exportModuleDocx(d, activeProfile);
        else await exportModulePdf(d, activeProfile);
      } else if (kind === 'Bahan Ajar & Media') {
        const d = raw as MaterialDoc;
        if (format === 'docx') await exportMaterialDocx(d, activeProfile);
        else await exportMaterialPdf(d, activeProfile);
      } else if (kind === 'Penilaian') {
        const d = raw as AssessmentDoc;
        if (format === 'docx') await exportAssessmentDocx(d, activeProfile);
        else await exportAssessmentPdf(d, activeProfile);
      }
      setNotice(`Berhasil mengunduh dokumen ${kind} format ${format.toUpperCase()}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal mengekspor dokumen.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleBulkZip = async () => {
    setZipBusy(true);
    setError(null);
    setNotice(null);
    try {
      const count = await exportSubjectBundleZip({
        subjectName: selectedSubject,
        format: zipFormat,
        scope: zipScope,
        profile: activeProfile,
        calendar: calendars[0],
        protaList: protaDocs.filter((d) => d.subjectName === selectedSubject),
        promesList: promesDocs.filter((d) => d.subjectName === selectedSubject),
        atpList: atpDocs.filter((d) => d.subjectName === selectedSubject),
        moduleList: modules.filter((d) => d.subjectName === selectedSubject),
        materialList: materials.filter((d) => d.subjectName === selectedSubject),
        assessmentList: assessments.filter((d) => d.subjectName === selectedSubject),
      });
      setNotice(
        `Berhasil mengunduh paket ZIP bernomor urut berisi ${count} file ${zipFormat.toUpperCase()} untuk ${selectedSubject}.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membuat bundel ZIP.');
    } finally {
      setZipBusy(false);
    }
  };

  const handleDuplicate = async (row: UnifiedDocRow) => {
    setActionBusy(`dup-${row.id}`);
    setError(null);
    setNotice(null);
    try {
      const clone = JSON.parse(JSON.stringify(row.raw)) as Record<string, unknown>;
      clone.id = '';
      clone.title = `${String(clone.title || row.title)} (Salinan)`;

      if (row.kind === 'Kalender') await api.saveCalendar(clone as unknown as CalendarDoc);
      else if (row.kind === 'Prota') await api.saveProta(clone as unknown as ProtaDoc);
      else if (row.kind === 'Promes') await api.savePromes(clone as unknown as PromesDoc);
      else if (row.kind === 'ATP / Silabus') await api.saveAtp(clone as unknown as AtpDoc);
      else if (row.kind === 'Modul Ajar') await api.saveModule(clone as unknown as TeachingModule);
      else if (row.kind === 'Bahan Ajar & Media') await api.saveMaterial(clone as unknown as MaterialDoc);
      else if (row.kind === 'Penilaian') await api.saveAssessment(clone as unknown as AssessmentDoc);
      else if (row.kind === 'Catatan Kelas') await api.saveClassNote(clone as unknown as ClassNotesDoc);

      await onRefreshAll();
      setNotice(`"${row.title}" berhasil diduplikasi ke pustaka.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menduplikasi dokumen.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleDelete = async (row: UnifiedDocRow) => {
    setActionBusy(`del-${row.id}`);
    setError(null);
    setNotice(null);
    try {
      if (row.kind === 'Kalender') await api.deleteCalendar(row.id);
      else if (row.kind === 'Prota') await api.deleteProta(row.id);
      else if (row.kind === 'Promes') await api.deletePromes(row.id);
      else if (row.kind === 'ATP / Silabus') await api.deleteAtp(row.id);
      else if (row.kind === 'Modul Ajar') await api.deleteModule(row.id);
      else if (row.kind === 'Bahan Ajar & Media') await api.deleteMaterial(row.id);
      else if (row.kind === 'Penilaian') await api.deleteAssessment(row.id);
      else if (row.kind === 'Catatan Kelas') await api.deleteClassNote(row.id);

      await onRefreshAll();
      setNotice(`Dokumen "${row.title}" dihapus.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus dokumen.');
    } finally {
      setActionBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <LayoutDashboard className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Dashboard Kesiapan & Pustaka Perangkat</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Pantau 6 perangkat ajar utama KBC per mata pelajaran, unduh cepat Word/PDF per dokumen, atau unduh paket ZIP bernomor urut.
          </p>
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

      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Surface className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Dokumen Tersimpan</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 font-mono-num">
            {unifiedDocs.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Kalender, Prota, Promes, ATP, Modul, Bahan Ajar & Media
          </div>
        </Surface>
        <Surface className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Kesiapan 6 Perangkat Utama ({selectedSubject})</div>
          <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 font-mono-num">
            {coreDoneCount} / {coreChecklist.length} ({readinessPct}%)
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Kalender s.d. Bahan Ajar & Media Pembelajaran
          </div>
        </Surface>
        <Surface className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Madrasah & Tahun Ajaran Aktif</div>
          <div className="text-base font-bold text-slate-900 dark:text-white mt-1 truncate">
            {activeProfile?.madrasah || 'Belum dipilih'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {activeProfile?.jenjang} · TA {activeProfile?.academicYear}
          </div>
        </Surface>
      </div>

      {/* Checklist + Bulk Export ZIP */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Surface className="p-5 lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Checklist Perangkat Pembelajaran Siap Cetak
            </h2>
            <div className="w-60">
              <Select
                aria-label="Pilih mata pelajaran checklist"
                className="h-9 text-xs"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
              >
                {availableSubjectNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {checklist.map((item) => {
              const docxKey = `chk-${item.kind}-docx`;
              const pdfKey = `chk-${item.kind}-pdf`;
              return (
                <div key={item.label} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {item.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                    )}
                    <span
                      className={`text-xs sm:text-sm truncate ${
                        item.done
                          ? 'text-slate-900 dark:text-slate-100 font-medium'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.done && Boolean(item.doc) && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={actionBusy !== null}
                          onClick={() => handleQuickExport(item.kind, item.doc, 'docx', docxKey)}
                          title="Unduh langsung format Microsoft Word (.docx)"
                        >
                          {actionBusy === docxKey ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                          )}
                          <span>Word</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={actionBusy !== null}
                          onClick={() => handleQuickExport(item.kind, item.doc, 'pdf', pdfKey)}
                          title="Unduh langsung format siap cetak (.pdf)"
                        >
                          {actionBusy === pdfKey ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <FileDown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          )}
                          <span>PDF</span>
                        </Button>
                      </>
                    )}
                    <Button type="button" variant="outline" size="sm" onClick={() => onNavigate(item.nav)}>
                      <span>{item.done ? 'Buka' : 'Buat Sekarang'}</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Surface>

        <Surface className="p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Archive className="w-4 h-4 text-amber-600" />
              <span>Unduh Paket Perangkat (.zip)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Semua berkas otomatis diberi nomor urut <span className="font-mono-num font-semibold">01_</span> s.d.{' '}
              <span className="font-mono-num font-semibold">06_</span> lengkap dengan <span className="font-mono-num">00_DAFTAR_ISI.txt</span> agar rapi di folder dan mudah dicek pengawas.
            </p>
            <div>
              <FieldLabel label="Mata Pelajaran" />
              <Select className="h-9 text-xs" value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
                {availableSubjectNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel label="Isi Paket ZIP" />
              <Select
                className="h-9 text-xs"
                value={zipScope}
                onChange={(e) => setZipScope(e.target.value as 'inti_6' | 'lengkap')}
              >
                <option value="inti_6">6 Perangkat Utama (01 Kalender – 06 Bahan Ajar & Media)</option>
                <option value="lengkap">Paket Lengkap (+ 07 LKPD Poster & 08 Penilaian)</option>
              </Select>
            </div>
            <div>
              <FieldLabel label="Format Berkas dalam ZIP" />
              <Select className="h-9 text-xs" value={zipFormat} onChange={(e) => setZipFormat(e.target.value as 'docx' | 'pdf')}>
                <option value="docx">Microsoft Word (.docx) — Bisa diedit ulang</option>
                <option value="pdf">Dokumen Siap Cetak (.pdf)</option>
              </Select>
            </div>
          </div>

          <Button type="button" variant="gold" className="w-full" disabled={zipBusy} onClick={handleBulkZip}>
            {zipBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Archive className="w-4 h-4" />}
            <span>Unduh Paket Perangkat (.zip)</span>
          </Button>
        </Surface>
      </div>

      {/* Document Library */}
      <Surface className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Pustaka Dokumen Tersimpan ({filteredDocs.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                className="h-9 pl-8 text-xs"
                placeholder="Cari judul atau mapel..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="w-48">
              <Select className="h-9 text-xs" value={filterKind} onChange={(e) => setFilterKind(e.target.value)}>
                <option value="Semua">Semua Jenis Dokumen</option>
                <option value="Kalender">Kalender</option>
                <option value="Prota">Prota</option>
                <option value="Promes">Promes</option>
                <option value="ATP / Silabus">ATP / Silabus</option>
                <option value="Modul Ajar">Modul Ajar</option>
                <option value="Bahan Ajar & Media">Bahan Ajar & Media</option>
                <option value="Penilaian">Penilaian</option>
                <option value="Catatan Kelas">Catatan Kelas</option>
              </Select>
            </div>
          </div>
        </div>

        {filteredDocs.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Belum ada dokumen yang cocok dengan filter pencarian.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4">Judul Dokumen</th>
                  <th className="py-3 px-4 w-40">Jenis</th>
                  <th className="py-3 px-4 w-44">Mata Pelajaran</th>
                  <th className="py-3 px-4 w-36">Keterangan</th>
                  <th className="py-3 px-4 w-72 text-right">Aksi & Unduh Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDocs.map((row) => {
                  const rowDocxKey = `row-${row.id}-docx`;
                  const rowPdfKey = `row-${row.id}-pdf`;
                  return (
                    <tr key={`${row.kind}-${row.id}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-4 text-xs sm:text-sm font-medium text-slate-900 dark:text-white">
                        {row.title}
                      </td>
                      <td className="py-3 px-4 text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                        {row.kind}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{row.subjectName}</td>
                      <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">{row.meta}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {row.kind !== 'Catatan Kelas' && (
                            <>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={actionBusy !== null}
                                onClick={() => handleQuickExport(row.kind, row.raw, 'docx', rowDocxKey)}
                                title="Unduh Microsoft Word (.docx)"
                              >
                                {actionBusy === rowDocxKey ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <FileText className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                                )}
                                <span>Word</span>
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={actionBusy !== null}
                                onClick={() => handleQuickExport(row.kind, row.raw, 'pdf', rowPdfKey)}
                                title="Unduh PDF Siap Cetak"
                              >
                                {actionBusy === rowPdfKey ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <FileDown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                )}
                                <span>PDF</span>
                              </Button>
                            </>
                          )}
                          <Button type="button" variant="outline" size="sm" onClick={() => onNavigate(row.nav)}>
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>Buka</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={actionBusy !== null}
                            onClick={() => handleDuplicate(row)}
                            title="Duplikat dokumen untuk kelas/tahun berikutnya"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={actionBusy !== null}
                            onClick={() => handleDelete(row)}
                            className="text-rose-600 hover:text-rose-700"
                            title="Hapus dokumen"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Surface>
    </div>
  );
}
