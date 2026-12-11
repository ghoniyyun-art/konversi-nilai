import React, { useState } from 'react';
import { BookOpenCheck, Loader2, ShieldCheck } from 'lucide-react';
import { Button, FieldLabel, Input } from './ui';
import { api, setAuthToken } from '../lib/api';
import type { User } from '../types/sipar';

interface AuthScreenProps {
  onSuccess: (user: User) => void;
}

export function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (mode === 'register' && name.trim().length < 2) {
      setError('Masukkan nama lengkap guru minimal 2 karakter.');
      return;
    }

    setBusy(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({ email: email.trim(), password, name: name.trim() })
          : await api.login({ email: email.trim(), password });

      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center p-4 sm:p-8">
      <div className="max-w-5xl w-full mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm">
        {/* Left Visual Column */}
        <div className="lg:col-span-7 relative min-h-[260px] lg:min-h-[560px] bg-emerald-900 flex flex-col justify-between overflow-hidden">
          {!imgFailed ? (
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-12-10_at_17.30.02_3edafeca.jpeg"
              alt="Gedung Madrasah Ibtidaiyah Al Firdaus Wonogiri"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-[center_78%]"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-900 via-emerald-800 to-amber-900" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-slate-950/20" />

          <div className="relative z-10 p-6 sm:p-8 flex items-center gap-3 text-white">
            <div className="w-10 h-10 rounded-lg bg-emerald-700/90 border border-amber-400/50 flex items-center justify-center">
              <BookOpenCheck className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight">SIPAR MI AL FIRDAUS</div>
              <div className="text-xs text-emerald-100/90">Sistem Perangkat Ajar Berbasis KBC</div>
            </div>
          </div>

          <div className="relative z-10 p-6 sm:p-8 text-white">
            <p className="text-xs font-medium text-amber-300 mb-2">
              Kepdirjen Pendis No. 6077 Tahun 2025 · RA, MI, MTs, dan MA
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight text-balance mb-3">
              Susun Perangkat Pembelajaran Madrasah yang Bermakna dan Penuh Cinta
            </h1>
            <p className="text-sm text-slate-200 max-w-xl leading-relaxed">
              Alur terpadu dari Kalender Pendidikan, Prota, Promes, ATP/Silabus, hingga Modul Ajar Deep Learning KBC siap ekspor Word (.docx) dan PDF berkop madrasah.
            </p>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {mode === 'login' ? 'Masuk Akun Guru' : 'Daftar Akun Guru Baru'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Satu akun dapat menyimpan beberapa profil mengajar dan perangkat ajar.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Buat Akun
            </button>
          </div>

          {error && (
            <div className="mb-4 px-3 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <FieldLabel label="Nama Lengkap & Gelar Guru" required />
                <Input
                  type="text"
                  placeholder="Contoh: Siti Rahmawati, S.Pd.I"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div>
              <FieldLabel label="Email" required />
              <Input
                type="email"
                placeholder="guru@madrasah.sch.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <FieldLabel label="Kata Sandi" hint="Minimal 6 karakter" required />
              <Input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full" disabled={busy}>
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{mode === 'login' ? 'Masuk ke Workspace' : 'Daftar & Mulai Menyusun'}</span>
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>Akun guru, perangkat ajar, dan data nilai tersimpan aman di LocalStorage browser Anda.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
