import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DEFAULT_KBC_REFERENCE, DEFAULT_SUBJECTS } from '../src/types/sipar.ts';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'sipar_madrasah.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'teacher',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS teacher_profiles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    nip TEXT NOT NULL DEFAULT '',
    madrasah TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    headmaster_name TEXT NOT NULL DEFAULT '',
    headmaster_nip TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    academic_year TEXT NOT NULL DEFAULT '2025/2026',
    jenjang TEXT NOT NULL DEFAULT 'MTs',
    default_workdays INTEGER NOT NULL DEFAULT 6,
    logo_data_url TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS subjects (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    jenjang TEXT NOT NULL DEFAULT 'Semua',
    category TEXT NOT NULL DEFAULT 'Umum',
    is_arabic INTEGER NOT NULL DEFAULT 0,
    jp_per_week INTEGER NOT NULL DEFAULT 2,
    is_custom INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS capaian_pembelajaran (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    jenjang TEXT NOT NULL,
    fase TEXT NOT NULL,
    elemen TEXT NOT NULL,
    cp_text TEXT NOT NULL,
    is_ai_draft INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS kbc_reference (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    data_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS calendars (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    profile_id TEXT NOT NULL,
    title TEXT NOT NULL,
    academic_year TEXT NOT NULL,
    jenjang TEXT NOT NULL,
    workdays_per_week INTEGER NOT NULL,
    sem1_start TEXT NOT NULL,
    sem1_end TEXT NOT NULL,
    sem2_start TEXT NOT NULL,
    sem2_end TEXT NOT NULL,
    data_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS prota_docs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    profile_id TEXT NOT NULL,
    calendar_id TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    jenjang TEXT NOT NULL,
    fase TEXT NOT NULL,
    kelas TEXT NOT NULL,
    jp_per_week INTEGER NOT NULL,
    data_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS promes_docs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    profile_id TEXT NOT NULL,
    prota_id TEXT NOT NULL DEFAULT '',
    calendar_id TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    jenjang TEXT NOT NULL,
    fase TEXT NOT NULL,
    kelas TEXT NOT NULL,
    semester INTEGER NOT NULL,
    data_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS atp_docs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    profile_id TEXT NOT NULL,
    prota_id TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    jenjang TEXT NOT NULL,
    fase TEXT NOT NULL,
    kelas TEXT NOT NULL,
    view_mode TEXT NOT NULL DEFAULT 'atp',
    data_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS teaching_modules (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    profile_id TEXT NOT NULL,
    atp_id TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    jenjang TEXT NOT NULL,
    fase TEXT NOT NULL,
    kelas TEXT NOT NULL,
    semester INTEGER NOT NULL DEFAULT 1,
    data_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS materials (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    profile_id TEXT NOT NULL,
    module_id TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    jenjang TEXT NOT NULL,
    fase TEXT NOT NULL,
    kelas TEXT NOT NULL,
    data_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS assessments (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    profile_id TEXT NOT NULL,
    module_id TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    jenjang TEXT NOT NULL,
    fase TEXT NOT NULL,
    kelas TEXT NOT NULL,
    data_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS class_notes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    profile_id TEXT NOT NULL,
    title TEXT NOT NULL,
    class_name TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    academic_year TEXT NOT NULL,
    data_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

export function seedUserDefaults(userId: string, userName: string): void {
  const now = new Date().toISOString();

  // Seed default subjects if none exist for user
  const existingSubjects = db.prepare('SELECT COUNT(*) as cnt FROM subjects WHERE user_id = ?').get(userId) as { cnt: number };
  if (existingSubjects.cnt === 0) {
    const insertSub = db.prepare(
      'INSERT INTO subjects (id, user_id, name, jenjang, category, is_arabic, jp_per_week, is_custom, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const s of DEFAULT_SUBJECTS) {
      insertSub.run(crypto.randomUUID(), userId, s.name, s.jenjang, s.category, s.isArabic ? 1 : 0, s.jpPerWeek, 0, now);
    }
  }

  // Seed KBC reference if none exists
  const existingKbc = db.prepare('SELECT id FROM kbc_reference WHERE user_id = ?').get(userId);
  if (!existingKbc) {
    db.prepare('INSERT INTO kbc_reference (id, user_id, data_json, updated_at) VALUES (?, ?, ?, ?)').run(
      crypto.randomUUID(),
      userId,
      JSON.stringify(DEFAULT_KBC_REFERENCE),
      now
    );
  }

  // Seed initial teacher profile if none exists
  const existingProf = db.prepare('SELECT COUNT(*) as cnt FROM teacher_profiles WHERE user_id = ?').get(userId) as { cnt: number };
  if (existingProf.cnt === 0) {
    db.prepare(
      `INSERT INTO teacher_profiles (
        id, user_id, name, nip, madrasah, address, headmaster_name, headmaster_nip,
        city, academic_year, jenjang, default_workdays, logo_data_url, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      userId,
      userName,
      '198805142019031008',
      'MTs Negeri 1 Nusantara',
      'Jl. Pendidikan Madrasah No. 12',
      'Dr. H. Ahmad Fauzi, M.Pd.I',
      '197204101999031004',
      'Yogyakarta',
      '2025/2026',
      'MTs',
      6,
      '',
      1,
      now,
      now
    );
  }

  // Seed sample CP entries so the user sees immediate realistic data
  const existingCp = db.prepare('SELECT COUNT(*) as cnt FROM capaian_pembelajaran WHERE user_id = ?').get(userId) as { cnt: number };
  if (existingCp.cnt === 0) {
    const insertCp = db.prepare(
      'INSERT INTO capaian_pembelajaran (id, user_id, subject_id, subject_name, jenjang, fase, elemen, cp_text, is_ai_draft, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insertCp.run(
      crypto.randomUUID(),
      userId,
      'sample-qh',
      "Al-Qur'an Hadis",
      'MTs',
      'Fase D',
      "Al-Qur'an dan Tajwid",
      "Peserta didik mampu memahami dan menganalisis hukum bacaan mad, waqaf, serta menghafal dan meneladani kandungan ayat-ayat Al-Qur'an dan hadis tentang kasih sayang kepada sesama, cinta ilmu, dan kepedulian terhadap kelestarian alam.",
      0,
      now
    );
    insertCp.run(
      crypto.randomUUID(),
      userId,
      'sample-ba',
      'Bahasa Arab',
      'MTs',
      'Fase D',
      'Menyimak - Berbicara - Membaca - Menulis',
      'Peserta didik mampu memahami informasi tersurat dan tersirat dari teks lisan dan tulis berbahasa Arab sederhana bertema perkenalan (التعارف), kehidupan madrasah (الحياة المدرسية), dan kepedulian sosial dengan struktur kalimat mubtada khabar dan fiil mudhari.',
      0,
      now
    );
  }
}
