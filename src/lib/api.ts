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
} from '../types/sipar';
import {
  generateAssessmentPackage,
  generateAtpRows,
  generateCpDraft,
  generateFullTeachingModule,
  generateMaterialsAndLkpd,
  refineSectionContent,
  suggestProtaItems,
} from './geminiClient';
import { clearSavedSession, getSavedSessionToken, localStore } from './localStore';

let authToken: string | null = getSavedSessionToken();

export function setAuthToken(token: string | null): void {
  authToken = token;
  if (token === null) {
    clearSavedSession();
  }
}

export function getAuthToken(): string | null {
  if (!authToken) {
    authToken = getSavedSessionToken();
  }
  return authToken;
}

export const api = {
  // Auth (LocalStorage)
  register: async (payload: { email: string; password: string; name: string }) => {
    const res = await localStore.register(payload);
    authToken = res.token;
    return res;
  },
  login: async (payload: { email: string; password: string }) => {
    const res = await localStore.login(payload);
    authToken = res.token;
    return res;
  },
  me: () => localStore.me(getAuthToken()),

  // Profiles (LocalStorage)
  getProfiles: () => localStore.getProfiles(getAuthToken()),
  createProfile: (profile: Partial<TeacherProfile>) => localStore.createProfile(getAuthToken(), profile),
  updateProfile: (id: string, profile: Partial<TeacherProfile>) => localStore.updateProfile(getAuthToken(), id, profile),
  activateProfile: (id: string) => localStore.activateProfile(getAuthToken(), id),
  deleteProfile: (id: string) => localStore.deleteProfile(getAuthToken(), id),

  // Master Subjects & CP (LocalStorage)
  getSubjects: () => localStore.getSubjects(getAuthToken()),
  createSubject: (subject: Partial<Subject>) => localStore.createSubject(getAuthToken(), subject),
  deleteSubject: (id: string) => localStore.deleteSubject(getAuthToken(), id),

  getCp: () => localStore.getCp(getAuthToken()),
  createCp: (cp: Partial<CapaianPembelajaran>) => localStore.createCp(getAuthToken(), cp),
  updateCp: (id: string, cp: Partial<CapaianPembelajaran>) => localStore.updateCp(getAuthToken(), id, cp),
  deleteCp: (id: string) => localStore.deleteCp(getAuthToken(), id),

  // KBC Reference (LocalStorage)
  getKbcReference: () => localStore.getKbcReference(getAuthToken()),
  updateKbcReference: (reference: KbcReferenceData) => localStore.updateKbcReference(getAuthToken(), reference),

  // Calendars (LocalStorage)
  getCalendars: () => localStore.getCalendars(getAuthToken()),
  saveCalendar: (doc: CalendarDoc) => localStore.saveCalendar(getAuthToken(), doc),
  deleteCalendar: (id: string) => localStore.deleteCalendar(getAuthToken(), id),

  // Prota (LocalStorage)
  getProta: () => localStore.getProta(getAuthToken()),
  saveProta: (doc: ProtaDoc) => localStore.saveProta(getAuthToken(), doc),
  deleteProta: (id: string) => localStore.deleteProta(getAuthToken(), id),

  // Promes (LocalStorage)
  getPromes: () => localStore.getPromes(getAuthToken()),
  savePromes: (doc: PromesDoc) => localStore.savePromes(getAuthToken(), doc),
  deletePromes: (id: string) => localStore.deletePromes(getAuthToken(), id),

  // ATP / Silabus (LocalStorage)
  getAtp: () => localStore.getAtp(getAuthToken()),
  saveAtp: (doc: AtpDoc) => localStore.saveAtp(getAuthToken(), doc),
  deleteAtp: (id: string) => localStore.deleteAtp(getAuthToken(), id),

  // Teaching Modules (LocalStorage)
  getModules: () => localStore.getModules(getAuthToken()),
  saveModule: (doc: TeachingModule) => localStore.saveModule(getAuthToken(), doc),
  deleteModule: (id: string) => localStore.deleteModule(getAuthToken(), id),

  // AI Endpoints (Direct Google Gemini REST API from browser with VITE_GEMINI_API_KEY)
  aiCpDraft: (payload: { subjectName: string; jenjang: string; fase: string; elemen: string }) =>
    generateCpDraft(payload),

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
  }) => suggestProtaItems(payload),

  aiAtpGenerate: (payload: {
    subjectName: string;
    jenjang: string;
    fase: string;
    kelas: string;
    cpItems: { elemen: string; cpText: string }[];
    protaSummary: string;
    pancaCintaContext: string;
    dplList: string[];
  }) => generateAtpRows(payload),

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
  }) => generateFullTeachingModule(payload),

  aiRefine: (payload: {
    action: 'generate' | 'perbaiki' | 'perpendek' | 'perpanjang' | 'ganti_kbc';
    sectionLabel: string;
    currentContent: string;
    contextInfo: string;
    kbcFocus?: string;
    isArabicSubject?: boolean;
  }) => refineSectionContent(payload),

  // Materials (+LKPD + Media) (LocalStorage)
  getMaterials: () => localStore.getMaterials(getAuthToken()),
  saveMaterial: (doc: MaterialDoc) => localStore.saveMaterial(getAuthToken(), doc),
  deleteMaterial: (id: string) => localStore.deleteMaterial(getAuthToken(), id),

  // Assessments (LocalStorage)
  getAssessments: () => localStore.getAssessments(getAuthToken()),
  saveAssessment: (doc: AssessmentDoc) => localStore.saveAssessment(getAuthToken(), doc),
  deleteAssessment: (id: string) => localStore.deleteAssessment(getAuthToken(), id),

  // Class Notes & Grades (LocalStorage)
  getClassNotes: () => localStore.getClassNotes(getAuthToken()),
  saveClassNote: (doc: ClassNotesDoc) => localStore.saveClassNote(getAuthToken(), doc),
  deleteClassNote: (id: string) => localStore.deleteClassNote(getAuthToken(), id),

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
  }) => generateMaterialsAndLkpd(payload),

  aiAssessmentGenerate: (payload: {
    subjectName: string;
    jenjang: string;
    fase: string;
    kelas: string;
    isArabicSubject: boolean;
    tujuanPembelajaran: string;
    pancaCinta: string[];
    dpl: string[];
  }) => generateAssessmentPackage(payload),
};
