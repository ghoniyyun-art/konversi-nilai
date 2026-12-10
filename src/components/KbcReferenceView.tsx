import React, { useState } from 'react';
import { CheckCircle2, HeartHandshake, Loader2, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { Button, FieldLabel, Input, Surface, Textarea } from './ui';
import { api } from '../lib/api';
import { DEFAULT_KBC_REFERENCE, type KbcReferenceData } from '../types/sipar';

interface KbcReferenceViewProps {
  reference: KbcReferenceData;
  onUpdated: (ref: KbcReferenceData) => void;
}

export function KbcReferenceView({ reference, onUpdated }: KbcReferenceViewProps) {
  const [draft, setDraft] = useState<KbcReferenceData>(() => JSON.parse(JSON.stringify(reference)));
  const [newInsersiMap, setNewInsersiMap] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    setSavedNotice(null);
    try {
      const res = await api.updateKbcReference(draft);
      onUpdated(res.reference);
      setSavedNotice('Referensi KBC berhasil disimpan dan langsung dipakai oleh generator AI maupun modul ajar.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan referensi KBC.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetDefault = () => {
    setDraft(JSON.parse(JSON.stringify(DEFAULT_KBC_REFERENCE)));
    setSavedNotice('Dikembalikan ke draf bawaan Kepdirjen Pendis No. 6077 Tahun 2025. Klik Simpan Perubahan untuk menerapkan.');
  };

  const updatePancaField = (idx: number, field: 'name' | 'description', val: string) => {
    const next = { ...draft };
    next.pancaCinta = [...next.pancaCinta];
    next.pancaCinta[idx] = { ...next.pancaCinta[idx], [field]: val };
    setDraft(next);
  };

  const addInsersi = (topicIdx: number) => {
    const topic = draft.pancaCinta[topicIdx];
    const txt = (newInsersiMap[topic.id] || '').trim();
    if (!txt) return;
    const next = { ...draft };
    next.pancaCinta = [...next.pancaCinta];
    next.pancaCinta[topicIdx] = {
      ...topic,
      insersiList: [...topic.insersiList, txt],
    };
    setDraft(next);
    setNewInsersiMap((prev) => ({ ...prev, [topic.id]: '' }));
  };

  const removeInsersi = (topicIdx: number, insIdx: number) => {
    const next = { ...draft };
    next.pancaCinta = [...next.pancaCinta];
    const topic = next.pancaCinta[topicIdx];
    next.pancaCinta[topicIdx] = {
      ...topic,
      insersiList: topic.insersiList.filter((_, i) => i !== insIdx),
    };
    setDraft(next);
  };

  const updateDpl = (idx: number, field: 'name' | 'description', val: string) => {
    const next = { ...draft };
    next.dplList = [...next.dplList];
    next.dplList[idx] = { ...next.dplList[idx], [field]: val };
    setDraft(next);
  };

  const addDpl = () => {
    const nextNum = draft.dplList.length + 1;
    setDraft({
      ...draft,
      dplList: [
        ...draft.dplList,
        { id: `dpl-${Date.now()}`, number: nextNum, name: 'Dimensi Baru', description: 'Deskripsi dimensi profil lulusan.' },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <HeartHandshake className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Referensi KBC (Admin Kurikulum)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Kelola Panca Cinta, Materi Insersi, dan 8 Dimensi Profil Lulusan sesuai regulasi Kemenag RI tanpa mengubah kode.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleResetDefault}>
            <RotateCcw className="w-4 h-4" />
            <span>Reset Bawaan 6077/2025</span>
          </Button>
          <Button onClick={handleSave} disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Perubahan</span>
          </Button>
        </div>
      </div>

      {savedNotice && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}
      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      <Surface className="p-5">
        <FieldLabel label="Catatan Dasar Regulasi" />
        <Input
          value={draft.regulationNote}
          onChange={(e) => setDraft({ ...draft, regulationNote: e.target.value })}
        />
      </Surface>

      {/* Panca Cinta & Materi Insersi */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          01. Panca Cinta (5 Topik) & Materi Insersi Nilai Cinta
        </h2>
        <div className="grid grid-cols-1 gap-4">
          {draft.pancaCinta.map((topic, idx) => (
            <Surface key={topic.id} className="p-5">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-5 space-y-3">
                  <div>
                    <FieldLabel label={`Topik Panca Cinta #${topic.number}`} />
                    <Input
                      value={topic.name}
                      onChange={(e) => updatePancaField(idx, 'name', e.target.value)}
                    />
                  </div>
                  <div>
                    <FieldLabel label="Deskripsi Fokus Nilai" />
                    <Textarea
                      rows={3}
                      value={topic.description}
                      onChange={(e) => updatePancaField(idx, 'description', e.target.value)}
                    />
                  </div>
                </div>
                <div className="md:col-span-7">
                  <FieldLabel label="Daftar Materi Insersi (Nilai Cinta dalam Pembelajaran)" />
                  <ul className="space-y-2 mb-3">
                    {topic.insersiList.map((ins, insIdx) => (
                      <li key={insIdx} className="flex items-start gap-2">
                        <Input
                          value={ins}
                          onChange={(e) => {
                            const next = { ...draft };
                            next.pancaCinta = [...next.pancaCinta];
                            const list = [...next.pancaCinta[idx].insersiList];
                            list[insIdx] = e.target.value;
                            next.pancaCinta[idx] = { ...next.pancaCinta[idx], insersiList: list };
                            setDraft(next);
                          }}
                          className="h-9 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => removeInsersi(idx, insIdx)}
                          className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                          title="Hapus materi insersi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Tambah butir materi insersi baru..."
                      value={newInsersiMap[topic.id] || ''}
                      onChange={(e) => setNewInsersiMap((prev) => ({ ...prev, [topic.id]: e.target.value }))}
                      className="h-9 text-xs"
                    />
                    <Button type="button" variant="secondary" size="sm" onClick={() => addInsersi(idx)}>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah</span>
                    </Button>
                  </div>
                </div>
              </div>
            </Surface>
          ))}
        </div>
      </div>

      {/* 8 Dimensi Profil Lulusan */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            02. Dimensi Profil Lulusan (8 DPL)
          </h2>
          <Button type="button" variant="outline" size="sm" onClick={addDpl}>
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah DPL</span>
          </Button>
        </div>
        <Surface className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 w-14">No</th>
                  <th className="py-3 px-4 w-72">Nama Dimensi</th>
                  <th className="py-3 px-4">Deskripsi Indikator</th>
                  <th className="py-3 px-4 w-16 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {draft.dplList.map((dpl, idx) => (
                  <tr key={dpl.id}>
                    <td className="py-2.5 px-4 font-mono-num text-xs">{idx + 1}</td>
                    <td className="py-2.5 px-4">
                      <Input
                        value={dpl.name}
                        onChange={(e) => updateDpl(idx, 'name', e.target.value)}
                        className="h-9 text-xs font-medium"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <Input
                        value={dpl.description}
                        onChange={(e) => updateDpl(idx, 'description', e.target.value)}
                        className="h-9 text-xs"
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setDraft({
                            ...draft,
                            dplList: draft.dplList.filter((_, i) => i !== idx),
                          });
                        }}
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
      </div>
    </div>
  );
}
