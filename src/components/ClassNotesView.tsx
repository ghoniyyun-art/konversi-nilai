import React, { useMemo, useState } from 'react';
import { readSheet } from 'read-excel-file/browser';
import {
  CheckCircle2,
  Download,
  FileDown,
  FileSpreadsheet,
  FileText,
  Loader2,
  NotebookPen,
  Plus,
  Save,
  Trash2,
  Users,
} from 'lucide-react';
import { Button, FieldLabel, Input, Select, Surface, Textarea } from './ui';
import { api } from '../lib/api';
import { exportClassReportDocx, exportClassReportPdf } from '../lib/exportStage6to8';
import {
  type AnecdoteEntry,
  type AttendanceSession,
  type AttendanceStatus,
  type ClassNotesDoc,
  type DocFontFamily,
  type DocTemplateStyle,
  type JournalEntry,
  type StudentItem,
  type Subject,
  type TeacherProfile,
} from '../types/sipar';

interface ClassNotesViewProps {
  activeProfile: TeacherProfile | undefined;
  subjects: Subject[];
  classNotes: ClassNotesDoc[];
  onRefreshClassNotes: () => Promise<void>;
  onNextStep: () => void;
}

function createEmptyClassNotes(profile: TeacherProfile | undefined, subjects: Subject[]): ClassNotesDoc {
  const subjName = subjects[0]?.name ?? "Al-Qur'an Hadis";
  const today = new Date().toISOString().slice(0, 10);
  const st1: StudentItem = { id: `st-${Date.now()}-1`, nisn: '0091234501', name: 'Ahmad Fauzan', gender: 'L' };
  const st2: StudentItem = { id: `st-${Date.now()}-2`, nisn: '0091234502', name: 'Siti Aisyah Rahmawati', gender: 'P' };

  return {
    id: '',
    profileId: profile?.id ?? '',
    title: `Catatan Kelas ${subjName}`,
    className: 'Kelas 7A',
    subjectName: subjName,
    academicYear: profile?.academicYear ?? '2025/2026',
    kktp: 75,
    students: [st1, st2],
    journals: [
      {
        id: `jrn-${Date.now()}`,
        date: today,
        pertemuanKe: 1,
        materiTp: 'Pengenalan konsep awal & diskusi bermakna',
        integrasiKbc: 'Cinta Allah Swt. dan Rasul-Nya (membiasakan doa & tutur kata santun)',
        catatanKetercapaian: 'Siswa antusias mengikuti kegiatan kelompok.',
      },
    ],
    attendanceSessions: [
      {
        id: `att-${Date.now()}`,
        date: today,
        topic: 'Pertemuan 1',
        records: { [st1.id]: 'H', [st2.id]: 'H' },
      },
    ],
    anecdotes: [],
    grades: {
      [st1.id]: { formatif: 84, sumatif: 82, sikap: 88, catatan: 'Aktif berdiskusi dan santun' },
      [st2.id]: { formatif: 88, sumatif: 86, sikap: 90, catatan: 'Membantu teman kelompok' },
    },
    updatedAt: new Date().toISOString(),
  };
}

export function ClassNotesView({
  activeProfile,
  subjects,
  classNotes,
  onRefreshClassNotes,
  onNextStep,
}: ClassNotesViewProps) {
  const initialDoc = useMemo<ClassNotesDoc>(() => {
    if (classNotes[0]) return JSON.parse(JSON.stringify(classNotes[0]));
    return createEmptyClassNotes(activeProfile, subjects);
  }, [classNotes, activeProfile, subjects]);

  const [doc, setDoc] = useState<ClassNotesDoc>(initialDoc);
  const [subTab, setSubTab] = useState<'siswa' | 'jurnal' | 'presensi' | 'anekdot' | 'nilai'>('siswa');
  const [templateStyle, setTemplateStyle] = useState<DocTemplateStyle>('kop_madrasah');
  const [fontFamily, setFontFamily] = useState<DocFontFamily>('times');
  const [busy, setBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newStudent, setNewStudent] = useState<{ nisn: string; name: string; gender: 'L' | 'P' }>({
    nisn: '',
    name: '',
    gender: 'L',
  });

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.saveClassNote({ ...doc, profileId: activeProfile?.id ?? doc.profileId });
      setDoc(res.item);
      await onRefreshClassNotes();
      setNotice('Catatan Kelas, Presensi, Jurnal, dan Nilai berhasil disimpan.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan Catatan Kelas.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDoc = async (id: string) => {
    if (!id) return;
    setBusy(true);
    try {
      await api.deleteClassNote(id);
      await onRefreshClassNotes();
      setDoc(createEmptyClassNotes(activeProfile, subjects));
      setNotice('Data kelas dihapus.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus data kelas.');
    } finally {
      setBusy(false);
    }
  };

  const addStudentManual = () => {
    if (!newStudent.name.trim()) return;
    const id = `st-${Date.now()}`;
    const item: StudentItem = {
      id,
      nisn: newStudent.nisn.trim(),
      name: newStudent.name.trim(),
      gender: newStudent.gender,
    };
    setDoc((prev) => ({
      ...prev,
      students: [...prev.students, item],
      grades: { ...prev.grades, [id]: { formatif: 0, sumatif: 0, sikap: 0, catatan: '' } },
    }));
    setNewStudent({ nisn: '', name: '', gender: 'L' });
  };

  const handleImportRoster = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);

    try {
      const imported: StudentItem[] = [];
      if (file.name.toLowerCase().endsWith('.xlsx')) {
        const rows = await readSheet(file);
        rows.forEach((row, idx) => {
          const c0 = String(row[0] ?? '').trim();
          const c1 = String(row[1] ?? '').trim();
          const c2 = String(row[2] ?? '').trim().toUpperCase();
          // Skip header row
          if (idx === 0 && (c0.toLowerCase().includes('nis') || c1.toLowerCase().includes('nama'))) return;
          const name = c1 || c0;
          if (!name) return;
          imported.push({
            id: `st-${Date.now()}-${idx}`,
            nisn: c1 ? c0 : '',
            name,
            gender: c2 === 'P' ? 'P' : 'L',
          });
        });
      } else {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        lines.forEach((line, idx) => {
          const parts = line.split(/[;,]/).map((p) => p.replace(/^"|"$/g, '').trim());
          const c0 = parts[0] ?? '';
          const c1 = parts[1] ?? '';
          const c2 = (parts[2] ?? 'L').toUpperCase();
          if (idx === 0 && (c0.toLowerCase().includes('nis') || c1.toLowerCase().includes('nama'))) return;
          const name = c1 || c0;
          if (!name) return;
          imported.push({
            id: `st-${Date.now()}-${idx}`,
            nisn: c1 ? c0 : '',
            name,
            gender: c2 === 'P' ? 'P' : 'L',
          });
        });
      }

      if (imported.length === 0) {
        setError('Tidak ditemukan baris siswa valid. Pastikan format kolom: NISN, Nama Siswa, L/P.');
        return;
      }

      setDoc((prev) => ({
        ...prev,
        students: [...prev.students, ...imported],
      }));
      setNotice(`Berhasil mengimpor ${imported.length} peserta didik dari ${file.name}. Klik "Simpan Catatan Kelas" untuk menyimpan permanen.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membaca file Excel/CSV.');
    } finally {
      e.target.value = '';
    }
  };

  const downloadCsvTemplate = () => {
    const csv = 'NISN,Nama Siswa,L/P\n0091234510,Muhammad Rizki Pratama,L\n0091234511,Fatimah Az-Zahra,P\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Template_Siswa_SIPAR_Madrasah.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const runReportExport = async (type: 'nilai' | 'presensi' | 'jurnal', format: 'docx' | 'pdf') => {
    const key = `${type}-${format}`;
    setExportBusy(key);
    try {
      if (format === 'docx') {
        await exportClassReportDocx(doc, type, activeProfile, templateStyle, fontFamily);
      } else {
        await exportClassReportPdf(doc, type, activeProfile, templateStyle, fontFamily);
      }
    } finally {
      setExportBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <NotebookPen className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Catatan Kelas, Presensi, Jurnal & Nilai</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Kelola daftar peserta didik (impor Excel/CSV), jurnal harian mengajar KBC, daftar hadir, catatan anekdotal, dan rekap ketuntasan KKTP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40">
            <Select className="h-9 text-xs" value={templateStyle} onChange={(e) => setTemplateStyle(e.target.value as DocTemplateStyle)}>
              <option value="kop_madrasah">Berkop Madrasah</option>
              <option value="formal_sederhana">Formal Sederhana</option>
            </Select>
          </div>
          <div className="w-40">
            <Select className="h-9 text-xs" value={fontFamily} onChange={(e) => setFontFamily(e.target.value as DocFontFamily)}>
              <option value="times">Times New Roman</option>
              <option value="arial">Arial</option>
            </Select>
          </div>
          <Button onClick={handleSave} disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Catatan Kelas</span>
          </Button>
          <Button variant="secondary" onClick={onNextStep}>
            <span>Ke Dashboard & ZIP</span>
          </Button>
        </div>
      </div>

      {/* Saved Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Kelas tersimpan:</span>
        {classNotes.map((cn) => (
          <button
            key={cn.id}
            type="button"
            onClick={() => setDoc(JSON.parse(JSON.stringify(cn)))}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
              doc.id === cn.id
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {cn.className} · {cn.subjectName}
          </button>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => setDoc(createEmptyClassNotes(activeProfile, subjects))}>
          <Plus className="w-3.5 h-3.5" />
          <span>Kelas Baru</span>
        </Button>
        {doc.id && (
          <Button type="button" variant="ghost" size="sm" onClick={() => handleDeleteDoc(doc.id)} className="text-rose-600 hover:text-rose-700">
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

      {/* Class Header Info */}
      <Surface className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <FieldLabel label="Nama Kelas / Rombel" />
            <Input value={doc.className} onChange={(e) => setDoc({ ...doc, className: e.target.value, title: `Catatan ${e.target.value} - ${doc.subjectName}` })} />
          </div>
          <div>
            <FieldLabel label="Mata Pelajaran" />
            <Select value={doc.subjectName} onChange={(e) => setDoc({ ...doc, subjectName: e.target.value })}>
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel label="Tahun Ajaran" />
            <Input value={doc.academicYear} onChange={(e) => setDoc({ ...doc, academicYear: e.target.value })} />
          </div>
          <div>
            <FieldLabel label="KKTP (Batas Tuntas)" />
            <Input
              type="number"
              min={0}
              max={100}
              className="font-mono-num"
              value={doc.kktp}
              onChange={(e) => setDoc({ ...doc, kktp: Math.min(100, Math.max(0, Number(e.target.value) || 75)) })}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          {[
            { key: 'siswa', label: `Daftar Siswa (${doc.students.length})` },
            { key: 'jurnal', label: `Jurnal Mengajar (${doc.journals.length})` },
            { key: 'presensi', label: `Presensi (${doc.attendanceSessions.length})` },
            { key: 'anekdot', label: `Catatan Anekdotal (${doc.anecdotes.length})` },
            { key: 'nilai', label: 'Rekap Nilai & KKTP' },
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

      {/* TAB 1: ROSTER SISWA */}
      {subTab === 'siswa' && (
        <Surface className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>Daftar Peserta Didik {doc.className}</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={downloadCsvTemplate}>
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Contoh CSV</span>
              </Button>
              <label className="inline-flex items-center gap-2 h-8 px-3 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800 cursor-pointer">
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Impor Excel (.xlsx) / CSV</span>
                <input type="file" accept=".xlsx,.csv" className="sr-only" onChange={handleImportRoster} />
              </label>
            </div>
          </div>

          {/* Add manual student */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <div className="sm:col-span-3">
              <Input
                className="h-9 text-xs"
                placeholder="NISN (opsional)"
                value={newStudent.nisn}
                onChange={(e) => setNewStudent({ ...newStudent, nisn: e.target.value })}
              />
            </div>
            <div className="sm:col-span-5">
              <Input
                className="h-9 text-xs"
                placeholder="Nama lengkap peserta didik..."
                value={newStudent.name}
                onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Select
                className="h-9 text-xs"
                value={newStudent.gender}
                onChange={(e) => setNewStudent({ ...newStudent, gender: e.target.value as 'L' | 'P' })}
              >
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Button type="button" size="sm" className="w-full h-9" onClick={addStudentManual}>
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-y border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3 w-12">No</th>
                  <th className="py-2.5 px-3 w-40">NISN</th>
                  <th className="py-2.5 px-3">Nama Peserta Didik</th>
                  <th className="py-2.5 px-3 w-28">L / P</th>
                  <th className="py-2.5 px-3 w-14 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {doc.students.map((st, idx) => (
                  <tr key={st.id}>
                    <td className="py-2 px-3 text-xs font-mono-num text-slate-500">{idx + 1}</td>
                    <td className="py-2 px-3">
                      <Input
                        className="h-8 text-xs font-mono-num"
                        value={st.nisn}
                        onChange={(e) => {
                          const next = [...doc.students];
                          next[idx] = { ...st, nisn: e.target.value };
                          setDoc({ ...doc, students: next });
                        }}
                      />
                    </td>
                    <td className="py-2 px-3">
                      <Input
                        className="h-8 text-xs"
                        value={st.name}
                        onChange={(e) => {
                          const next = [...doc.students];
                          next[idx] = { ...st, name: e.target.value };
                          setDoc({ ...doc, students: next });
                        }}
                      />
                    </td>
                    <td className="py-2 px-3">
                      <Select
                        className="h-8 text-xs"
                        value={st.gender}
                        onChange={(e) => {
                          const next = [...doc.students];
                          next[idx] = { ...st, gender: e.target.value as 'L' | 'P' };
                          setDoc({ ...doc, students: next });
                        }}
                      >
                        <option value="L">L</option>
                        <option value="P">P</option>
                      </Select>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDoc({ ...doc, students: doc.students.filter((x) => x.id !== st.id) })}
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

      {/* TAB 2: JURNAL HARIAN */}
      {subTab === 'jurnal' && (
        <Surface className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Jurnal Harian Mengajar & Integrasi KBC</h2>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={exportBusy !== null}
                onClick={() => runReportExport('jurnal', 'docx')}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Unduh Jurnal (.docx)</span>
              </Button>
              <Button
                type="button"
                variant="gold"
                size="sm"
                disabled={exportBusy !== null}
                onClick={() => runReportExport('jurnal', 'pdf')}
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Unduh Jurnal (.pdf)</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  const entry: JournalEntry = {
                    id: `jrn-${Date.now()}`,
                    date: new Date().toISOString().slice(0, 10),
                    pertemuanKe: doc.journals.length + 1,
                    materiTp: '',
                    integrasiKbc: '',
                    catatanKetercapaian: '',
                  };
                  setDoc({ ...doc, journals: [entry, ...doc.journals] });
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Jurnal</span>
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-3 w-36">Tanggal</th>
                  <th className="py-3 px-3 w-24">Pertemuan</th>
                  <th className="py-3 px-3">Materi / TP</th>
                  <th className="py-3 px-3">Nilai KBC yang Disisipkan</th>
                  <th className="py-3 px-3">Catatan Ketercapaian</th>
                  <th className="py-3 px-3 w-12 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {doc.journals.map((j, idx) => (
                  <tr key={j.id} className="align-top">
                    <td className="py-2.5 px-3">
                      <Input
                        type="date"
                        className="h-9 text-xs font-mono-num"
                        value={j.date}
                        onChange={(e) => {
                          const next = [...doc.journals];
                          next[idx] = { ...j, date: e.target.value };
                          setDoc({ ...doc, journals: next });
                        }}
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <Input
                        type="number"
                        min={1}
                        className="h-9 text-xs font-mono-num"
                        value={j.pertemuanKe}
                        onChange={(e) => {
                          const next = [...doc.journals];
                          next[idx] = { ...j, pertemuanKe: Number(e.target.value) || 1 };
                          setDoc({ ...doc, journals: next });
                        }}
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <Textarea
                        rows={2}
                        className="text-xs"
                        value={j.materiTp}
                        onChange={(e) => {
                          const next = [...doc.journals];
                          next[idx] = { ...j, materiTp: e.target.value };
                          setDoc({ ...doc, journals: next });
                        }}
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <Textarea
                        rows={2}
                        className="text-xs"
                        value={j.integrasiKbc}
                        onChange={(e) => {
                          const next = [...doc.journals];
                          next[idx] = { ...j, integrasiKbc: e.target.value };
                          setDoc({ ...doc, journals: next });
                        }}
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <Textarea
                        rows={2}
                        className="text-xs"
                        value={j.catatanKetercapaian}
                        onChange={(e) => {
                          const next = [...doc.journals];
                          next[idx] = { ...j, catatanKetercapaian: e.target.value };
                          setDoc({ ...doc, journals: next });
                        }}
                      />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDoc({ ...doc, journals: doc.journals.filter((x) => x.id !== j.id) })}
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

      {/* TAB 3: PRESENSI */}
      {subTab === 'presensi' && (
        <Surface className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Daftar Hadir Peserta Didik (H / S / I / A)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">H = Hadir, S = Sakit, I = Izin, A = Alpa</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" disabled={exportBusy !== null} onClick={() => runReportExport('presensi', 'docx')}>
                <FileText className="w-3.5 h-3.5" />
                <span>Unduh Presensi (.docx)</span>
              </Button>
              <Button type="button" variant="gold" size="sm" disabled={exportBusy !== null} onClick={() => runReportExport('presensi', 'pdf')}>
                <FileDown className="w-3.5 h-3.5" />
                <span>Unduh Presensi (.pdf)</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  const rec: Record<string, AttendanceStatus> = {};
                  doc.students.forEach((s) => {
                    rec[s.id] = 'H';
                  });
                  const sess: AttendanceSession = {
                    id: `att-${Date.now()}`,
                    date: new Date().toISOString().slice(0, 10),
                    topic: `Pertemuan ${doc.attendanceSessions.length + 1}`,
                    records: rec,
                  };
                  setDoc({ ...doc, attendanceSessions: [...doc.attendanceSessions, sess] });
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Pertemuan</span>
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-3 sticky left-0 bg-slate-50 dark:bg-slate-800/70 min-w-[200px]">Nama Siswa</th>
                  {doc.attendanceSessions.map((sess, sIdx) => (
                    <th key={sess.id} className="py-2 px-2 text-center min-w-[110px]">
                      <input
                        type="date"
                        value={sess.date}
                        onChange={(e) => {
                          const next = [...doc.attendanceSessions];
                          next[sIdx] = { ...sess, date: e.target.value };
                          setDoc({ ...doc, attendanceSessions: next });
                        }}
                        className="w-full text-[11px] bg-transparent border border-slate-200 dark:border-slate-700 rounded px-1 py-0.5 font-mono-num"
                      />
                      <div className="flex items-center justify-between gap-1 mt-1">
                        <span className="truncate font-normal text-slate-500">{sess.topic}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDoc({
                              ...doc,
                              attendanceSessions: doc.attendanceSessions.filter((x) => x.id !== sess.id),
                            })
                          }
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Hapus kolom pertemuan"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </th>
                  ))}
                  <th className="py-3 px-3 text-right min-w-[90px]">% Hadir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {doc.students.map((st) => {
                  let hCount = 0;
                  doc.attendanceSessions.forEach((sess) => {
                    if ((sess.records[st.id] || 'H') === 'H') hCount++;
                  });
                  const pct = doc.attendanceSessions.length
                    ? Math.round((hCount / doc.attendanceSessions.length) * 100)
                    : 100;
                  return (
                    <tr key={st.id}>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100 sticky left-0 bg-white dark:bg-slate-900">
                        {st.name}
                      </td>
                      {doc.attendanceSessions.map((sess, sIdx) => {
                        const val = sess.records[st.id] || 'H';
                        return (
                          <td key={sess.id} className="py-2 px-2 text-center">
                            <select
                              aria-label={`Kehadiran ${st.name}`}
                              value={val}
                              onChange={(e) => {
                                const next = [...doc.attendanceSessions];
                                next[sIdx] = {
                                  ...sess,
                                  records: { ...sess.records, [st.id]: e.target.value as AttendanceStatus },
                                };
                                setDoc({ ...doc, attendanceSessions: next });
                              }}
                              className={`h-8 px-2 rounded text-xs font-semibold border cursor-pointer ${
                                val === 'H'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                  : val === 'A'
                                  ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                                  : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                              }`}
                            >
                              <option value="H">H</option>
                              <option value="S">S</option>
                              <option value="I">I</option>
                              <option value="A">A</option>
                            </select>
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">
                        {pct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Surface>
      )}

      {/* TAB 4: ANEKDOTAL */}
      {subTab === 'anekdot' && (
        <Surface className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Catatan Anekdotal & Perkembangan Akhlak KBC</h2>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                const firstStudent = doc.students[0];
                const item: AnecdoteEntry = {
                  id: `an-${Date.now()}`,
                  date: new Date().toISOString().slice(0, 10),
                  studentId: firstStudent?.id ?? '',
                  studentName: firstStudent?.name ?? '',
                  aspek: 'Akhlak & Panca Cinta',
                  catatan: '',
                  tindakLanjut: '',
                };
                setDoc({ ...doc, anecdotes: [item, ...doc.anecdotes] });
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Catatan</span>
            </Button>
          </div>

          {doc.anecdotes.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              Belum ada catatan anekdotal. Klik "Tambah Catatan" untuk mendokumentasikan sikap menonjol atau pembiasaan siswa.
            </div>
          ) : (
            <div className="space-y-3">
              {doc.anecdotes.map((an, idx) => (
                <div key={an.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-3">
                      <FieldLabel label="Tanggal" />
                      <Input
                        type="date"
                        className="h-9 text-xs font-mono-num"
                        value={an.date}
                        onChange={(e) => {
                          const next = [...doc.anecdotes];
                          next[idx] = { ...an, date: e.target.value };
                          setDoc({ ...doc, anecdotes: next });
                        }}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <FieldLabel label="Peserta Didik" />
                      <Select
                        className="h-9 text-xs"
                        value={an.studentId}
                        onChange={(e) => {
                          const st = doc.students.find((s) => s.id === e.target.value);
                          const next = [...doc.anecdotes];
                          next[idx] = { ...an, studentId: e.target.value, studentName: st?.name ?? '' };
                          setDoc({ ...doc, anecdotes: next });
                        }}
                      >
                        <option value="">Pilih siswa...</option>
                        {doc.students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="sm:col-span-4">
                      <FieldLabel label="Aspek" />
                      <Select
                        className="h-9 text-xs"
                        value={an.aspek}
                        onChange={(e) => {
                          const next = [...doc.anecdotes];
                          next[idx] = { ...an, aspek: e.target.value as AnecdoteEntry['aspek'] };
                          setDoc({ ...doc, anecdotes: next });
                        }}
                      >
                        <option value="Akhlak & Panca Cinta">Akhlak & Panca Cinta</option>
                        <option value="Akademik">Akademik</option>
                        <option value="Sosial-Emosional">Sosial-Emosional</option>
                      </Select>
                    </div>
                    <div className="sm:col-span-1 flex justify-end pt-6">
                      <button
                        type="button"
                        onClick={() => setDoc({ ...doc, anecdotes: doc.anecdotes.filter((x) => x.id !== an.id) })}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <FieldLabel label="Catatan Kejadian / Perilaku" />
                      <Textarea
                        rows={2}
                        className="text-xs"
                        value={an.catatan}
                        onChange={(e) => {
                          const next = [...doc.anecdotes];
                          next[idx] = { ...an, catatan: e.target.value };
                          setDoc({ ...doc, anecdotes: next });
                        }}
                      />
                    </div>
                    <div>
                      <FieldLabel label="Tindak Lanjut & Apresiasi Guru" />
                      <Textarea
                        rows={2}
                        className="text-xs"
                        value={an.tindakLanjut}
                        onChange={(e) => {
                          const next = [...doc.anecdotes];
                          next[idx] = { ...an, tindakLanjut: e.target.value };
                          setDoc({ ...doc, anecdotes: next });
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Surface>
      )}

      {/* TAB 5: REKAP NILAI & KKTP */}
      {subTab === 'nilai' && (
        <Surface className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Rekap Nilai & Status Ketuntasan (KKTP {doc.kktp})</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Nilai akhir dihitung otomatis dari rata-rata Formatif, Sumatif, dan Sikap KBC.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" disabled={exportBusy !== null} onClick={() => runReportExport('nilai', 'docx')}>
                <FileText className="w-3.5 h-3.5" />
                <span>Unduh Nilai (.docx)</span>
              </Button>
              <Button type="button" variant="gold" size="sm" disabled={exportBusy !== null} onClick={() => runReportExport('nilai', 'pdf')}>
                <FileDown className="w-3.5 h-3.5" />
                <span>Unduh Nilai (.pdf)</span>
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-3 w-12">No</th>
                  <th className="py-3 px-3 min-w-[180px]">Nama Siswa</th>
                  <th className="py-3 px-3 w-28 text-right">Formatif</th>
                  <th className="py-3 px-3 w-28 text-right">Sumatif</th>
                  <th className="py-3 px-3 w-28 text-right">Sikap KBC</th>
                  <th className="py-3 px-3 w-28 text-right">Rata-Rata</th>
                  <th className="py-3 px-3 w-36">Status KKTP</th>
                  <th className="py-3 px-3 min-w-[180px]">Catatan Guru</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {doc.students.map((st, idx) => {
                  const g = doc.grades[st.id] || { formatif: 0, sumatif: 0, sikap: 0, catatan: '' };
                  const avg = Math.round(((g.formatif + g.sumatif + g.sikap) / 3) * 10) / 10;
                  const tuntas = avg >= doc.kktp;
                  const updateGrade = (field: 'formatif' | 'sumatif' | 'sikap' | 'catatan', val: number | string) => {
                    setDoc({
                      ...doc,
                      grades: {
                        ...doc.grades,
                        [st.id]: { ...g, [field]: val },
                      },
                    });
                  };
                  return (
                    <tr key={st.id}>
                      <td className="py-2 px-3 text-xs font-mono-num text-slate-500">{idx + 1}</td>
                      <td className="py-2 px-3 text-xs font-medium text-slate-900 dark:text-white">{st.name}</td>
                      <td className="py-2 px-3">
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          className="h-8 text-xs text-right font-mono-num"
                          value={g.formatif}
                          onChange={(e) => updateGrade('formatif', Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          className="h-8 text-xs text-right font-mono-num"
                          value={g.sumatif}
                          onChange={(e) => updateGrade('sumatif', Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          className="h-8 text-xs text-right font-mono-num"
                          value={g.sikap}
                          onChange={(e) => updateGrade('sikap', Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                        />
                      </td>
                      <td className="py-2 px-3 text-right font-mono-num font-bold text-slate-900 dark:text-white">
                        {avg}
                      </td>
                      <td className="py-2 px-3 text-xs font-semibold">
                        <span className={tuntas ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                          {tuntas ? 'Tuntas' : 'Pendampingan'}
                        </span>
                      </td>
                      <td className="py-2 px-3">
                        <Input
                          className="h-8 text-xs"
                          placeholder="Catatan singkat..."
                          value={g.catatan}
                          onChange={(e) => updateGrade('catatan', e.target.value)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Surface>
      )}
    </div>
  );
}
