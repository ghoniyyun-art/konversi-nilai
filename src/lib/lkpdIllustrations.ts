import type { LkpdMascotTheme } from '../types/sipar';

export interface LkpdIconOption {
  key: string;
  label: string;
  category: LkpdMascotTheme | 'umum';
}

export const LKPD_ICON_OPTIONS: LkpdIconOption[] = [
  { key: 'mendorong', label: 'Mendorong Kotak', category: 'olahraga' },
  { key: 'menekuk', label: 'Menekuk Badan', category: 'olahraga' },
  { key: 'menarik', label: 'Menarik Tali', category: 'olahraga' },
  { key: 'berlari', label: 'Berlari Ceria', category: 'olahraga' },
  { key: 'melompat', label: 'Melompat Aktif', category: 'olahraga' },
  { key: 'mengaji', label: 'Membaca Al-Qur\'an', category: 'pai_akhlak' },
  { key: 'shalat', label: 'Beribadah / Shalat', category: 'pai_akhlak' },
  { key: 'berdoa', label: 'Berdoa Tulus', category: 'pai_akhlak' },
  { key: 'berbagi', label: 'Saling Menolong', category: 'pai_akhlak' },
  { key: 'masjid', label: 'Masjid & Lentera', category: 'pai_akhlak' },
  { key: 'menanam', label: 'Menanam Pohon', category: 'sains_alam' },
  { key: 'sains', label: 'Eksperimen Sains', category: 'sains_alam' },
  { key: 'kaca_pembesar', label: 'Observasi Alam', category: 'sains_alam' },
  { key: 'kebersihan', label: 'Menjaga Kebersihan', category: 'sains_alam' },
  { key: 'buku', label: 'Membaca Buku', category: 'literasi_matematika' },
  { key: 'menulis', label: 'Menulis & Mencatat', category: 'literasi_matematika' },
  { key: 'matematika', label: 'Berhitung & Geometri', category: 'literasi_matematika' },
  { key: 'diskusi', label: 'Diskusi Kelompok', category: 'umum_madrasah' },
  { key: 'bendera', label: 'Cinta Tanah Air', category: 'umum_madrasah' },
  { key: 'bintang', label: 'Bintang Prestasi', category: 'umum_madrasah' },
];

export function inferMascotTheme(subjectName: string): LkpdMascotTheme {
  const s = (subjectName || '').toLowerCase();
  if (s.includes('pjok') || s.includes('olahraga') || s.includes('penjas')) return 'olahraga';
  if (
    s.includes('qur') ||
    s.includes('hadis') ||
    s.includes('akidah') ||
    s.includes('akhlak') ||
    s.includes('fikih') ||
    s.includes('fiqih') ||
    s.includes('ski') ||
    s.includes('arab') ||
    s.includes('pai')
  ) {
    return 'pai_akhlak';
  }
  if (s.includes('ipa') || s.includes('biologi') || s.includes('kimia') || s.includes('fisika') || s.includes('alam')) {
    return 'sains_alam';
  }
  if (
    s.includes('matematika') ||
    s.includes('bahasa') ||
    s.includes('literasi') ||
    s.includes('seni') ||
    s.includes('informatika')
  ) {
    return 'literasi_matematika';
  }
  return 'umum_madrasah';
}

const OUTLINE = '#2b331f';

export function getActivityIconSvg(iconKey: string, size = 54): string {
  const wrap = (inner: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="${size}" height="${size}" style="display:block;flex-shrink:0;">${inner}</svg>`;

  switch (iconKey) {
    case 'mendorong':
      return wrap(`
        <ellipse cx="40" cy="70" rx="28" ry="5" fill="#d9f99d"/>
        <rect x="44" y="34" width="26" height="32" rx="4" fill="#4ade80" stroke="${OUTLINE}" stroke-width="2.5"/>
        <rect x="48" y="38" width="18" height="10" rx="2" fill="#86efac"/>
        <path d="M18 66 L22 50 L29 52 L25 66 Z" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M27 50 L36 66 L30 67 L22 53 Z" fill="#334155" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <ellipse cx="18" cy="67" rx="5" ry="3" fill="#f59e0b" stroke="${OUTLINE}" stroke-width="1.8"/>
        <ellipse cx="34" cy="67" rx="5" ry="3" fill="#f59e0b" stroke="${OUTLINE}" stroke-width="1.8"/>
        <path d="M18 35 L33 35 L35 51 L20 51 Z" fill="#16a34a" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M31 37 L44 43 L42 47 L28 42 Z" fill="#fde68a" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="24" cy="24" r="10" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M14 23 C14 13, 33 12, 34 21 C29 19, 19 20, 14 23 Z" fill="#451a03" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="28" cy="24" r="1.5" fill="${OUTLINE}"/>
        <path d="M26 28 Q29 29 30 27" fill="none" stroke="${OUTLINE}" stroke-width="1.6" stroke-linecap="round"/>
      `);
    case 'menekuk':
      return wrap(`
        <ellipse cx="40" cy="70" rx="26" ry="5" fill="#d9f99d"/>
        <rect x="28" y="42" width="11" height="24" rx="4" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2.2"/>
        <rect x="41" y="42" width="11" height="24" rx="4" fill="#334155" stroke="${OUTLINE}" stroke-width="2.2"/>
        <ellipse cx="32" cy="67" rx="6" ry="3.2" fill="#22c55e" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse cx="46" cy="67" rx="6" ry="3.2" fill="#22c55e" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M26 28 C26 20, 52 20, 52 30 L52 44 L27 44 Z" fill="#22c55e" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="28" y="42" width="6" height="20" rx="3" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="45" y="42" width="6" height="20" rx="3" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="40" cy="30" r="10" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M30 29 C30 20, 50 20, 50 29 C45 25, 35 25, 30 29 Z" fill="#451a03" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="37" cy="31" r="1.4" fill="${OUTLINE}"/>
        <circle cx="43" cy="31" r="1.4" fill="${OUTLINE}"/>
        <path d="M38 35 Q40 37 42 35" fill="none" stroke="${OUTLINE}" stroke-width="1.6" stroke-linecap="round"/>
      `);
    case 'menarik':
      return wrap(`
        <ellipse cx="40" cy="70" rx="28" ry="5" fill="#d9f99d"/>
        <line x1="36" y1="45" x2="73" y2="45" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>
        <line x1="36" y1="45" x2="73" y2="45" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/>
        <path d="M22 50 L14 66 L20 67 L28 52 Z" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M29 50 L36 66 L30 67 L24 52 Z" fill="#334155" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse cx="15" cy="67" rx="5.5" ry="3" fill="#ef4444" stroke="${OUTLINE}" stroke-width="1.8"/>
        <ellipse cx="34" cy="67" rx="5.5" ry="3" fill="#ef4444" stroke="${OUTLINE}" stroke-width="1.8"/>
        <path d="M18 33 L32 35 L30 51 L16 49 Z" fill="#16a34a" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M25 38 L41 44 L39 48 L22 43 Z" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="23" r="10" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M14 22 C14 12, 34 12, 34 21 C28 18, 19 19, 14 22 Z" fill="#451a03" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="28" cy="23" r="1.4" fill="${OUTLINE}"/>
        <path d="M26 27 Q29 28 31 26" fill="none" stroke="${OUTLINE}" stroke-width="1.6" stroke-linecap="round"/>
      `);
    case 'berlari':
      return wrap(`
        <ellipse cx="40" cy="70" rx="25" ry="4.5" fill="#d9f99d"/>
        <path d="M25 50 L14 63 L19 66 L31 54 Z" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M36 49 L52 62 L47 66 L32 54 Z" fill="#334155" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M29 31 L43 34 L38 51 L24 48 Z" fill="#22c55e" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M39 36 L55 32 L56 36 L39 41 Z" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M27 35 L16 43 L19 46 L29 39 Z" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="38" cy="20" r="10" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M28 19 C28 9, 48 9, 48 18 C42 15, 33 16, 28 19 Z" fill="#451a03" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="42" cy="20" r="1.4" fill="${OUTLINE}"/>
      `);
    case 'melompat':
      return wrap(`
        <ellipse cx="40" cy="72" rx="20" ry="3.5" fill="#bbf7d0"/>
        <path d="M32 45 L24 60 L29 62 L37 48 Z" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M43 45 L51 60 L46 62 L39 48 Z" fill="#334155" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="30" y="28" width="16" height="19" rx="5" fill="#f97316" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M30 31 L16 20 L19 17 L32 28 Z" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M46 31 L60 20 L57 17 L44 28 Z" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="38" cy="17" r="9.5" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M28 16 C28 7, 48 7, 48 16 C43 13, 33 13, 28 16 Z" fill="#451a03" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M16 58 L20 53 M60 58 L56 53" stroke="#84cc16" stroke-width="2.5" stroke-linecap="round"/>
      `);
    case 'mengaji':
      return wrap(`
        <rect x="14" y="54" width="52" height="10" rx="4" fill="#a16207" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M14 26 Q28 20 40 28 Q52 20 66 26 L66 56 Q52 50 40 56 Q28 50 14 56 Z" fill="#fef9c3" stroke="${OUTLINE}" stroke-width="2.4" stroke-linejoin="round"/>
        <line x1="40" y1="28" x2="40" y2="56" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M20 35 H34 M20 41 H34 M20 47 H32 M46 35 H60 M46 41 H60 M46 47 H58" stroke="#15803d" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M40 12 L42 17 L47 17 L43 20 L44 25 L40 22 L36 25 L37 20 L33 17 L38 17 Z" fill="#facc15" stroke="${OUTLINE}" stroke-width="1.6"/>
      `);
    case 'shalat':
      return wrap(`
        <rect x="16" y="62" width="48" height="8" rx="3" fill="#10b981" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M26 42 L54 42 L58 62 L22 62 Z" fill="#ecfdf5" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="31" y="25" width="18" height="20" rx="6" fill="#059669" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="40" cy="18" r="9" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M31 15 C31 9, 49 9, 49 15 Z" fill="#f8fafc" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M33 34 H47" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>
      `);
    case 'berdoa':
      return wrap(`
        <circle cx="40" cy="40" r="30" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>
        <circle cx="40" cy="24" r="10" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M30 22 C30 12, 50 12, 50 22 Z" fill="#15803d" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M26 40 C26 35, 54 35, 54 40 L58 64 L22 64 Z" fill="#22c55e" stroke="${OUTLINE}" stroke-width="2.2"/>
        <ellipse cx="33" cy="44" rx="5" ry="8" transform="rotate(-15 33 44)" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse cx="47" cy="44" rx="5" ry="8" transform="rotate(15 47 44)" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M18 18 L20 22 L24 22 L21 25 L22 29 L18 26 L14 29 L15 25 L12 22 L16 22 Z" fill="#fbbf24"/>
      `);
    case 'berbagi':
      return wrap(`
        <path d="M40 66 C20 53 12 41 12 29 C12 20 19 14 27 14 C33 14 38 18 40 22 C42 18 47 14 53 14 C61 14 68 20 68 29 C68 41 60 53 40 66 Z" fill="#fb7185" stroke="${OUTLINE}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M25 25 C21 25 19 29 19 32" fill="none" stroke="#ffe4e6" stroke-width="3" stroke-linecap="round"/>
        <circle cx="32" cy="41" r="6" fill="#fef3c7" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="48" cy="41" r="6" fill="#dcfce7" stroke="${OUTLINE}" stroke-width="2"/>
      `);
    case 'masjid':
      return wrap(`
        <rect x="14" y="64" width="52" height="6" rx="2" fill="#65a30d" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="20" y="38" width="40" height="26" fill="#fefce8" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M22 38 C22 20, 58 20, 58 38 Z" fill="#16a34a" stroke="${OUTLINE}" stroke-width="2.4"/>
        <path d="M40 12 L40 20 M37 15 C39 13 42 13 43 15" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M33 64 V50 C33 45, 47 45, 47 50 V64 Z" fill="#f59e0b" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="12" y="28" width="8" height="36" fill="#ecfdf5" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M12 28 L16 18 L20 28 Z" fill="#facc15" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="60" y="28" width="8" height="36" fill="#ecfdf5" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M60 28 L64 18 L68 28 Z" fill="#facc15" stroke="${OUTLINE}" stroke-width="2"/>
      `);
    case 'menanam':
      return wrap(`
        <path d="M22 48 H58 L53 68 H27 Z" fill="#ea580c" stroke="${OUTLINE}" stroke-width="2.4" stroke-linejoin="round"/>
        <rect x="20" y="43" width="40" height="7" rx="3" fill="#f97316" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M40 43 V23" stroke="#15803d" stroke-width="4" stroke-linecap="round"/>
        <path d="M40 32 C27 32, 22 22, 28 16 C36 16, 40 24, 40 32 Z" fill="#4ade80" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M40 28 C53 28, 58 18, 52 12 C44 12, 40 20, 40 28 Z" fill="#22c55e" stroke="${OUTLINE}" stroke-width="2.2"/>
      `);
    case 'sains':
      return wrap(`
        <path d="M33 14 H47 V28 L60 56 C62 61, 59 66, 53 66 H27 C21 66, 18 61, 20 56 L33 28 Z" fill="#e0f2fe" stroke="${OUTLINE}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M24 48 H56 L59 56 C60 60, 57 63, 52 63 H28 C23 63, 20 60, 21 56 Z" fill="#38bdf8"/>
        <circle cx="35" cy="54" r="3" fill="#ffffff"/>
        <circle cx="45" cy="57" r="2.5" fill="#ffffff"/>
        <circle cx="42" cy="40" r="2.5" fill="#7dd3fc"/>
        <rect x="30" y="11" width="20" height="5" rx="2" fill="#0284c7" stroke="${OUTLINE}" stroke-width="2"/>
      `);
    case 'kaca_pembesar':
      return wrap(`
        <circle cx="35" cy="34" r="19" fill="#bae6fd" stroke="${OUTLINE}" stroke-width="3"/>
        <circle cx="35" cy="34" r="13" fill="#e0f2fe"/>
        <path d="M28 28 C30 24, 36 23, 40 25" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
        <path d="M49 48 L64 63" stroke="#b45309" stroke-width="8" stroke-linecap="round"/>
        <path d="M49 48 L64 63" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      `);
    case 'kebersihan':
      return wrap(`
        <rect x="24" y="26" width="32" height="40" rx="5" fill="#22c55e" stroke="${OUTLINE}" stroke-width="2.4"/>
        <rect x="20" y="20" width="40" height="7" rx="3" fill="#15803d" stroke="${OUTLINE}" stroke-width="2.2"/>
        <rect x="33" y="14" width="14" height="6" rx="2" fill="#86efac" stroke="${OUTLINE}" stroke-width="2"/>
        <line x1="33" y1="35" x2="33" y2="57" stroke="#dcfce7" stroke-width="3" stroke-linecap="round"/>
        <line x1="40" y1="35" x2="40" y2="57" stroke="#dcfce7" stroke-width="3" stroke-linecap="round"/>
        <line x1="47" y1="35" x2="47" y2="57" stroke="#dcfce7" stroke-width="3" stroke-linecap="round"/>
      `);
    case 'buku':
      return wrap(`
        <rect x="16" y="20" width="44" height="44" rx="5" fill="#0284c7" stroke="${OUTLINE}" stroke-width="2.4"/>
        <rect x="22" y="16" width="42" height="44" rx="5" fill="#38bdf8" stroke="${OUTLINE}" stroke-width="2.4"/>
        <rect x="28" y="24" width="28" height="14" rx="3" fill="#fef9c3" stroke="${OUTLINE}" stroke-width="2"/>
        <line x1="32" y1="45" x2="54" y2="45" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
        <line x1="32" y1="52" x2="48" y2="52" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
      `);
    case 'menulis':
      return wrap(`
        <rect x="16" y="16" width="38" height="48" rx="5" fill="#fefce8" stroke="${OUTLINE}" stroke-width="2.4"/>
        <line x1="23" y1="28" x2="46" y2="28" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="23" y1="37" x2="46" y2="37" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="23" y1="46" x2="38" y2="46" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M44 50 L62 24 L68 29 L50 55 L42 58 Z" fill="#facc15" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M59 28 L65 33" stroke="#f97316" stroke-width="3"/>
      `);
    case 'matematika':
      return wrap(`
        <polygon points="40,14 66,60 14,60" fill="#fde047" stroke="${OUTLINE}" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="40,30 52,53 28,53" fill="#ffffff" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="57" cy="24" r="10" fill="#38bdf8" stroke="${OUTLINE}" stroke-width="2.2"/>
        <rect x="14" y="16" width="16" height="16" rx="3" fill="#4ade80" stroke="${OUTLINE}" stroke-width="2.2"/>
      `);
    case 'diskusi':
      return wrap(`
        <circle cx="26" cy="28" r="9" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M14 58 C14 45, 38 45, 38 58 Z" fill="#22c55e" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="54" cy="28" r="9" fill="#fde68a" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M42 58 C42 45, 66 45, 66 58 Z" fill="#3b82f6" stroke="${OUTLINE}" stroke-width="2.2"/>
        <rect x="30" y="10" width="20" height="12" rx="6" fill="#fef08a" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="36" cy="16" r="1.5" fill="${OUTLINE}"/>
        <circle cx="40" cy="16" r="1.5" fill="${OUTLINE}"/>
        <circle cx="44" cy="16" r="1.5" fill="${OUTLINE}"/>
      `);
    case 'bendera':
      return wrap(`
        <line x1="20" y1="14" x2="20" y2="68" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>
        <circle cx="20" cy="13" r="3.5" fill="#facc15" stroke="${OUTLINE}" stroke-width="1.8"/>
        <path d="M22 17 C36 13, 48 21, 64 17 V32 C48 36, 36 28, 22 32 Z" fill="#ef4444" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M22 32 C36 28, 48 36, 64 32 V47 C48 51, 36 43, 22 47 Z" fill="#ffffff" stroke="${OUTLINE}" stroke-width="2"/>
      `);
    case 'bintang':
    default:
      return wrap(`
        <path d="M40 12 L48 28 L66 31 L53 43 L56 61 L40 53 L24 61 L27 43 L14 31 L32 28 Z" fill="#facc15" stroke="${OUTLINE}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M40 19 L45 30 L57 32 L48 40 L50 51 L40 46 L30 51 L32 40 L23 32 L35 30 Z" fill="#fef08a"/>
      `);
  }
}

export function getHollowStarSvg(strokeHex = '#eab308', size = 28): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;"><path d="M20 4 L24.6 13.8 L35.4 15.2 L27.5 22.8 L29.5 33.5 L20 28.3 L10.5 33.5 L12.5 22.8 L4.6 15.2 L15.4 13.8 Z" fill="#fffef5" stroke="${strokeHex}" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
}

export function getEmoticonSvg(mood: 'senang' | 'biasa' | 'lelah', size = 62): string {
  if (mood === 'senang') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="${size}" height="${size}" style="display:block;margin:0 auto;">
      <circle cx="40" cy="40" r="34" fill="#fde047" stroke="#b45309" stroke-width="3"/>
      <ellipse cx="32" cy="24" rx="16" ry="9" fill="#fef9c3" opacity="0.7"/>
      <ellipse cx="27" cy="33" rx="4.5" ry="6" fill="#451a03"/>
      <ellipse cx="53" cy="33" rx="4.5" ry="6" fill="#451a03"/>
      <circle cx="25.5" cy="31" r="1.6" fill="#ffffff"/>
      <circle cx="51.5" cy="31" r="1.6" fill="#ffffff"/>
      <circle cx="19" cy="43" r="4.5" fill="#fb923c" opacity="0.45"/>
      <circle cx="61" cy="43" r="4.5" fill="#fb923c" opacity="0.45"/>
      <path d="M23 45 Q40 62 57 45 Z" fill="#991b1b" stroke="#451a03" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M31 53 Q40 58 49 53 Q44 50 40 51 Q36 50 31 53 Z" fill="#fb7185"/>
    </svg>`;
  }
  if (mood === 'biasa') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="${size}" height="${size}" style="display:block;margin:0 auto;">
      <circle cx="40" cy="40" r="34" fill="#fcd34d" stroke="#b45309" stroke-width="3"/>
      <ellipse cx="32" cy="24" rx="16" ry="9" fill="#fef3c7" opacity="0.65"/>
      <circle cx="27" cy="34" r="4.5" fill="#451a03"/>
      <circle cx="53" cy="34" r="4.5" fill="#451a03"/>
      <path d="M22 25 H32 M48 25 H58" stroke="#78350f" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="27" y1="52" x2="53" y2="52" stroke="#451a03" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="${size}" height="${size}" style="display:block;margin:0 auto;">
    <circle cx="40" cy="40" r="34" fill="#fbbf24" stroke="#b45309" stroke-width="3"/>
    <ellipse cx="32" cy="24" rx="14" ry="8" fill="#fef3c7" opacity="0.55"/>
    <path d="M21 29 L32 33 M59 29 L48 33" stroke="#78350f" stroke-width="2.5" stroke-linecap="round"/>
    <ellipse cx="27" cy="38" rx="4" ry="4.5" fill="#451a03"/>
    <ellipse cx="53" cy="38" rx="4" ry="4.5" fill="#451a03"/>
    <path d="M26 57 Q40 46 54 57" fill="none" stroke="#451a03" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M62 14 C62 14 70 25 70 30 C70 34.5 66.5 38 62 38 C57.5 38 54 34.5 54 30 C54 25 62 14 62 14 Z" fill="#60a5fa" stroke="#1d4ed8" stroke-width="2"/>
  </svg>`;
}

export function getLaurelMedalSvg(accentHex = '#eab308', leafHex = '#65a30d'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 128" width="146" height="104" style="display:block;margin:0 auto;">
    <circle cx="90" cy="58" r="46" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
    <path d="M52 94 C34 78, 30 48, 45 26" fill="none" stroke="${leafHex}" stroke-width="3" stroke-linecap="round"/>
    <path d="M128 94 C146 78, 150 48, 135 26" fill="none" stroke="${leafHex}" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="42" cy="82" rx="9" ry="4.5" transform="rotate(-30 42 82)" fill="${leafHex}"/>
    <ellipse cx="36" cy="66" rx="9" ry="4.5" transform="rotate(-15 36 66)" fill="#84cc16"/>
    <ellipse cx="36" cy="50" rx="9" ry="4.5" transform="rotate(10 36 50)" fill="${leafHex}"/>
    <ellipse cx="42" cy="34" rx="8.5" ry="4" transform="rotate(30 42 34)" fill="#84cc16"/>
    <ellipse cx="138" cy="82" rx="9" ry="4.5" transform="rotate(30 138 82)" fill="${leafHex}"/>
    <ellipse cx="144" cy="66" rx="9" ry="4.5" transform="rotate(15 144 66)" fill="#84cc16"/>
    <ellipse cx="144" cy="50" rx="9" ry="4.5" transform="rotate(-10 144 50)" fill="${leafHex}"/>
    <ellipse cx="138" cy="34" rx="8.5" ry="4" transform="rotate(-30 138 34)" fill="#84cc16"/>
    <polygon points="82,102 74,124 84,119 90,126 90,102" fill="#dc2626" stroke="#991b1b" stroke-width="1.5"/>
    <polygon points="98,102 106,124 96,119 90,126 90,102" fill="#ef4444" stroke="#991b1b" stroke-width="1.5"/>
    <circle cx="90" cy="96" r="16" fill="${accentHex}" stroke="#b45309" stroke-width="2.5"/>
    <circle cx="90" cy="96" r="11" fill="#fef08a"/>
    <path d="M90 88 L92.4 93 L98 93.7 L93.8 97.5 L94.9 103 L90 100.3 L85.1 103 L86.2 97.5 L82 93.7 L87.6 93 Z" fill="#f59e0b"/>
  </svg>`;
}

export function getHeaderMascotLeftSvg(theme: LkpdMascotTheme, primaryHex = '#15803d'): string {
  const wrap = (inner: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 120" width="88" height="96" style="display:block;flex-shrink:0;">${inner}</svg>`;

  if (theme === 'olahraga') {
    return wrap(`
      <ellipse cx="55" cy="112" rx="34" ry="6" fill="#bbf7d0"/>
      <rect x="40" y="76" width="11" height="24" rx="3" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2.2"/>
      <rect x="55" y="76" width="11" height="24" rx="3" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2.2"/>
      <ellipse cx="44" cy="103" rx="8" ry="4.5" fill="#22c55e" stroke="${OUTLINE}" stroke-width="2"/>
      <ellipse cx="62" cy="103" rx="8" ry="4.5" fill="#22c55e" stroke="${OUTLINE}" stroke-width="2"/>
      <rect x="37" y="48" width="32" height="30" rx="6" fill="${primaryHex}" stroke="${OUTLINE}" stroke-width="2.4"/>
      <text x="53" y="68" text-anchor="middle" font-size="13" font-weight="800" fill="#ffffff" font-family="sans-serif">10</text>
      <path d="M38 54 L23 68 L28 73 L41 60 Z" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
      <path d="M68 54 L84 36 L89 41 L71 61 Z" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
      <circle cx="27" cy="74" r="14" fill="#f97316" stroke="${OUTLINE}" stroke-width="2.4"/>
      <path d="M15 74 H39 M27 61 V87" stroke="${OUTLINE}" stroke-width="1.6"/>
      <circle cx="53" cy="29" r="17" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.4"/>
      <path d="M36 27 C36 12, 70 12, 70 27 C62 21, 44 21, 36 27 Z" fill="#451a03" stroke="${OUTLINE}" stroke-width="2.2"/>
      <rect x="36" y="21" width="34" height="5" rx="2" fill="#22c55e" stroke="${OUTLINE}" stroke-width="1.8"/>
      <circle cx="47" cy="31" r="2.2" fill="${OUTLINE}"/>
      <circle cx="59" cy="31" r="2.2" fill="${OUTLINE}"/>
      <path d="M47 38 Q53 43 59 38" fill="none" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
    `);
  }

  if (theme === 'pai_akhlak') {
    return wrap(`
      <ellipse cx="55" cy="112" rx="34" ry="6" fill="#bbf7d0"/>
      <path d="M34 52 L72 52 L76 102 L30 102 Z" fill="#ffffff" stroke="${OUTLINE}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M34 52 L72 52 L72 78 L34 78 Z" fill="${primaryHex}" stroke="${OUTLINE}" stroke-width="2.4"/>
      <path d="M36 58 L22 72 L27 77 L38 66 Z" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2"/>
      <path d="M70 58 L84 40 L89 45 L72 65 Z" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2"/>
      <rect x="14" y="68" width="22" height="17" rx="3" fill="#fef08a" stroke="${OUTLINE}" stroke-width="2"/>
      <circle cx="53" cy="31" r="17" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.4"/>
      <rect x="38" y="10" width="30" height="12" rx="4" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2.2"/>
      <circle cx="47" cy="33" r="2.2" fill="${OUTLINE}"/>
      <circle cx="59" cy="33" r="2.2" fill="${OUTLINE}"/>
      <path d="M47 40 Q53 44 59 40" fill="none" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
    `);
  }

  if (theme === 'sains_alam') {
    return wrap(`
      <ellipse cx="55" cy="112" rx="34" ry="6" fill="#bae6fd"/>
      <rect x="39" y="76" width="12" height="25" rx="3" fill="#334155" stroke="${OUTLINE}" stroke-width="2.2"/>
      <rect x="55" y="76" width="12" height="25" rx="3" fill="#334155" stroke="${OUTLINE}" stroke-width="2.2"/>
      <rect x="35" y="48" width="36" height="36" rx="6" fill="#ffffff" stroke="${OUTLINE}" stroke-width="2.4"/>
      <rect x="46" y="48" width="14" height="36" fill="${primaryHex}"/>
      <circle cx="25" cy="64" r="11" fill="#bae6fd" stroke="${OUTLINE}" stroke-width="2.4"/>
      <line x1="33" y1="72" x2="41" y2="80" stroke="#b45309" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="53" cy="30" r="17" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.4"/>
      <path d="M36 27 C36 12, 70 12, 70 27 C62 21, 44 21, 36 27 Z" fill="#451a03" stroke="${OUTLINE}" stroke-width="2.2"/>
      <circle cx="47" cy="31" r="2.2" fill="${OUTLINE}"/>
      <circle cx="59" cy="31" r="2.2" fill="${OUTLINE}"/>
      <path d="M47 38 Q53 43 59 38" fill="none" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
    `);
  }

  return wrap(`
    <ellipse cx="55" cy="112" rx="34" ry="6" fill="#d9f99d"/>
    <rect x="40" y="78" width="11" height="24" rx="3" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2.2"/>
    <rect x="55" y="78" width="11" height="24" rx="3" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2.2"/>
    <rect x="37" y="49" width="32" height="31" rx="6" fill="${primaryHex}" stroke="${OUTLINE}" stroke-width="2.4"/>
    <rect x="16" y="60" width="22" height="20" rx="3" fill="#38bdf8" stroke="${OUTLINE}" stroke-width="2.2"/>
    <path d="M68 54 L84 35 L89 40 L72 60 Z" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
    <circle cx="53" cy="30" r="17" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.4"/>
    <path d="M36 27 C36 12, 70 12, 70 27 C62 21, 44 21, 36 27 Z" fill="#451a03" stroke="${OUTLINE}" stroke-width="2.2"/>
    <circle cx="47" cy="31" r="2.2" fill="${OUTLINE}"/>
    <circle cx="59" cy="31" r="2.2" fill="${OUTLINE}"/>
    <path d="M47 38 Q53 43 59 38" fill="none" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
  `);
}

export function getHeaderMascotRightSvg(theme: LkpdMascotTheme, primaryHex = '#15803d'): string {
  const wrap = (inner: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 120" width="88" height="96" style="display:block;flex-shrink:0;">${inner}</svg>`;

  if (theme === 'olahraga') {
    return wrap(`
      <rect x="14" y="14" width="86" height="68" fill="none" stroke="#ffffff" stroke-width="4"/>
      <path d="M18 18 L96 18 M18 32 L96 32 M18 46 L96 46 M18 60 L96 60 M32 18 L32 78 M52 18 L52 78 M72 18 L72 78" stroke="#cbd5e1" stroke-width="1.2"/>
      <ellipse cx="56" cy="112" rx="32" ry="6" fill="#bbf7d0"/>
      <circle cx="24" cy="70" r="12" fill="#ffffff" stroke="${OUTLINE}" stroke-width="2.2"/>
      <polygon points="24,63 29,67 27,73 21,73 19,67" fill="${OUTLINE}"/>
      <path d="M46 78 L36 100 L44 103 L54 81 Z" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2.2"/>
      <path d="M58 78 L72 98 L64 102 L51 82 Z" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2.2"/>
      <rect x="43" y="48" width="30" height="30" rx="6" fill="${primaryHex}" stroke="${OUTLINE}" stroke-width="2.4"/>
      <circle cx="58" cy="30" r="17" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.4"/>
      <path d="M41 28 C41 12, 75 12, 75 28 C67 21, 49 21, 41 28 Z" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2.2"/>
      <circle cx="52" cy="31" r="2.2" fill="${OUTLINE}"/>
      <circle cx="64" cy="31" r="2.2" fill="${OUTLINE}"/>
      <path d="M52 38 Q58 43 64 38" fill="none" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
    `);
  }

  if (theme === 'pai_akhlak') {
    return wrap(`
      <ellipse cx="56" cy="112" rx="32" ry="6" fill="#bbf7d0"/>
      <path d="M38 22 C38 10, 78 10, 78 26 L82 68 L34 68 Z" fill="#fef08a" stroke="${OUTLINE}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M36 66 L78 66 L82 104 L32 104 Z" fill="${primaryHex}" stroke="${OUTLINE}" stroke-width="2.4"/>
      <circle cx="58" cy="33" r="15" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
      <circle cx="52" cy="34" r="2" fill="${OUTLINE}"/>
      <circle cx="64" cy="34" r="2" fill="${OUTLINE}"/>
      <path d="M53 40 Q58 44 63 40" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      <path d="M18 32 L22 39 L30 40 L24 45 L25 53 L18 49 L11 53 L12 45 L6 40 L14 39 Z" fill="#facc15" stroke="${OUTLINE}" stroke-width="1.8"/>
    `);
  }

  return wrap(`
    <ellipse cx="56" cy="112" rx="32" ry="6" fill="#d9f99d"/>
    <path d="M38 22 C38 10, 78 10, 78 26 L82 64 L34 64 Z" fill="#f59e0b" stroke="${OUTLINE}" stroke-width="2.4"/>
    <rect x="41" y="54" width="34" height="32" rx="6" fill="${primaryHex}" stroke="${OUTLINE}" stroke-width="2.4"/>
    <rect x="47" y="84" width="10" height="18" rx="3" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2"/>
    <rect x="61" y="84" width="10" height="18" rx="3" fill="#1e293b" stroke="${OUTLINE}" stroke-width="2"/>
    <circle cx="58" cy="33" r="15" fill="#fed7aa" stroke="${OUTLINE}" stroke-width="2.2"/>
    <circle cx="52" cy="34" r="2" fill="${OUTLINE}"/>
    <circle cx="64" cy="34" r="2" fill="${OUTLINE}"/>
    <path d="M53 40 Q58 44 63 40" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
    <path d="M22 68 H38 V88 H22 Z" fill="#fef08a" stroke="${OUTLINE}" stroke-width="2"/>
  `);
}

export function getCornerPropSvg(kind: 'trophy' | 'whistle' | 'ball_cone' | 'racket_bottle' | 'lantern' | 'sprout'): string {
  const wrap = (inner: string, w = 52, h = 52) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${w}" height="${h}" style="display:block;flex-shrink:0;">${inner}</svg>`;

  if (kind === 'trophy') {
    return wrap(`
      <path d="M18 14 H46 V26 C46 37, 38 43, 32 43 C26 43, 18 37, 18 26 Z" fill="#facc15" stroke="${OUTLINE}" stroke-width="2.4"/>
      <path d="M18 18 H10 C10 28, 15 32, 18 31 M46 18 H54 C54 28, 49 32, 46 31" fill="none" stroke="#eab308" stroke-width="3"/>
      <rect x="28" y="43" width="8" height="9" fill="#eab308" stroke="${OUTLINE}" stroke-width="2"/>
      <rect x="20" y="52" width="24" height="7" rx="2" fill="#78350f" stroke="${OUTLINE}" stroke-width="2"/>
    `);
  }
  if (kind === 'whistle') {
    return wrap(`
      <circle cx="24" cy="36" r="14" fill="#65a30d" stroke="${OUTLINE}" stroke-width="2.4"/>
      <circle cx="24" cy="36" r="6" fill="#bef264" stroke="${OUTLINE}" stroke-width="1.8"/>
      <path d="M32 24 L54 22 L54 32 L36 37 Z" fill="#84cc16" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    `);
  }
  if (kind === 'ball_cone') {
    return wrap(`
      <circle cx="20" cy="40" r="13" fill="#ffffff" stroke="${OUTLINE}" stroke-width="2.2"/>
      <polygon points="20,33 25,37 23,43 17,43 15,37" fill="${OUTLINE}"/>
      <polygon points="46,20 56,52 36,52" fill="#f97316" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="33" y="50" width="26" height="5" rx="2" fill="#ea580c" stroke="${OUTLINE}" stroke-width="2"/>
    `, 58, 52);
  }
  if (kind === 'racket_bottle') {
    return wrap(`
      <ellipse cx="24" cy="24" rx="14" ry="18" transform="rotate(-25 24 24)" fill="#e2e8f0" stroke="#475569" stroke-width="2.4"/>
      <line x1="33" y1="38" x2="43" y2="54" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/>
      <rect x="44" y="28" width="14" height="28" rx="5" fill="#84cc16" stroke="${OUTLINE}" stroke-width="2.2"/>
      <rect x="47" y="21" width="8" height="7" rx="2" fill="#15803d" stroke="${OUTLINE}" stroke-width="2"/>
    `, 58, 52);
  }
  if (kind === 'lantern') {
    return wrap(`
      <line x1="32" y1="6" x2="32" y2="16" stroke="#b45309" stroke-width="3"/>
      <path d="M22 18 H42 L48 44 L38 54 H26 L16 44 Z" fill="#fef08a" stroke="#b45309" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="32" cy="34" r="6" fill="#f59e0b"/>
    `);
  }
  return wrap(`
    <path d="M32 54 V24" stroke="#15803d" stroke-width="4" stroke-linecap="round"/>
    <path d="M32 34 C18 34, 14 22, 20 16 C28 16, 32 24, 32 34 Z" fill="#4ade80" stroke="${OUTLINE}" stroke-width="2.2"/>
    <path d="M32 30 C46 30, 50 18, 44 12 C36 12, 32 20, 32 30 Z" fill="#22c55e" stroke="${OUTLINE}" stroke-width="2.2"/>
  `);
}
