export type Jenjang = 'RA' | 'MI' | 'MTs' | 'MA';

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface TeacherProfile {
  id: string;
  userId: string;
  name: string;
  nip: string;
  madrasah: string;
  address: string;
  headmasterName: string;
  headmasterNip: string;
  city: string;
  academicYear: string;
  jenjang: Jenjang;
  defaultWorkdays: 5 | 6;
  logoDataUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  name: string;
  jenjang: Jenjang | 'Semua';
  category: 'PAI & Bahasa Arab' | 'Umum';
  isArabic: boolean;
  jpPerWeek: number;
  isCustom: boolean;
}

export interface CapaianPembelajaran {
  id: string;
  subjectId: string;
  subjectName: string;
  jenjang: Jenjang;
  fase: string;
  elemen: string;
  cpText: string;
  isAiDraft: boolean;
  updatedAt: string;
}

export interface PancaCintaTopic {
  id: string;
  number: number;
  name: string;
  description: string;
  insersiList: string[];
}

export interface DplItem {
  id: string;
  number: number;
  name: string;
  description: string;
}

export interface KbcReferenceData {
  pancaCinta: PancaCintaTopic[];
  dplList: DplItem[];
  regulationNote: string;
  updatedAt: string;
}

export type CalendarEventType = 'libur_nasional' | 'cuti_bersama' | 'libur_semester' | 'libur_madrasah' | 'kegiatan_madrasah';

export interface CalendarEvent {
  id: string;
  title: string;
  type: CalendarEventType;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  isEffective: boolean; // false = tidak efektif (libur / PAS / ujian), true = kegiatan efektif
}

export interface MonthEffectiveRow {
  monthKey: string; // YYYY-MM
  monthLabel: string;
  semester: 1 | 2;
  totalWeeks: number;
  ineffectiveWeeks: number;
  effectiveWeeks: number;
  effectiveDays: number;
  notes: string;
  manualOverride?: boolean;
}

export interface CalendarDoc {
  id: string;
  profileId: string;
  title: string;
  academicYear: string;
  jenjang: Jenjang;
  workdaysPerWeek: 5 | 6;
  sem1Start: string;
  sem1End: string;
  sem2Start: string;
  sem2End: string;
  events: CalendarEvent[];
  monthRows: MonthEffectiveRow[];
  updatedAt: string;
}

export interface ProtaItem {
  id: string;
  semester: 1 | 2;
  bab: string;
  tujuanPembelajaran: string;
  jp: number;
  pancaCinta: string[];
  dpl: string[];
}

export interface ProtaDoc {
  id: string;
  profileId: string;
  calendarId: string;
  title: string;
  subjectName: string;
  jenjang: Jenjang;
  fase: string;
  kelas: string;
  jpPerWeek: number;
  items: ProtaItem[];
  updatedAt: string;
}

export interface PromesRow {
  id: string;
  bab: string;
  tujuanPembelajaran: string;
  jp: number;
  // key: `${monthKey}-W${1..5}` -> true if scheduled
  weeks: Record<string, boolean>;
  keterangan: string;
}

export interface PromesDoc {
  id: string;
  profileId: string;
  protaId: string;
  calendarId: string;
  title: string;
  subjectName: string;
  jenjang: Jenjang;
  fase: string;
  kelas: string;
  semester: 1 | 2;
  rows: PromesRow[];
  updatedAt: string;
}

export interface AtpRow {
  id: string;
  fase: string;
  elemen: string;
  cp: string;
  tp: string;
  alurUrut: number;
  materiPokok: string;
  alokasiWaktu: string;
  dpl: string[];
  pancaCinta: string[];
  materiInsersi: string;
  asesmen: string;
  silabusKegiatan: string;
  silabusSumber: string;
}

export interface AtpDoc {
  id: string;
  profileId: string;
  protaId: string;
  title: string;
  subjectName: string;
  jenjang: Jenjang;
  fase: string;
  kelas: string;
  viewMode: 'atp' | 'silabus';
  rows: AtpRow[];
  updatedAt: string;
}

export type DocTemplateStyle = 'kop_madrasah' | 'formal_sederhana';
export type DocFontFamily = 'times' | 'arial';

export interface LearningMeeting {
  id: string;
  pertemuanKe: number;
  judulPertemuan: string;
  memahamiMenit: number;
  memahamiHtml: string;      // Awal - Berkesadaran (mindful)
  mengaplikasiMenit: number;
  mengaplikasiHtml: string;  // Inti - Bermakna (meaningful)
  merefleksiMenit: number;
  merefleksiHtml: string;    // Penutup - Menggembirakan (joyful)
}

export interface TeachingModule {
  id: string;
  profileId: string;
  atpId: string;
  title: string;
  subjectName: string;
  jenjang: Jenjang;
  fase: string;
  kelas: string;
  semester: 1 | 2;
  alokasiWaktu: string;
  templateStyle: DocTemplateStyle;
  fontFamily: DocFontFamily;
  isArabicSubject: boolean;
  // A. Identitas Modul (auto-filled from profile + module meta, editable)
  identitas: {
    madrasah: string;
    penyusun: string;
    nipPenyusun: string;
    tahunAjaran: string;
    mapel: string;
    faseKelasSemester: string;
    alokasiWaktu: string;
  };
  // B. Identifikasi Kesiapan Peserta Didik
  kesiapan: {
    pengetahuanAwalHtml: string;
    minatHtml: string;
    gayaBelajarHtml: string; // visual / auditori / kinestetik
    kebutuhanKhususHtml: string;
  };
  // C. Tema Kurikulum Berbasis Cinta
  temaKbc: {
    pancaCinta: string[]; // 1-2 topik
    materiInsersiHtml: string;
  };
  // D. Dimensi Profil Lulusan
  dpl: string[]; // 2-3 DPL
  // E. Desain Pembelajaran
  desain: {
    capaianPembelajaranHtml: string;
    lintasDisiplinHtml: string;
    tujuanPembelajaranHtml: string;
    topikPembelajaranHtml: string;
    praktikPedagogisHtml: string;
    kemitraanHtml: string;
    lingkunganBelajarHtml: string;
    pemanfaatanDigitalHtml: string;
  };
  // F. Pengalaman Belajar per pertemuan
  pertemuan: LearningMeeting[];
  // G. Asesmen
  asesmen: {
    diagnostikHtml: string;
    formatifHtml: string;
    sumatifHtml: string;
    rubrikHtml: string;
  };
  // H. Refleksi
  refleksi: {
    refleksiGuruHtml: string;
    refleksiPesertaDidikHtml: string;
  };
  // I. Lampiran
  lampiran: {
    lkpdHtml: string;
    bahanBacaanHtml: string;
    rubrikSoalHtml: string;
  };
  // AI draft tracking per section key
  aiDraftSections: Record<string, boolean>;
  updatedAt: string;
}

export type MediaType = 'Visual' | 'Audio' | 'Alat Peraga' | 'Aplikasi / Link' | 'Ide Permainan';

export interface MaterialMediaItem {
  id: string;
  name: string;
  type: MediaType;
  purpose: string;
  howToUse: string;
}

export interface MaterialAttachment {
  id: string;
  caption: string;
  dataUrl: string;
}

export type LkpdVisualTheme = 'jurnal_kbc' | 'misi_petualangan' | 'lab_kolaborasi' | 'kreatif_madrasah';
export type LkpdActivityModel =
  | 'studi_kasus'
  | 'misi_kelompok'
  | 'teka_teki_jodohkan'
  | 'peta_konsep'
  | 'wawancara_observasi'
  | 'proyek_aksi_nyata';

export type LkpdMascotTheme =
  | 'olahraga'
  | 'pai_akhlak'
  | 'sains_alam'
  | 'literasi_matematika'
  | 'umum_madrasah';

export interface LkpdMatchingItem {
  id: string;
  iconKey: string;
  customImgDataUrl?: string;
  description: string;
  matchLabel: string;
}

export interface LkpdPracticeRow {
  id: string;
  iconKey: string;
  label: string;
}

export interface LkpdData {
  judul: string;
  subJudul?: string;
  temaDesain?: LkpdVisualTheme;
  modelAktivitas?: LkpdActivityModel;
  temaIlustrasi?: LkpdMascotTheme;
  tampilkanKop?: boolean;
  quoteMotivasi?: string;
  ruangKaryaLabel?: string;
  sloganBawah?: string;
  // Structured interactive Activity 1 (Tarik Garis Menjodohkan)
  kegiatan1Mode?: 'tarik_garis' | 'uraian_bebas';
  kegiatan1Judul?: string;
  kegiatan1Instruksi?: string;
  kegiatan1Items?: LkpdMatchingItem[];
  kegiatan1RightOrder?: string[]; // array of item IDs defining right column display order
  // Structured interactive Activity 2 (Jurnal Bintang Keberhasilan)
  kegiatan2Mode?: 'bintang_praktik' | 'tabel_eksplorasi';
  kegiatan2Judul?: string;
  kegiatan2Instruksi?: string;
  kegiatan2Columns?: string[];
  kegiatan2Rows?: LkpdPracticeRow[];
  // Structured Activity 3 (Refleksi Emotikon)
  kegiatan3Judul?: string;
  kegiatan3Instruksi?: string;
  kegiatan3Opsi?: [string, string, string];
  // Legacy / Freeform rich HTML sections
  petunjukHtml: string;
  tujuanKbcHtml: string;
  alatBahanHtml: string;
  aktivitas1Html: string; // Memahami / Mengamati
  aktivitas2Html: string; // Mengaplikasi / Eksplorasi / Tugas Kelompok
  aktivitas3Html: string; // Merefleksi Nilai Cinta KBC & Aksi Nyata
  catatanGuruHtml: string;
}

export interface MaterialDoc {
  id: string;
  profileId: string;
  moduleId: string;
  title: string;
  subjectName: string;
  jenjang: Jenjang;
  fase: string;
  kelas: string;
  semester: 1 | 2;
  isArabicSubject: boolean;
  templateStyle: DocTemplateStyle;
  fontFamily: DocFontFamily;
  ringkasanMateriHtml: string;
  ilustrasiKontekstualHtml: string;
  nilaiKbcHtml: string;
  contohHtml: string;
  latihanHtml: string;
  lkpd: LkpdData;
  mediaList: MaterialMediaItem[];
  attachments: MaterialAttachment[];
  aiDraftSections: Record<string, boolean>;
  updatedAt: string;
}

export interface KisiKisiRow {
  id: string;
  tp: string;
  indikator: string;
  bentuk: 'PG' | 'Isian' | 'Uraian' | 'Praktik';
  level: 'L1 (Pemahaman)' | 'L2 (Penerapan)' | 'L3 (Penalaran)';
  noSoal: string;
}

export interface PgQuestion {
  id: string;
  soal: string;
  opsiA: string;
  opsiB: string;
  opsiC: string;
  opsiD: string;
  kunci: 'A' | 'B' | 'C' | 'D';
  pembahasan: string;
}

export interface ShortQuestion {
  id: string;
  soal: string;
  kunci: string;
}

export interface EssayQuestion {
  id: string;
  soal: string;
  pedomanSkor: string;
  skorMaks: number;
}

export interface AttitudeObservationRow {
  id: string;
  aspekKbcDpl: string;
  indikator: string;
  skala: string;
}

export interface AssessmentDoc {
  id: string;
  profileId: string;
  moduleId: string;
  title: string;
  subjectName: string;
  jenjang: Jenjang;
  fase: string;
  kelas: string;
  isArabicSubject: boolean;
  templateStyle: DocTemplateStyle;
  fontFamily: DocFontFamily;
  tujuanPembelajaran: string;
  pancaCinta: string[];
  dpl: string[];
  kisiKisi: KisiKisiRow[];
  soalPg: PgQuestion[];
  soalIsian: ShortQuestion[];
  soalUraian: EssayQuestion[];
  rubrikHtml: string;
  observasiSikap: AttitudeObservationRow[];
  penilaianDiriHtml: string;
  penilaianSejawatHtml: string;
  penilaianProyekHtml: string;
  isAiDraft: boolean;
  updatedAt: string;
}

export interface StudentItem {
  id: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
}

export interface JournalEntry {
  id: string;
  date: string;
  pertemuanKe: number;
  materiTp: string;
  integrasiKbc: string;
  catatanKetercapaian: string;
}

export type AttendanceStatus = 'H' | 'S' | 'I' | 'A';

export interface AttendanceSession {
  id: string;
  date: string;
  topic: string;
  records: Record<string, AttendanceStatus>; // studentId -> status
}

export interface AnecdoteEntry {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  aspek: 'Akhlak & Panca Cinta' | 'Akademik' | 'Sosial-Emosional';
  catatan: string;
  tindakLanjut: string;
}

export interface StudentGrade {
  formatif: number;
  sumatif: number;
  sikap: number;
  catatan: string;
}

export interface ClassNotesDoc {
  id: string;
  profileId: string;
  title: string;
  className: string;
  subjectName: string;
  academicYear: string;
  kktp: number;
  students: StudentItem[];
  journals: JournalEntry[];
  attendanceSessions: AttendanceSession[];
  anecdotes: AnecdoteEntry[];
  grades: Record<string, StudentGrade>; // studentId -> grade
  updatedAt: string;
}

export const JENJANG_META: Record<Jenjang, { label: string; fasi: string[]; kelas: string[] }> = {
  RA: {
    label: 'Raudhatul Athfal (RA)',
    fasi: ['Fase Fondasi'],
    kelas: ['Kelompok A (4-5 th)', 'Kelompok B (5-6 th)'],
  },
  MI: {
    label: 'Madrasah Ibtidaiyah (MI)',
    fasi: ['Fase A', 'Fase B', 'Fase C'],
    kelas: ['Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6'],
  },
  MTs: {
    label: 'Madrasah Tsanawiyah (MTs)',
    fasi: ['Fase D'],
    kelas: ['Kelas 7', 'Kelas 8', 'Kelas 9'],
  },
  MA: {
    label: 'Madrasah Aliyah (MA)',
    fasi: ['Fase E', 'Fase F'],
    kelas: ['Kelas 10', 'Kelas 11', 'Kelas 12'],
  },
};

export const DEFAULT_KBC_REFERENCE: KbcReferenceData = {
  regulationNote: 'Panduan Kurikulum Berbasis Cinta (KBC) Kemenag RI — Kepdirjen Pendis No. 6077 Tahun 2025',
  updatedAt: new Date().toISOString(),
  pancaCinta: [
    {
      id: 'pc-1',
      number: 1,
      name: 'Cinta Allah Swt. dan Rasul-Nya',
      description: 'Menumbuhkan kesadaran tauhid, keteladanan akhlak Rasulullah saw., serta rasa syukur dan keikhlasan dalam belajar maupun beramal.',
      insersiList: [
        'Membaca basmalah, doa, dan menanamkan niat belajar sebagai ibadah kepada Allah Swt.',
        'Meneladani sifat kasih sayang (rahmah), amanah, dan kejujuran Rasulullah saw. dalam konteks materi.',
        'Mengaitkan keteraturan ilmu pengetahuan dengan kebesaran ciptaan Allah Swt. (ayat kauniyah & qauliyah).',
        'Membiasakan dzikir, syukur, dan muhasabah diri setelah memahami pelajaran.',
      ],
    },
    {
      id: 'pc-2',
      number: 2,
      name: 'Cinta Ilmu',
      description: 'Menumbuhkan rasa ingin tahu mendalam, semangat literasi, berpikir kritis, dan adab menuntut ilmu sepanjang hayat.',
      insersiList: [
        'Menghormati guru, sumber ilmu, dan pendapat teman saat berdiskusi.',
        'Melatih budaya bertanya, meneliti, dan memverifikasi kebenaran informasi sebelum menyimpulkan.',
        'Mengamalkan ilmu yang dipelajari untuk kemaslahatan bersama.',
        'Mengenal kontribusi ulama dan ilmuwan muslim terhadap peradaban ilmu pengetahuan.',
      ],
    },
    {
      id: 'pc-3',
      number: 3,
      name: 'Cinta Lingkungan / Alam',
      description: 'Membangun kesadaran ekologis sebagai khalifah fil ardh yang menjaga kelestarian alam, kebersihan, dan keseimbangan ciptaan.',
      insersiList: [
        'Menjaga kebersihan ruang kelas dan tidak menyisakan sampah selama kegiatan belajar.',
        'Menghemat penggunaan air, listrik, dan kertas dalam praktik pembelajaran.',
        'Mengaitkan topik pelajaran dengan pelestarian alam, tanaman, dan kasih sayang terhadap makhluk hidup.',
        'Menghindari perilaku merusak lingkungan (fasad) dalam kehidupan sehari-hari.',
      ],
    },
    {
      id: 'pc-4',
      number: 4,
      name: 'Cinta Diri dan Sesama Manusia',
      description: 'Mengembangkan penerimaan diri yang sehat, empati, ukhuwah, toleransi, dan anti-perundungan dalam komunitas belajar.',
      insersiList: [
        'Menerapkan kolaborasi inklusif yang menghargai keberagaman kemampuan dan latar belakang teman.',
        'Membiasakan ucapan santun, saling mendengarkan, dan memberi apresiasi kepada teman.',
        'Menjaga kesehatan fisik, mental, dan keamanan diri saat belajar maupun beraktivitas digital.',
        'Menolak perundungan, ejekan, dan prasangka buruk melalui sikap tabayyun dan pemaaf.',
      ],
    },
    {
      id: 'pc-5',
      number: 5,
      name: 'Cinta Tanah Air',
      description: 'Memperkuat moderasi beragama, semangat kebangsaan, kepedulian sosial, dan pelestarian kearifan lokal Indonesia.',
      insersiList: [
        'Menghubungkan materi pembelajaran dengan konteks budaya, kearifan lokal, dan kehidupan masyarakat Indonesia.',
        'Menumbuhkan sikap moderat (wasathiyah), toleran, dan menjaga persatuan dalam keragaman.',
        'Menunjukkan kepedulian sosial dan gotong royong sebagai wujud bakti bagi bangsa.',
        'Menghargai jasa pahlawan dan ulama Nusantara dalam membangun peradaban bangsa.',
      ],
    },
  ],
  dplList: [
    {
      id: 'dpl-1',
      number: 1,
      name: 'Keimanan dan Ketakwaan kepada Tuhan YME',
      description: 'Menghayati ajaran agama Islam secara rahmatan lil alamin dan mewujudkannya dalam akhlak mulia.',
    },
    {
      id: 'dpl-2',
      number: 2,
      name: 'Kewargaan',
      description: 'Memiliki kesadaran berbangsa, bernegara, moderasi beragama, serta kepedulian sosial dan global.',
    },
    {
      id: 'dpl-3',
      number: 3,
      name: 'Penalaran Kritis',
      description: 'Mampu menganalisis informasi, mengevaluasi argumen, dan memecahkan masalah secara logis dan reflektif.',
    },
    {
      id: 'dpl-4',
      number: 4,
      name: 'Kreativitas',
      description: 'Mampu menghasilkan gagasan orisinal, karya inovatif, dan solusi bermakna lintas konteks.',
    },
    {
      id: 'dpl-5',
      number: 5,
      name: 'Kolaborasi',
      description: 'Mampu bekerja sama secara harmonis, saling menghargai peran, dan berbagi tanggung jawab dalam tim.',
    },
    {
      id: 'dpl-6',
      number: 6,
      name: 'Kemandirian',
      description: 'Memiliki inisiatif, regulasi diri, ketekunan, dan tanggung jawab atas proses belajarnya sendiri.',
    },
    {
      id: 'dpl-7',
      number: 7,
      name: 'Kesehatan',
      description: 'Menjaga kebugaran jasmani, ketenangan rohani, serta keseimbangan hidup sehat.',
    },
    {
      id: 'dpl-8',
      number: 8,
      name: 'Komunikasi',
      description: 'Mampu menyampaikan gagasan secara santun, jelas, empatik, lisan maupun tulisan termasuk multimoda.',
    },
  ],
};

export const DEFAULT_SUBJECTS: Omit<Subject, 'id'>[] = [
  { name: "Al-Qur'an Hadis", jenjang: 'Semua', category: 'PAI & Bahasa Arab', isArabic: true, jpPerWeek: 2, isCustom: false },
  { name: 'Akidah Akhlak', jenjang: 'Semua', category: 'PAI & Bahasa Arab', isArabic: true, jpPerWeek: 2, isCustom: false },
  { name: 'Fikih', jenjang: 'Semua', category: 'PAI & Bahasa Arab', isArabic: true, jpPerWeek: 2, isCustom: false },
  { name: 'Sejarah Kebudayaan Islam (SKI)', jenjang: 'Semua', category: 'PAI & Bahasa Arab', isArabic: true, jpPerWeek: 2, isCustom: false },
  { name: 'Bahasa Arab', jenjang: 'Semua', category: 'PAI & Bahasa Arab', isArabic: true, jpPerWeek: 3, isCustom: false },
  { name: 'Matematika', jenjang: 'Semua', category: 'Umum', isArabic: false, jpPerWeek: 4, isCustom: false },
  { name: 'Bahasa Indonesia', jenjang: 'Semua', category: 'Umum', isArabic: false, jpPerWeek: 4, isCustom: false },
  { name: 'IPAS / IPA', jenjang: 'Semua', category: 'Umum', isArabic: false, jpPerWeek: 4, isCustom: false },
  { name: 'IPS', jenjang: 'Semua', category: 'Umum', isArabic: false, jpPerWeek: 3, isCustom: false },
  { name: 'Pendidikan Pancasila', jenjang: 'Semua', category: 'Umum', isArabic: false, jpPerWeek: 2, isCustom: false },
  { name: 'Bahasa Inggris', jenjang: 'Semua', category: 'Umum', isArabic: false, jpPerWeek: 3, isCustom: false },
  { name: 'PJOK', jenjang: 'Semua', category: 'Umum', isArabic: false, jpPerWeek: 2, isCustom: false },
  { name: 'Seni Budaya', jenjang: 'Semua', category: 'Umum', isArabic: false, jpPerWeek: 2, isCustom: false },
  { name: 'Informatika', jenjang: 'Semua', category: 'Umum', isArabic: false, jpPerWeek: 2, isCustom: false },
];

export const DEFAULT_CALENDAR_EVENTS: CalendarEvent[] = [
  { id: 'ev-1', title: 'MATSAMA (Masa Taaruf Siswa Madrasah)', type: 'kegiatan_madrasah', startDate: '2025-07-14', endDate: '2025-07-16', isEffective: false },
  { id: 'ev-2', title: 'HUT Kemerdekaan RI ke-80', type: 'libur_nasional', startDate: '2025-08-17', endDate: '2025-08-17', isEffective: false },
  { id: 'ev-3', title: 'Maulid Nabi Muhammad saw.', type: 'libur_nasional', startDate: '2025-09-05', endDate: '2025-09-05', isEffective: false },
  { id: 'ev-4', title: 'Asesmen Tengah Semester (PTS) Ganjil', type: 'kegiatan_madrasah', startDate: '2025-09-22', endDate: '2025-09-27', isEffective: false },
  { id: 'ev-5', title: 'Peringatan Hari Santri Nasional', type: 'kegiatan_madrasah', startDate: '2025-10-22', endDate: '2025-10-22', isEffective: true },
  { id: 'ev-6', title: 'Asesmen Sumatif Akhir Semester (ASAS) Ganjil', type: 'kegiatan_madrasah', startDate: '2025-12-01', endDate: '2025-12-10', isEffective: false },
  { id: 'ev-7', title: 'Class Meeting & Pengolahan Rapor Ganjil', type: 'kegiatan_madrasah', startDate: '2025-12-11', endDate: '2025-12-19', isEffective: false },
  { id: 'ev-8', title: 'Libur Semester Ganjil & Hari Natal', type: 'libur_semester', startDate: '2025-12-22', endDate: '2026-01-03', isEffective: false },
  { id: 'ev-9', title: 'Isra Mikraj Nabi Muhammad saw.', type: 'libur_nasional', startDate: '2026-01-16', endDate: '2026-01-16', isEffective: false },
  { id: 'ev-10', title: 'Tahun Baru Imlek', type: 'libur_nasional', startDate: '2026-02-17', endDate: '2026-02-17', isEffective: false },
  { id: 'ev-11', title: 'Libur Awal Ramadan 1447 H', type: 'libur_madrasah', startDate: '2026-02-18', endDate: '2026-02-20', isEffective: false },
  { id: 'ev-12', title: 'Asesmen Tengah Semester (PTS) Genap', type: 'kegiatan_madrasah', startDate: '2026-03-09', endDate: '2026-03-14', isEffective: false },
  { id: 'ev-13', title: 'Libur Idulfitri 1447 H & Cuti Bersama', type: 'cuti_bersama', startDate: '2026-03-19', endDate: '2026-03-28', isEffective: false },
  { id: 'ev-14', title: 'Hari Buruh Internasional', type: 'libur_nasional', startDate: '2026-05-01', endDate: '2026-05-01', isEffective: false },
  { id: 'ev-15', title: 'Iduladha 1447 H', type: 'libur_nasional', startDate: '2026-05-27', endDate: '2026-05-27', isEffective: false },
  { id: 'ev-16', title: 'Hari Lahir Pancasila', type: 'libur_nasional', startDate: '2026-06-01', endDate: '2026-06-01', isEffective: false },
  { id: 'ev-17', title: 'Penilaian Akhir Tahun (PAT / ASAT) Genap', type: 'kegiatan_madrasah', startDate: '2026-06-02', endDate: '2026-06-11', isEffective: false },
  { id: 'ev-18', title: 'Class Meeting & Pembagian Rapor Genap', type: 'kegiatan_madrasah', startDate: '2026-06-12', endDate: '2026-06-19', isEffective: false },
  { id: 'ev-19', title: 'Libur Akhir Tahun Ajaran', type: 'libur_semester', startDate: '2026-06-22', endDate: '2026-07-11', isEffective: false },
];
