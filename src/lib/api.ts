import type {
  AssessmentDoc,
  AtpDoc,
  CalendarDoc,
  CapaianPembelajaran,
  ClassNotesDoc,
  KbcReferenceData,
  MaterialDoc,
  PromesDoc,
  ProtaDoc,
  Subject,
  TeacherProfile,
  TeachingModule,
  User,
} from '../types/sipar';

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Terjadi kesalahan (${res.status}).`);
  }
  return data as T;
}

export const api = {
  // Auth
  register: (payload: { email: string; password: string; name: string }) =>
    request<{ token: string; user: User }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request<{ user: User }>('/api/auth/me'),

  // Profiles
  getProfiles: () => request<{ profiles: TeacherProfile[] }>('/api/profiles'),
  createProfile: (profile: Partial<TeacherProfile>) =>
    request<{ id: string }>('/api/profiles', { method: 'POST', body: JSON.stringify(profile) }),
  updateProfile: (id: string, profile: Partial<TeacherProfile>) =>
    request<{ ok: boolean }>(`/api/profiles/${id}`, { method: 'PUT', body: JSON.stringify(profile) }),
  activateProfile: (id: string) =>
    request<{ ok: boolean }>(`/api/profiles/${id}/activate`, { method: 'POST' }),
  deleteProfile: (id: string) =>
    request<{ ok: boolean }>(`/api/profiles/${id}`, { method: 'DELETE' }),

  // Master Subjects & CP
  getSubjects: () => request<{ subjects: Subject[] }>('/api/subjects'),
  createSubject: (subject: Partial<Subject>) =>
    request<{ id: string }>('/api/subjects', { method: 'POST', body: JSON.stringify(subject) }),
  deleteSubject: (id: string) =>
    request<{ ok: boolean }>(`/api/subjects/${id}`, { method: 'DELETE' }),

  getCp: () => request<{ items: CapaianPembelajaran[] }>('/api/cp'),
  createCp: (cp: Partial<CapaianPembelajaran>) =>
    request<{ id: string }>('/api/cp', { method: 'POST', body: JSON.stringify(cp) }),
  updateCp: (id: string, cp: Partial<CapaianPembelajaran>) =>
    request<{ ok: boolean }>(`/api/cp/${id}`, { method: 'PUT', body: JSON.stringify(cp) }),
  deleteCp: (id: string) =>
    request<{ ok: boolean }>(`/api/cp/${id}`, { method: 'DELETE' }),

  // KBC Reference
  getKbcReference: () => request<{ reference: KbcReferenceData }>('/api/kbc-reference'),
  updateKbcReference: (reference: KbcReferenceData) =>
    request<{ ok: boolean; reference: KbcReferenceData }>('/api/kbc-reference', {
      method: 'PUT',
      body: JSON.stringify({ reference }),
    }),

  // Calendars
  getCalendars: () => request<{ calendars: CalendarDoc[] }>('/api/calendars'),
  saveCalendar: (doc: CalendarDoc) =>
    request<{ calendar: CalendarDoc }>('/api/calendars', { method: 'POST', body: JSON.stringify(doc) }),
  deleteCalendar: (id: string) =>
    request<{ ok: boolean }>(`/api/calendars/${id}`, { method: 'DELETE' }),

  // Prota
  getProta: () => request<{ items: ProtaDoc[] }>('/api/prota'),
  saveProta: (doc: ProtaDoc) =>
    request<{ item: ProtaDoc }>('/api/prota', { method: 'POST', body: JSON.stringify(doc) }),
  deleteProta: (id: string) =>
    request<{ ok: boolean }>(`/api/prota/${id}`, { method: 'DELETE' }),

  // Promes
  getPromes: () => request<{ items: PromesDoc[] }>('/api/promes'),
  savePromes: (doc: PromesDoc) =>
    request<{ item: PromesDoc }>('/api/promes', { method: 'POST', body: JSON.stringify(doc) }),
  deletePromes: (id: string) =>
    request<{ ok: boolean }>(`/api/promes/${id}`, { method: 'DELETE' }),

  // ATP / Silabus
  getAtp: () => request<{ items: AtpDoc[] }>('/api/atp'),
  saveAtp: (doc: AtpDoc) =>
    request<{ item: AtpDoc }>('/api/atp', { method: 'POST', body: JSON.stringify(doc) }),
  deleteAtp: (id: string) =>
    request<{ ok: boolean }>(`/api/atp/${id}`, { method: 'DELETE' }),

  // Teaching Modules
  getModules: () => request<{ items: TeachingModule[] }>('/api/modules'),
  saveModule: (doc: TeachingModule) =>
    request<{ item: TeachingModule }>('/api/modules', { method: 'POST', body: JSON.stringify(doc) }),
  deleteModule: (id: string) =>
    request<{ ok: boolean }>(`/api/modules/${id}`, { method: 'DELETE' }),

  // AI Endpoints
  aiCpDraft: (payload: { subjectName: string; jenjang: string; fase: string; elemen: string }) =>
    request<{ cpText: string; elemenSuggested: string }>('/api/ai/cp-draft', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  aiProtaSuggest: (payload: {
    subjectName: string;
    jenjang: string;
    fase: string;
    kelas: string;
    totalTargetJp: number;
    sem1TargetJp: number;
    sem2TargetJp: number;
    cpTexts: string[];
    pancaCintaNames: string[];
    dplNames: string[];
  }) =>
    request<{
      items: Array<{
        semester: 1 | 2;
        bab: string;
        tujuanPembelajaran: string;
        jp: number;
        pancaCinta: string[];
        dpl: string[];
      }>;
    }>('/api/ai/prota-suggest', { method: 'POST', body: JSON.stringify(payload) }),

  aiAtpGenerate: (payload: {
    subjectName: string;
    jenjang: string;
    fase: string;
    kelas: string;
    cpItems: { elemen: string; cpText: string }[];
    protaSummary: string;
    pancaCintaContext: string;
    dplList: string[];
  }) =>
    request<{
      rows: Array<{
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
      }>;
    }>('/api/ai/atp-generate', { method: 'POST', body: JSON.stringify(payload) }),

  aiModuleGenerate: (payload: {
    subjectName: string;
    jenjang: string;
    fase: string;
    kelas: string;
    semester: number;
    alokasiWaktu: string;
    isArabicSubject: boolean;
    tp: string;
    cp: string;
    materiPokok: string;
    pancaCinta: string[];
    materiInsersi: string;
    dpl: string[];
    pancaCintaContext: string;
  }) =>
    request<{ moduleDraft: Record<string, unknown> }>('/api/ai/module-generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  aiRefine: (payload: {
    action: 'generate' | 'perbaiki' | 'perpendek' | 'perpanjang' | 'ganti_kbc';
    sectionLabel: string;
    currentContent: string;
    contextInfo: string;
    kbcFocus?: string;
    isArabicSubject?: boolean;
  }) =>
    request<{ html: string }>('/api/ai/refine', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Materials (+LKPD + Media)
  getMaterials: () => request<{ items: MaterialDoc[] }>('/api/materials'),
  saveMaterial: (doc: MaterialDoc) =>
    request<{ item: MaterialDoc }>('/api/materials', { method: 'POST', body: JSON.stringify(doc) }),
  deleteMaterial: (id: string) =>
    request<{ ok: boolean }>(`/api/materials/${id}`, { method: 'DELETE' }),

  // Assessments
  getAssessments: () => request<{ items: AssessmentDoc[] }>('/api/assessments'),
  saveAssessment: (doc: AssessmentDoc) =>
    request<{ item: AssessmentDoc }>('/api/assessments', { method: 'POST', body: JSON.stringify(doc) }),
  deleteAssessment: (id: string) =>
    request<{ ok: boolean }>(`/api/assessments/${id}`, { method: 'DELETE' }),

  // Class Notes
  getClassNotes: () => request<{ items: ClassNotesDoc[] }>('/api/class-notes'),
  saveClassNote: (doc: ClassNotesDoc) =>
    request<{ item: ClassNotesDoc }>('/api/class-notes', { method: 'POST', body: JSON.stringify(doc) }),
  deleteClassNote: (id: string) =>
    request<{ ok: boolean }>(`/api/class-notes/${id}`, { method: 'DELETE' }),

  // Stage 6-7 AI
  aiMaterialsGenerate: (payload: {
    subjectName: string;
    jenjang: string;
    fase: string;
    kelas: string;
    semester: number;
    isArabicSubject: boolean;
    modulTitle: string;
    tp: string;
    topik: string;
    cp?: string;
    ringkasanMateri?: string;
    subTopik?: string;
    madrasahName?: string;
    pancaCinta: string[];
    materiInsersi: string;
    mode: 'all' | 'lkpd_only';
    modelAktivitas?: string;
    temaDesain?: string;
  }) =>
    request<{ draft: Record<string, unknown> }>('/api/ai/materials-generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  aiAssessmentGenerate: (payload: {
    subjectName: string;
    jenjang: string;
    fase: string;
    kelas: string;
    isArabicSubject: boolean;
    tujuanPembelajaran: string;
    pancaCinta: string[];
    dpl: string[];
  }) =>
    request<{ draft: Record<string, unknown> }>('/api/ai/assessment-generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
