import {
  DEFAULT_KBC_REFERENCE,
  DEFAULT_SUBJECTS,
  type AssessmentDoc,
  type AtpDoc,
  type CalendarDoc,
  type CapaianPembelajaran,
  type ClassNotesDoc,
  type KbcReferenceData,
  type MaterialDoc,
  type PromesDoc,
  type ProtaDoc,
  type Subject,
  type TeacherProfile,
  type TeachingModule,
  type User,
} from '../types/sipar';

const USERS_KEY = 'sipar_mi_alfirdaus_users_v1';
const SESSION_KEY = 'sipar_mi_alfirdaus_session_v1';
const WORKSPACE_PREFIX = 'sipar_mi_alfirdaus_workspace_v1_';

interface StoredUserRecord {
  id: string;
  email: string;
  name: string;
  role: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredSession {
  token: string;
  userId: string;
  createdAt: string;
}

interface UserWorkspace {
  profiles: TeacherProfile[];
  subjects: Subject[];
  cp: CapaianPembelajaran[];
  kbcReference: KbcReferenceData;
  calendars: CalendarDoc[];
  protaDocs: ProtaDoc[];
  promesDocs: PromesDoc[];
  atpDocs: AtpDoc[];
  modules: TeachingModule[];
  materials: MaterialDoc[];
  assessments: AssessmentDoc[];
  classNotes: ClassNotesDoc[];
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function createSalt(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

function fallbackHash(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const raw = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const data = new TextEncoder().encode(raw);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const arr = Array.from(new Uint8Array(digest));
    return `sha256:${arr.map((b) => b.toString(16).padStart(2, '0')).join('')}`;
  }
  return `fb:${fallbackHash(raw)}`;
}

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorageJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new Error('Penyimpanan browser (LocalStorage) penuh. Hapus sebagian lampiran/logo berukuran besar.');
    }
    throw new Error('Gagal menyimpan data ke LocalStorage browser.');
  }
}

function getUsers(): StoredUserRecord[] {
  const list = readStorageJson<StoredUserRecord[]>(USERS_KEY, []);
  return Array.isArray(list) ? list : [];
}

function saveUsers(users: StoredUserRecord[]): void {
  writeStorageJson(USERS_KEY, users);
}

export function getSavedSessionToken(): string | null {
  const session = readStorageJson<StoredSession | null>(SESSION_KEY, null);
  return session?.token ?? null;
}

export function clearSavedSession(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage access issues
  }
}

function createInitialWorkspace(userId: string, userName: string): UserWorkspace {
  const now = new Date().toISOString();
  const subjects: Subject[] = DEFAULT_SUBJECTS.map((s) => ({
    ...s,
    id: createId(),
  }));

  const defaultProfile: TeacherProfile = {
    id: createId(),
    userId,
    name: userName,
    nip: '',
    madrasah: 'MI Al Firdaus Wonogiri',
    address: 'Wonogiri, Jawa Tengah',
    headmasterName: '',
    headmasterNip: '',
    city: 'Wonogiri',
    academicYear: '2025/2026',
    jenjang: 'MI',
    defaultWorkdays: 6,
    logoDataUrl: '',
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  const sampleCp: CapaianPembelajaran[] = [
    {
      id: createId(),
      subjectId: 'sample-qh',
      subjectName: "Al-Qur'an Hadis",
      jenjang: 'MI',
      fase: 'Fase C',
      elemen: "Al-Qur'an dan Tajwid",
      cpText:
        "Peserta didik mampu memahami dan melafalkan surah-surah pendek pilihan, hukum bacaan tajwid dasar, serta meneladani kandungan ayat Al-Qur'an dan hadis tentang kasih sayang, cinta ilmu, dan kepedulian sesama.",
      isAiDraft: false,
      updatedAt: now,
    },
    {
      id: createId(),
      subjectId: 'sample-ba',
      subjectName: 'Bahasa Arab',
      jenjang: 'MI',
      fase: 'Fase C',
      elemen: 'Menyimak - Berbicara - Membaca - Menulis',
      cpText:
        'Peserta didik mampu memahami dan menggunakan kosakata serta ungkapan sederhana berbahasa Arab bertema perkenalan (التعارف), lingkungan madrasah (المدرسة), dan akhlak terpuji dalam kehidupan sehari-hari.',
      isAiDraft: false,
      updatedAt: now,
    },
  ];

  const kbcReference: KbcReferenceData = JSON.parse(JSON.stringify(DEFAULT_KBC_REFERENCE)) as KbcReferenceData;
  kbcReference.updatedAt = now;

  return {
    profiles: [defaultProfile],
    subjects,
    cp: sampleCp,
    kbcReference,
    calendars: [],
    protaDocs: [],
    promesDocs: [],
    atpDocs: [],
    modules: [],
    materials: [],
    assessments: [],
    classNotes: [],
  };
}

function getWorkspace(userId: string, fallbackName = 'Guru Madrasah'): UserWorkspace {
  const key = `${WORKSPACE_PREFIX}${userId}`;
  const existing = readStorageJson<Partial<UserWorkspace> | null>(key, null);
  if (!existing || !Array.isArray(existing.profiles) || existing.profiles.length === 0) {
    const seeded = createInitialWorkspace(userId, fallbackName);
    writeStorageJson(key, seeded);
    return seeded;
  }

  return {
    profiles: existing.profiles ?? [],
    subjects: Array.isArray(existing.subjects) ? existing.subjects : [],
    cp: Array.isArray(existing.cp) ? existing.cp : [],
    kbcReference: existing.kbcReference ?? (JSON.parse(JSON.stringify(DEFAULT_KBC_REFERENCE)) as KbcReferenceData),
    calendars: Array.isArray(existing.calendars) ? existing.calendars : [],
    protaDocs: Array.isArray(existing.protaDocs) ? existing.protaDocs : [],
    promesDocs: Array.isArray(existing.promesDocs) ? existing.promesDocs : [],
    atpDocs: Array.isArray(existing.atpDocs) ? existing.atpDocs : [],
    modules: Array.isArray(existing.modules) ? existing.modules : [],
    materials: Array.isArray(existing.materials) ? existing.materials : [],
    assessments: Array.isArray(existing.assessments) ? existing.assessments : [],
    classNotes: Array.isArray(existing.classNotes) ? existing.classNotes : [],
  };
}

function saveWorkspace(userId: string, ws: UserWorkspace): void {
  writeStorageJson(`${WORKSPACE_PREFIX}${userId}`, ws);
}

function requireActiveUser(activeToken: string | null): User {
  const session = readStorageJson<StoredSession | null>(SESSION_KEY, null);
  const token = activeToken || session?.token;
  if (!token || !session || session.token !== token) {
    throw new Error('Sesi tidak valid. Silakan masuk kembali.');
  }
  const users = getUsers();
  const found = users.find((u) => u.id === session.userId);
  if (!found) {
    clearSavedSession();
    throw new Error('Akun guru tidak ditemukan. Silakan masuk atau daftar kembali.');
  }
  return {
    id: found.id,
    email: found.email,
    name: found.name,
    role: found.role,
  };
}

function toSafeUser(record: StoredUserRecord): User {
  return {
    id: record.id,
    email: record.email,
    name: record.name,
    role: record.role,
  };
}

function sortByUpdatedDesc<T extends { updatedAt: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export const localStore = {
  // ==========================================
  // AUTH
  // ==========================================
  async register(payload: { email: string; password: string; name: string }): Promise<{ token: string; user: User }> {
    const cleanEmail = payload.email.trim().toLowerCase();
    const cleanName = payload.name.trim();
    if (!cleanEmail.includes('@') || payload.password.length < 6 || cleanName.length < 2) {
      throw new Error('Gunakan email valid, nama minimal 2 huruf, dan kata sandi minimal 6 karakter.');
    }

    const users = getUsers();
    if (users.some((u) => u.email === cleanEmail)) {
      throw new Error('Email sudah terdaftar di browser ini. Silakan gunakan tab Masuk.');
    }

    const now = new Date().toISOString();
    const userId = createId();
    const salt = createSalt();
    const passwordHash = await hashPassword(payload.password, salt);

    const record: StoredUserRecord = {
      id: userId,
      email: cleanEmail,
      name: cleanName,
      role: 'teacher',
      salt,
      passwordHash,
      createdAt: now,
    };

    saveUsers([...users, record]);
    saveWorkspace(userId, createInitialWorkspace(userId, cleanName));

    const token = `local-${createId()}`;
    writeStorageJson(SESSION_KEY, { token, userId, createdAt: now } satisfies StoredSession);
    return { token, user: toSafeUser(record) };
  },

  async login(payload: { email: string; password: string }): Promise<{ token: string; user: User }> {
    const cleanEmail = payload.email.trim().toLowerCase();
    if (!cleanEmail || !payload.password) {
      throw new Error('Email dan kata sandi wajib diisi.');
    }

    const users = getUsers();
    const found = users.find((u) => u.email === cleanEmail);
    if (!found) {
      throw new Error('Email belum terdaftar di browser ini. Silakan klik tab Buat Akun terlebih dahulu.');
    }

    const computed = await hashPassword(payload.password, found.salt);
    if (computed !== found.passwordHash) {
      throw new Error('Email atau kata sandi tidak sesuai.');
    }

    // Ensure workspace exists for returning users
    getWorkspace(found.id, found.name);

    const token = `local-${createId()}`;
    writeStorageJson(SESSION_KEY, {
      token,
      userId: found.id,
      createdAt: new Date().toISOString(),
    } satisfies StoredSession);

    return { token, user: toSafeUser(found) };
  },

  async me(token: string | null): Promise<{ user: User }> {
    return { user: requireActiveUser(token) };
  },

  // ==========================================
  // PROFILES
  // ==========================================
  async getProfiles(token: string | null): Promise<{ profiles: TeacherProfile[] }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const sorted = [...ws.profiles].sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });
    return { profiles: sorted };
  },

  async createProfile(token: string | null, profile: Partial<TeacherProfile>): Promise<{ id: string }> {
    const user = requireActiveUser(token);
    if (!profile.name?.trim() || !profile.madrasah?.trim()) {
      throw new Error('Nama guru dan nama madrasah wajib diisi.');
    }
    const ws = getWorkspace(user.id, user.name);
    const now = new Date().toISOString();
    const id = createId();

    const profiles = profile.isActive
      ? ws.profiles.map((p) => ({ ...p, isActive: false }))
      : [...ws.profiles];

    profiles.push({
      id,
      userId: user.id,
      name: String(profile.name),
      nip: String(profile.nip ?? ''),
      madrasah: String(profile.madrasah),
      address: String(profile.address ?? ''),
      headmasterName: String(profile.headmasterName ?? ''),
      headmasterNip: String(profile.headmasterNip ?? ''),
      city: String(profile.city ?? ''),
      academicYear: String(profile.academicYear ?? '2025/2026'),
      jenjang: (profile.jenjang as TeacherProfile['jenjang']) || 'MI',
      defaultWorkdays: Number(profile.defaultWorkdays) === 5 ? 5 : 6,
      logoDataUrl: String(profile.logoDataUrl ?? ''),
      isActive: Boolean(profile.isActive) || profiles.length === 0,
      createdAt: now,
      updatedAt: now,
    });

    saveWorkspace(user.id, { ...ws, profiles });
    return { id };
  },

  async updateProfile(token: string | null, id: string, profile: Partial<TeacherProfile>): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const idx = ws.profiles.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error('Profil tidak ditemukan.');
    }
    const now = new Date().toISOString();
    const profiles = ws.profiles.map((p) => {
      if (p.id !== id) {
        return profile.isActive ? { ...p, isActive: false } : p;
      }
      return {
        ...p,
        name: profile.name !== undefined ? String(profile.name) : p.name,
        nip: profile.nip !== undefined ? String(profile.nip) : p.nip,
        madrasah: profile.madrasah !== undefined ? String(profile.madrasah) : p.madrasah,
        address: profile.address !== undefined ? String(profile.address) : p.address,
        headmasterName: profile.headmasterName !== undefined ? String(profile.headmasterName) : p.headmasterName,
        headmasterNip: profile.headmasterNip !== undefined ? String(profile.headmasterNip) : p.headmasterNip,
        city: profile.city !== undefined ? String(profile.city) : p.city,
        academicYear: profile.academicYear !== undefined ? String(profile.academicYear) : p.academicYear,
        jenjang: (profile.jenjang as TeacherProfile['jenjang']) || p.jenjang,
        defaultWorkdays: profile.defaultWorkdays !== undefined ? (Number(profile.defaultWorkdays) === 5 ? 5 : 6) : p.defaultWorkdays,
        logoDataUrl: profile.logoDataUrl !== undefined ? String(profile.logoDataUrl) : p.logoDataUrl,
        isActive: profile.isActive !== undefined ? Boolean(profile.isActive) : p.isActive,
        updatedAt: now,
      };
    });

    saveWorkspace(user.id, { ...ws, profiles });
    return { ok: true };
  },

  async activateProfile(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    if (!ws.profiles.some((p) => p.id === id)) {
      throw new Error('Profil tidak ditemukan.');
    }
    const now = new Date().toISOString();
    const profiles = ws.profiles.map((p) => ({
      ...p,
      isActive: p.id === id,
      updatedAt: p.id === id ? now : p.updatedAt,
    }));
    saveWorkspace(user.id, { ...ws, profiles });
    return { ok: true };
  },

  async deleteProfile(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    if (ws.profiles.length <= 1) {
      throw new Error('Minimal satu profil mengajar harus tersedia.');
    }
    let profiles = ws.profiles.filter((p) => p.id !== id);
    if (!profiles.some((p) => p.isActive) && profiles[0]) {
      profiles = profiles.map((p, i) => (i === 0 ? { ...p, isActive: true } : p));
    }
    saveWorkspace(user.id, { ...ws, profiles });
    return { ok: true };
  },

  // ==========================================
  // MASTER SUBJECTS & CP
  // ==========================================
  async getSubjects(token: string | null): Promise<{ subjects: Subject[] }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const subjects = [...ws.subjects].sort((a, b) => {
      if (a.isCustom !== b.isCustom) return a.isCustom ? 1 : -1;
      if (a.category !== b.category) return a.category.localeCompare(b.category);
      return a.name.localeCompare(b.name);
    });
    return { subjects };
  },

  async createSubject(token: string | null, subject: Partial<Subject>): Promise<{ id: string }> {
    const user = requireActiveUser(token);
    if (!subject.name?.trim()) {
      throw new Error('Nama mata pelajaran wajib diisi.');
    }
    const ws = getWorkspace(user.id, user.name);
    const id = createId();
    const newSub: Subject = {
      id,
      name: subject.name.trim(),
      jenjang: (subject.jenjang as Subject['jenjang']) || 'Semua',
      category: subject.category === 'PAI & Bahasa Arab' ? 'PAI & Bahasa Arab' : 'Umum',
      isArabic: Boolean(subject.isArabic),
      jpPerWeek: Math.max(1, Number(subject.jpPerWeek) || 2),
      isCustom: true,
    };
    saveWorkspace(user.id, { ...ws, subjects: [...ws.subjects, newSub] });
    return { id };
  },

  async deleteSubject(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    saveWorkspace(user.id, { ...ws, subjects: ws.subjects.filter((s) => s.id !== id) });
    return { ok: true };
  },

  async getCp(token: string | null): Promise<{ items: CapaianPembelajaran[] }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    return { items: sortByUpdatedDesc(ws.cp) };
  },

  async createCp(token: string | null, cp: Partial<CapaianPembelajaran>): Promise<{ id: string }> {
    const user = requireActiveUser(token);
    if (!cp.subjectName || !cp.cpText) {
      throw new Error('Mata pelajaran dan teks CP wajib diisi.');
    }
    const ws = getWorkspace(user.id, user.name);
    const id = createId();
    const item: CapaianPembelajaran = {
      id,
      subjectId: String(cp.subjectId ?? ''),
      subjectName: String(cp.subjectName),
      jenjang: (cp.jenjang as CapaianPembelajaran['jenjang']) || 'MI',
      fase: String(cp.fase ?? 'Fase C'),
      elemen: String(cp.elemen ?? 'Umum'),
      cpText: String(cp.cpText),
      isAiDraft: Boolean(cp.isAiDraft),
      updatedAt: new Date().toISOString(),
    };
    saveWorkspace(user.id, { ...ws, cp: [item, ...ws.cp] });
    return { id };
  },

  async updateCp(token: string | null, id: string, cp: Partial<CapaianPembelajaran>): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const now = new Date().toISOString();
    const list = ws.cp.map((row) =>
      row.id === id
        ? {
            ...row,
            subjectId: cp.subjectId !== undefined ? String(cp.subjectId) : row.subjectId,
            subjectName: cp.subjectName !== undefined ? String(cp.subjectName) : row.subjectName,
            jenjang: (cp.jenjang as CapaianPembelajaran['jenjang']) || row.jenjang,
            fase: cp.fase !== undefined ? String(cp.fase) : row.fase,
            elemen: cp.elemen !== undefined ? String(cp.elemen) : row.elemen,
            cpText: cp.cpText !== undefined ? String(cp.cpText) : row.cpText,
            isAiDraft: cp.isAiDraft !== undefined ? Boolean(cp.isAiDraft) : row.isAiDraft,
            updatedAt: now,
          }
        : row
    );
    saveWorkspace(user.id, { ...ws, cp: list });
    return { ok: true };
  },

  async deleteCp(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    saveWorkspace(user.id, { ...ws, cp: ws.cp.filter((c) => c.id !== id) });
    return { ok: true };
  },

  // ==========================================
  // KBC REFERENCE
  // ==========================================
  async getKbcReference(token: string | null): Promise<{ reference: KbcReferenceData }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    return { reference: ws.kbcReference };
  },

  async updateKbcReference(token: string | null, reference: KbcReferenceData): Promise<{ ok: boolean; reference: KbcReferenceData }> {
    const user = requireActiveUser(token);
    if (!reference || !Array.isArray(reference.pancaCinta) || !Array.isArray(reference.dplList)) {
      throw new Error('Format Referensi KBC tidak valid.');
    }
    const ws = getWorkspace(user.id, user.name);
    const updated: KbcReferenceData = {
      ...reference,
      updatedAt: new Date().toISOString(),
    };
    saveWorkspace(user.id, { ...ws, kbcReference: updated });
    return { ok: true, reference: updated };
  },

  // ==========================================
  // DOCUMENTS & GRADEBOOK (CALENDAR, PROTA, PROMES, ATP, MODUL, BAHAN, PENILAIAN, CATATAN KELAS & NILAI)
  // ==========================================
  async getCalendars(token: string | null): Promise<{ calendars: CalendarDoc[] }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    return { calendars: sortByUpdatedDesc(ws.calendars) };
  },

  async saveCalendar(token: string | null, doc: CalendarDoc): Promise<{ calendar: CalendarDoc }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const id = doc.id || createId();
    const payload: CalendarDoc = { ...doc, id, updatedAt: new Date().toISOString() };
    const others = ws.calendars.filter((c) => c.id !== id);
    saveWorkspace(user.id, { ...ws, calendars: [payload, ...others] });
    return { calendar: payload };
  },

  async deleteCalendar(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    saveWorkspace(user.id, { ...ws, calendars: ws.calendars.filter((c) => c.id !== id) });
    return { ok: true };
  },

  async getProta(token: string | null): Promise<{ items: ProtaDoc[] }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    return { items: sortByUpdatedDesc(ws.protaDocs) };
  },

  async saveProta(token: string | null, doc: ProtaDoc): Promise<{ item: ProtaDoc }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const id = doc.id || createId();
    const payload: ProtaDoc = { ...doc, id, updatedAt: new Date().toISOString() };
    const others = ws.protaDocs.filter((p) => p.id !== id);
    saveWorkspace(user.id, { ...ws, protaDocs: [payload, ...others] });
    return { item: payload };
  },

  async deleteProta(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    saveWorkspace(user.id, { ...ws, protaDocs: ws.protaDocs.filter((p) => p.id !== id) });
    return { ok: true };
  },

  async getPromes(token: string | null): Promise<{ items: PromesDoc[] }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    return { items: sortByUpdatedDesc(ws.promesDocs) };
  },

  async savePromes(token: string | null, doc: PromesDoc): Promise<{ item: PromesDoc }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const id = doc.id || createId();
    const payload: PromesDoc = { ...doc, id, updatedAt: new Date().toISOString() };
    const others = ws.promesDocs.filter((p) => p.id !== id);
    saveWorkspace(user.id, { ...ws, promesDocs: [payload, ...others] });
    return { item: payload };
  },

  async deletePromes(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    saveWorkspace(user.id, { ...ws, promesDocs: ws.promesDocs.filter((p) => p.id !== id) });
    return { ok: true };
  },

  async getAtp(token: string | null): Promise<{ items: AtpDoc[] }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    return { items: sortByUpdatedDesc(ws.atpDocs) };
  },

  async saveAtp(token: string | null, doc: AtpDoc): Promise<{ item: AtpDoc }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const id = doc.id || createId();
    const payload: AtpDoc = { ...doc, id, updatedAt: new Date().toISOString() };
    const others = ws.atpDocs.filter((a) => a.id !== id);
    saveWorkspace(user.id, { ...ws, atpDocs: [payload, ...others] });
    return { item: payload };
  },

  async deleteAtp(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    saveWorkspace(user.id, { ...ws, atpDocs: ws.atpDocs.filter((a) => a.id !== id) });
    return { ok: true };
  },

  async getModules(token: string | null): Promise<{ items: TeachingModule[] }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    return { items: sortByUpdatedDesc(ws.modules) };
  },

  async saveModule(token: string | null, doc: TeachingModule): Promise<{ item: TeachingModule }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const id = doc.id || createId();
    const payload: TeachingModule = { ...doc, id, updatedAt: new Date().toISOString() };
    const others = ws.modules.filter((m) => m.id !== id);
    saveWorkspace(user.id, { ...ws, modules: [payload, ...others] });
    return { item: payload };
  },

  async deleteModule(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    saveWorkspace(user.id, { ...ws, modules: ws.modules.filter((m) => m.id !== id) });
    return { ok: true };
  },

  async getMaterials(token: string | null): Promise<{ items: MaterialDoc[] }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    return { items: sortByUpdatedDesc(ws.materials) };
  },

  async saveMaterial(token: string | null, doc: MaterialDoc): Promise<{ item: MaterialDoc }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const id = doc.id || createId();
    const payload: MaterialDoc = { ...doc, id, updatedAt: new Date().toISOString() };
    const others = ws.materials.filter((m) => m.id !== id);
    saveWorkspace(user.id, { ...ws, materials: [payload, ...others] });
    return { item: payload };
  },

  async deleteMaterial(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    saveWorkspace(user.id, { ...ws, materials: ws.materials.filter((m) => m.id !== id) });
    return { ok: true };
  },

  async getAssessments(token: string | null): Promise<{ items: AssessmentDoc[] }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    return { items: sortByUpdatedDesc(ws.assessments) };
  },

  async saveAssessment(token: string | null, doc: AssessmentDoc): Promise<{ item: AssessmentDoc }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const id = doc.id || createId();
    const payload: AssessmentDoc = { ...doc, id, updatedAt: new Date().toISOString() };
    const others = ws.assessments.filter((a) => a.id !== id);
    saveWorkspace(user.id, { ...ws, assessments: [payload, ...others] });
    return { item: payload };
  },

  async deleteAssessment(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    saveWorkspace(user.id, { ...ws, assessments: ws.assessments.filter((a) => a.id !== id) });
    return { ok: true };
  },

  async getClassNotes(token: string | null): Promise<{ items: ClassNotesDoc[] }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    return { items: sortByUpdatedDesc(ws.classNotes) };
  },

  async saveClassNote(token: string | null, doc: ClassNotesDoc): Promise<{ item: ClassNotesDoc }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    const id = doc.id || createId();
    const payload: ClassNotesDoc = { ...doc, id, updatedAt: new Date().toISOString() };
    const others = ws.classNotes.filter((c) => c.id !== id);
    saveWorkspace(user.id, { ...ws, classNotes: [payload, ...others] });
    return { item: payload };
  },

  async deleteClassNote(token: string | null, id: string): Promise<{ ok: boolean }> {
    const user = requireActiveUser(token);
    const ws = getWorkspace(user.id, user.name);
    saveWorkspace(user.id, { ...ws, classNotes: ws.classNotes.filter((c) => c.id !== id) });
    return { ok: true };
  },
};
