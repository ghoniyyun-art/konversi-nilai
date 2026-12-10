import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FilePlus2,
  GitBranch,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button, FieldLabel, Input, Select, Surface, Textarea } from './ui';
import { ExportToolbar } from './ExportToolbar';
import { api } from '../lib/api';
import { exportAtpDocx, exportAtpPdf } from '../lib/exportDoc';
import {
  JENJANG_META,
  type AtpDoc,
  type AtpRow,
  type CapaianPembelajaran,
  type DocFontFamily,
  type DocTemplateStyle,
  type Jenjang,
  type KbcReferenceData,
  type ProtaDoc,
  type Subject,
  type TeacherProfile,
} from '../types/sipar';

interface AtpViewProps {
  activeProfile: TeacherProfile | undefined;
  subjects: Subject[];
  cpItems: CapaianPembelajaran[];
  kbcRef: KbcReferenceData;
  protaDocs: ProtaDoc[];
  selectedProtaId: string | null;
  atpDocs: AtpDoc[];
  selectedAtpId: string | null;
  onSelectAtp: (id: string) => void;
  onRefreshAtp: () => Promise<void>;
  onCreateModuleFromRow: (atp: AtpDoc, row: AtpRow) => void;
}

export function AtpView({
  activeProfile,
  subjects,
  cpItems,
  kbcRef,
  protaDocs,
  selectedProtaId,
  atpDocs,
  selectedAtpId,
  onSelectAtp,
  onRefreshAtp,
  onCreateModuleFromRow,
}: AtpViewProps) {
  const activeProta = protaDocs.find((p) => p.id === selectedProtaId) || protaDocs[0];
  const defaultJenjang = activeProta?.jenjang ?? activeProfile?.jenjang ?? 'MTs';

  const initialDoc = useMemo<AtpDoc>(() => {
    const found = atpDocs.find((a) => a.id === selectedAtpId) || atpDocs[0];
    if (found) return JSON.parse(JSON.stringify(found));
    return {
      id: '',
      profileId: activeProfile?.id ?? '',
      protaId: activeProta?.id ?? '',
      title: `ATP ${activeProta?.subjectName ?? subjects[0]?.name ?? "Al-Qur'an Hadis"}`,
      subjectName: activeProta?.subjectName ?? subjects[0]?.name ?? "Al-Qur'an Hadis",
      jenjang: defaultJenjang,
      fase: activeProta?.fase ?? JENJANG_META[defaultJenjang].fasi[0],
      kelas: activeProta?.kelas ?? JENJANG_META[defaultJenjang].kelas[0],
      viewMode: 'atp',
      rows: [],
      updatedAt: new Date().toISOString(),
    };
  }, [atpDocs, selectedAtpId, activeProfile, activeProta, subjects, defaultJenjang]);

  const [doc, setDoc] = useState<AtpDoc>(initialDoc);
  const [templateStyle, setTemplateStyle] = useState<DocTemplateStyle>('kop_madrasah');
  const [fontFamily, setFontFamily] = useState<DocFontFamily>('times');
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [isAiDraft, setIsAiDraft] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAiGenerate = async () => {
    setAiBusy(true);
    setError(null);
    setNotice(null);
    try {
      const relevantCp = cpItems
        .filter((c) => c.subjectName === doc.subjectName && (c.jenjang === doc.jenjang || c.fase === doc.fase))
        .map((c) => ({ elemen: c.elemen, cpText: c.cpText }));

      const protaSummary = activeProta
        ? activeProta.items.map((it) => `Smt ${it.semester} - ${it.bab} (${it.jp} JP): ${it.tujuanPembelajaran}`).join('\n')
        : '';

      const pancaCintaContext = kbcRef.pancaCinta
        .map((p) => `- ${p.name}: ${p.insersiList.slice(0, 2).join('; ')}`)
        .join('\n');

      const res = await api.aiAtpGenerate({
        subjectName: doc.subjectName,
        jenjang: doc.jenjang,
        fase: doc.fase,
        kelas: doc.kelas,
        cpItems: relevantCp,
        protaSummary,
        pancaCintaContext,
        dplList: kbcRef.dplList.map((d) => d.name),
      });

      const rows: AtpRow[] = res.rows.map((r, i) => ({
        id: `atp-${Date.now()}-${i}`,
        fase: r.fase || doc.fase,
        elemen: r.elemen || 'Pemahaman Konsep',
        cp: r.cp || relevantCp[0]?.cpText || '',
        tp: r.tp,
        alurUrut: Number(r.alurUrut) || i + 1,
        materiPokok: r.materiPokok,
        alokasiWaktu: r.alokasiWaktu || '4 JP',
        dpl: r.dpl?.slice(0, 3) || [],
        pancaCinta: r.pancaCinta?.slice(0, 2) || [],
        materiInsersi: r.materiInsersi || '',
        asesmen: r.asesmen || 'Formatif & Sumatif',
        silabusKegiatan: r.silabusKegiatan || '',
        silabusSumber: r.silabusSumber || 'Buku Kemenag RI & Lingkungan Madrasah',
      }));

      setDoc({ ...doc, rows });
      setIsAiDraft(true);
      setNotice('Draf ATP & Silabus KBC berhasil disusun AI — mohon periksa kembali setiap kolom sebelum disimpan.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyusun ATP dengan AI.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.saveAtp({ ...doc, profileId: activeProfile?.id ?? doc.profileId });
      setDoc(res.item);
      onSelectAtp(res.item.id);
      await onRefreshAtp();
      setNotice('Dokumen ATP / Silabus berhasil disimpan.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan ATP.');
    } finally {
      setBusy(false);
    }
  };

  const addEmptyRow = () => {
    const nextNo = doc.rows.length + 1;
    setDoc({
      ...doc,
      rows: [
        ...doc.rows,
        {
          id: `atp-${Date.now()}`,
          fase: doc.fase,
          elemen: 'Elemen Utama',
          cp: cpItems.find((c) => c.subjectName === doc.subjectName)?.cpText ?? '',
          tp: '',
          alurUrut: nextNo,
          materiPokok: '',
          alokasiWaktu: '4 JP',
          dpl: [kbcRef.dplList[0]?.name ?? 'Keimanan dan Ketakwaan kepada Tuhan YME'],
          pancaCinta: [kbcRef.pancaCinta[0]?.name ?? 'Cinta Allah Swt. dan Rasul-Nya'],
          materiInsersi: '',
          asesmen: 'Observasi, Tes Lisan/Tulis, Penilaian Kinerja',
          silabusKegiatan: '',
          silabusSumber: 'Buku Teks Kemenag RI, Al-Qur\'an, Lingkungan Sekitar',
        },
      ],
    });
  };

  const updateRow = (idx: number, patch: Partial<AtpRow>) => {
    const next = [...doc.rows];
    next[idx] = { ...next[idx], ...patch };
    setDoc({ ...doc, rows: next });
  };

  const toggleMulti = (idx: number, field: 'pancaCinta' | 'dpl', val: string, maxCount: number) => {
    const current = doc.rows[idx][field];
    if (current.includes(val)) {
      updateRow(idx, { [field]: current.filter((x) => x !== val) });
    } else if (current.length < maxCount) {
      updateRow(idx, { [field]: [...current, val] });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <GitBranch className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Alur Tujuan Pembelajaran (ATP) & Silabus</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Ubah Capaian Pembelajaran menjadi alur TP berurutan terintegrasi Panca Cinta, Materi Insersi, dan 2–3 DPL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportToolbar
            templateStyle={templateStyle}
            fontFamily={fontFamily}
            onChangeTemplate={setTemplateStyle}
            onChangeFont={setFontFamily}
            onExportDocx={() => exportAtpDocx(doc, activeProfile, templateStyle, fontFamily)}
            onExportPdf={() => exportAtpPdf(doc, activeProfile, templateStyle, fontFamily)}
          />
          <Button onClick={handleSave} disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan {doc.viewMode === 'silabus' ? 'Silabus' : 'ATP'}</span>
          </Button>
        </div>
      </div>

      {/* Saved ATP switcher & format mode */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {atpDocs.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                setDoc(JSON.parse(JSON.stringify(a)));
                onSelectAtp(a.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                doc.id === a.id
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {a.subjectName} · {a.kelas}
            </button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setDoc({
                ...doc,
                id: '',
                title: `ATP ${doc.subjectName}`,
                rows: [],
              })
            }
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Dokumen Baru</span>
          </Button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setDoc({ ...doc, viewMode: 'atp' })}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
              doc.viewMode === 'atp'
                ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Format ATP
          </button>
          <button
            type="button"
            onClick={() => setDoc({ ...doc, viewMode: 'silabus' })}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
              doc.viewMode === 'silabus'
                ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Format Silabus
          </button>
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

      {/* Filter & AI Generator Bar */}
      <Surface className="p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <FieldLabel label="Mata Pelajaran" />
            <Select
              value={doc.subjectName}
              onChange={(e) => setDoc({ ...doc, subjectName: e.target.value, title: `ATP ${e.target.value}` })}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel label="Jenjang" />
            <Select
              value={doc.jenjang}
              onChange={(e) => {
                const j = e.target.value as Jenjang;
                setDoc({ ...doc, jenjang: j, fase: JENJANG_META[j].fasi[0], kelas: JENJANG_META[j].kelas[0] });
              }}
            >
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
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" disabled={aiBusy} onClick={handleAiGenerate}>
              {aiBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Susun ATP AI</span>
            </Button>
            <Button type="button" variant="outline" onClick={addEmptyRow}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>
        {isAiDraft && (
          <div className="mt-3 text-xs text-amber-700 dark:text-amber-400 font-medium">
            Draf AI — mohon periksa kembali urutan TP, kesesuaian materi insersi KBC, dan alokasi waktu.
          </div>
        )}
      </Surface>

      {/* Rows */}
      <div className="space-y-4">
        {doc.rows.length === 0 ? (
          <Surface className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Belum ada baris {doc.viewMode === 'silabus' ? 'Silabus' : 'ATP'}. Klik "Susun ATP AI" untuk menurunkan TP berurutan dari CP & Prota, atau tambah baris manual.
            </p>
            <div className="flex justify-center gap-2">
              <Button variant="secondary" disabled={aiBusy} onClick={handleAiGenerate}>
                <Sparkles className="w-4 h-4" />
                <span>Susun ATP dengan AI</span>
              </Button>
              <Button variant="outline" onClick={addEmptyRow}>
                <Plus className="w-4 h-4" />
                <span>Tambah Baris Manual</span>
              </Button>
            </div>
          </Surface>
        ) : (
          doc.rows.map((row, idx) => (
            <Surface key={row.id} className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono-num font-bold text-emerald-800 dark:text-emerald-300">
                    Alur #{row.alurUrut}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {row.fase} · {row.elemen} · {row.alokasiWaktu}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => onCreateModuleFromRow(doc, row)}
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    <span>Buat Modul Ajar dari Baris Ini</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => setDoc({ ...doc, rows: doc.rows.filter((x) => x.id !== row.id) })}
                    className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Hapus baris"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-2">
                  <FieldLabel label="No. Urut Alur" />
                  <Input
                    type="number"
                    min={1}
                    value={row.alurUrut}
                    onChange={(e) => updateRow(idx, { alurUrut: Number(e.target.value) || 1 })}
                    className="font-mono-num"
                  />
                </div>
                <div className="md:col-span-4">
                  <FieldLabel label="Elemen" />
                  <Input value={row.elemen} onChange={(e) => updateRow(idx, { elemen: e.target.value })} />
                </div>
                <div className="md:col-span-4">
                  <FieldLabel label="Materi Pokok" />
                  <Input value={row.materiPokok} onChange={(e) => updateRow(idx, { materiPokok: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                  <FieldLabel label="Alokasi Waktu" />
                  <Input value={row.alokasiWaktu} onChange={(e) => updateRow(idx, { alokasiWaktu: e.target.value })} />
                </div>

                <div className="md:col-span-6">
                  <FieldLabel label="Capaian Pembelajaran (CP)" />
                  <Textarea rows={2} value={row.cp} onChange={(e) => updateRow(idx, { cp: e.target.value })} />
                </div>
                <div className="md:col-span-6">
                  <FieldLabel label="Tujuan Pembelajaran (TP)" />
                  <Textarea rows={2} value={row.tp} onChange={(e) => updateRow(idx, { tp: e.target.value })} />
                </div>

                {doc.viewMode === 'silabus' && (
                  <>
                    <div className="md:col-span-6">
                      <FieldLabel label="Kegiatan Pembelajaran (Format Silabus)" />
                      <Textarea
                        rows={2}
                        value={row.silabusKegiatan}
                        onChange={(e) => updateRow(idx, { silabusKegiatan: e.target.value })}
                      />
                    </div>
                    <div className="md:col-span-6">
                      <FieldLabel label="Sumber Belajar (Format Silabus)" />
                      <Textarea
                        rows={2}
                        value={row.silabusSumber}
                        onChange={(e) => updateRow(idx, { silabusSumber: e.target.value })}
                      />
                    </div>
                  </>
                )}

                <div className="md:col-span-6">
                  <FieldLabel label="Topik Panca Cinta (pilih 1–2)" />
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {kbcRef.pancaCinta.map((pc) => {
                      const active = row.pancaCinta.includes(pc.name);
                      return (
                        <button
                          key={pc.id}
                          type="button"
                          onClick={() => toggleMulti(idx, 'pancaCinta', pc.name, 2)}
                          className={`px-2.5 py-1 rounded-md text-xs border cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {pc.name}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2.5">
                    <FieldLabel label="Materi Insersi Nilai Cinta" />
                    <Textarea
                      rows={2}
                      value={row.materiInsersi}
                      onChange={(e) => updateRow(idx, { materiInsersi: e.target.value })}
                    />
                  </div>
                </div>

                <div className="md:col-span-6 space-y-2.5">
                  <div>
                    <FieldLabel label="Dimensi Profil Lulusan (pilih 2–3 DPL)" />
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {kbcRef.dplList.map((d) => {
                        const active = row.dpl.includes(d.name);
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => toggleMulti(idx, 'dpl', d.name, 3)}
                            className={`px-2 py-1 rounded-md text-xs border cursor-pointer transition-colors ${
                              active
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {d.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <FieldLabel label="Rencana Asesmen" />
                    <Input value={row.asesmen} onChange={(e) => updateRow(idx, { asesmen: e.target.value })} />
                  </div>
                </div>
              </div>
            </Surface>
          ))
        )}
      </div>
    </div>
  );
}
