import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import { db, seedUserDefaults } from './server/db.ts';
import { hashPassword, verifyPassword, signJwt, requireAuth, type AuthRequest } from './server/auth.ts';
import {
  generateCpDraft,
  suggestProtaItems,
  generateAtpRows,
  generateFullTeachingModule,
  refineSectionContent,
  generateMaterialsAndLkpd,
  generateAssessmentPackage,
} from './server/ai.ts';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================
app.post('/api/auth/register', (req, res) => {
  try {
    const { email, password, name } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || typeof name !== 'string') {
      res.status(400).json({ error: 'Email, nama, dan kata sandi wajib diisi.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    if (!cleanEmail.includes('@') || password.length < 6 || cleanName.length < 2) {
      res.status(400).json({ error: 'Gunakan email valid, nama minimal 2 huruf, dan kata sandi minimal 6 karakter.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk.' });
      return;
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare('INSERT INTO users (id, email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      userId,
      cleanEmail,
      cleanName,
      hashPassword(password),
      'teacher',
      now
    );

    seedUserDefaults(userId, cleanName);

    const token = signJwt({ sub: userId, email: cleanEmail, role: 'teacher' });
    res.status(201).json({
      token,
      user: { id: userId, email: cleanEmail, name: cleanName, role: 'teacher' },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Gagal mendaftarkan akun.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const row = db.prepare('SELECT id, email, name, password_hash, role FROM users WHERE email = ?').get(cleanEmail) as
      | { id: string; email: string; name: string; password_hash: string; role: string }
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    seedUserDefaults(row.id, row.name);
    const token = signJwt({ sub: row.id, email: row.email, role: row.role });
    res.json({
      token,
      user: { id: row.id, email: row.email, name: row.name, role: row.role },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Gagal memproses login.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  const row = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(req.userId!) as
    | { id: string; email: string; name: string; role: string }
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Akun tidak ditemukan.' });
    return;
  }
  res.json({ user: row });
});

// ==========================================
// TEACHER PROFILES (1 account -> many profiles)
// ==========================================
app.get('/api/profiles', requireAuth, (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT * FROM teacher_profiles WHERE user_id = ? ORDER BY is_active DESC, updated_at DESC').all(req.userId!) as Array<Record<string, unknown>>;
  res.json({
    profiles: rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      name: r.name,
      nip: r.nip,
      madrasah: r.madrasah,
      address: r.address,
      headmasterName: r.headmaster_name,
      headmasterNip: r.headmaster_nip,
      city: r.city,
      academicYear: r.academic_year,
      jenjang: r.jenjang,
      defaultWorkdays: r.default_workdays,
      logoDataUrl: r.logo_data_url,
      isActive: Boolean(r.is_active),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    })),
  });
});

app.post('/api/profiles', requireAuth, (req: AuthRequest, res) => {
  const b = req.body ?? {};
  if (!b.name || !b.madrasah) {
    res.status(400).json({ error: 'Nama guru dan nama madrasah wajib diisi.' });
    return;
  }
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  if (b.isActive) {
    db.prepare('UPDATE teacher_profiles SET is_active = 0 WHERE user_id = ?').run(req.userId!);
  }
  db.prepare(
    `INSERT INTO teacher_profiles (
      id, user_id, name, nip, madrasah, address, headmaster_name, headmaster_nip,
      city, academic_year, jenjang, default_workdays, logo_data_url, is_active, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    req.userId!,
    String(b.name),
    String(b.nip ?? ''),
    String(b.madrasah),
    String(b.address ?? ''),
    String(b.headmasterName ?? ''),
    String(b.headmasterNip ?? ''),
    String(b.city ?? ''),
    String(b.academicYear ?? '2025/2026'),
    String(b.jenjang ?? 'MTs'),
    Number(b.defaultWorkdays) === 5 ? 5 : 6,
    String(b.logoDataUrl ?? ''),
    b.isActive ? 1 : 0,
    now,
    now
  );
  res.status(201).json({ id });
});

app.put('/api/profiles/:id', requireAuth, (req: AuthRequest, res) => {
  const { id } = req.params;
  const b = req.body ?? {};
  const existing = db.prepare('SELECT id FROM teacher_profiles WHERE id = ? AND user_id = ?').get(id, req.userId!);
  if (!existing) {
    res.status(404).json({ error: 'Profil tidak ditemukan.' });
    return;
  }
  const now = new Date().toISOString();
  if (b.isActive) {
    db.prepare('UPDATE teacher_profiles SET is_active = 0 WHERE user_id = ?').run(req.userId!);
  }
  db.prepare(
    `UPDATE teacher_profiles SET
      name = ?, nip = ?, madrasah = ?, address = ?, headmaster_name = ?, headmaster_nip = ?,
      city = ?, academic_year = ?, jenjang = ?, default_workdays = ?, logo_data_url = ?, is_active = ?, updated_at = ?
    WHERE id = ? AND user_id = ?`
  ).run(
    String(b.name ?? ''),
    String(b.nip ?? ''),
    String(b.madrasah ?? ''),
    String(b.address ?? ''),
    String(b.headmasterName ?? ''),
    String(b.headmasterNip ?? ''),
    String(b.city ?? ''),
    String(b.academicYear ?? '2025/2026'),
    String(b.jenjang ?? 'MTs'),
    Number(b.defaultWorkdays) === 5 ? 5 : 6,
    String(b.logoDataUrl ?? ''),
    b.isActive ? 1 : 0,
    now,
    id,
    req.userId!
  );
  res.json({ ok: true });
});

app.post('/api/profiles/:id/activate', requireAuth, (req: AuthRequest, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT id FROM teacher_profiles WHERE id = ? AND user_id = ?').get(id, req.userId!);
  if (!existing) {
    res.status(404).json({ error: 'Profil tidak ditemukan.' });
    return;
  }
  db.prepare('UPDATE teacher_profiles SET is_active = 0 WHERE user_id = ?').run(req.userId!);
  db.prepare('UPDATE teacher_profiles SET is_active = 1, updated_at = ? WHERE id = ? AND user_id = ?').run(new Date().toISOString(), id, req.userId!);
  res.json({ ok: true });
});

app.delete('/api/profiles/:id', requireAuth, (req: AuthRequest, res) => {
  const { id } = req.params;
  const cnt = db.prepare('SELECT COUNT(*) as cnt FROM teacher_profiles WHERE user_id = ?').get(req.userId!) as { cnt: number };
  if (cnt.cnt <= 1) {
    res.status(400).json({ error: 'Minimal satu profil mengajar harus tersedia.' });
    return;
  }
  db.prepare('DELETE FROM teacher_profiles WHERE id = ? AND user_id = ?').run(id, req.userId!);
  const anyActive = db.prepare('SELECT id FROM teacher_profiles WHERE user_id = ? AND is_active = 1').get(req.userId!);
  if (!anyActive) {
    const first = db.prepare('SELECT id FROM teacher_profiles WHERE user_id = ? LIMIT 1').get(req.userId!) as { id: string } | undefined;
    if (first) {
      db.prepare('UPDATE teacher_profiles SET is_active = 1 WHERE id = ?').run(first.id);
    }
  }
  res.json({ ok: true });
});

// ==========================================
// MASTER SUBJECTS & CP
// ==========================================
app.get('/api/subjects', requireAuth, (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT * FROM subjects WHERE user_id = ? ORDER BY is_custom ASC, category ASC, name ASC').all(req.userId!) as Array<Record<string, unknown>>;
  res.json({
    subjects: rows.map((r) => ({
      id: r.id,
      name: r.name,
      jenjang: r.jenjang,
      category: r.category,
      isArabic: Boolean(r.is_arabic),
      jpPerWeek: r.jp_per_week,
      isCustom: Boolean(r.is_custom),
    })),
  });
});

app.post('/api/subjects', requireAuth, (req: AuthRequest, res) => {
  const b = req.body ?? {};
  if (!b.name || typeof b.name !== 'string') {
    res.status(400).json({ error: 'Nama mata pelajaran wajib diisi.' });
    return;
  }
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO subjects (id, user_id, name, jenjang, category, is_arabic, jp_per_week, is_custom, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)').run(
    id,
    req.userId!,
    b.name.trim(),
    String(b.jenjang ?? 'Semua'),
    b.category === 'PAI & Bahasa Arab' ? 'PAI & Bahasa Arab' : 'Umum',
    b.isArabic ? 1 : 0,
    Math.max(1, Number(b.jpPerWeek) || 2),
    new Date().toISOString()
  );
  res.status(201).json({ id });
});

app.delete('/api/subjects/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM subjects WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ ok: true });
});

app.get('/api/cp', requireAuth, (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT * FROM capaian_pembelajaran WHERE user_id = ? ORDER BY updated_at DESC').all(req.userId!) as Array<Record<string, unknown>>;
  res.json({
    items: rows.map((r) => ({
      id: r.id,
      subjectId: r.subject_id,
      subjectName: r.subject_name,
      jenjang: r.jenjang,
      fase: r.fase,
      elemen: r.elemen,
      cpText: r.cp_text,
      isAiDraft: Boolean(r.is_ai_draft),
      updatedAt: r.updated_at,
    })),
  });
});

app.post('/api/cp', requireAuth, (req: AuthRequest, res) => {
  const b = req.body ?? {};
  if (!b.subjectName || !b.cpText) {
    res.status(400).json({ error: 'Mata pelajaran dan teks CP wajib diisi.' });
    return;
  }
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO capaian_pembelajaran (id, user_id, subject_id, subject_name, jenjang, fase, elemen, cp_text, is_ai_draft, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    id,
    req.userId!,
    String(b.subjectId ?? ''),
    String(b.subjectName),
    String(b.jenjang ?? 'MTs'),
    String(b.fase ?? 'Fase D'),
    String(b.elemen ?? 'Umum'),
    String(b.cpText),
    b.isAiDraft ? 1 : 0,
    now
  );
  res.status(201).json({ id });
});

app.put('/api/cp/:id', requireAuth, (req: AuthRequest, res) => {
  const b = req.body ?? {};
  const now = new Date().toISOString();
  db.prepare(
    'UPDATE capaian_pembelajaran SET subject_id = ?, subject_name = ?, jenjang = ?, fase = ?, elemen = ?, cp_text = ?, is_ai_draft = ?, updated_at = ? WHERE id = ? AND user_id = ?'
  ).run(
    String(b.subjectId ?? ''),
    String(b.subjectName ?? ''),
    String(b.jenjang ?? 'MTs'),
    String(b.fase ?? 'Fase D'),
    String(b.elemen ?? ''),
    String(b.cpText ?? ''),
    b.isAiDraft ? 1 : 0,
    now,
    req.params.id,
    req.userId!
  );
  res.json({ ok: true });
});

app.delete('/api/cp/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM capaian_pembelajaran WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ ok: true });
});

// ==========================================
// KBC REFERENCE (Editable Admin Page)
// ==========================================
app.get('/api/kbc-reference', requireAuth, (req: AuthRequest, res) => {
  const row = db.prepare('SELECT data_json FROM kbc_reference WHERE user_id = ?').get(req.userId!) as { data_json: string } | undefined;
  if (!row) {
    res.status(404).json({ error: 'Referensi KBC belum tersedia.' });
    return;
  }
  res.json({ reference: JSON.parse(row.data_json) });
});

app.put('/api/kbc-reference', requireAuth, (req: AuthRequest, res) => {
  const { reference } = req.body ?? {};
  if (!reference || !Array.isArray(reference.pancaCinta) || !Array.isArray(reference.dplList)) {
    res.status(400).json({ error: 'Format Referensi KBC tidak valid.' });
    return;
  }
  const now = new Date().toISOString();
  reference.updatedAt = now;
  db.prepare('UPDATE kbc_reference SET data_json = ?, updated_at = ? WHERE user_id = ?').run(JSON.stringify(reference), now, req.userId!);
  res.json({ ok: true, reference });
});

// ==========================================
// GENERIC DOCUMENT CRUD HELPERS (Calendar, Prota, Promes, ATP, Modul Ajar)
// ==========================================
app.get('/api/calendars', requireAuth, (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT data_json FROM calendars WHERE user_id = ? ORDER BY updated_at DESC').all(req.userId!) as Array<{ data_json: string }>;
  res.json({ calendars: rows.map((r) => JSON.parse(r.data_json)) });
});

app.post('/api/calendars', requireAuth, (req: AuthRequest, res) => {
  const doc = req.body;
  const id = doc.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const payload = { ...doc, id, updatedAt: now };
  db.prepare(
    `INSERT INTO calendars (id, user_id, profile_id, title, academic_year, jenjang, workdays_per_week, sem1_start, sem1_end, sem2_start, sem2_end, data_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       profile_id=excluded.profile_id, title=excluded.title, academic_year=excluded.academic_year, jenjang=excluded.jenjang,
       workdays_per_week=excluded.workdays_per_week, sem1_start=excluded.sem1_start, sem1_end=excluded.sem1_end,
       sem2_start=excluded.sem2_start, sem2_end=excluded.sem2_end, data_json=excluded.data_json, updated_at=excluded.updated_at`
  ).run(
    id,
    req.userId!,
    String(doc.profileId ?? ''),
    String(doc.title ?? 'Kalender Pendidikan'),
    String(doc.academicYear ?? '2025/2026'),
    String(doc.jenjang ?? 'MTs'),
    Number(doc.workdaysPerWeek) === 5 ? 5 : 6,
    String(doc.sem1Start ?? '2025-07-14'),
    String(doc.sem1End ?? '2025-12-20'),
    String(doc.sem2Start ?? '2026-01-05'),
    String(doc.sem2End ?? '2026-06-20'),
    JSON.stringify(payload),
    now,
    now
  );
  res.json({ calendar: payload });
});

app.delete('/api/calendars/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM calendars WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ ok: true });
});

app.get('/api/prota', requireAuth, (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT data_json FROM prota_docs WHERE user_id = ? ORDER BY updated_at DESC').all(req.userId!) as Array<{ data_json: string }>;
  res.json({ items: rows.map((r) => JSON.parse(r.data_json)) });
});

app.post('/api/prota', requireAuth, (req: AuthRequest, res) => {
  const doc = req.body;
  const id = doc.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const payload = { ...doc, id, updatedAt: now };
  db.prepare(
    `INSERT INTO prota_docs (id, user_id, profile_id, calendar_id, title, subject_name, jenjang, fase, kelas, jp_per_week, data_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       profile_id=excluded.profile_id, calendar_id=excluded.calendar_id, title=excluded.title, subject_name=excluded.subject_name,
       jenjang=excluded.jenjang, fase=excluded.fase, kelas=excluded.kelas, jp_per_week=excluded.jp_per_week,
       data_json=excluded.data_json, updated_at=excluded.updated_at`
  ).run(
    id,
    req.userId!,
    String(doc.profileId ?? ''),
    String(doc.calendarId ?? ''),
    String(doc.title ?? 'Program Tahunan'),
    String(doc.subjectName ?? ''),
    String(doc.jenjang ?? 'MTs'),
    String(doc.fase ?? 'Fase D'),
    String(doc.kelas ?? 'Kelas 7'),
    Number(doc.jpPerWeek) || 2,
    JSON.stringify(payload),
    now,
    now
  );
  res.json({ item: payload });
});

app.delete('/api/prota/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM prota_docs WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ ok: true });
});

app.get('/api/promes', requireAuth, (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT data_json FROM promes_docs WHERE user_id = ? ORDER BY updated_at DESC').all(req.userId!) as Array<{ data_json: string }>;
  res.json({ items: rows.map((r) => JSON.parse(r.data_json)) });
});

app.post('/api/promes', requireAuth, (req: AuthRequest, res) => {
  const doc = req.body;
  const id = doc.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const payload = { ...doc, id, updatedAt: now };
  db.prepare(
    `INSERT INTO promes_docs (id, user_id, profile_id, prota_id, calendar_id, title, subject_name, jenjang, fase, kelas, semester, data_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       profile_id=excluded.profile_id, prota_id=excluded.prota_id, calendar_id=excluded.calendar_id, title=excluded.title,
       subject_name=excluded.subject_name, jenjang=excluded.jenjang, fase=excluded.fase, kelas=excluded.kelas,
       semester=excluded.semester, data_json=excluded.data_json, updated_at=excluded.updated_at`
  ).run(
    id,
    req.userId!,
    String(doc.profileId ?? ''),
    String(doc.protaId ?? ''),
    String(doc.calendarId ?? ''),
    String(doc.title ?? 'Program Semester'),
    String(doc.subjectName ?? ''),
    String(doc.jenjang ?? 'MTs'),
    String(doc.fase ?? 'Fase D'),
    String(doc.kelas ?? 'Kelas 7'),
    Number(doc.semester) === 2 ? 2 : 1,
    JSON.stringify(payload),
    now,
    now
  );
  res.json({ item: payload });
});

app.delete('/api/promes/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM promes_docs WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ ok: true });
});

app.get('/api/atp', requireAuth, (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT data_json FROM atp_docs WHERE user_id = ? ORDER BY updated_at DESC').all(req.userId!) as Array<{ data_json: string }>;
  res.json({ items: rows.map((r) => JSON.parse(r.data_json)) });
});

app.post('/api/atp', requireAuth, (req: AuthRequest, res) => {
  const doc = req.body;
  const id = doc.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const payload = { ...doc, id, updatedAt: now };
  db.prepare(
    `INSERT INTO atp_docs (id, user_id, profile_id, prota_id, title, subject_name, jenjang, fase, kelas, view_mode, data_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       profile_id=excluded.profile_id, prota_id=excluded.prota_id, title=excluded.title, subject_name=excluded.subject_name,
       jenjang=excluded.jenjang, fase=excluded.fase, kelas=excluded.kelas, view_mode=excluded.view_mode,
       data_json=excluded.data_json, updated_at=excluded.updated_at`
  ).run(
    id,
    req.userId!,
    String(doc.profileId ?? ''),
    String(doc.protaId ?? ''),
    String(doc.title ?? 'ATP / Silabus'),
    String(doc.subjectName ?? ''),
    String(doc.jenjang ?? 'MTs'),
    String(doc.fase ?? 'Fase D'),
    String(doc.kelas ?? 'Kelas 7'),
    doc.viewMode === 'silabus' ? 'silabus' : 'atp',
    JSON.stringify(payload),
    now,
    now
  );
  res.json({ item: payload });
});

app.delete('/api/atp/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM atp_docs WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ ok: true });
});

app.get('/api/modules', requireAuth, (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT data_json FROM teaching_modules WHERE user_id = ? ORDER BY updated_at DESC').all(req.userId!) as Array<{ data_json: string }>;
  res.json({ items: rows.map((r) => JSON.parse(r.data_json)) });
});

app.post('/api/modules', requireAuth, (req: AuthRequest, res) => {
  const doc = req.body;
  const id = doc.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const payload = { ...doc, id, updatedAt: now };
  db.prepare(
    `INSERT INTO teaching_modules (id, user_id, profile_id, atp_id, title, subject_name, jenjang, fase, kelas, semester, data_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       profile_id=excluded.profile_id, atp_id=excluded.atp_id, title=excluded.title, subject_name=excluded.subject_name,
       jenjang=excluded.jenjang, fase=excluded.fase, kelas=excluded.kelas, semester=excluded.semester,
       data_json=excluded.data_json, updated_at=excluded.updated_at`
  ).run(
    id,
    req.userId!,
    String(doc.profileId ?? ''),
    String(doc.atpId ?? ''),
    String(doc.title ?? 'Modul Ajar KBC'),
    String(doc.subjectName ?? ''),
    String(doc.jenjang ?? 'MTs'),
    String(doc.fase ?? 'Fase D'),
    String(doc.kelas ?? 'Kelas 7'),
    Number(doc.semester) === 2 ? 2 : 1,
    JSON.stringify(payload),
    now,
    now
  );
  res.json({ item: payload });
});

app.delete('/api/modules/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM teaching_modules WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ ok: true });
});

// ==========================================
// STAGE 6-7: MATERIALS (+LKPD), ASSESSMENTS, CLASS NOTES
// ==========================================
app.get('/api/materials', requireAuth, (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT data_json FROM materials WHERE user_id = ? ORDER BY updated_at DESC').all(req.userId!) as Array<{ data_json: string }>;
  res.json({ items: rows.map((r) => JSON.parse(r.data_json)) });
});

app.post('/api/materials', requireAuth, (req: AuthRequest, res) => {
  const doc = req.body;
  const id = doc.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const payload = { ...doc, id, updatedAt: now };
  db.prepare(
    `INSERT INTO materials (id, user_id, profile_id, module_id, title, subject_name, jenjang, fase, kelas, data_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       profile_id=excluded.profile_id, module_id=excluded.module_id, title=excluded.title, subject_name=excluded.subject_name,
       jenjang=excluded.jenjang, fase=excluded.fase, kelas=excluded.kelas, data_json=excluded.data_json, updated_at=excluded.updated_at`
  ).run(
    id,
    req.userId!,
    String(doc.profileId ?? ''),
    String(doc.moduleId ?? ''),
    String(doc.title ?? 'Bahan Ajar & LKPD'),
    String(doc.subjectName ?? ''),
    String(doc.jenjang ?? 'MTs'),
    String(doc.fase ?? 'Fase D'),
    String(doc.kelas ?? 'Kelas 7'),
    JSON.stringify(payload),
    now,
    now
  );
  res.json({ item: payload });
});

app.delete('/api/materials/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM materials WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ ok: true });
});

app.get('/api/assessments', requireAuth, (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT data_json FROM assessments WHERE user_id = ? ORDER BY updated_at DESC').all(req.userId!) as Array<{ data_json: string }>;
  res.json({ items: rows.map((r) => JSON.parse(r.data_json)) });
});

app.post('/api/assessments', requireAuth, (req: AuthRequest, res) => {
  const doc = req.body;
  const id = doc.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const payload = { ...doc, id, updatedAt: now };
  db.prepare(
    `INSERT INTO assessments (id, user_id, profile_id, module_id, title, subject_name, jenjang, fase, kelas, data_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       profile_id=excluded.profile_id, module_id=excluded.module_id, title=excluded.title, subject_name=excluded.subject_name,
       jenjang=excluded.jenjang, fase=excluded.fase, kelas=excluded.kelas, data_json=excluded.data_json, updated_at=excluded.updated_at`
  ).run(
    id,
    req.userId!,
    String(doc.profileId ?? ''),
    String(doc.moduleId ?? ''),
    String(doc.title ?? 'Instrumen Penilaian'),
    String(doc.subjectName ?? ''),
    String(doc.jenjang ?? 'MTs'),
    String(doc.fase ?? 'Fase D'),
    String(doc.kelas ?? 'Kelas 7'),
    JSON.stringify(payload),
    now,
    now
  );
  res.json({ item: payload });
});

app.delete('/api/assessments/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM assessments WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ ok: true });
});

app.get('/api/class-notes', requireAuth, (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT data_json FROM class_notes WHERE user_id = ? ORDER BY updated_at DESC').all(req.userId!) as Array<{ data_json: string }>;
  res.json({ items: rows.map((r) => JSON.parse(r.data_json)) });
});

app.post('/api/class-notes', requireAuth, (req: AuthRequest, res) => {
  const doc = req.body;
  const id = doc.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const payload = { ...doc, id, updatedAt: now };
  db.prepare(
    `INSERT INTO class_notes (id, user_id, profile_id, title, class_name, subject_name, academic_year, data_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       profile_id=excluded.profile_id, title=excluded.title, class_name=excluded.class_name, subject_name=excluded.subject_name,
       academic_year=excluded.academic_year, data_json=excluded.data_json, updated_at=excluded.updated_at`
  ).run(
    id,
    req.userId!,
    String(doc.profileId ?? ''),
    String(doc.title ?? 'Catatan Kelas'),
    String(doc.className ?? 'Kelas 7A'),
    String(doc.subjectName ?? ''),
    String(doc.academicYear ?? '2025/2026'),
    JSON.stringify(payload),
    now,
    now
  );
  res.json({ item: payload });
});

app.delete('/api/class-notes/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM class_notes WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ ok: true });
});

// ==========================================
// GEMINI AI ROUTES (Protected)
// ==========================================
app.post('/api/ai/cp-draft', requireAuth, async (req: AuthRequest, res) => {
  try {
    const result = await generateCpDraft(req.body);
    res.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal menghasilkan draf CP.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/prota-suggest', requireAuth, async (req: AuthRequest, res) => {
  try {
    const items = await suggestProtaItems(req.body);
    res.json({ items });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal menyusun rekomendasi Prota.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/atp-generate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await generateAtpRows(req.body);
    res.json({ rows });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal menyusun ATP.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/module-generate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const moduleDraft = await generateFullTeachingModule(req.body);
    res.json({ moduleDraft });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal menyusun Modul Ajar.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/refine', requireAuth, async (req: AuthRequest, res) => {
  try {
    const result = await refineSectionContent(req.body);
    res.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal memproses penyuntingan AI.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/materials-generate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const draft = await generateMaterialsAndLkpd(req.body);
    res.json({ draft });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal menyusun Bahan Ajar & LKPD.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/assessment-generate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const draft = await generateAssessmentPackage(req.body);
    res.json({ draft });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal menyusun Instrumen Penilaian.';
    res.status(500).json({ error: msg });
  }
});

// ==========================================
// VITE / STATIC SERVING
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIPAR Madrasah server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
