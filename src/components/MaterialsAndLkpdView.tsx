import React, { useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  BookCopy,
  CheckCircle2,
  Eye,
  FileDown,
  FileText,
  ImagePlus,
  Layers,
  Loader2,
  Palette,
  Plus,
  Save,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button, FieldLabel, Input, Select, Surface, Textarea } from './ui';
import { ExportToolbar } from './ExportToolbar';
import { RichTextEditor } from './RichTextEditor';
import { api } from '../lib/api';
import {
  buildLkpdBodyHtml,
  exportLkpdDocx,
  exportLkpdPdf,
  exportMaterialDocx,
  exportMaterialPdf,
} from '../lib/exportStage6to8';
import {
  LKPD_ICON_OPTIONS,
  getActivityIconSvg,
  inferMascotTheme,
} from '../lib/lkpdIllustrations';
import {
  JENJANG_META,
  type DocFontFamily,
  type DocTemplateStyle,
  type Jenjang,
  type KbcReferenceData,
  type LkpdActivityModel,
  type LkpdMascotTheme,
  type LkpdMatchingItem,
  type LkpdPracticeRow,
  type LkpdVisualTheme,
  type MaterialAttachment,
  type MaterialDoc,
  type MaterialMediaItem,
  type MediaType,
  type Subject,
  type TeacherProfile,
  type TeachingModule,
} from '../types/sipar';

interface MaterialsAndLkpdViewProps {
  activeProfile: TeacherProfile | undefined;
  subjects: Subject[];
  kbcRef: KbcReferenceData;
  modules: TeachingModule[];
  materials: MaterialDoc[];
  onRefreshMaterials: () => Promise<void>;
  onNextStep: () => void;
}

const MEDIA_TYPES: MediaType[] = ['Visual', 'Audio', 'Alat Peraga', 'Aplikasi / Link', 'Ide Permainan'];

const LKPD_THEME_OPTIONS: Array<{ value: LkpdVisualTheme; label: string; desc: string; swatch: string }> = [
  { value: 'jurnal_kbc', label: 'Hijau Ceria (Poster)', desc: 'Segar, ceria & ramah anak', swatch: 'bg-lime-500' },
  { value: 'misi_petualangan', label: 'Toska Petualangan', desc: 'Tantangan seru & penuh energi', swatch: 'bg-teal-500' },
  { value: 'lab_kolaborasi', label: 'Biru Sains & Lab', desc: 'Cerah eksploratif & riset', swatch: 'bg-sky-500' },
  { value: 'kreatif_madrasah', label: 'Kuning Emas Kreatif', desc: 'Hangat khas madrasah', swatch: 'bg-amber-500' },
];

const LKPD_MASCOT_OPTIONS: Array<{ value: LkpdMascotTheme; label: string }> = [
  { value: 'umum_madrasah', label: 'Umum Madrasah Ceria' },
  { value: 'olahraga', label: 'Olahraga & Gerak (PJOK)' },
  { value: 'pai_akhlak', label: 'PAI, Al-Qur\'an & Akhlak' },
  { value: 'sains_alam', label: 'IPAS, Sains & Cinta Alam' },
  { value: 'literasi_matematika', label: 'Literasi, Bahasa & Matematika' },
];

const LKPD_MODEL_OPTIONS: Array<{ value: LkpdActivityModel; label: string }> = [
  { value: 'teka_teki_jodohkan', label: 'Tarik Garis Menjodohkan & Bintang Praktik' },
  { value: 'studi_kasus', label: 'Studi Kasus Nyata & Solusi Cinta' },
  { value: 'misi_kelompok', label: 'Misi Berkelompok 3 Pos' },
  { value: 'peta_konsep', label: 'Peta Konsep & Eksplorasi Visual' },
  { value: 'wawancara_observasi', label: 'Mini Riset, Observasi & Wawancara' },
  { value: 'proyek_aksi_nyata', label: 'Proyek Mini & Aksi Nyata Panca Cinta' },
];

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function defaultMatchingBySubject(subjName: string): LkpdMatchingItem[] {
  const mascot = inferMascotTheme(subjName);
  if (mascot === 'olahraga') {
    return [
      { id: 'm1', iconKey: 'mendorong', description: 'Mendorong seperti mendorong kotak ke depan.', matchLabel: 'MENDORONG' },
      { id: 'm2', iconKey: 'menekuk', description: 'Menekuk seperti menekuk badan ke bawah.', matchLabel: 'MENEKUK' },
      { id: 'm3', iconKey: 'menarik', description: 'Menarik seperti menarik tali ke belakang.', matchLabel: 'MENARIK' },
    ];
  }
  if (mascot === 'pai_akhlak') {
    return [
      { id: 'm1', iconKey: 'mengaji', description: 'Membaca ayat suci Al-Qur\'an dengan tartil dan hati ikhlas.', matchLabel: 'CINTA AL-QUR\'AN' },
      { id: 'm2', iconKey: 'berbagi', description: 'Membantu teman yang kesulitan dengan sikap santun dan ramah.', matchLabel: 'AKHLAK MULIA' },
      { id: 'm3', iconKey: 'berdoa', description: 'Mengawali dan mengakhiri belajar dengan doa yang khusyuk.', matchLabel: 'CINTA ALLAH SWT.' },
    ];
  }
  if (mascot === 'sains_alam') {
    return [
      { id: 'm1', iconKey: 'menanam', description: 'Merawat tanaman di lingkungan madrasah agar tumbuh subur.', matchLabel: 'CINTA ALAM' },
      { id: 'm2', iconKey: 'kaca_pembesar', description: 'Mengamati fenomena alam dengan teliti dan rasa ingin tahu.', matchLabel: 'OBSERVASI' },
      { id: 'm3', iconKey: 'kebersihan', description: 'Membuang serta memilah sampah demi kebersihan lingkungan.', matchLabel: 'KEBERSIHAN' },
    ];
  }
  return [
    { id: 'm1', iconKey: 'buku', description: 'Membaca sumber belajar dengan teliti untuk memahami konsep inti.', matchLabel: 'MEMAHAMI' },
    { id: 'm2', iconKey: 'diskusi', description: 'Bekerja sama dalam kelompok dengan saling menghargai pendapat.', matchLabel: 'KOLABORASI' },
    { id: 'm3', iconKey: 'menulis', description: 'Mencatat kesimpulan dan langkah kebaikan nyata di madrasah.', matchLabel: 'AKSI NYATA' },
  ];
}

function defaultPracticeBySubject(subjName: string): LkpdPracticeRow[] {
  const mascot = inferMascotTheme(subjName);
  if (mascot === 'olahraga') {
    return [
      { id: 'p1', iconKey: 'mendorong', label: 'Gerak Mendorong' },
      { id: 'p2', iconKey: 'menekuk', label: 'Gerak Menekuk' },
      { id: 'p3', iconKey: 'menarik', label: 'Gerak Menarik' },
    ];
  }
  if (mascot === 'pai_akhlak') {
    return [
      { id: 'p1', iconKey: 'mengaji', label: 'Membaca Dalil dengan Tartil' },
      { id: 'p2', iconKey: 'berbagi', label: 'Mempraktikkan Akhlak Santun' },
      { id: 'p3', iconKey: 'berdoa', label: 'Berdoa & Bersyukur Bersama' },
    ];
  }
  return [
    { id: 'p1', iconKey: 'buku', label: 'Memahami Konsep Utama' },
    { id: 'p2', iconKey: 'diskusi', label: 'Aktif Mencoba & Berdiskusi' },
    { id: 'p3', iconKey: 'bintang', label: 'Mengamalkan Nilai Cinta KBC' },
  ];
}

function createEmptyMaterial(
  profile: TeacherProfile | undefined,
  subjects: Subject[],
  kbcRef: KbcReferenceData,
  mod?: TeachingModule
): MaterialDoc {
  const jenjang: Jenjang = mod?.jenjang ?? profile?.jenjang ?? 'MI';
  const subjName = mod?.subjectName ?? subjects[0]?.name ?? "Al-Qur'an Hadis";
  const subj = subjects.find((s) => s.name === subjName);
  const firstPc = mod?.temaKbc.pancaCinta[0] ?? kbcRef.pancaCinta[0]?.name ?? 'Cinta Allah Swt. dan Rasul-Nya';
  const mascotTheme = inferMascotTheme(subjName);
  const k1Items = defaultMatchingBySubject(subjName);
  const k2Rows = defaultPracticeBySubject(subjName);

  return {
    id: '',
    profileId: profile?.id ?? '',
    moduleId: mod?.id ?? '',
    title: mod ? `Bahan Ajar & LKPD: ${mod.title}` : `Bahan Ajar & LKPD ${subjName}`,
    subjectName: subjName,
    jenjang,
    fase: mod?.fase ?? JENJANG_META[jenjang].fasi[0],
    kelas: mod?.kelas ?? JENJANG_META[jenjang].kelas[0],
    semester: mod?.semester ?? 1,
    isArabicSubject: mod?.isArabicSubject ?? Boolean(subj?.isArabic),
    templateStyle: mod?.templateStyle ?? 'kop_madrasah',
    fontFamily: mod?.fontFamily ?? 'times',
    ringkasanMateriHtml: '<p>Tuliskan ringkasan konsep utama secara runtut dan mudah dipahami peserta didik.</p>',
    ilustrasiKontekstualHtml: '<p>Berikan kisah nyata atau studi kasus kehidupan sehari-hari siswa madrasah.</p>',
    nilaiKbcHtml: `<p><strong>Integrasi ${firstPc}:</strong> Ajak siswa menghayati hikmah dan nilai kasih sayang dalam materi ini.</p>`,
    contohHtml: '<p>Sertakan contoh konkret penerapan materi di lingkungan rumah dan madrasah.</p>',
    latihanHtml: '<ol><li>Pertanyaan pemahaman konsep dasar.</li><li>Pertanyaan penerapan nilai KBC.</li></ol>',
    lkpd: {
      judul: mod ? `Aktivitas ${mod.title}` : `Aktivitas ${subjName}`,
      subJudul: `Mengenal ${subjName} dengan Gembira`,
      temaDesain: 'jurnal_kbc',
      modelAktivitas: 'teka_teki_jodohkan',
      temaIlustrasi: mascotTheme,
      tampilkanKop: false,
      quoteMotivasi: '',
      ruangKaryaLabel: 'Ruang Karya Siswa',
      sloganBawah: 'TERUS BERLATIH, TUMBUH PRESTASI!',
      kegiatan1Mode: 'tarik_garis',
      kegiatan1Judul: 'Kegiatan 1: Tarik Garis Ceria (Menjodohkan)',
      kegiatan1Instruksi: 'Tarik garis dari gambar di sebelah kiri ke istilah yang sesuai di sebelah kanan!',
      kegiatan1Items: k1Items,
      kegiatan1RightOrder: k1Items.length >= 2 ? [...k1Items.slice(1), k1Items[0]].map((x) => x.id) : k1Items.map((x) => x.id),
      kegiatan2Mode: 'bintang_praktik',
      kegiatan2Judul: 'Kegiatan 2: Jurnal Praktekku (Bintang Keberhasilan)',
      kegiatan2Instruksi: 'Berikan tanda centang (✓) pada bintang saat aku berhasil mempraktikkannya!',
      kegiatan2Columns: ['Percobaan 1', 'Percobaan 2', 'Percobaan 3'],
      kegiatan2Rows: k2Rows,
      kegiatan3Judul: 'Kegiatan 3: Refleksi Perasaan',
      kegiatan3Instruksi: 'Lingkari emotikon yang sesuai dengan perasaanmu saat belajar hari ini!',
      kegiatan3Opsi: ['Sangat Senang', 'Biasa Saja', 'Lelah'],
      petunjukHtml:
        '<ol><li>Awali dengan basmalah dan doa belajar.</li><li>Amati gambar dan kerjakan setiap kegiatan dengan ceria.</li></ol>',
      tujuanKbcHtml: `<p>Siswa memahami konsep inti materi sekaligus mengamalkan nilai <strong>${firstPc}</strong>.</p>`,
      alatBahanHtml: '<ul><li>Alat tulis & pensil warna</li></ul>',
      aktivitas1Html:
        '<p><strong>Ayo Mengamati:</strong> Diskusikan contoh nyata materi hari ini bersama teman sebangkumu!</p>',
      aktivitas2Html:
        '<table><thead><tr><th>Aspek Pengamatan</th><th>Temuan Kelompok</th><th>Nilai Cinta KBC</th></tr></thead><tbody><tr><td>1. Konsep Utama</td><td></td><td></td></tr><tr><td>2. Contoh Nyata</td><td></td><td></td></tr></tbody></table>',
      aktivitas3Html:
        '<p>☐ Sangat Senang &nbsp;&nbsp; ☐ Biasa Saja &nbsp;&nbsp; ☐ Masih Perlu Latihan</p>',
      catatanGuruHtml: '<p>Hebat! Pertahankan semangat belajar dan kerja sama yang santun bersama teman.</p>',
    },
    mediaList: [
      {
        id: `med-${Date.now()}`,
        name: 'Kartu Bergambar & Nilai Cinta (KBC Card)',
        type: 'Visual',
        purpose: 'Membantu siswa mencocokkan konsep inti melalui ilustrasi visual yang ceria.',
        howToUse: 'Bagikan kartu gambar ke kelompok siswa sebelum mengerjakan aktivitas Tarik Garis.',
      },
    ],
    attachments: [],
    aiDraftSections: {},
    updatedAt: new Date().toISOString(),
  };
}

export function MaterialsAndLkpdView({
  activeProfile,
  subjects,
  kbcRef,
  modules,
  materials,
  onRefreshMaterials,
  onNextStep,
}: MaterialsAndLkpdViewProps) {
  const initialDoc = useMemo<MaterialDoc>(() => {
    if (materials[0]) return JSON.parse(JSON.stringify(materials[0]));
    return createEmptyMaterial(activeProfile, subjects, kbcRef, modules[0]);
  }, [materials, activeProfile, subjects, kbcRef, modules]);

  const [doc, setDoc] = useState<MaterialDoc>(initialDoc);
  const [subTab, setSubTab] = useState<'bahan_ajar' | 'lkpd' | 'media'>('lkpd');
  const [lkpdViewMode, setLkpdViewMode] = useState<'split' | 'editor' | 'preview'>('split');
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState<'all' | 'lkpd_only' | null>(null);
  const [lkpdExportBusy, setLkpdExportBusy] = useState<'docx' | 'pdf' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedModule = modules.find((m) => m.id === doc.moduleId);
  const pancaCintaNames = kbcRef.pancaCinta.map((p) => p.name);

  const contextInfo = useMemo(() => {
    const tp = selectedModule ? stripHtml(selectedModule.desain.tujuanPembelajaranHtml) : doc.title;
    const pc = selectedModule?.temaKbc.pancaCinta.join(', ') || kbcRef.pancaCinta[0]?.name || '';
    return `Mapel: ${doc.subjectName}, Jenjang/Fase/Kelas: ${doc.jenjang}/${doc.fase}/${doc.kelas}, TP: ${tp}, Panca Cinta: ${pc}`;
  }, [selectedModule, doc.title, doc.subjectName, doc.jenjang, doc.fase, doc.kelas, kbcRef]);

  const sanitizedPreviewHtml = useMemo(() => {
    const body = buildLkpdBodyHtml(doc);
    return DOMPurify.sanitize(body, {
      ADD_TAGS: ['style', 'svg', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'line', 'text'],
      ADD_ATTR: ['viewBox', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'text-anchor', 'transform', 'xmlns'],
    });
  }, [doc]);

  const handleLinkModule = (modId: string) => {
    const mod = modules.find((m) => m.id === modId);
    if (!mod) {
      setDoc({ ...doc, moduleId: '' });
      return;
    }
    setDoc({
      ...doc,
      moduleId: mod.id,
      title: `Bahan Ajar & LKPD: ${mod.title}`,
      subjectName: mod.subjectName,
      jenjang: mod.jenjang,
      fase: mod.fase,
      kelas: mod.kelas,
      semester: mod.semester,
      isArabicSubject: mod.isArabicSubject,
      lkpd: {
        ...doc.lkpd,
        judul: `Aktivitas ${mod.title}`,
        subJudul: `${mod.subjectName} · ${mod.kelas}`,
        temaIlustrasi: inferMascotTheme(mod.subjectName),
      },
    });
  };

  const handleSubjectChange = (name: string) => {
    const subj = subjects.find((s) => s.name === name);
    setDoc({
      ...doc,
      subjectName: name,
      isArabicSubject: Boolean(subj?.isArabic),
      lkpd: {
        ...doc.lkpd,
        temaIlustrasi: inferMascotTheme(name),
      },
    });
  };

  const handleGenerateAi = async (mode: 'all' | 'lkpd_only', overrideModel?: LkpdActivityModel) => {
    setAiBusy(mode);
    setError(null);
    setNotice(null);
    try {
      const tp = selectedModule
        ? stripHtml(selectedModule.desain.tujuanPembelajaranHtml)
        : `Memahami materi ${doc.title} pada mata pelajaran ${doc.subjectName}`;
      const cp = selectedModule ? stripHtml(selectedModule.desain.capaianPembelajaranHtml) : '';
      const rawSubTopik = (doc.lkpd.subJudul || '').trim();
      const topik = selectedModule
        ? stripHtml(selectedModule.desain.topikPembelajaranHtml) || selectedModule.title
        : rawSubTopik && !rawSubTopik.toLowerCase().startsWith('mengenal ')
          ? `${doc.title} — ${rawSubTopik}`
          : doc.title;
      const rawRingkasan = stripHtml(doc.ringkasanMateriHtml);
      const ringkasanMateri = rawRingkasan.startsWith('Tuliskan ringkasan konsep utama')
        ? selectedModule
          ? selectedModule.pertemuan.map((p) => `${p.judulPertemuan}: ${stripHtml(p.memahamiHtml)}`).join('\n').slice(0, 1200)
          : ''
        : rawRingkasan.slice(0, 1200);
      const pancaCinta =
        selectedModule && selectedModule.temaKbc.pancaCinta.length > 0
          ? selectedModule.temaKbc.pancaCinta
          : [kbcRef.pancaCinta[0]?.name ?? 'Cinta Allah Swt. dan Rasul-Nya'];
      const materiInsersi = selectedModule
        ? stripHtml(selectedModule.temaKbc.materiInsersiHtml)
        : kbcRef.pancaCinta[0]?.insersiList[0] ?? '';

      const chosenModel = overrideModel ?? doc.lkpd.modelAktivitas ?? 'teka_teki_jodohkan';
      const chosenTheme = doc.lkpd.temaDesain ?? 'jurnal_kbc';

      const res = await api.aiMaterialsGenerate({
        subjectName: doc.subjectName,
        jenjang: doc.jenjang,
        fase: doc.fase,
        kelas: doc.kelas,
        semester: doc.semester,
        isArabicSubject: doc.isArabicSubject,
        modulTitle: doc.title,
        tp,
        topik,
        cp,
        ringkasanMateri,
        subTopik: rawSubTopik,
        madrasahName: activeProfile?.madrasah || 'MI AL FIRDAUS',
        pancaCinta,
        materiInsersi,
        mode,
        modelAktivitas: chosenModel,
        temaDesain: chosenTheme,
      });

      const d = res.draft as Partial<MaterialDoc>;
      const nextMedia: MaterialMediaItem[] = Array.isArray(d.mediaList)
        ? d.mediaList.map((m, idx) => ({
            id: `med-${Date.now()}-${idx}`,
            name: String(m.name || 'Media Pembelajaran'),
            type: MEDIA_TYPES.includes(m.type as MediaType) ? (m.type as MediaType) : 'Visual',
            purpose: String(m.purpose || ''),
            howToUse: String(m.howToUse || ''),
          }))
        : doc.mediaList;

      const aiLkpd = d.lkpd as (Partial<MaterialDoc['lkpd']> & {
        kegiatan1Items?: Array<{ iconKey?: string; description?: string; matchLabel?: string }>;
        kegiatan2Rows?: Array<{ iconKey?: string; label?: string }>;
      }) | undefined;

      const parsedK1Items: LkpdMatchingItem[] | undefined =
        aiLkpd && Array.isArray(aiLkpd.kegiatan1Items) && aiLkpd.kegiatan1Items.length > 0
          ? aiLkpd.kegiatan1Items.map((it, idx) => ({
              id: `k1-${Date.now()}-${idx}`,
              iconKey: String(it.iconKey || 'bintang'),
              description: String(it.description || ''),
              matchLabel: String(it.matchLabel || '').toUpperCase(),
            }))
          : undefined;

      const parsedK1RightOrder =
        parsedK1Items && parsedK1Items.length >= 2
          ? [...parsedK1Items.slice(1), parsedK1Items[0]].map((x) => x.id)
          : parsedK1Items?.map((x) => x.id);

      const parsedK2Rows: LkpdPracticeRow[] | undefined =
        aiLkpd && Array.isArray(aiLkpd.kegiatan2Rows) && aiLkpd.kegiatan2Rows.length > 0
          ? aiLkpd.kegiatan2Rows.map((r, idx) => ({
              id: `k2-${Date.now()}-${idx}`,
              iconKey: String(r.iconKey || 'bintang'),
              label: String(r.label || ''),
            }))
          : undefined;

      const validMascotThemes: LkpdMascotTheme[] = ['olahraga', 'pai_akhlak', 'sains_alam', 'literasi_matematika', 'umum_madrasah'];
      const nextMascot =
        aiLkpd?.temaIlustrasi && validMascotThemes.includes(aiLkpd.temaIlustrasi as LkpdMascotTheme)
          ? (aiLkpd.temaIlustrasi as LkpdMascotTheme)
          : inferMascotTheme(doc.subjectName);

      setDoc((prev) => ({
        ...prev,
        ringkasanMateriHtml: mode === 'all' && d.ringkasanMateriHtml ? d.ringkasanMateriHtml : prev.ringkasanMateriHtml,
        ilustrasiKontekstualHtml:
          mode === 'all' && d.ilustrasiKontekstualHtml ? d.ilustrasiKontekstualHtml : prev.ilustrasiKontekstualHtml,
        nilaiKbcHtml: mode === 'all' && d.nilaiKbcHtml ? d.nilaiKbcHtml : prev.nilaiKbcHtml,
        contohHtml: mode === 'all' && d.contohHtml ? d.contohHtml : prev.contohHtml,
        latihanHtml: mode === 'all' && d.latihanHtml ? d.latihanHtml : prev.latihanHtml,
        lkpd: aiLkpd
          ? {
              ...prev.lkpd,
              modelAktivitas: chosenModel,
              temaDesain: chosenTheme,
              temaIlustrasi: nextMascot,
              judul: aiLkpd.judul || prev.lkpd.judul,
              subJudul: aiLkpd.subJudul || prev.lkpd.subJudul,
              sloganBawah: aiLkpd.sloganBawah || prev.lkpd.sloganBawah,
              quoteMotivasi: aiLkpd.quoteMotivasi ?? prev.lkpd.quoteMotivasi,
              ruangKaryaLabel: aiLkpd.ruangKaryaLabel || prev.lkpd.ruangKaryaLabel,
              kegiatan1Judul: aiLkpd.kegiatan1Judul || prev.lkpd.kegiatan1Judul,
              kegiatan1Instruksi: aiLkpd.kegiatan1Instruksi || prev.lkpd.kegiatan1Instruksi,
              kegiatan1Items: parsedK1Items || prev.lkpd.kegiatan1Items,
              kegiatan1RightOrder: parsedK1RightOrder || prev.lkpd.kegiatan1RightOrder,
              kegiatan2Judul: aiLkpd.kegiatan2Judul || prev.lkpd.kegiatan2Judul,
              kegiatan2Instruksi: aiLkpd.kegiatan2Instruksi || prev.lkpd.kegiatan2Instruksi,
              kegiatan2Columns:
                Array.isArray(aiLkpd.kegiatan2Columns) && aiLkpd.kegiatan2Columns.length === 3
                  ? aiLkpd.kegiatan2Columns
                  : prev.lkpd.kegiatan2Columns,
              kegiatan2Rows: parsedK2Rows || prev.lkpd.kegiatan2Rows,
              kegiatan3Judul: aiLkpd.kegiatan3Judul || prev.lkpd.kegiatan3Judul,
              kegiatan3Instruksi: aiLkpd.kegiatan3Instruksi || prev.lkpd.kegiatan3Instruksi,
              kegiatan3Opsi:
                Array.isArray(aiLkpd.kegiatan3Opsi) && aiLkpd.kegiatan3Opsi.length === 3
                  ? (aiLkpd.kegiatan3Opsi as [string, string, string])
                  : prev.lkpd.kegiatan3Opsi,
              petunjukHtml: aiLkpd.petunjukHtml || prev.lkpd.petunjukHtml,
              tujuanKbcHtml: aiLkpd.tujuanKbcHtml || prev.lkpd.tujuanKbcHtml,
              alatBahanHtml: aiLkpd.alatBahanHtml || prev.lkpd.alatBahanHtml,
              aktivitas1Html: aiLkpd.aktivitas1Html || prev.lkpd.aktivitas1Html,
              aktivitas2Html: aiLkpd.aktivitas2Html || prev.lkpd.aktivitas2Html,
              aktivitas3Html: aiLkpd.aktivitas3Html || prev.lkpd.aktivitas3Html,
              catatanGuruHtml: aiLkpd.catatanGuruHtml || prev.lkpd.catatanGuruHtml,
            }
          : prev.lkpd,
        mediaList: mode === 'all' ? nextMedia : prev.mediaList,
        aiDraftSections: {
          ...prev.aiDraftSections,
          lkpd: true,
          ...(mode === 'all' ? { bahanAjar: true } : {}),
        },
      }));

      setNotice(
        mode === 'lkpd_only'
          ? 'LKPD bergambar ceria berhasil disusun AI — cek pratinjau A4 di kanan atau langsung unduh Word/PDF!'
          : 'Bahan Ajar, LKPD bergambar, dan Media Pembelajaran berhasil disusun AI.'
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyusun Bahan Ajar & LKPD.');
    } finally {
      setAiBusy(null);
    }
  };

  const handleShuffleVariation = () => {
    const currentIdx = LKPD_MODEL_OPTIONS.findIndex((o) => o.value === doc.lkpd.modelAktivitas);
    const nextModel = LKPD_MODEL_OPTIONS[(currentIdx + 1) % LKPD_MODEL_OPTIONS.length].value;
    const currentThemeIdx = LKPD_THEME_OPTIONS.findIndex((t) => t.value === doc.lkpd.temaDesain);
    const nextTheme = LKPD_THEME_OPTIONS[(currentThemeIdx + 1) % LKPD_THEME_OPTIONS.length].value;
    setDoc((prev) => ({
      ...prev,
      lkpd: { ...prev.lkpd, modelAktivitas: nextModel, temaDesain: nextTheme },
    }));
    void handleGenerateAi('lkpd_only', nextModel);
  };

  const activeK1Items = useMemo(() => {
    return doc.lkpd.kegiatan1Items && doc.lkpd.kegiatan1Items.length > 0
      ? doc.lkpd.kegiatan1Items
      : defaultMatchingBySubject(doc.subjectName);
  }, [doc.lkpd.kegiatan1Items, doc.subjectName]);

  const activeK2Rows = useMemo(() => {
    return doc.lkpd.kegiatan2Rows && doc.lkpd.kegiatan2Rows.length > 0
      ? doc.lkpd.kegiatan2Rows
      : defaultPracticeBySubject(doc.subjectName);
  }, [doc.lkpd.kegiatan2Rows, doc.subjectName]);

  const handleShuffleRightOrder = () => {
    const ids = activeK1Items.map((it) => it.id);
    if (ids.length < 2) return;
    const current = doc.lkpd.kegiatan1RightOrder || ids;
    const rotated = [...current.slice(1), current[0]];
    setDoc((prev) => ({
      ...prev,
      lkpd: { ...prev.lkpd, kegiatan1Items: activeK1Items, kegiatan1RightOrder: rotated },
    }));
  };

  const handleUploadMatchingImg = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Format gambar harus PNG, JPG, atau WebP.');
      return;
    }
    if (file.size > 1024 * 1024) {
      setError('Ukuran gambar item maksimal 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const next = [...activeK1Items];
      next[idx] = { ...next[idx], customImgDataUrl: String(reader.result || '') };
      setDoc((prev) => ({ ...prev, lkpd: { ...prev.lkpd, kegiatan1Items: next } }));
      setError(null);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.saveMaterial({ ...doc, profileId: activeProfile?.id ?? doc.profileId });
      setDoc(res.item);
      await onRefreshMaterials();
      setNotice('Bahan Ajar, LKPD, dan Media Pembelajaran berhasil disimpan.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan Bahan Ajar & LKPD.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!id) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteMaterial(id);
      await onRefreshMaterials();
      setDoc(createEmptyMaterial(activeProfile, subjects, kbcRef, modules[0]));
      setNotice('Dokumen Bahan Ajar & LKPD dihapus.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus dokumen.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Format gambar harus PNG, JPG, atau WebP.');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 1,5 MB agar dokumen Word & PDF tetap ringan.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const att: MaterialAttachment = {
        id: `att-${Date.now()}`,
        caption: file.name.replace(/\.[^.]+$/, ''),
        dataUrl,
      };
      setDoc((prev) => ({ ...prev, attachments: [...prev.attachments, att] }));
      setError(null);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addMediaRow = () => {
    setDoc((prev) => ({
      ...prev,
      mediaList: [
        ...prev.mediaList,
        {
          id: `med-${Date.now()}`,
          name: '',
          type: 'Visual',
          purpose: '',
          howToUse: '',
        },
      ],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Main Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookCopy className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Bahan Ajar, LKPD & Media Pembelajaran</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Susun Bahan Ajar, LKPD kreatif siap cetak dengan variasi aktivitas & tema visual, daftar media, serta lampiran gambar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportToolbar
            templateStyle={doc.templateStyle}
            fontFamily={doc.fontFamily}
            onChangeTemplate={(templateStyle: DocTemplateStyle) => setDoc({ ...doc, templateStyle })}
            onChangeFont={(fontFamily: DocFontFamily) => setDoc({ ...doc, fontFamily })}
            onExportDocx={() => exportMaterialDocx(doc, activeProfile)}
            onExportPdf={() => exportMaterialPdf(doc, activeProfile)}
            docxLabel="Bahan Ajar (.docx)"
            pdfLabel="Bahan Ajar (.pdf)"
          />
          <Button onClick={handleSave} disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Perangkat</span>
          </Button>
          <Button variant="secondary" onClick={onNextStep}>
            <span>Lanjut ke Penilaian</span>
          </Button>
        </div>
      </div>

      {/* Saved Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Dokumen tersimpan:</span>
        {materials.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setDoc(JSON.parse(JSON.stringify(m)))}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
              doc.id === m.id
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {m.subjectName} · {m.kelas}
          </button>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setDoc(createEmptyMaterial(activeProfile, subjects, kbcRef, modules[0]))}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Buat Baru</span>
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

      {/* Metadata & Module Linkage */}
      <Surface className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <FieldLabel label="Tautkan Modul Ajar (Opsional)" />
            <Select value={doc.moduleId} onChange={(e) => handleLinkModule(e.target.value)}>
              <option value="">-- Buat Mandiri tanpa Modul --</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title} ({m.subjectName} · {m.kelas})
                </option>
              ))}
            </Select>
          </div>
          <div className="lg:col-span-2">
            <FieldLabel label="Judul Perangkat Bahan Ajar" />
            <Input value={doc.title} onChange={(e) => setDoc({ ...doc, title: e.target.value })} />
          </div>
          <div>
            <FieldLabel label="Mata Pelajaran" />
            <Select value={doc.subjectName} onChange={(e) => handleSubjectChange(e.target.value)}>
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel label="Kelas / Semester" />
            <div className="grid grid-cols-2 gap-1.5">
              <Select value={doc.kelas} onChange={(e) => setDoc({ ...doc, kelas: e.target.value })}>
                {JENJANG_META[doc.jenjang].kelas.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </Select>
              <Select value={String(doc.semester)} onChange={(e) => setDoc({ ...doc, semester: Number(e.target.value) === 2 ? 2 : 1 })}>
                <option value="1">Smt 1</option>
                <option value="2">Smt 2</option>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab('lkpd')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                subTab === 'lkpd'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Studio LKPD Kreatif
            </button>
            <button
              type="button"
              onClick={() => setSubTab('bahan_ajar')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                subTab === 'bahan_ajar'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Ringkasan Bahan Ajar
            </button>
            <button
              type="button"
              onClick={() => setSubTab('media')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                subTab === 'media'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Media Pembelajaran & Gambar ({doc.mediaList.length})
            </button>
          </div>

          <Button type="button" variant="secondary" disabled={aiBusy !== null} onClick={() => handleGenerateAi('all')}>
            {aiBusy === 'all' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>Buat Bahan Ajar & LKPD dengan AI</span>
          </Button>
        </div>
      </Surface>

      {/* TAB 1: STUDIO LKPD KREATIF + LIVE PREVIEW */}
      {subTab === 'lkpd' && (
        <div className="space-y-4">
          {/* Control Strip: Theme + Mascot Illustration + View Mode + Downloads */}
          <Surface className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Palette className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Studio Desain & Ilustrasi LKPD Bergambar</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tata letak poster edukasi ceria lengkap dengan ilustrasi karakter, aktivitas Tarik Garis Menjodohkan, Jurnal Bintang Keberhasilan, dan Refleksi Emotikon.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="secondary" size="sm" disabled={aiBusy !== null} onClick={() => handleGenerateAi('lkpd_only')}>
                  {aiBusy === 'lkpd_only' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Buat LKPD Bergambar AI</span>
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={aiBusy !== null} onClick={handleShuffleVariation}>
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Ganti Tema & Susun Ulang</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={lkpdExportBusy !== null}
                  onClick={async () => {
                    setLkpdExportBusy('docx');
                    try {
                      await exportLkpdDocx(doc, activeProfile);
                    } finally {
                      setLkpdExportBusy(null);
                    }
                  }}
                >
                  {lkpdExportBusy === 'docx' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                  <span>Unduh LKPD (.docx)</span>
                </Button>
                <Button
                  type="button"
                  variant="gold"
                  size="sm"
                  disabled={lkpdExportBusy !== null}
                  onClick={async () => {
                    setLkpdExportBusy('pdf');
                    try {
                      await exportLkpdPdf(doc, activeProfile);
                    } finally {
                      setLkpdExportBusy(null);
                    }
                  }}
                >
                  {lkpdExportBusy === 'pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
                  <span>Unduh LKPD (.pdf)</span>
                </Button>
              </div>
            </div>

            {/* Visual Theme + Mascot Set + View Mode */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-6">
                <FieldLabel label="Tema Warna Poster Lembar Siswa" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LKPD_THEME_OPTIONS.map((opt) => {
                    const active = (doc.lkpd.temaDesain || 'jurnal_kbc') === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDoc({ ...doc, lkpd: { ...doc.lkpd, temaDesain: opt.value } })}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/50 dark:border-emerald-500'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className={`w-3 h-3 rounded-sm shrink-0 ${opt.swatch}`} />
                          <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">{opt.label}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-3">
                <FieldLabel label="Ilustrasi Karakter Header" />
                <Select
                  value={doc.lkpd.temaIlustrasi || inferMascotTheme(doc.subjectName)}
                  onChange={(e) =>
                    setDoc({ ...doc, lkpd: { ...doc.lkpd, temaIlustrasi: e.target.value as LkpdMascotTheme } })
                  }
                >
                  {LKPD_MASCOT_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="lg:col-span-3">
                <FieldLabel label="Tampilan Kerja" />
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {[
                    { key: 'split', label: 'Edit + Pratinjau' },
                    { key: 'editor', label: 'Editor' },
                    { key: 'preview', label: 'Pratinjau A4' },
                  ].map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() => setLkpdViewMode(v.key as typeof lkpdViewMode)}
                      className={`py-1.5 px-2 rounded-md text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        lkpdViewMode === v.key
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={Boolean(doc.lkpd.tampilkanKop)}
                  onChange={(e) => setDoc({ ...doc, lkpd: { ...doc.lkpd, tampilkanKop: e.target.checked } })}
                  className="rounded border-slate-300 text-emerald-700"
                />
                <span>Tampilkan Kop Surat Madrasah di atas poster LKPD</span>
              </label>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 dark:text-slate-400">Fokus Model AI:</span>
                <Select
                  className="h-8 text-xs w-64"
                  value={doc.lkpd.modelAktivitas || 'teka_teki_jodohkan'}
                  onChange={(e) =>
                    setDoc({ ...doc, lkpd: { ...doc.lkpd, modelAktivitas: e.target.value as LkpdActivityModel } })
                  }
                >
                  {LKPD_MODEL_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </Surface>

          {/* Main Split / Full Layout */}
          <div className={lkpdViewMode === 'split' ? 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start' : 'space-y-4'}>
            {/* EDITOR COLUMN */}
            {lkpdViewMode !== 'preview' && (
              <div className={lkpdViewMode === 'split' ? 'xl:col-span-6 space-y-4' : 'space-y-4'}>
                {/* Banner Judul & Pita */}
                <Surface className="p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Header Poster & Pita Motivasi</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <FieldLabel label="Judul Besar Poster LKPD" />
                      <Input
                        value={doc.lkpd.judul}
                        placeholder="Contoh: AKTIVITAS GERAK & GAYA"
                        onChange={(e) => setDoc({ ...doc, lkpd: { ...doc.lkpd, judul: e.target.value } })}
                      />
                    </div>
                    <div>
                      <FieldLabel label="Pita Subjudul Banner" />
                      <Input
                        value={doc.lkpd.subJudul || ''}
                        placeholder="Contoh: MENGENAL GERAK DALAM OLAHRAGA"
                        onChange={(e) => setDoc({ ...doc, lkpd: { ...doc.lkpd, subJudul: e.target.value } })}
                      />
                    </div>
                    <div>
                      <FieldLabel label="Slogan Pita Bawah" />
                      <Input
                        value={doc.lkpd.sloganBawah || ''}
                        placeholder="Contoh: TERUS BERLATIH, TUMBUH PRESTASI!"
                        onChange={(e) => setDoc({ ...doc, lkpd: { ...doc.lkpd, sloganBawah: e.target.value } })}
                      />
                    </div>
                    <div>
                      <FieldLabel label="Mutiara Cinta KBC (Opsional, kosongkan jika tak perlu)" />
                      <Input
                        value={doc.lkpd.quoteMotivasi || ''}
                        placeholder="Kutipan inspiratif KBC singkat..."
                        onChange={(e) => setDoc({ ...doc, lkpd: { ...doc.lkpd, quoteMotivasi: e.target.value } })}
                      />
                    </div>
                  </div>
                </Surface>

                {/* Kegiatan 1: Tarik Garis / Uraian Bebas */}
                <Surface className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">1. Bagian Kegiatan 1</h3>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                      {[
                        { key: 'tarik_garis', label: 'Tarik Garis Bergambar' },
                        { key: 'uraian_bebas', label: 'Teks / Uraian Bebas' },
                      ].map((m) => (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() =>
                            setDoc({
                              ...doc,
                              lkpd: { ...doc.lkpd, kegiatan1Mode: m.key as 'tarik_garis' | 'uraian_bebas' },
                            })
                          }
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                            (doc.lkpd.kegiatan1Mode || 'tarik_garis') === m.key
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <FieldLabel label="Judul Bar Kegiatan 1" />
                    <Input
                      value={doc.lkpd.kegiatan1Judul || 'Kegiatan 1: Tarik Garis Ceria (Menjodohkan)'}
                      onChange={(e) => setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan1Judul: e.target.value } })}
                    />
                  </div>

                  {(doc.lkpd.kegiatan1Mode || 'tarik_garis') === 'tarik_garis' ? (
                    <div className="space-y-3">
                      <div>
                        <FieldLabel label="Instruksi Tarik Garis" />
                        <Input
                          value={
                            doc.lkpd.kegiatan1Instruksi ||
                            'Tarik garis dari gambar di sebelah kiri ke istilah yang sesuai di sebelah kanan!'
                          }
                          onChange={(e) => setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan1Instruksi: e.target.value } })}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          Daftar Pasangan Gambar & Jawaban ({activeK1Items.length} item)
                        </span>
                        <div className="flex items-center gap-2">
                          <Button type="button" variant="outline" size="sm" onClick={handleShuffleRightOrder}>
                            <Shuffle className="w-3.5 h-3.5" />
                            <span>Acak Posisi Kanan</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const newId = `k1-${Date.now()}`;
                              const next = [
                                ...activeK1Items,
                                { id: newId, iconKey: 'bintang', description: 'Deskripsi item baru...', matchLabel: 'JAWABAN' },
                              ];
                              setDoc({
                                ...doc,
                                lkpd: {
                                  ...doc.lkpd,
                                  kegiatan1Items: next,
                                  kegiatan1RightOrder: [...(doc.lkpd.kegiatan1RightOrder || activeK1Items.map((x) => x.id)), newId],
                                },
                              });
                            }}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah Baris</span>
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        {activeK1Items.map((item, idx) => (
                          <div
                            key={item.id}
                            className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <div
                                className="w-11 h-11 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden"
                                dangerouslySetInnerHTML={{
                                  __html: item.customImgDataUrl
                                    ? `<img src="${DOMPurify.sanitize(item.customImgDataUrl)}" alt="" class="w-10 h-10 object-contain" />`
                                    : DOMPurify.sanitize(getActivityIconSvg(item.iconKey, 40), {
                                        ADD_TAGS: ['svg', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'line'],
                                        ADD_ATTR: ['viewBox', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray'],
                                      }),
                                }}
                              />
                              <div className="flex-1 min-w-[160px]">
                                <Select
                                  className="h-9 text-xs"
                                  value={item.iconKey}
                                  onChange={(e) => {
                                    const next = [...activeK1Items];
                                    next[idx] = { ...item, iconKey: e.target.value, customImgDataUrl: undefined };
                                    setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan1Items: next } });
                                  }}
                                >
                                  {LKPD_ICON_OPTIONS.map((ic) => (
                                    <option key={ic.key} value={ic.key}>
                                      Ilustrasi: {ic.label}
                                    </option>
                                  ))}
                                </Select>
                              </div>
                              <label className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium cursor-pointer hover:bg-slate-50">
                                <ImagePlus className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                                <span>Foto Sendiri</span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  className="sr-only"
                                  onChange={(e) => handleUploadMatchingImg(idx, e)}
                                />
                              </label>
                              {activeK1Items.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = activeK1Items.filter((x) => x.id !== item.id);
                                    setDoc({
                                      ...doc,
                                      lkpd: {
                                        ...doc.lkpd,
                                        kegiatan1Items: next,
                                        kegiatan1RightOrder: (doc.lkpd.kegiatan1RightOrder || activeK1Items.map((x) => x.id)).filter(
                                          (id) => id !== item.id
                                        ),
                                      },
                                    });
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                                  title="Hapus baris"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                              <div className="sm:col-span-7">
                                <Input
                                  className="h-9 text-xs"
                                  placeholder="Keterangan gambar sebelah kiri..."
                                  value={item.description}
                                  onChange={(e) => {
                                    const next = [...activeK1Items];
                                    next[idx] = { ...item, description: e.target.value };
                                    setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan1Items: next } });
                                  }}
                                />
                              </div>
                              <div className="sm:col-span-5">
                                <Input
                                  className="h-9 text-xs font-bold uppercase"
                                  placeholder="Label Jawaban Kanan..."
                                  value={item.matchLabel}
                                  onChange={(e) => {
                                    const next = [...activeK1Items];
                                    next[idx] = { ...item, matchLabel: e.target.value };
                                    setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan1Items: next } });
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <RichTextEditor
                      label="Konten Aktivitas 1 (Teks / Uraian)"
                      value={doc.lkpd.aktivitas1Html}
                      onChange={(html) => setDoc({ ...doc, lkpd: { ...doc.lkpd, aktivitas1Html: html } })}
                      contextInfo={contextInfo}
                      isAiDraft={doc.aiDraftSections.lkpd}
                      isArabicSubject={doc.isArabicSubject}
                      pancaCintaOptions={pancaCintaNames}
                      minHeight="110px"
                    />
                  )}
                </Surface>

                {/* Kegiatan 2: Jurnal Bintang / Tabel Eksplorasi */}
                <Surface className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">2. Bagian Kegiatan 2</h3>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                      {[
                        { key: 'bintang_praktik', label: 'Jurnal Bintang ☆' },
                        { key: 'tabel_eksplorasi', label: 'Tabel Eksplorasi Bebas' },
                      ].map((m) => (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() =>
                            setDoc({
                              ...doc,
                              lkpd: { ...doc.lkpd, kegiatan2Mode: m.key as 'bintang_praktik' | 'tabel_eksplorasi' },
                            })
                          }
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                            (doc.lkpd.kegiatan2Mode || 'bintang_praktik') === m.key
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <FieldLabel label="Judul Bar Kegiatan 2" />
                    <Input
                      value={doc.lkpd.kegiatan2Judul || 'Kegiatan 2: Jurnal Praktekku (Bintang Keberhasilan)'}
                      onChange={(e) => setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan2Judul: e.target.value } })}
                    />
                  </div>

                  {(doc.lkpd.kegiatan2Mode || 'bintang_praktik') === 'bintang_praktik' ? (
                    <div className="space-y-3">
                      <div>
                        <FieldLabel label="Instruksi Jurnal Bintang" />
                        <Input
                          value={
                            doc.lkpd.kegiatan2Instruksi ||
                            'Berikan tanda centang (✓) pada bintang saat aku berhasil mempraktikkannya!'
                          }
                          onChange={(e) => setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan2Instruksi: e.target.value } })}
                        />
                      </div>

                      <div>
                        <FieldLabel label="Nama 3 Kolom Bintang Keberhasilan" />
                        <div className="grid grid-cols-3 gap-2">
                          {[0, 1, 2].map((colIdx) => {
                            const cols = doc.lkpd.kegiatan2Columns?.length === 3
                              ? [...doc.lkpd.kegiatan2Columns]
                              : ['Percobaan 1', 'Percobaan 2', 'Percobaan 3'];
                            return (
                              <Input
                                key={colIdx}
                                className="h-9 text-xs"
                                value={cols[colIdx]}
                                onChange={(e) => {
                                  cols[colIdx] = e.target.value;
                                  setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan2Columns: cols } });
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          Baris Aktivitas / Gerakan ({activeK2Rows.length} baris)
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const next = [
                              ...activeK2Rows,
                              { id: `p-${Date.now()}`, iconKey: 'bintang', label: 'Aktivitas praktik baru' },
                            ];
                            setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan2Rows: next } });
                          }}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah Baris</span>
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {activeK2Rows.map((row, idx) => (
                          <div key={row.id} className="flex items-center gap-2">
                            <Select
                              className="h-9 text-xs w-44 shrink-0"
                              value={row.iconKey}
                              onChange={(e) => {
                                const next = [...activeK2Rows];
                                next[idx] = { ...row, iconKey: e.target.value };
                                setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan2Rows: next } });
                              }}
                            >
                              {LKPD_ICON_OPTIONS.map((ic) => (
                                <option key={ic.key} value={ic.key}>
                                  {ic.label}
                                </option>
                              ))}
                            </Select>
                            <Input
                              className="h-9 text-xs flex-1"
                              value={row.label}
                              onChange={(e) => {
                                const next = [...activeK2Rows];
                                next[idx] = { ...row, label: e.target.value };
                                setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan2Rows: next } });
                              }}
                            />
                            {activeK2Rows.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDoc({
                                    ...doc,
                                    lkpd: { ...doc.lkpd, kegiatan2Rows: activeK2Rows.filter((x) => x.id !== row.id) },
                                  })
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <RichTextEditor
                      label="Konten Tabel Eksplorasi Bebas"
                      value={doc.lkpd.aktivitas2Html}
                      onChange={(html) => setDoc({ ...doc, lkpd: { ...doc.lkpd, aktivitas2Html: html } })}
                      contextInfo={contextInfo}
                      isAiDraft={doc.aiDraftSections.lkpd}
                      isArabicSubject={doc.isArabicSubject}
                      pancaCintaOptions={pancaCintaNames}
                      minHeight="130px"
                    />
                  )}
                </Surface>

                {/* Kegiatan 3 & Catatan Guru */}
                <Surface className="p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    3. Refleksi Emotikon & Apresiasi Guru
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <FieldLabel label="Judul Bar Kegiatan 3" />
                      <Input
                        value={doc.lkpd.kegiatan3Judul || 'Kegiatan 3: Refleksi Perasaan'}
                        onChange={(e) => setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan3Judul: e.target.value } })}
                      />
                    </div>
                    <div>
                      <FieldLabel label="Instruksi Refleksi" />
                      <Input
                        value={
                          doc.lkpd.kegiatan3Instruksi ||
                          'Lingkari emotikon yang sesuai dengan perasaanmu saat belajar hari ini!'
                        }
                        onChange={(e) => setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan3Instruksi: e.target.value } })}
                      />
                    </div>
                  </div>
                  <div>
                    <FieldLabel label="Label 3 Emotikon (Senang / Biasa / Lelah)" />
                    <div className="grid grid-cols-3 gap-2">
                      {[0, 1, 2].map((i) => {
                        const opsi: [string, string, string] =
                          doc.lkpd.kegiatan3Opsi?.length === 3
                            ? ([...doc.lkpd.kegiatan3Opsi] as [string, string, string])
                            : ['Sangat Senang', 'Biasa Saja', 'Lelah'];
                        return (
                          <Input
                            key={i}
                            className="h-9 text-xs"
                            value={opsi[i]}
                            onChange={(e) => {
                              opsi[i] = e.target.value;
                              setDoc({ ...doc, lkpd: { ...doc.lkpd, kegiatan3Opsi: opsi } });
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <RichTextEditor
                    label="Isi Kotak Catatan & Apresiasi Guru (kosongkan jika untuk ditulis tangan)"
                    value={doc.lkpd.catatanGuruHtml}
                    onChange={(html) => setDoc({ ...doc, lkpd: { ...doc.lkpd, catatanGuruHtml: html } })}
                    contextInfo={contextInfo}
                    isAiDraft={doc.aiDraftSections.lkpd}
                    isArabicSubject={doc.isArabicSubject}
                    pancaCintaOptions={pancaCintaNames}
                    minHeight="75px"
                  />
                </Surface>
              </div>
            )}

            {/* LIVE A4 PRINTABLE PREVIEW COLUMN */}
            {lkpdViewMode !== 'editor' && (
              <div className={lkpdViewMode === 'split' ? 'xl:col-span-6 xl:sticky xl:top-20' : ''}>
                <Surface className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                      <Eye className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      <span>Pratinjau Langsung Lembar Kerja Siswa (A4)</span>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Sinkron otomatis dengan PDF & Word
                    </span>
                  </div>

                  <div className="bg-slate-100 dark:bg-slate-950 p-2.5 sm:p-4 rounded-xl overflow-auto max-h-[860px]">
                    <div className="bg-white text-slate-900 rounded-lg border border-slate-200 p-3 sm:p-5 mx-auto max-w-[740px] shadow-xs">
                      {doc.lkpd.tampilkanKop && doc.templateStyle === 'kop_madrasah' && activeProfile && (
                        <div className="flex items-center gap-3 border-b-2 border-double border-emerald-800 pb-2.5 mb-3">
                          {activeProfile.logoDataUrl && (
                            <img
                              src={activeProfile.logoDataUrl}
                              alt="Logo Madrasah"
                              className="w-12 h-12 object-contain shrink-0"
                            />
                          )}
                          <div className="flex-1 text-center">
                            <div className="text-[11px] font-bold text-emerald-800">KEMENTERIAN AGAMA REPUBLIK INDONESIA</div>
                            <div className="text-sm font-bold text-slate-900 uppercase">{activeProfile.madrasah}</div>
                            <div className="text-[11px] text-slate-500">
                              {activeProfile.address}
                              {activeProfile.city ? ` — ${activeProfile.city}` : ''}
                            </div>
                          </div>
                        </div>
                      )}

                      <div
                        className="text-sm leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: sanitizedPreviewHtml }}
                      />
                    </div>
                  </div>
                </Surface>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: BAHAN AJAR */}
      {subTab === 'bahan_ajar' && (
        <div className="space-y-4">
          <RichTextEditor
            label="A. Ringkasan Materi Pembelajaran"
            value={doc.ringkasanMateriHtml}
            onChange={(html) => setDoc({ ...doc, ringkasanMateriHtml: html })}
            contextInfo={contextInfo}
            isAiDraft={doc.aiDraftSections.bahanAjar}
            isArabicSubject={doc.isArabicSubject}
            pancaCintaOptions={pancaCintaNames}
            minHeight="140px"
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <RichTextEditor
              label="B. Ilustrasi Kontekstual Kehidupan Madrasah"
              value={doc.ilustrasiKontekstualHtml}
              onChange={(html) => setDoc({ ...doc, ilustrasiKontekstualHtml: html })}
              contextInfo={contextInfo}
              isAiDraft={doc.aiDraftSections.bahanAjar}
              isArabicSubject={doc.isArabicSubject}
              pancaCintaOptions={pancaCintaNames}
            />
            <RichTextEditor
              label="C. Integrasi Nilai Kurikulum Berbasis Cinta (KBC)"
              value={doc.nilaiKbcHtml}
              onChange={(html) => setDoc({ ...doc, nilaiKbcHtml: html })}
              contextInfo={contextInfo}
              isAiDraft={doc.aiDraftSections.bahanAjar}
              isArabicSubject={doc.isArabicSubject}
              pancaCintaOptions={pancaCintaNames}
            />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <RichTextEditor
              label="D. Contoh Penerapan Nyata"
              value={doc.contohHtml}
              onChange={(html) => setDoc({ ...doc, contohHtml: html })}
              contextInfo={contextInfo}
              isAiDraft={doc.aiDraftSections.bahanAjar}
              isArabicSubject={doc.isArabicSubject}
              pancaCintaOptions={pancaCintaNames}
            />
            <RichTextEditor
              label="E. Latihan Mandiri Siswa"
              value={doc.latihanHtml}
              onChange={(html) => setDoc({ ...doc, latihanHtml: html })}
              contextInfo={contextInfo}
              isAiDraft={doc.aiDraftSections.bahanAjar}
              isArabicSubject={doc.isArabicSubject}
              pancaCintaOptions={pancaCintaNames}
            />
          </div>
        </div>
      )}

      {/* TAB 3: MEDIA & IMAGE ATTACHMENTS */}
      {subTab === 'media' && (
        <div className="space-y-6">
          <Surface className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Daftar Media Pembelajaran</span>
              </h2>
              <Button type="button" variant="outline" size="sm" onClick={addMediaRow}>
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Media</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-3 px-3 w-52">Nama Media</th>
                    <th className="py-3 px-3 w-40">Jenis</th>
                    <th className="py-3 px-3">Tujuan Penggunaan</th>
                    <th className="py-3 px-3">Cara Pakai di Kelas</th>
                    <th className="py-3 px-3 w-12 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {doc.mediaList.map((m, idx) => (
                    <tr key={m.id} className="align-top">
                      <td className="py-2.5 px-3">
                        <Input
                          className="h-9 text-xs"
                          placeholder="Nama media..."
                          value={m.name}
                          onChange={(e) => {
                            const next = [...doc.mediaList];
                            next[idx] = { ...m, name: e.target.value };
                            setDoc({ ...doc, mediaList: next });
                          }}
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <Select
                          className="h-9 text-xs"
                          value={m.type}
                          onChange={(e) => {
                            const next = [...doc.mediaList];
                            next[idx] = { ...m, type: e.target.value as MediaType };
                            setDoc({ ...doc, mediaList: next });
                          }}
                        >
                          {MEDIA_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="py-2.5 px-3">
                        <Textarea
                          rows={2}
                          className="text-xs"
                          value={m.purpose}
                          onChange={(e) => {
                            const next = [...doc.mediaList];
                            next[idx] = { ...m, purpose: e.target.value };
                            setDoc({ ...doc, mediaList: next });
                          }}
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <Textarea
                          rows={2}
                          className="text-xs"
                          value={m.howToUse}
                          onChange={(e) => {
                            const next = [...doc.mediaList];
                            next[idx] = { ...m, howToUse: e.target.value };
                            setDoc({ ...doc, mediaList: next });
                          }}
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setDoc({ ...doc, mediaList: doc.mediaList.filter((x) => x.id !== m.id) })}
                          className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Hapus media"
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

          {/* Image Attachment Uploader */}
          <Surface className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Lampiran Gambar / Ilustrasi Guru (Masuk ke DOCX & PDF)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Unggah gambar skema, kaligrafi, tabel, atau foto pendukung (PNG/JPG/WebP, maks. 1,5 MB) untuk dicetak pada Bahan Ajar maupun LKPD.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800 cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span>Unggah Gambar</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={handleUploadImage} />
              </label>
            </div>

            {doc.attachments.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                Belum ada gambar terlampir.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {doc.attachments.map((att, idx) => (
                  <div key={att.id} className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-950/40">
                    <div className="h-40 bg-white dark:bg-slate-900 flex items-center justify-center p-2">
                      <img src={att.dataUrl} alt={att.caption} className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="p-3 flex items-center gap-2">
                      <Input
                        className="h-8 text-xs"
                        placeholder="Keterangan gambar..."
                        value={att.caption}
                        onChange={(e) => {
                          const next = [...doc.attachments];
                          next[idx] = { ...att, caption: e.target.value };
                          setDoc({ ...doc, attachments: next });
                        }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDoc({ ...doc, attachments: doc.attachments.filter((x) => x.id !== att.id) })
                        }
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                        title="Hapus gambar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Surface>
        </div>
      )}
    </div>
  );
}
