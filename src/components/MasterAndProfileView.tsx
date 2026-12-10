import React, { useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Building2,
  BookMarked,
  FileSpreadsheet,
} from 'lucide-react';
import { Button, FieldLabel, Input, Select, Surface, Textarea } from './ui';
import { api } from '../lib/api';
import {
  JENJANG_META,
  type CapaianPembelajaran,
  type Jenjang,
  type Subject,
  type TeacherProfile,
} from '../types/sipar';

interface MasterAndProfileViewProps {
  profiles: TeacherProfile[];
  activeProfile: TeacherProfile | undefined;
  subjects: Subject[];
  cpItems: CapaianPembelajaran[];
  onRefreshProfiles: () => Promise<void>;
  onRefreshSubjects: () => Promise<void>;
  onRefreshCp: () => Promise<void>;
  onNextStep: () => void;
}

export function MasterAndProfileView({
  profiles,
  activeProfile,
  subjects,
  cpItems,
  onRefreshProfiles,
  onRefreshSubjects,
  onRefreshCp,
  onNextStep,
}: MasterAndProfileViewProps) {
  const [tab, setTab] = useState<'profil' | 'mapel' | 'cp'>('profil');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Profile form state
  const [editingProfileId, setEditingProfileId] = useState<string | null>(activeProfile?.id ?? null);
  const selectedProfile = profiles.find((p) => p.id === editingProfileId) || activeProfile;

  const [profForm, setProfForm] = useState<Partial<TeacherProfile>>(() => ({
    name: selectedProfile?.name ?? '',
    nip: selectedProfile?.nip ?? '',
    madrasah: selectedProfile?.madrasah ?? '',
    address: selectedProfile?.address ?? '',
    headmasterName: selectedProfile?.headmasterName ?? '',
    headmasterNip: selectedProfile?.headmasterNip ?? '',
    city: selectedProfile?.city ?? '',
    academicYear: selectedProfile?.academicYear ?? '2025/2026',
    jenjang: selectedProfile?.jenjang ?? 'MTs',
    defaultWorkdays: selectedProfile?.defaultWorkdays ?? 6,
    logoDataUrl: selectedProfile?.logoDataUrl ?? '',
    isActive: selectedProfile?.isActive ?? true,
  }));
  const [profBusy, setProfBusy] = useState(false);

  const loadProfileIntoForm = (p: TeacherProfile) => {
    setEditingProfileId(p.id);
    setProfForm({ ...p });
    setNotice(null);
    setError(null);
  };

  const startNewProfile = () => {
    setEditingProfileId(null);
    setProfForm({
      name: activeProfile?.name ?? '',
      nip: activeProfile?.nip ?? '',
      madrasah: '',
      address: '',
      headmasterName: '',
      headmasterNip: '',
      city: '',
      academicYear: '2025/2026',
      jenjang: 'MI',
      defaultWorkdays: 6,
      logoDataUrl: '',
      isActive: true,
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setError('Ukuran logo maksimal 1,5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProfForm((prev) => ({ ...prev, logoDataUrl: String(reader.result ?? '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!profForm.name?.trim() || !profForm.madrasah?.trim()) {
      setError('Nama guru dan nama madrasah wajib diisi.');
      return;
    }
    setProfBusy(true);
    try {
      if (editingProfileId) {
        await api.updateProfile(editingProfileId, profForm);
        setNotice('Profil mengajar berhasil diperbarui dan siap dipakai di seluruh dokumen.');
      } else {
        const res = await api.createProfile({ ...profForm, isActive: true });
        setEditingProfileId(res.id);
        setNotice('Profil mengajar baru berhasil ditambahkan dan diaktifkan.');
      }
      await onRefreshProfiles();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setProfBusy(false);
    }
  };

  // Subject form state
  const [subName, setSubName] = useState('');
  const [subJenjang, setSubJenjang] = useState<Jenjang | 'Semua'>('Semua');
  const [subCategory, setSubCategory] = useState<'PAI & Bahasa Arab' | 'Umum'>('Umum');
  const [subArabic, setSubArabic] = useState(false);
  const [subJp, setSubJp] = useState(2);
  const [subBusy, setSubBusy] = useState(false);

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!subName.trim()) {
      setError('Nama mata pelajaran wajib diisi.');
      return;
    }
    setSubBusy(true);
    try {
      await api.createSubject({
        name: subName.trim(),
        jenjang: subJenjang,
        category: subCategory,
        isArabic: subArabic,
        jpPerWeek: subJp,
      });
      setSubName('');
      setNotice('Mata pelajaran baru ditambahkan ke Data Master.');
      await onRefreshSubjects();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menambah mata pelajaran.');
    } finally {
      setSubBusy(false);
    }
  };

  // CP form state
  const [cpSubject, setCpSubject] = useState(subjects[0]?.name ?? "Al-Qur'an Hadis");
  const [cpJenjang, setCpJenjang] = useState<Jenjang>(activeProfile?.jenjang ?? 'MTs');
  const [cpFase, setCpFase] = useState(JENJANG_META[activeProfile?.jenjang ?? 'MTs'].fasi[0]);
  const [cpElemen, setCpElemen] = useState('');
  const [cpText, setCpText] = useState('');
  const [cpIsAiDraft, setCpIsAiDraft] = useState(false);
  const [cpBusy, setCpBusy] = useState(false);
  const [aiCpBusy, setAiCpBusy] = useState(false);

  const handleJenjangChange = (j: Jenjang) => {
    setCpJenjang(j);
    setCpFase(JENJANG_META[j].fasi[0]);
  };

  const handleAiDraftCp = async () => {
    setError(null);
    setNotice(null);
    setAiCpBusy(true);
    try {
      const res = await api.aiCpDraft({
        subjectName: cpSubject,
        jenjang: cpJenjang,
        fase: cpFase,
        elemen: cpElemen,
      });
      setCpElemen(res.elemenSuggested);
      setCpText(res.cpText);
      setCpIsAiDraft(true);
      setNotice('Draf CP dibuat oleh AI — mohon cocokkan dengan CP resmi Kemenag/Kemendikbud sebelum disimpan.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membuat draf CP.');
    } finally {
      setAiCpBusy(false);
    }
  };

  const handleSaveCp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!cpSubject || !cpText.trim()) {
      setError('Mata pelajaran dan teks Capaian Pembelajaran wajib diisi.');
      return;
    }
    setCpBusy(true);
    try {
      const subObj = subjects.find((s) => s.name === cpSubject);
      await api.createCp({
        subjectId: subObj?.id ?? '',
        subjectName: cpSubject,
        jenjang: cpJenjang,
        fase: cpFase,
        elemen: cpElemen.trim() || 'Umum',
        cpText: cpText.trim(),
        isAiDraft: cpIsAiDraft,
      });
      setCpElemen('');
      setCpText('');
      setCpIsAiDraft(false);
      setNotice('Capaian Pembelajaran berhasil disimpan.');
      await onRefreshCp();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan CP.');
    } finally {
      setCpBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Profil Guru & Data Master Kurikulum
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Isi identitas madrasah sekali untuk kop & tanda tangan otomatis di seluruh dokumen.
          </p>
        </div>
        <Button onClick={onNextStep}>
          <span>Lanjut ke Kalender Pendidikan</span>
        </Button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab('profil')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'profil'
              ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Profil Mengajar ({profiles.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('mapel')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'mapel'
              ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <BookMarked className="w-3.5 h-3.5" />
          <span>Mata Pelajaran ({subjects.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('cp')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'cp'
              ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Capaian Pembelajaran ({cpItems.length})</span>
        </button>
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

      {/* TAB 1: PROFIL MENGAJAR */}
      {tab === 'profil' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            <Surface className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Daftar Profil Madrasah</h2>
                <Button variant="secondary" size="sm" onClick={startNewProfile}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Profil Baru</span>
                </Button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {profiles.map((p) => (
                  <div key={p.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => loadProfileIntoForm(p)}
                      className="text-left flex-1 min-w-0 cursor-pointer group"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-emerald-700 truncate">
                        {p.madrasah}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {p.name} · {p.jenjang} · {p.academicYear}
                      </div>
                      {p.isActive && (
                        <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400 mt-1">
                          Profil Aktif Saat Ini
                        </div>
                      )}
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      {!p.isActive && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            await api.activateProfile(p.id);
                            await onRefreshProfiles();
                            loadProfileIntoForm({ ...p, isActive: true });
                          }}
                        >
                          Aktifkan
                        </Button>
                      )}
                      {profiles.length > 1 && (
                        <button
                          type="button"
                          title="Hapus profil"
                          onClick={async () => {
                            await api.deleteProfile(p.id);
                            await onRefreshProfiles();
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Surface>
          </div>

          <div className="lg:col-span-8">
            <Surface className="p-5 sm:p-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
                {editingProfileId ? 'Sunting Profil Mengajar & Kop Dokumen' : 'Tambah Profil Mengajar Baru'}
              </h2>
              <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel label="Nama Lengkap Guru" required />
                  <Input
                    value={profForm.name ?? ''}
                    onChange={(e) => setProfForm({ ...profForm, name: e.target.value })}
                    placeholder="Contoh: Ahmad Hidayat, M.Pd.I"
                    required
                  />
                </div>
                <div>
                  <FieldLabel label="NIP / NUPTK Guru" />
                  <Input
                    value={profForm.nip ?? ''}
                    onChange={(e) => setProfForm({ ...profForm, nip: e.target.value })}
                    placeholder="198805142019031008"
                  />
                </div>
                <div>
                  <FieldLabel label="Nama Madrasah" required />
                  <Input
                    value={profForm.madrasah ?? ''}
                    onChange={(e) => setProfForm({ ...profForm, madrasah: e.target.value })}
                    placeholder="MTs Negeri 1 Kota ..."
                    required
                  />
                </div>
                <div>
                  <FieldLabel label="Jenjang Madrasah" required />
                  <Select
                    value={profForm.jenjang ?? 'MTs'}
                    onChange={(e) => setProfForm({ ...profForm, jenjang: e.target.value as Jenjang })}
                  >
                    <option value="RA">RA (Raudhatul Athfal · Fase Fondasi)</option>
                    <option value="MI">MI (Madrasah Ibtidaiyah · Fase A–C)</option>
                    <option value="MTs">MTs (Madrasah Tsanawiyah · Fase D)</option>
                    <option value="MA">MA (Madrasah Aliyah · Fase E–F)</option>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel label="Alamat Madrasah (untuk Kop Surat)" />
                  <Input
                    value={profForm.address ?? ''}
                    onChange={(e) => setProfForm({ ...profForm, address: e.target.value })}
                    placeholder="Jl. Merdeka No. 45, Kecamatan ..."
                  />
                </div>
                <div>
                  <FieldLabel label="Nama Kepala Madrasah" />
                  <Input
                    value={profForm.headmasterName ?? ''}
                    onChange={(e) => setProfForm({ ...profForm, headmasterName: e.target.value })}
                    placeholder="Dr. H. Ahmad Fauzi, M.Pd"
                  />
                </div>
                <div>
                  <FieldLabel label="NIP Kepala Madrasah" />
                  <Input
                    value={profForm.headmasterNip ?? ''}
                    onChange={(e) => setProfForm({ ...profForm, headmasterNip: e.target.value })}
                    placeholder="197204101999031004"
                  />
                </div>
                <div>
                  <FieldLabel label="Kota / Kabupaten (Tanda Tangan)" />
                  <Input
                    value={profForm.city ?? ''}
                    onChange={(e) => setProfForm({ ...profForm, city: e.target.value })}
                    placeholder="Yogyakarta"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel label="Tahun Ajaran" />
                    <Input
                      value={profForm.academicYear ?? '2025/2026'}
                      onChange={(e) => setProfForm({ ...profForm, academicYear: e.target.value })}
                      placeholder="2025/2026"
                    />
                  </div>
                  <div>
                    <FieldLabel label="Hari Belajar / Pekan" />
                    <Select
                      value={String(profForm.defaultWorkdays ?? 6)}
                      onChange={(e) => setProfForm({ ...profForm, defaultWorkdays: Number(e.target.value) === 5 ? 5 : 6 })}
                    >
                      <option value="6">6 Hari (Senin–Sabtu)</option>
                      <option value="5">5 Hari (Senin–Jumat)</option>
                    </Select>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <FieldLabel label="Logo Madrasah (untuk Kop Word & PDF)" hint="PNG/JPG maks 1,5 MB" />
                  <div className="flex flex-wrap items-center gap-4">
                    {profForm.logoDataUrl ? (
                      <img
                        src={profForm.logoDataUrl}
                        alt="Logo Madrasah"
                        className="w-16 h-16 object-contain rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-xs text-slate-400">
                        Belum ada
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Unggah Logo</span>
                        <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={handleLogoUpload} />
                      </label>
                      {profForm.logoDataUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setProfForm({ ...profForm, logoDataUrl: '' })}
                        >
                          Hapus Logo
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2 pt-2 flex justify-end">
                  <Button type="submit" disabled={profBusy}>
                    {profBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Simpan Profil Mengajar</span>
                  </Button>
                </div>
              </form>
            </Surface>
          </div>
        </div>
      )}

      {/* TAB 2: MATA PELAJARAN */}
      {tab === 'mapel' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <Surface className="p-5">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">Tambah Mata Pelajaran</h2>
              <form onSubmit={handleAddSubject} className="space-y-3.5">
                <div>
                  <FieldLabel label="Nama Mata Pelajaran" required />
                  <Input
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    placeholder="Contoh: Tahfidz Al-Qur'an / Prakarya"
                    required
                  />
                </div>
                <div>
                  <FieldLabel label="Jenjang" />
                  <Select value={subJenjang} onChange={(e) => setSubJenjang(e.target.value as Jenjang | 'Semua')}>
                    <option value="Semua">Semua Jenjang</option>
                    <option value="RA">RA</option>
                    <option value="MI">MI</option>
                    <option value="MTs">MTs</option>
                    <option value="MA">MA</option>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel label="Rumpun" />
                    <Select
                      value={subCategory}
                      onChange={(e) => setSubCategory(e.target.value as 'PAI & Bahasa Arab' | 'Umum')}
                    >
                      <option value="Umum">Mapel Umum</option>
                      <option value="PAI & Bahasa Arab">PAI & Bahasa Arab</option>
                    </Select>
                  </div>
                  <div>
                    <FieldLabel label="JP / Pekan" />
                    <Input
                      type="number"
                      min={1}
                      max={12}
                      value={subJp}
                      onChange={(e) => setSubJp(Number(e.target.value) || 2)}
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={subArabic}
                    onChange={(e) => setSubArabic(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                  />
                  <span>Aktifkan dukungan teks Arab (RTL) pada modul</span>
                </label>
                <Button type="submit" className="w-full" disabled={subBusy}>
                  <Plus className="w-4 h-4" />
                  <span>Tambahkan Mapel</span>
                </Button>
              </form>
            </Surface>
          </div>

          <div className="lg:col-span-8">
            <Surface className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Mata Pelajaran</th>
                      <th className="py-3 px-4 font-semibold">Rumpun</th>
                      <th className="py-3 px-4 font-semibold">Jenjang</th>
                      <th className="py-3 px-4 font-semibold text-right">JP/Pekan</th>
                      <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {subjects.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                          {s.name}
                          {s.isArabic && (
                            <span className="ml-2 text-xs text-emerald-700 dark:text-emerald-400 font-normal">
                              · RTL Arab
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400">{s.category}</td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400">{s.jenjang}</td>
                        <td className="py-2.5 px-4 text-right font-mono-num text-xs">{s.jpPerWeek} JP</td>
                        <td className="py-2.5 px-4 text-right">
                          {s.isCustom ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await api.deleteSubject(s.id);
                                await onRefreshSubjects();
                              }}
                              className="text-slate-400 hover:text-rose-600 cursor-pointer p-1"
                              title="Hapus mapel custom"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Standar</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Surface>
          </div>
        </div>
      )}

      {/* TAB 3: CAPAIAN PEMBELAJARAN (CP) */}
      {tab === 'cp' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <Surface className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Input / Impor CP</h2>
                <Button type="button" variant="secondary" size="sm" disabled={aiCpBusy} onClick={handleAiDraftCp}>
                  {aiCpBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Bantu Susun Draf AI</span>
                </Button>
              </div>
              <form onSubmit={handleSaveCp} className="space-y-3.5">
                <div>
                  <FieldLabel label="Mata Pelajaran" required />
                  <Select value={cpSubject} onChange={(e) => setCpSubject(e.target.value)}>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel label="Jenjang" />
                    <Select value={cpJenjang} onChange={(e) => handleJenjangChange(e.target.value as Jenjang)}>
                      <option value="RA">RA</option>
                      <option value="MI">MI</option>
                      <option value="MTs">MTs</option>
                      <option value="MA">MA</option>
                    </Select>
                  </div>
                  <div>
                    <FieldLabel label="Fase" />
                    <Select value={cpFase} onChange={(e) => setCpFase(e.target.value)}>
                      {JENJANG_META[cpJenjang].fasi.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div>
                  <FieldLabel label="Elemen CP" />
                  <Input
                    value={cpElemen}
                    onChange={(e) => setCpElemen(e.target.value)}
                    placeholder="Contoh: Al-Qur'an Hadis / Bilangan / Menyimak"
                  />
                </div>
                <div>
                  <FieldLabel
                    label="Teks Capaian Pembelajaran (Paste atau Draf)"
                    hint={cpIsAiDraft ? 'Draf AI — mohon cocokkan' : undefined}
                    required
                  />
                  <Textarea
                    rows={5}
                    value={cpText}
                    onChange={(e) => {
                      setCpText(e.target.value);
                      if (!e.target.value.trim()) setCpIsAiDraft(false);
                    }}
                    placeholder="Tempel teks Capaian Pembelajaran resmi Kemenag/Kemendikbud atau klik 'Bantu Susun Draf AI'..."
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={cpBusy}>
                  <Plus className="w-4 h-4" />
                  <span>Simpan Capaian Pembelajaran</span>
                </Button>
              </form>
            </Surface>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {cpItems.length === 0 ? (
              <Surface className="p-8 text-center text-sm text-slate-500">
                Belum ada Capaian Pembelajaran tersimpan. Tambahkan secara manual atau susun draf dengan AI di panel kiri.
              </Surface>
            ) : (
              cpItems.map((cp) => (
                <Surface key={cp.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {cp.subjectName} — {cp.elemen}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {cp.jenjang} · {cp.fase}
                        {cp.isAiDraft && (
                          <span className="text-amber-700 dark:text-amber-400 font-medium">
                            {' '}· Draf, mohon cocokkan dengan CP resmi
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteCp(cp.id);
                        await onRefreshCp();
                      }}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer p-1"
                      title="Hapus CP"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-2.5 leading-relaxed whitespace-pre-line">
                    {cp.cpText}
                  </p>
                </Surface>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
