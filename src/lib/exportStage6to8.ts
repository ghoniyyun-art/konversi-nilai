import {
  AlignmentType,
  BorderStyle,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  VerticalAlign,
  WidthType,
} from 'docx';
import DOMPurify from 'dompurify';
import JSZip from 'jszip';
import {
  CONTENT_WIDTH_TWIPS,
  TABLE_BORDERS,
  buildDocxDocument,
  buildDocxKop,
  buildDocxSignature,
  buildHtmlShell,
  createTextRun,
  dataUrlToUint8Array,
  escapeHtml,
  exportAtpDocx,
  exportAtpPdf,
  exportCalendarDocx,
  exportCalendarPdf,
  exportModuleDocx,
  exportModulePdf,
  exportPromesDocx,
  exportPromesPdf,
  exportProtaDocx,
  exportProtaPdf,
  formatTextMaybeArabic,
  getFontName,
  htmlToDocxElements,
  isNonEmptyRealHtml,
  makeDocxMetaGrid,
  makeDocxTable,
  makeParagraph,
  makePdfMetaGrid,
  renderHtmlToPdfBlob,
  renderHtmlToPdfDownload,
  safeFileToken,
  triggerBlobDownload,
} from './exportDoc';
import type {
  AssessmentDoc,
  AtpDoc,
  CalendarDoc,
  ClassNotesDoc,
  DocFontFamily,
  DocTemplateStyle,
  LkpdMascotTheme,
  LkpdMatchingItem,
  LkpdPracticeRow,
  MaterialDoc,
  PromesDoc,
  ProtaDoc,
  TeacherProfile,
  TeachingModule,
} from '../types/sipar';
import {
  getActivityIconSvg,
  getCornerPropSvg,
  getEmoticonSvg,
  getHeaderMascotLeftSvg,
  getHeaderMascotRightSvg,
  getHollowStarSvg,
  getLaurelMedalSvg,
  inferMascotTheme,
} from './lkpdIllustrations';

function sectionHeading(text: string, font: string): Paragraph {
  return new Paragraph({
    keepNext: true,
    spacing: { before: 180, after: 80 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '059669' } },
    children: [createTextRun(text, font, { bold: true, sizeHalfPt: 24, color: '065F46' })],
  });
}

function buildAttachmentParagraphs(mat: MaterialDoc, font: string): Paragraph[] {
  const out: Paragraph[] = [];
  mat.attachments.forEach((att, idx) => {
    const img = dataUrlToUint8Array(att.dataUrl);
    if (!img) return;
    out.push(makeParagraph(`Lampiran Gambar ${idx + 1}: ${att.caption || 'Media Guru'}`, font, { bold: true, keepNext: true, spaceAfter: 60 }));
    out.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 140 },
        children: [
          new ImageRun({
            data: img.bytes,
            type: img.type,
            transformation: { width: 320, height: 210 },
          }),
        ],
      })
    );
  });
  return out;
}

// ==========================================
// 6A. BAHAN AJAR & MEDIA PEMBELAJARAN EXPORT
// ==========================================
export async function buildMaterialDocxBlob(mat: MaterialDoc, profile: TeacherProfile | undefined): Promise<Blob> {
  const font = getFontName(mat.fontFamily);
  const contextKbcHtml = [
    isNonEmptyRealHtml(mat.ilustrasiKontekstualHtml) ? mat.ilustrasiKontekstualHtml : '',
    isNonEmptyRealHtml(mat.nilaiKbcHtml) ? mat.nilaiKbcHtml : '',
    isNonEmptyRealHtml(mat.contohHtml) ? mat.contohHtml : '',
  ]
    .filter(Boolean)
    .join('');

  const children: Array<Paragraph | Table> = [
    ...buildDocxKop(profile, mat.templateStyle, font),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [createTextRun('BAHAN AJAR & MEDIA PEMBELAJARAN (KBC)', font, { bold: true, sizeHalfPt: 26, color: '064E3B' })],
    }),
    makeDocxMetaGrid(
      [
        ['Madrasah', profile?.madrasah || '-'],
        ['Tahun Ajaran', profile?.academicYear || '2025/2026'],
        ['Mata Pelajaran', mat.subjectName],
        ['Fase / Kelas / Smt', `${mat.fase} / ${mat.kelas} / Smt ${mat.semester}`],
        ['Judul / Topik', mat.title],
        ['Penyusun', profile?.name || '-'],
      ],
      font
    ),

    sectionHeading('A. Ringkasan Materi Pembelajaran', font),
    ...htmlToDocxElements(mat.ringkasanMateriHtml, font),

    ...(contextKbcHtml
      ? [
          sectionHeading('B. Konteks Nyata, Contoh & Nilai Cinta (KBC)', font),
          ...htmlToDocxElements(contextKbcHtml, font),
        ]
      : []),

    ...(isNonEmptyRealHtml(mat.latihanHtml)
      ? [
          sectionHeading('C. Latihan Pendalaman Siswa', font),
          ...htmlToDocxElements(mat.latihanHtml, font),
        ]
      : []),

    sectionHeading('D. Daftar Media Pembelajaran', font),
    makeDocxTable(
      ['No', 'Nama Media', 'Jenis', 'Tujuan Penggunaan', 'Cara Pakai'],
      mat.mediaList.length > 0
        ? mat.mediaList.map((m, idx) => [String(idx + 1), m.name, m.type, m.purpose, m.howToUse])
        : [['1', 'Papan Tulis & Kartu Konsep', 'Visual', 'Memperjelas konsep utama', 'Digunakan guru saat apersepsi dan diskusi']],
      [480, 1920, 1300, 2600, 2726],
      font,
      { centerCols: [0, 2] }
    ),
    ...buildAttachmentParagraphs(mat, font),
    buildDocxSignature(profile, font),
  ];

  return Packer.toBlob(buildDocxDocument(children));
}

export async function exportMaterialDocx(mat: MaterialDoc, profile: TeacherProfile | undefined): Promise<void> {
  const blob = await buildMaterialDocxBlob(mat, profile);
  triggerBlobDownload(blob, `06_Bahan_Ajar_dan_Media_${safeFileToken(mat.subjectName)}_${safeFileToken(mat.kelas)}.docx`);
}

export function buildMaterialPdfHtml(mat: MaterialDoc, profile: TeacherProfile | undefined): string {
  const s = (h: string) => DOMPurify.sanitize(h || '<p>-</p>');
  const contextKbcHtml = [
    isNonEmptyRealHtml(mat.ilustrasiKontekstualHtml) ? mat.ilustrasiKontekstualHtml : '',
    isNonEmptyRealHtml(mat.nilaiKbcHtml) ? mat.nilaiKbcHtml : '',
    isNonEmptyRealHtml(mat.contohHtml) ? mat.contohHtml : '',
  ]
    .filter(Boolean)
    .join('');

  const imgHtml = mat.attachments
    .map(
      (a, idx) =>
        `<div class="keep-block" style="margin:12px 0;text-align:center;">
          <img src="${DOMPurify.sanitize(a.dataUrl)}" alt="${escapeHtml(a.caption)}" style="max-width:85%;max-height:220px;object-fit:contain;border:1px solid #cbd5e1;padding:4px;border-radius:4px;" />
          <div style="font-size:10pt;color:#475569;margin-top:4px;">Gambar ${idx + 1}: ${escapeHtml(a.caption)}</div>
        </div>`
    )
    .join('');

  const body = `
    <h1>BAHAN AJAR & MEDIA PEMBELAJARAN (KBC)</h1>
    ${makePdfMetaGrid([
      ['Madrasah', profile?.madrasah || '-'],
      ['Tahun Ajaran', profile?.academicYear || '2025/2026'],
      ['Mata Pelajaran', mat.subjectName],
      ['Fase / Kelas / Smt', `${mat.fase} / ${mat.kelas} / Smt ${mat.semester}`],
      ['Judul / Topik', mat.title],
      ['Penyusun', profile?.name || '-'],
    ])}
    <h2>A. Ringkasan Materi Pembelajaran</h2>${s(mat.ringkasanMateriHtml)}
    ${contextKbcHtml ? `<h2>B. Konteks Nyata, Contoh & Nilai Cinta (KBC)</h2>${s(contextKbcHtml)}` : ''}
    ${isNonEmptyRealHtml(mat.latihanHtml) ? `<h2>C. Latihan Pendalaman Siswa</h2>${s(mat.latihanHtml)}` : ''}
    <h2>D. Daftar Media Pembelajaran</h2>
    <table class="doc-table">
      <thead><tr><th style="width:6%;text-align:center;">No</th><th style="width:22%;">Nama Media</th><th style="width:14%;text-align:center;">Jenis</th><th style="width:28%;">Tujuan Penggunaan</th><th style="width:30%;">Cara Pakai</th></tr></thead>
      <tbody>
        ${
          mat.mediaList.length > 0
            ? mat.mediaList
                .map(
                  (m, idx) =>
                    `<tr><td style="text-align:center;">${idx + 1}</td><td><strong>${escapeHtml(m.name)}</strong></td><td style="text-align:center;">${escapeHtml(m.type)}</td><td>${escapeHtml(m.purpose)}</td><td>${escapeHtml(m.howToUse)}</td></tr>`
                )
                .join('')
            : '<tr><td style="text-align:center;">1</td><td>Papan Tulis & Kartu Konsep</td><td style="text-align:center;">Visual</td><td>Memperjelas konsep utama</td><td>Digunakan guru saat apersepsi dan diskusi</td></tr>'
        }
      </tbody>
    </table>
    ${imgHtml}`;

  return buildHtmlShell(body, profile, mat.templateStyle, mat.fontFamily);
}

export async function exportMaterialPdf(mat: MaterialDoc, profile: TeacherProfile | undefined): Promise<void> {
  await renderHtmlToPdfDownload(
    buildMaterialPdfHtml(mat, profile),
    `06_Bahan_Ajar_dan_Media_${safeFileToken(mat.subjectName)}_${safeFileToken(mat.kelas)}.pdf`
  );
}

// ==========================================
// 6B. STANDALONE LKPD SIAP CETAK SISWA (BERGAMBAR, INTERAKTIF & TIDAK MONOTON)
// ==========================================
interface LkpdThemePalette {
  canvasTop: string;
  canvasMid: string;
  canvasBottom: string;
  primaryHex: string;
  darkHex: string;
  borderHex: string;
  softBorderHex: string;
  pillBgHex: string;
  tableHeadHex: string;
  tableSubHeadHex: string;
  titleLine1Hex: string;
  titleLine2Hex: string;
  accentHex: string;
  accentBgHex: string;
}

const LKPD_THEMES: Record<string, LkpdThemePalette> = {
  jurnal_kbc: {
    canvasTop: '#dcfce7',
    canvasMid: '#f7fee7',
    canvasBottom: '#ecfccb',
    primaryHex: '#16a34a',
    darkHex: '#14532d',
    borderHex: '#84cc16',
    softBorderHex: '#bef264',
    pillBgHex: '#dcfce7',
    tableHeadHex: '#a3e635',
    tableSubHeadHex: '#ecfccb',
    titleLine1Hex: '#15803d',
    titleLine2Hex: '#f97316',
    accentHex: '#eab308',
    accentBgHex: '#fefce8',
  },
  misi_petualangan: {
    canvasTop: '#ccfbf1',
    canvasMid: '#f0fdfa',
    canvasBottom: '#fef9c3',
    primaryHex: '#0d9488',
    darkHex: '#115e59',
    borderHex: '#2dd4bf',
    softBorderHex: '#99f6e4',
    pillBgHex: '#ccfbf1',
    tableHeadHex: '#5eead4',
    tableSubHeadHex: '#f0fdfa',
    titleLine1Hex: '#0f766e',
    titleLine2Hex: '#ea580c',
    accentHex: '#f59e0b',
    accentBgHex: '#fffbeb',
  },
  lab_kolaborasi: {
    canvasTop: '#dbeafe',
    canvasMid: '#f0f9ff',
    canvasBottom: '#e0f2fe',
    primaryHex: '#0284c7',
    darkHex: '#1e3a8a',
    borderHex: '#38bdf8',
    softBorderHex: '#bae6fd',
    pillBgHex: '#e0f2fe',
    tableHeadHex: '#7dd3fc',
    tableSubHeadHex: '#f0f9ff',
    titleLine1Hex: '#1d4ed8',
    titleLine2Hex: '#059669',
    accentHex: '#0ea5e9',
    accentBgHex: '#f0f9ff',
  },
  kreatif_madrasah: {
    canvasTop: '#fef3c7',
    canvasMid: '#fffbeb',
    canvasBottom: '#dcfce7',
    primaryHex: '#d97706',
    darkHex: '#92400e',
    borderHex: '#fbbf24',
    softBorderHex: '#fde68a',
    pillBgHex: '#fef3c7',
    tableHeadHex: '#fcd34d',
    tableSubHeadHex: '#fffbeb',
    titleLine1Hex: '#b45309',
    titleLine2Hex: '#15803d',
    accentHex: '#16a34a',
    accentBgHex: '#ecfdf5',
  },
};

function getLkpdPalette(mat: MaterialDoc): LkpdThemePalette {
  return LKPD_THEMES[mat.lkpd.temaDesain || 'jurnal_kbc'] || LKPD_THEMES.jurnal_kbc;
}

function getDefaultMatchingItems(subjectName: string): LkpdMatchingItem[] {
  const mascot = inferMascotTheme(subjectName);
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
      { id: 'm2', iconKey: 'berbagi', description: 'Membantu teman yang kesulitan dengan wajah ramah dan santun.', matchLabel: 'AKHLAK MULIA' },
      { id: 'm3', iconKey: 'berdoa', description: 'Mengawali dan mengakhiri kegiatan belajar dengan doa tulus.', matchLabel: 'CINTA ALLAH SWT.' },
    ];
  }
  if (mascot === 'sains_alam') {
    return [
      { id: 'm1', iconKey: 'menanam', description: 'Merawat tanaman di lingkungan madrasah agar tumbuh subur.', matchLabel: 'CINTA ALAM' },
      { id: 'm2', iconKey: 'kaca_pembesar', description: 'Mengamati benda sekitar dengan teliti dan rasa ingin tahu.', matchLabel: 'OBSERVASI' },
      { id: 'm3', iconKey: 'kebersihan', description: 'Memilah sampah pada tempatnya demi bumi yang sehat.', matchLabel: 'KEBERSIHAN' },
    ];
  }
  return [
    { id: 'm1', iconKey: 'buku', description: 'Membaca materi inti dengan saksama untuk memahami konsep.', matchLabel: 'MEMAHAMI' },
    { id: 'm2', iconKey: 'diskusi', description: 'Bekerja sama saling menghargai pendapat dalam kelompok.', matchLabel: 'KOLABORASI' },
    { id: 'm3', iconKey: 'menulis', description: 'Menyusun rangkuman dan langkah kebaikan nyata di madrasah.', matchLabel: 'AKSI NYATA' },
  ];
}

function getDefaultPracticeRows(subjectName: string): LkpdPracticeRow[] {
  const mascot = inferMascotTheme(subjectName);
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
      { id: 'p2', iconKey: 'berbagi', label: 'Mempraktikkan Sikap Santun' },
      { id: 'p3', iconKey: 'berdoa', label: 'Berdoa & Bersyukur Bersama' },
    ];
  }
  return [
    { id: 'p1', iconKey: 'buku', label: 'Memahami Konsep Utama' },
    { id: 'p2', iconKey: 'diskusi', label: 'Aktif Berdiskusi & Mencoba' },
    { id: 'p3', iconKey: 'bintang', label: 'Mengamalkan Nilai Cinta KBC' },
  ];
}

function resolveMatchingWithShuffledRight(mat: MaterialDoc): {
  items: LkpdMatchingItem[];
  rightItems: LkpdMatchingItem[];
} {
  const items =
    mat.lkpd.kegiatan1Items && mat.lkpd.kegiatan1Items.length > 0
      ? mat.lkpd.kegiatan1Items
      : getDefaultMatchingItems(mat.subjectName);

  const byId = new Map(items.map((it) => [it.id, it]));
  let rightItems: LkpdMatchingItem[] = [];
  if (mat.lkpd.kegiatan1RightOrder && mat.lkpd.kegiatan1RightOrder.length === items.length) {
    rightItems = mat.lkpd.kegiatan1RightOrder.map((id) => byId.get(id)).filter(Boolean) as LkpdMatchingItem[];
  }
  if (rightItems.length !== items.length) {
    // Deterministic cyclic shift so right pills don't align trivially straight across
    if (items.length >= 2) {
      rightItems = [...items.slice(1), items[0]];
    } else {
      rightItems = [...items];
    }
  }
  return { items, rightItems };
}

function splitPosterTitle(title: string): [string, string] {
  const clean = (title || 'AKTIVITAS BELAJAR').trim().toUpperCase();
  const words = clean.split(/\s+/);
  if (words.length <= 1) return [clean, 'BELAJAR CERIA'];
  if (words.length === 2) return [words[0], words[1]];
  const splitAt = Math.ceil(words.length / 2);
  return [words.slice(0, splitAt).join(' '), words.slice(splitAt).join(' ')];
}

export function buildLkpdBodyHtml(mat: MaterialDoc): string {
  const s = (h: string) => DOMPurify.sanitize(h || '<p>-</p>');
  const pal = getLkpdPalette(mat);
  const mascotTheme: LkpdMascotTheme = mat.lkpd.temaIlustrasi || inferMascotTheme(mat.subjectName);

  const [titleTop, titleBottom] = splitPosterTitle(mat.lkpd.judul);
  const subJudul = (
    mat.lkpd.subJudul || `${mat.subjectName} · ${mat.kelas}`
  ).toUpperCase();
  const sloganBawah = (
    mat.lkpd.sloganBawah || 'TERUS BERLATIH, TUMBUH PRESTASI!'
  ).toUpperCase();

  const k1Mode = mat.lkpd.kegiatan1Mode || 'tarik_garis';
  const k1Judul = mat.lkpd.kegiatan1Judul || 'Kegiatan 1: Tarik Garis Ceria (Menjodohkan)';
  const k1Instruksi =
    mat.lkpd.kegiatan1Instruksi ||
    'Tarik garis dari gambar di sebelah kiri ke istilah yang sesuai di sebelah kanan!';
  const { items: k1Items, rightItems: k1RightItems } = resolveMatchingWithShuffledRight(mat);

  const k2Mode = mat.lkpd.kegiatan2Mode || 'bintang_praktik';
  const k2Judul = mat.lkpd.kegiatan2Judul || 'Kegiatan 2: Jurnal Praktekku (Bintang Keberhasilan)';
  const k2Instruksi =
    mat.lkpd.kegiatan2Instruksi ||
    'Berikan tanda centang (✓) pada bintang saat aku berhasil mempraktikkan materi hari ini!';
  const k2Cols =
    mat.lkpd.kegiatan2Columns && mat.lkpd.kegiatan2Columns.length === 3
      ? mat.lkpd.kegiatan2Columns
      : ['Percobaan 1', 'Percobaan 2', 'Percobaan 3'];
  const k2Rows =
    mat.lkpd.kegiatan2Rows && mat.lkpd.kegiatan2Rows.length > 0
      ? mat.lkpd.kegiatan2Rows
      : getDefaultPracticeRows(mat.subjectName);

  const k3Judul = mat.lkpd.kegiatan3Judul || 'Kegiatan 3: Refleksi Perasaan';
  const k3Instruksi =
    mat.lkpd.kegiatan3Instruksi ||
    'Lingkari emotikon yang sesuai dengan perasaanmu saat belajar hari ini!';
  const k3Opsi: [string, string, string] =
    mat.lkpd.kegiatan3Opsi && mat.lkpd.kegiatan3Opsi.length === 3
      ? mat.lkpd.kegiatan3Opsi
      : ['Sangat Senang', 'Biasa Saja', 'Lelah'];

  const propLeft = mascotTheme === 'olahraga' ? 'trophy' : mascotTheme === 'pai_akhlak' ? 'lantern' : 'sprout';
  const propRight = mascotTheme === 'olahraga' ? 'whistle' : mascotTheme === 'pai_akhlak' ? 'trophy' : 'lantern';
  const propRefLeft = mascotTheme === 'olahraga' ? 'ball_cone' : 'sprout';
  const propRefRight = mascotTheme === 'olahraga' ? 'racket_bottle' : 'trophy';

  const imgHtml = mat.attachments
    .map(
      (a, idx) =>
        `<div style="margin:8px 0;text-align:center;">
          <img src="${DOMPurify.sanitize(a.dataUrl)}" alt="${escapeHtml(a.caption)}" style="max-width:85%;max-height:180px;object-fit:contain;border:1px solid #cbd5e1;padding:4px;border-radius:6px;background:#ffffff;" />
          <div style="font-size:9pt;color:#475569;margin-top:3px;">Lampiran Gambar ${idx + 1}: ${escapeHtml(a.caption)}</div>
        </div>`
    )
    .join('');

  const sectionHeader = (num: string, title: string) => `
    <div style="display:flex;align-items:center;gap:0;margin-bottom:6px;">
      <div style="width:28px;height:28px;border-radius:999px;background:#ffffff;border:2.5px solid ${pal.borderHex};color:${pal.darkHex};font-weight:800;font-size:12pt;display:flex;align-items:center;justify-content:center;flex-shrink:0;z-index:2;box-shadow:0 1px 2px rgba(0,0,0,0.08);">
        ${escapeHtml(num)}
      </div>
      <div style="background:${pal.darkHex};color:#ffffff;font-weight:700;font-size:10.5pt;padding:4px 16px 4px 14px;border-radius:999px;margin-left:-8px;z-index:1;">
        ${escapeHtml(title)}
      </div>
    </div>`;

  const matchingRowsHtml = k1Items
    .map((item, idx) => {
      const rightItem = k1RightItems[idx] || item;
      const thumbHtml = item.customImgDataUrl
        ? `<img src="${DOMPurify.sanitize(item.customImgDataUrl)}" alt="${escapeHtml(item.matchLabel)}" style="width:50px;height:50px;object-fit:contain;border-radius:6px;flex-shrink:0;" />`
        : getActivityIconSvg(item.iconKey, 50);

      return `
        <tr>
          <td style="width:50%;padding:4px 0;vertical-align:middle;border:none;">
            <div style="display:flex;align-items:center;gap:8px;border:1.5px solid ${pal.softBorderHex};border-radius:10px;padding:5px 8px;background:#ffffff;">
              ${thumbHtml}
              <div style="flex:1;font-size:9.3pt;line-height:1.35;color:#1e293b;font-weight:500;">
                ${escapeHtml(item.description)}
              </div>
              <span style="display:inline-block;width:7px;height:7px;border-radius:999px;background:#3f3f46;flex-shrink:0;"></span>
            </div>
          </td>
          <td style="width:14%;padding:4px 6px;vertical-align:middle;border:none;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="display:inline-block;width:8px;height:8px;border-radius:999px;background:#3f3f46;"></span>
              <span style="display:inline-block;width:8px;height:8px;border-radius:999px;background:#3f3f46;"></span>
            </div>
          </td>
          <td style="width:36%;padding:4px 0;vertical-align:middle;border:none;">
            <div style="border:2px solid ${pal.borderHex};background:${pal.pillBgHex};border-radius:999px;padding:10px 12px;text-align:center;font-weight:800;font-size:10.5pt;color:${pal.darkHex};letter-spacing:0.4px;">
              ${escapeHtml(rightItem.matchLabel)}
            </div>
          </td>
        </tr>`;
    })
    .join('');

  const practiceRowsHtml = k2Rows
    .map((row, idx) => {
      return `
        <tr>
          <td style="text-align:center;vertical-align:middle;border:1px dashed ${pal.softBorderHex};padding:5px 4px;background:#ffffff;">
            <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:999px;background:${pal.borderHex};color:#ffffff;font-weight:800;font-size:9.5pt;">
              ${idx + 1}
            </span>
          </td>
          <td style="vertical-align:middle;border:1px dashed ${pal.softBorderHex};padding:4px 8px;background:#ffffff;">
            <div style="display:flex;align-items:center;gap:8px;">
              ${getActivityIconSvg(row.iconKey, 34)}
              <span style="font-weight:600;font-size:9.8pt;color:#1e293b;">${escapeHtml(row.label)}</span>
            </div>
          </td>
          <td style="text-align:center;vertical-align:middle;border:1px dashed ${pal.softBorderHex};padding:4px;background:#ffffff;">${getHollowStarSvg(pal.accentHex, 25)}</td>
          <td style="text-align:center;vertical-align:middle;border:1px dashed ${pal.softBorderHex};padding:4px;background:#ffffff;">${getHollowStarSvg(pal.accentHex, 25)}</td>
          <td style="text-align:center;vertical-align:middle;border:1px dashed ${pal.softBorderHex};padding:4px;background:#ffffff;">${getHollowStarSvg(pal.accentHex, 25)}</td>
        </tr>`;
    })
    .join('');

  return `
    <div class="lkpd-sheet" style="background:linear-gradient(180deg, ${pal.canvasTop} 0%, ${pal.canvasMid} 34%, ${pal.canvasBottom} 100%);border:2.5px solid ${pal.borderHex};border-radius:16px;padding:12px 14px 14px 14px;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#1e293b;">
      <style>
        .lkpd-sheet .lkpd-content table { width: 100%; border-collapse: collapse; margin: 6px 0; font-size: 9.5pt; }
        .lkpd-sheet .lkpd-content th, .lkpd-sheet .lkpd-content td { border: 1px solid #94a3b8; padding: 5px 7px; vertical-align: top; text-align: left; }
        .lkpd-sheet .lkpd-content th { background: ${pal.tableSubHeadHex}; color: ${pal.darkHex}; font-weight: 700; }
        .lkpd-sheet .lkpd-content ul, .lkpd-sheet .lkpd-content ol { margin: 4px 0 4px 18px; padding: 0; }
        .lkpd-sheet .lkpd-content p { margin: 2px 0; }
      </style>

      <!-- HEADER POSTER CERIA -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <div style="width:88px;flex-shrink:0;">
          ${getHeaderMascotLeftSvg(mascotTheme, pal.primaryHex)}
        </div>
        <div style="flex:1;text-align:center;padding:0 4px;">
          <div style="font-family:'Fredoka','Plus Jakarta Sans',sans-serif;font-size:21pt;font-weight:700;line-height:1.08;color:${pal.titleLine1Hex};text-shadow:-2px -2px 0 #ffffff,2px -2px 0 #ffffff,-2px 2px 0 #ffffff,2px 2px 0 #ffffff,0 3px 0 rgba(0,0,0,0.12);letter-spacing:0.5px;">
            ${escapeHtml(titleTop)}
          </div>
          <div style="font-family:'Fredoka','Plus Jakarta Sans',sans-serif;font-size:21pt;font-weight:700;line-height:1.12;color:${pal.titleLine2Hex};text-shadow:-2px -2px 0 #ffffff,2px -2px 0 #ffffff,-2px 2px 0 #ffffff,2px 2px 0 #ffffff,0 3px 0 rgba(0,0,0,0.12);letter-spacing:0.5px;">
            ${escapeHtml(titleBottom)}
          </div>
          <div style="display:inline-block;margin-top:6px;background:${pal.darkHex};color:#ffffff;font-weight:800;font-size:9.5pt;letter-spacing:0.6px;padding:5px 20px;border-radius:999px;border:2px solid #ffffff;box-shadow:0 2px 4px rgba(0,0,0,0.12);">
            ${escapeHtml(subJudul)}
          </div>
        </div>
        <div style="width:88px;flex-shrink:0;">
          ${getHeaderMascotRightSvg(mascotTheme, pal.primaryHex)}
        </div>
      </div>

      <!-- IDENTITAS SISWA + DEKORASI SUDUT -->
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
        <div style="flex-shrink:0;">${getCornerPropSvg(propLeft)}</div>
        <div style="flex:1;background:#fefef9;border:2px solid ${pal.borderHex};border-radius:12px;padding:4px;">
          <div style="border:1px dashed ${pal.softBorderHex};border-radius:8px;padding:6px 12px;font-size:9.5pt;color:#1e293b;">
            <table style="width:100%;border-collapse:collapse;">
              <tr>
                <td style="width:54%;padding:2px 6px 2px 0;border:none;"><strong>Nama</strong> : ________________________________</td>
                <td style="width:46%;padding:2px 0;border:none;"><strong>Kelas</strong> : ______________________</td>
              </tr>
              <tr>
                <td style="padding:3px 6px 1px 0;border:none;"><strong>No. Absen</strong> : ___________________________</td>
                <td style="padding:3px 0 1px 0;border:none;"><strong>Hari / Tanggal</strong> : _______________</td>
              </tr>
            </table>
          </div>
        </div>
        <div style="flex-shrink:0;">${getCornerPropSvg(propRight)}</div>
      </div>

      ${
        mat.lkpd.quoteMotivasi
          ? `<div style="background:${pal.accentBgHex};border:1.5px dashed ${pal.accentHex};border-radius:10px;padding:5px 12px;margin-bottom:10px;text-align:center;font-size:9pt;color:#334155;">
              <strong style="color:${pal.darkHex};">Mutiara Cinta KBC:</strong> <em>${escapeHtml(mat.lkpd.quoteMotivasi)}</em>
            </div>`
          : ''
      }

      <!-- KEGIATAN 1 -->
      <div style="background:#ffffff;border:2px solid ${pal.borderHex};border-radius:14px;padding:9px 12px;margin-bottom:10px;">
        ${sectionHeader('1', k1Judul)}
        ${
          k1Mode === 'tarik_garis'
            ? `<div style="font-size:9.5pt;font-weight:600;color:#334155;margin:2px 0 6px 4px;">${escapeHtml(k1Instruksi)}</div>
               <table style="width:100%;border-collapse:collapse;">
                 <tbody>${matchingRowsHtml}</tbody>
               </table>`
            : `<div class="lkpd-content" style="font-size:9.8pt;padding:2px 4px;">${s(mat.lkpd.aktivitas1Html)}</div>`
        }
      </div>

      <!-- KEGIATAN 2 -->
      <div style="background:#ffffff;border:2px solid ${pal.borderHex};border-radius:14px;padding:9px 12px;margin-bottom:10px;">
        ${sectionHeader('2', k2Judul)}
        ${
          k2Mode === 'bintang_praktik'
            ? `<div style="font-size:9.5pt;font-weight:600;color:#334155;margin:2px 0 6px 4px;">${escapeHtml(k2Instruksi)}</div>
               <table style="width:100%;border-collapse:collapse;border-radius:8px;overflow:hidden;">
                 <thead>
                   <tr>
                     <th rowspan="2" style="width:8%;background:${pal.tableHeadHex};color:${pal.darkHex};font-size:9pt;font-weight:800;padding:5px 4px;text-align:center;border:1px solid ${pal.borderHex};">No.</th>
                     <th rowspan="2" style="width:44%;background:${pal.tableHeadHex};color:${pal.darkHex};font-size:9.5pt;font-weight:800;padding:5px 8px;text-align:left;border:1px solid ${pal.borderHex};">Aktivitas / Materi</th>
                     <th colspan="3" style="background:${pal.tableHeadHex};color:${pal.darkHex};font-size:9.2pt;font-weight:800;padding:4px 6px;text-align:center;border:1px solid ${pal.borderHex};">Bintang Keberhasilan</th>
                   </tr>
                   <tr>
                     <th style="width:16%;background:${pal.tableSubHeadHex};color:${pal.darkHex};font-size:8.2pt;font-weight:700;padding:3px 4px;text-align:center;border:1px solid ${pal.borderHex};">${escapeHtml(k2Cols[0])}</th>
                     <th style="width:16%;background:${pal.tableSubHeadHex};color:${pal.darkHex};font-size:8.2pt;font-weight:700;padding:3px 4px;text-align:center;border:1px solid ${pal.borderHex};">${escapeHtml(k2Cols[1])}</th>
                     <th style="width:16%;background:${pal.tableSubHeadHex};color:${pal.darkHex};font-size:8.2pt;font-weight:700;padding:3px 4px;text-align:center;border:1px solid ${pal.borderHex};">${escapeHtml(k2Cols[2])}</th>
                   </tr>
                 </thead>
                 <tbody>${practiceRowsHtml}</tbody>
               </table>`
            : `<div class="lkpd-content" style="font-size:9.8pt;padding:2px 4px;">${s(mat.lkpd.aktivitas2Html)}</div>`
        }
      </div>

      <!-- KEGIATAN 3: REFLEKSI PERASAAN -->
      <div style="background:#ffffff;border:2px solid ${pal.borderHex};border-radius:14px;padding:9px 12px;margin-bottom:10px;page-break-inside:avoid;">
        ${sectionHeader('3', k3Judul)}
        <div style="font-size:9.5pt;font-weight:600;color:#334155;margin:2px 0 8px 4px;">${escapeHtml(k3Instruksi)}</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="flex-shrink:0;">${getCornerPropSvg(propRefLeft)}</div>
          <div style="flex:1;display:flex;align-items:flex-start;justify-content:space-around;gap:12px;">
            <div style="text-align:center;">
              ${getEmoticonSvg('senang', 54)}
              <div style="font-size:9pt;font-weight:700;color:#1e293b;margin-top:4px;">${escapeHtml(k3Opsi[0])}</div>
            </div>
            <div style="text-align:center;">
              ${getEmoticonSvg('biasa', 54)}
              <div style="font-size:9pt;font-weight:700;color:#1e293b;margin-top:4px;">${escapeHtml(k3Opsi[1])}</div>
            </div>
            <div style="text-align:center;">
              ${getEmoticonSvg('lelah', 54)}
              <div style="font-size:9pt;font-weight:700;color:#1e293b;margin-top:4px;">${escapeHtml(k3Opsi[2])}</div>
            </div>
          </div>
          <div style="flex-shrink:0;">${getCornerPropSvg(propRefRight)}</div>
        </div>
      </div>

      <!-- FOOTER: NILAI + CATATAN & APRESIASI GURU -->
      <div style="display:flex;align-items:stretch;gap:10px;margin-top:12px;page-break-inside:avoid;">
        <div style="width:35%;background:#fefef9;border:2px solid ${pal.borderHex};border-radius:14px;padding:12px 8px 6px 8px;position:relative;text-align:center;">
          <div style="display:inline-block;background:${pal.darkHex};color:#ffffff;font-weight:800;font-size:9pt;letter-spacing:0.6px;padding:2px 18px;border-radius:999px;margin-top:-22px;margin-bottom:4px;">
            NILAI
          </div>
          ${getLaurelMedalSvg(pal.accentHex, pal.borderHex)}
        </div>
        <div style="width:65%;background:#fefef9;border:2px solid ${pal.borderHex};border-radius:14px;padding:12px 10px 8px 10px;position:relative;text-align:center;">
          <div style="display:inline-block;background:${pal.darkHex};color:#ffffff;font-weight:800;font-size:9pt;letter-spacing:0.5px;padding:2px 18px;border-radius:999px;margin-top:-22px;margin-bottom:6px;">
            CATATAN &amp; APRESIASI GURU
          </div>
          <div class="lkpd-content" style="background:#ffffff;border:1.5px solid #e2e8f0;border-radius:10px;min-height:82px;padding:8px 10px;text-align:left;font-size:9.3pt;color:#334155;">
            ${s(mat.lkpd.catatanGuruHtml)}
          </div>
        </div>
      </div>

      <!-- PITA SLOGAN MOTIVASI BAWAH -->
      <div style="text-align:center;margin-top:10px;">
        <div style="display:inline-block;background:${pal.darkHex};color:#ffffff;font-weight:800;font-size:9.5pt;letter-spacing:0.6px;padding:5px 22px;border-radius:999px;border:2px solid #ffffff;box-shadow:0 2px 4px rgba(0,0,0,0.12);">
          ${escapeHtml(sloganBawah)} &nbsp;★
        </div>
      </div>

      ${imgHtml}
    </div>`;
}

async function svgToPngBytes(svgMarkup: string, width = 110, height = 110): Promise<Uint8Array | null> {
  try {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.width = width;
    img.height = height;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('svg render fail'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      URL.revokeObjectURL(url);
      return null;
    }
    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(url);
    const converted = dataUrlToUint8Array(canvas.toDataURL('image/png'));
    return converted ? converted.bytes : null;
  } catch {
    return null;
  }
}

export async function exportLkpdDocx(mat: MaterialDoc, profile: TeacherProfile | undefined): Promise<void> {
  const font = getFontName(mat.fontFamily);
  const pal = getLkpdPalette(mat);
  const mascotTheme: LkpdMascotTheme = mat.lkpd.temaIlustrasi || inferMascotTheme(mat.subjectName);

  const primaryFill = pal.darkHex.replace('#', '').toUpperCase();
  const canvasFill = pal.canvasTop.replace('#', '').toUpperCase();
  const subHeadFill = pal.tableSubHeadHex.replace('#', '').toUpperCase();
  const tableHeadFill = pal.tableHeadHex.replace('#', '').toUpperCase();
  const pillBgFill = pal.pillBgHex.replace('#', '').toUpperCase();
  const accentBgFill = pal.accentBgHex.replace('#', '').toUpperCase();

  const subJudul = (mat.lkpd.subJudul || `${mat.subjectName} · ${mat.kelas}`).toUpperCase();
  const sloganBawah = (mat.lkpd.sloganBawah || 'TERUS BERLATIH, TUMBUH PRESTASI!').toUpperCase();

  const k1Mode = mat.lkpd.kegiatan1Mode || 'tarik_garis';
  const k1Judul = mat.lkpd.kegiatan1Judul || '1. Kegiatan 1: Tarik Garis Ceria (Menjodohkan)';
  const k1Instruksi =
    mat.lkpd.kegiatan1Instruksi ||
    'Tarik garis dari gambar di sebelah kiri ke istilah yang sesuai di sebelah kanan!';
  const { items: k1Items, rightItems: k1RightItems } = resolveMatchingWithShuffledRight(mat);

  const k2Mode = mat.lkpd.kegiatan2Mode || 'bintang_praktik';
  const k2Judul = mat.lkpd.kegiatan2Judul || '2. Kegiatan 2: Jurnal Praktekku (Bintang Keberhasilan)';
  const k2Instruksi =
    mat.lkpd.kegiatan2Instruksi ||
    'Berikan tanda centang (✓) pada bintang saat aku berhasil mempraktikkan materi hari ini!';
  const k2Cols =
    mat.lkpd.kegiatan2Columns && mat.lkpd.kegiatan2Columns.length === 3
      ? mat.lkpd.kegiatan2Columns
      : ['Percobaan 1', 'Percobaan 2', 'Percobaan 3'];
  const k2Rows =
    mat.lkpd.kegiatan2Rows && mat.lkpd.kegiatan2Rows.length > 0
      ? mat.lkpd.kegiatan2Rows
      : getDefaultPracticeRows(mat.subjectName);

  const k3Judul = mat.lkpd.kegiatan3Judul || '3. Kegiatan 3: Refleksi Perasaan';
  const k3Instruksi =
    mat.lkpd.kegiatan3Instruksi ||
    'Lingkari emotikon yang sesuai dengan perasaanmu saat belajar hari ini!';
  const k3Opsi: [string, string, string] =
    mat.lkpd.kegiatan3Opsi && mat.lkpd.kegiatan3Opsi.length === 3
      ? mat.lkpd.kegiatan3Opsi
      : ['Sangat Senang', 'Biasa Saja', 'Lelah'];

  const [leftMascotPng, rightMascotPng, senangPng, biasaPng, lelahPng, medalPng] = await Promise.all([
    svgToPngBytes(getHeaderMascotLeftSvg(mascotTheme, pal.primaryHex, ), 132, 144),
    svgToPngBytes(getHeaderMascotRightSvg(mascotTheme, pal.primaryHex), 132, 144),
    svgToPngBytes(getEmoticonSvg('senang', 96), 96, 96),
    svgToPngBytes(getEmoticonSvg('biasa', 96), 96, 96),
    svgToPngBytes(getEmoticonSvg('lelah', 96), 96, 96),
    svgToPngBytes(getLaurelMedalSvg(pal.accentHex, pal.borderHex), 180, 130),
  ]);

  const k1Thumbs = await Promise.all(
    k1Items.map(async (it) => {
      if (it.customImgDataUrl) {
        const u = dataUrlToUint8Array(it.customImgDataUrl);
        return u ? u.bytes : null;
      }
      return svgToPngBytes(getActivityIconSvg(it.iconKey, 96), 96, 96);
    })
  );
  const k2Thumbs = await Promise.all(
    k2Rows.map((r) => svgToPngBytes(getActivityIconSvg(r.iconKey, 72), 72, 72))
  );

  const sectionBar = (title: string) =>
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: [CONTENT_WIDTH_TWIPS],
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
              shading: { type: ShadingType.CLEAR, fill: primaryFill },
              margins: { top: 70, bottom: 70, left: 120, right: 120 },
              children: [makeParagraph(title, font, { bold: true, sizeHalfPt: 22, spaceAfter: 0, color: 'FFFFFF' })],
            }),
          ],
        }),
      ],
    });

  const bannerWidths = [1600, CONTENT_WIDTH_TWIPS - 3200, 1600];
  const children: Array<Paragraph | Table> = [
    ...(mat.lkpd.tampilkanKop ? buildDocxKop(profile, mat.templateStyle, font) : []),
    // Banner Header Table
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: bannerWidths,
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 1600, type: WidthType.DXA },
              shading: { type: ShadingType.CLEAR, fill: canvasFill },
              margins: { top: 80, bottom: 80, left: 60, right: 60 },
              children: leftMascotPng
                ? [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new ImageRun({ data: leftMascotPng, type: 'png', transformation: { width: 66, height: 72 } })],
                    }),
                  ]
                : [makeParagraph('', font)],
            }),
            new TableCell({
              width: { size: CONTENT_WIDTH_TWIPS - 3200, type: WidthType.DXA },
              shading: { type: ShadingType.CLEAR, fill: canvasFill },
              margins: { top: 100, bottom: 100, left: 80, right: 80 },
              children: [
                makeParagraph(mat.lkpd.judul.toUpperCase(), font, {
                  bold: true,
                  sizeHalfPt: 30,
                  align: AlignmentType.CENTER,
                  spaceAfter: 50,
                  color: primaryFill,
                }),
                makeParagraph(subJudul, font, {
                  bold: true,
                  sizeHalfPt: 20,
                  align: AlignmentType.CENTER,
                  spaceAfter: 0,
                  color: 'B45309',
                }),
              ],
            }),
            new TableCell({
              width: { size: 1600, type: WidthType.DXA },
              shading: { type: ShadingType.CLEAR, fill: canvasFill },
              margins: { top: 80, bottom: 80, left: 60, right: 60 },
              children: rightMascotPng
                ? [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new ImageRun({ data: rightMascotPng, type: 'png', transformation: { width: 66, height: 72 } })],
                    }),
                  ]
                : [makeParagraph('', font)],
            }),
          ],
        }),
      ],
    }),

    // Identity Box
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: [4800, CONTENT_WIDTH_TWIPS - 4800],
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 4800, type: WidthType.DXA },
              verticalAlign: VerticalAlign.CENTER,
              shading: { type: ShadingType.CLEAR, fill: 'FEFEF8' },
              margins: { top: 70, bottom: 70, left: 100, right: 100 },
              children: [
                makeParagraph('Nama        : ___________________________', font, { sizeHalfPt: 20, spaceAfter: 40 }),
                makeParagraph('No. Absen : ___________________________', font, { sizeHalfPt: 20, spaceAfter: 0 }),
              ],
            }),
            new TableCell({
              width: { size: CONTENT_WIDTH_TWIPS - 4800, type: WidthType.DXA },
              verticalAlign: VerticalAlign.CENTER,
              shading: { type: ShadingType.CLEAR, fill: 'FEFEF8' },
              margins: { top: 70, bottom: 70, left: 100, right: 100 },
              children: [
                makeParagraph('Kelas              : _____________________', font, { sizeHalfPt: 20, spaceAfter: 40 }),
                makeParagraph('Hari / Tanggal : _____________________', font, { sizeHalfPt: 20, spaceAfter: 0 }),
              ],
            }),
          ],
        }),
      ],
    }),
  ];

  if (mat.lkpd.quoteMotivasi) {
    children.push(
      new Paragraph({ spacing: { after: 60 }, children: [] }),
      new Table({
        width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: [CONTENT_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: TABLE_BORDERS,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
                verticalAlign: VerticalAlign.CENTER,
                shading: { type: ShadingType.CLEAR, fill: accentBgFill },
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: [
                  makeParagraph(`Mutiara Cinta KBC: ${mat.lkpd.quoteMotivasi}`, font, {
                    italics: true,
                    sizeHalfPt: 19,
                    align: AlignmentType.CENTER,
                    spaceAfter: 0,
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  }

  // KEGIATAN 1
  const matchWidths = [1100, 3700, 1300, CONTENT_WIDTH_TWIPS - 6100];
  children.push(new Paragraph({ spacing: { after: 90 }, children: [] }), sectionBar(k1Judul));
  if (k1Mode === 'tarik_garis') {
    children.push(
      makeParagraph(k1Instruksi, font, { sizeHalfPt: 20, keepNext: true, spaceAfter: 60 }),
      new Table({
        width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: matchWidths,
        layout: TableLayoutType.FIXED,
        borders: TABLE_BORDERS,
        rows: k1Items.map((item, idx) => {
          const rightItem = k1RightItems[idx] || item;
          const thumb = k1Thumbs[idx];
          return new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: matchWidths[0], type: WidthType.DXA },
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 60, bottom: 60, left: 60, right: 60 },
                children: thumb
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new ImageRun({ data: thumb, type: 'png', transformation: { width: 48, height: 48 } })],
                      }),
                    ]
                  : [makeParagraph('●', font, { align: AlignmentType.CENTER })],
              }),
              new TableCell({
                width: { size: matchWidths[1], type: WidthType.DXA },
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 70, bottom: 70, left: 90, right: 90 },
                children: [makeParagraph(item.description, font, { sizeHalfPt: 20, spaceAfter: 0 })],
              }),
              new TableCell({
                width: { size: matchWidths[2], type: WidthType.DXA },
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 70, bottom: 70, left: 60, right: 60 },
                children: [makeParagraph('●         ●', font, { align: AlignmentType.CENTER, sizeHalfPt: 20, spaceAfter: 0 })],
              }),
              new TableCell({
                width: { size: matchWidths[3], type: WidthType.DXA },
                verticalAlign: VerticalAlign.CENTER,
                shading: { type: ShadingType.CLEAR, fill: pillBgFill },
                margins: { top: 90, bottom: 90, left: 100, right: 100 },
                children: [
                  makeParagraph(rightItem.matchLabel, font, {
                    bold: true,
                    sizeHalfPt: 21,
                    align: AlignmentType.CENTER,
                    spaceAfter: 0,
                    color: primaryFill,
                  }),
                ],
              }),
            ],
          });
        }),
      })
    );
  } else {
    children.push(...htmlToDocxElements(mat.lkpd.aktivitas1Html, font));
  }

  // KEGIATAN 2
  const k2Widths = [700, 3926, 1466, 1467, 1467];
  children.push(new Paragraph({ spacing: { after: 100 }, children: [] }), sectionBar(k2Judul));
  if (k2Mode === 'bintang_praktik') {
    children.push(
      makeParagraph(k2Instruksi, font, { sizeHalfPt: 20, keepNext: true, spaceAfter: 60 }),
      new Table({
        width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: k2Widths,
        layout: TableLayoutType.FIXED,
        borders: TABLE_BORDERS,
        rows: [
          new TableRow({
            tableHeader: true,
            cantSplit: true,
            children: [
              new TableCell({
                rowSpan: 2,
                width: { size: k2Widths[0], type: WidthType.DXA },
                verticalAlign: VerticalAlign.CENTER,
                shading: { type: ShadingType.CLEAR, fill: tableHeadFill },
                margins: { top: 70, bottom: 70, left: 60, right: 60 },
                children: [makeParagraph('No.', font, { bold: true, sizeHalfPt: 20, align: AlignmentType.CENTER, spaceAfter: 0, color: primaryFill })],
              }),
              new TableCell({
                rowSpan: 2,
                width: { size: k2Widths[1], type: WidthType.DXA },
                verticalAlign: VerticalAlign.CENTER,
                shading: { type: ShadingType.CLEAR, fill: tableHeadFill },
                margins: { top: 70, bottom: 70, left: 90, right: 90 },
                children: [makeParagraph('Aktivitas / Materi', font, { bold: true, sizeHalfPt: 20, spaceAfter: 0, color: primaryFill })],
              }),
              new TableCell({
                columnSpan: 3,
                width: { size: 4400, type: WidthType.DXA },
                verticalAlign: VerticalAlign.CENTER,
                shading: { type: ShadingType.CLEAR, fill: tableHeadFill },
                margins: { top: 60, bottom: 60, left: 60, right: 60 },
                children: [makeParagraph('Bintang Keberhasilan', font, { bold: true, sizeHalfPt: 20, align: AlignmentType.CENTER, spaceAfter: 0, color: primaryFill })],
              }),
            ],
          }),
          new TableRow({
            tableHeader: true,
            cantSplit: true,
            children: k2Cols.map((c, cIdx) =>
              new TableCell({
                width: { size: k2Widths[2 + cIdx], type: WidthType.DXA },
                verticalAlign: VerticalAlign.CENTER,
                shading: { type: ShadingType.CLEAR, fill: subHeadFill },
                margins: { top: 50, bottom: 50, left: 40, right: 40 },
                children: [makeParagraph(c, font, { bold: true, sizeHalfPt: 18, align: AlignmentType.CENTER, spaceAfter: 0, color: primaryFill })],
              })
            ),
          }),
          ...k2Rows.map((row, idx) => {
            const thumb = k2Thumbs[idx];
            return new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  width: { size: k2Widths[0], type: WidthType.DXA },
                  verticalAlign: VerticalAlign.CENTER,
                  margins: { top: 70, bottom: 70, left: 40, right: 40 },
                  children: [makeParagraph(String(idx + 1), font, { bold: true, sizeHalfPt: 20, align: AlignmentType.CENTER, spaceAfter: 0, color: primaryFill })],
                }),
                new TableCell({
                  width: { size: k2Widths[1], type: WidthType.DXA },
                  verticalAlign: VerticalAlign.CENTER,
                  margins: { top: 60, bottom: 60, left: 80, right: 80 },
                  children: thumb
                    ? [
                        new Paragraph({
                          spacing: { after: 0 },
                          children: [
                            new ImageRun({ data: thumb, type: 'png', transformation: { width: 28, height: 28 } }),
                            createTextRun(`  ${row.label}`, font, { bold: true, sizeHalfPt: 20 }),
                          ],
                        }),
                      ]
                    : [makeParagraph(row.label, font, { bold: true, sizeHalfPt: 20, spaceAfter: 0 })],
                }),
                ...[0, 1, 2].map((cIdx) =>
                  new TableCell({
                    width: { size: k2Widths[2 + cIdx], type: WidthType.DXA },
                    verticalAlign: VerticalAlign.CENTER,
                    margins: { top: 60, bottom: 60, left: 40, right: 40 },
                    children: [makeParagraph('☆', font, { bold: true, sizeHalfPt: 28, align: AlignmentType.CENTER, spaceAfter: 0, color: 'EAB308' })],
                  })
                ),
              ],
            });
          }),
        ],
      })
    );
  } else {
    children.push(...htmlToDocxElements(mat.lkpd.aktivitas2Html, font));
  }

  // KEGIATAN 3: REFLEKSI EMOTIKON
  const reflectWidths = [3008, 3009, 3009];
  children.push(
    new Paragraph({ spacing: { after: 100 }, children: [] }),
    sectionBar(k3Judul),
    makeParagraph(k3Instruksi, font, { sizeHalfPt: 20, keepNext: true, spaceAfter: 60 }),
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: reflectWidths,
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            ...[
              { png: senangPng, label: k3Opsi[0], emojiFallback: '😊' },
              { png: biasaPng, label: k3Opsi[1], emojiFallback: '😐' },
              { png: lelahPng, label: k3Opsi[2], emojiFallback: '😔' },
            ].map((item, rIdx) =>
              new TableCell({
                width: { size: reflectWidths[rIdx], type: WidthType.DXA },
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 80, bottom: 80, left: 60, right: 60 },
                children: [
                  ...(item.png
                    ? [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          spacing: { after: 40 },
                          children: [new ImageRun({ data: item.png, type: 'png', transformation: { width: 48, height: 48 } })],
                        }),
                      ]
                    : [makeParagraph(item.emojiFallback, font, { sizeHalfPt: 36, align: AlignmentType.CENTER, spaceAfter: 40 })]),
                  makeParagraph(item.label, font, { bold: true, sizeHalfPt: 20, align: AlignmentType.CENTER, spaceAfter: 0 }),
                ],
              })
            ),
          ],
        }),
      ],
    })
  );

  // NILAI & CATATAN GURU
  const scoreWidths = [3200, CONTENT_WIDTH_TWIPS - 3200];
  children.push(
    new Paragraph({ spacing: { after: 100 }, children: [] }),
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: scoreWidths,
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: scoreWidths[0], type: WidthType.DXA },
              verticalAlign: VerticalAlign.CENTER,
              shading: { type: ShadingType.CLEAR, fill: primaryFill },
              margins: { top: 60, bottom: 60, left: 80, right: 80 },
              children: [makeParagraph('NILAI', font, { bold: true, sizeHalfPt: 20, align: AlignmentType.CENTER, spaceAfter: 0, color: 'FFFFFF' })],
            }),
            new TableCell({
              width: { size: scoreWidths[1], type: WidthType.DXA },
              verticalAlign: VerticalAlign.CENTER,
              shading: { type: ShadingType.CLEAR, fill: primaryFill },
              margins: { top: 60, bottom: 60, left: 80, right: 80 },
              children: [makeParagraph('CATATAN & APRESIASI GURU', font, { bold: true, sizeHalfPt: 20, align: AlignmentType.CENTER, spaceAfter: 0, color: 'FFFFFF' })],
            }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: scoreWidths[0], type: WidthType.DXA },
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 80, bottom: 80, left: 80, right: 80 },
              children: medalPng
                ? [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new ImageRun({ data: medalPng, type: 'png', transformation: { width: 120, height: 86 } })],
                    }),
                  ]
                : [makeParagraph(' ', font, { spaceAfter: 480 })],
            }),
            new TableCell({
              width: { size: scoreWidths[1], type: WidthType.DXA },
              margins: { top: 90, bottom: 90, left: 100, right: 100 },
              children: htmlToDocxElements(mat.lkpd.catatanGuruHtml, font),
            }),
          ],
        }),
      ],
    }),
    new Paragraph({ spacing: { after: 80 }, children: [] }),
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: [CONTENT_WIDTH_TWIPS],
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
              verticalAlign: VerticalAlign.CENTER,
              shading: { type: ShadingType.CLEAR, fill: primaryFill },
              margins: { top: 70, bottom: 70, left: 100, right: 100 },
              children: [
                makeParagraph(`${sloganBawah}  ★`, font, {
                  bold: true,
                  sizeHalfPt: 20,
                  align: AlignmentType.CENTER,
                  spaceAfter: 0,
                  color: 'FFFFFF',
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    ...buildAttachmentParagraphs(mat, font)
  );

  const blob = await Packer.toBlob(buildDocxDocument(children));
  triggerBlobDownload(blob, `07_LKPD_Siswa_${safeFileToken(mat.subjectName)}_${safeFileToken(mat.kelas)}.docx`);
}

export async function exportLkpdPdf(mat: MaterialDoc, profile: TeacherProfile | undefined): Promise<void> {
  const body = buildLkpdBodyHtml(mat);
  const templateStyle = mat.lkpd.tampilkanKop ? mat.templateStyle : 'formal_sederhana';
  await renderHtmlToPdfDownload(
    buildHtmlShell(body, profile, templateStyle, mat.fontFamily, {
      hideSignature: true,
      compactPadding: true,
    }),
    `07_LKPD_Siswa_${safeFileToken(mat.subjectName)}_${safeFileToken(mat.kelas)}.pdf`
  );
}

// ==========================================
// 7A. INSTRUMEN PENILAIAN EXPORT
// ==========================================
export async function buildAssessmentDocxBlob(doc: AssessmentDoc, profile: TeacherProfile | undefined): Promise<Blob> {
  const font = getFontName(doc.fontFamily);
  const children: Array<Paragraph | Table> = [
    ...buildDocxKop(profile, doc.templateStyle, font),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { after: 120 },
      children: [createTextRun('BANK INSTRUMEN PENILAIAN & ASESMEN KBC', font, { bold: true, sizeHalfPt: 26, color: '064E3B' })],
    }),
    makeDocxMetaGrid(
      [
        ['Madrasah', profile?.madrasah || '-'],
        ['Tahun Ajaran', profile?.academicYear || '2025/2026'],
        ['Mata Pelajaran', doc.subjectName],
        ['Fase / Kelas', `${doc.fase} / ${doc.kelas}`],
        ['Judul Asesmen', doc.title],
        ['Penyusun', profile?.name || '-'],
      ],
      font
    ),

    sectionHeading('A. Kisi-Kisi Soal', font),
    makeDocxTable(
      ['No', 'Tujuan Pembelajaran', 'Indikator Soal', 'Bentuk', 'Level', 'No. Soal'],
      doc.kisiKisi.map((k, idx) => [String(idx + 1), k.tp, k.indikator, k.bentuk, k.level, k.noSoal]),
      [500, 2200, 2926, 1000, 1400, 1000],
      font,
      { centerCols: [0, 3, 5] }
    ),

    sectionHeading('B. Soal Pilihan Ganda', font),
    ...doc.soalPg.flatMap((q, idx) => [
      makeParagraph(`${idx + 1}. ${q.soal}`, font, { bold: true, keepNext: true, spaceAfter: 40 }),
      makeParagraph(`A. ${q.opsiA}   |   B. ${q.opsiB}`, font, { keepNext: true, spaceAfter: 30 }),
      makeParagraph(`C. ${q.opsiC}   |   D. ${q.opsiD}`, font, { keepNext: true, spaceAfter: 30 }),
      makeParagraph(`Kunci: ${q.kunci} — ${q.pembahasan}`, font, { italics: true, sizeHalfPt: 20, spaceAfter: 100, color: '065F46' }),
    ]),

    sectionHeading('C. Soal Isian Singkat', font),
    ...doc.soalIsian.map((q, idx) =>
      makeParagraph(`${idx + 1}. ${q.soal} (Kunci: ${q.kunci})`, font, { spaceAfter: 80 })
    ),

    sectionHeading('D. Soal Uraian & Pedoman Penskoran', font),
    ...doc.soalUraian.flatMap((q, idx) => [
      makeParagraph(`${idx + 1}. ${q.soal} (Skor Maks: ${q.skorMaks})`, font, { bold: true, keepNext: true, spaceAfter: 40 }),
      makeParagraph(`Pedoman: ${q.pedomanSkor}`, font, { italics: true, sizeHalfPt: 20, spaceAfter: 90 }),
    ]),

    sectionHeading('E. Lembar Observasi Sikap / Akhlak (Panca Cinta & DPL)', font),
    makeDocxTable(
      ['No', 'Aspek Panca Cinta / DPL', 'Indikator Perilaku yang Diamati', 'Skala'],
      doc.observasiSikap.map((o, idx) => [String(idx + 1), o.aspekKbcDpl, o.indikator, o.skala]),
      [600, 2400, 4226, 1800],
      font,
      { centerCols: [0, 3] }
    ),

    sectionHeading('F. Rubrik, Penilaian Diri, Teman Sejawat & Proyek', font),
    ...htmlToDocxElements(doc.rubrikHtml, font),
    makeParagraph('Penilaian Diri Siswa', font, { bold: true, keepNext: true, spaceAfter: 40 }),
    ...htmlToDocxElements(doc.penilaianDiriHtml, font),
    makeParagraph('Penilaian Teman Sejawat', font, { bold: true, keepNext: true, spaceAfter: 40 }),
    ...htmlToDocxElements(doc.penilaianSejawatHtml, font),
    makeParagraph('Penilaian Proyek / Unjuk Kerja', font, { bold: true, keepNext: true, spaceAfter: 40 }),
    ...htmlToDocxElements(doc.penilaianProyekHtml, font),

    buildDocxSignature(profile, font),
  ];

  return Packer.toBlob(buildDocxDocument(children));
}

export async function exportAssessmentDocx(doc: AssessmentDoc, profile: TeacherProfile | undefined): Promise<void> {
  const blob = await buildAssessmentDocxBlob(doc, profile);
  triggerBlobDownload(blob, `08_Instrumen_Penilaian_${safeFileToken(doc.subjectName)}_${safeFileToken(doc.kelas)}.docx`);
}

export function buildAssessmentPdfHtml(doc: AssessmentDoc, profile: TeacherProfile | undefined): string {
  const s = (h: string) => DOMPurify.sanitize(h || '<p>-</p>');
  const body = `
    <h1>BANK INSTRUMEN PENILAIAN & ASESMEN KBC</h1>
    ${makePdfMetaGrid([
      ['Madrasah', profile?.madrasah || '-'],
      ['Tahun Ajaran', profile?.academicYear || '2025/2026'],
      ['Mata Pelajaran', doc.subjectName],
      ['Fase / Kelas', `${doc.fase} / ${doc.kelas}`],
      ['Judul Asesmen', doc.title],
      ['Penyusun', profile?.name || '-'],
    ])}
    <h2>A. Kisi-Kisi Soal</h2>
    <table class="doc-table">
      <thead><tr><th style="width:5%;text-align:center;">No</th><th>Tujuan Pembelajaran</th><th>Indikator</th><th style="width:12%;text-align:center;">Bentuk</th><th style="width:14%;">Level</th><th style="width:10%;text-align:center;">No. Soal</th></tr></thead>
      <tbody>
        ${doc.kisiKisi.map((k, i) => `<tr><td style="text-align:center;">${i + 1}</td><td>${formatTextMaybeArabic(k.tp)}</td><td>${formatTextMaybeArabic(k.indikator)}</td><td style="text-align:center;">${escapeHtml(k.bentuk)}</td><td>${escapeHtml(k.level)}</td><td style="text-align:center;">${escapeHtml(k.noSoal)}</td></tr>`).join('')}
      </tbody>
    </table>
    <h2>B. Soal Pilihan Ganda</h2>
    ${doc.soalPg
      .map(
        (q, i) => `
      <div class="keep-block" style="margin-bottom:10px;">
        <div><strong>${i + 1}.</strong> ${formatTextMaybeArabic(q.soal)}</div>
        <div style="margin-left:16px;">A. ${formatTextMaybeArabic(q.opsiA)}<br/>B. ${formatTextMaybeArabic(q.opsiB)}<br/>C. ${formatTextMaybeArabic(q.opsiC)}<br/>D. ${formatTextMaybeArabic(q.opsiD)}</div>
        <div style="margin-left:16px;font-size:10pt;color:#065f46;"><em>Kunci: ${q.kunci} — ${escapeHtml(q.pembahasan)}</em></div>
      </div>`
      )
      .join('')}
    <h2>C. Soal Isian Singkat</h2>
    ${doc.soalIsian.map((q, i) => `<p><strong>${i + 1}.</strong> ${formatTextMaybeArabic(q.soal)} <em>(Kunci: ${escapeHtml(q.kunci)})</em></p>`).join('')}
    <h2>D. Soal Uraian & Pedoman Penskoran</h2>
    ${doc.soalUraian.map((q, i) => `<div class="keep-block" style="margin-bottom:8px;"><strong>${i + 1}.</strong> ${formatTextMaybeArabic(q.soal)} (Maks: ${q.skorMaks})<br/><em>Pedoman: ${escapeHtml(q.pedomanSkor)}</em></div>`).join('')}
    <h2>E. Lembar Observasi Sikap / Akhlak (Panca Cinta & DPL)</h2>
    <table class="doc-table">
      <thead><tr><th style="width:6%;text-align:center;">No</th><th style="width:26%;">Aspek Panca Cinta / DPL</th><th>Indikator Perilaku</th><th style="width:18%;text-align:center;">Skala</th></tr></thead>
      <tbody>
        ${doc.observasiSikap.map((o, i) => `<tr><td style="text-align:center;">${i + 1}</td><td>${escapeHtml(o.aspekKbcDpl)}</td><td>${escapeHtml(o.indikator)}</td><td style="text-align:center;">${escapeHtml(o.skala)}</td></tr>`).join('')}
      </tbody>
    </table>
    <h2>F. Rubrik, Penilaian Diri, Sejawat & Proyek</h2>
    ${s(doc.rubrikHtml)}
    <h3>Penilaian Diri Siswa</h3>${s(doc.penilaianDiriHtml)}
    <h3>Penilaian Teman Sejawat</h3>${s(doc.penilaianSejawatHtml)}
    <h3>Penilaian Proyek / Praktik</h3>${s(doc.penilaianProyekHtml)}`;

  return buildHtmlShell(body, profile, doc.templateStyle, doc.fontFamily);
}

export async function exportAssessmentPdf(doc: AssessmentDoc, profile: TeacherProfile | undefined): Promise<void> {
  await renderHtmlToPdfDownload(
    buildAssessmentPdfHtml(doc, profile),
    `08_Instrumen_Penilaian_${safeFileToken(doc.subjectName)}_${safeFileToken(doc.kelas)}.pdf`
  );
}

// ==========================================
// 7B. CATATAN KELAS EXPORTS (Nilai, Presensi, Jurnal)
// ==========================================
export async function exportClassReportDocx(
  cn: ClassNotesDoc,
  reportType: 'nilai' | 'presensi' | 'jurnal',
  profile: TeacherProfile | undefined,
  style: DocTemplateStyle = 'kop_madrasah',
  fontChoice: DocFontFamily = 'times'
): Promise<void> {
  const font = getFontName(fontChoice);
  const titleMap = {
    nilai: 'REKAP NILAI & KETUNTASAN PESERTA DIDIK (KKTP)',
    presensi: 'REKAP KEHADIRAN PESERTA DIDIK',
    jurnal: 'JURNAL HARIAN MENGAJAR & KETERCAPAIAN KBC',
  };

  let table: Table;
  if (reportType === 'nilai') {
    table = makeDocxTable(
      ['No', 'NISN', 'Nama Siswa', 'Formatif', 'Sumatif', 'Sikap KBC', 'Rata-Rata', `Ketuntasan (>=${cn.kktp})`],
      cn.students.map((st, idx) => {
        const g = cn.grades[st.id] || { formatif: 0, sumatif: 0, sikap: 0, catatan: '' };
        const avg = Math.round(((g.formatif + g.sumatif + g.sikap) / 3) * 10) / 10;
        return [
          String(idx + 1),
          st.nisn || '-',
          st.name,
          String(g.formatif),
          String(g.sumatif),
          String(g.sikap),
          String(avg),
          avg >= cn.kktp ? 'Tuntas' : 'Pendampingan',
        ];
      }),
      [500, 1200, 2326, 900, 900, 950, 950, 1300],
      font,
      { centerCols: [0, 3, 4, 5, 6, 7] }
    );
  } else if (reportType === 'presensi') {
    table = makeDocxTable(
      ['No', 'NISN', 'Nama Siswa', 'Hadir', 'Sakit', 'Izin', 'Alpa', '% Hadir'],
      cn.students.map((st, idx) => {
        let h = 0, s = 0, i = 0, a = 0;
        cn.attendanceSessions.forEach((sess) => {
          const val = sess.records[st.id] || 'H';
          if (val === 'H') h++;
          else if (val === 'S') s++;
          else if (val === 'I') i++;
          else a++;
        });
        const total = Math.max(1, cn.attendanceSessions.length);
        const pct = Math.round((h / total) * 100);
        return [String(idx + 1), st.nisn || '-', st.name, String(h), String(s), String(i), String(a), `${pct}%`];
      }),
      [500, 1300, 2826, 800, 800, 800, 800, 1200],
      font,
      { centerCols: [0, 3, 4, 5, 6, 7] }
    );
  } else {
    table = makeDocxTable(
      ['Tanggal', 'Pertemuan', 'Materi / TP', 'Integrasi KBC', 'Catatan & Tindak Lanjut'],
      cn.journals.map((j) => [j.date, `Ke-${j.pertemuanKe}`, j.materiTp, j.integrasiKbc, j.catatanKetercapaian]),
      [1300, 1000, 2300, 2100, 2326],
      font,
      { centerCols: [1] }
    );
  }

  const children: Array<Paragraph | Table> = [
    ...buildDocxKop(profile, style, font),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { after: 100 },
      children: [createTextRun(titleMap[reportType], font, { bold: true, sizeHalfPt: 25, color: '064E3B' })],
    }),
    makeDocxMetaGrid(
      [
        ['Madrasah', profile?.madrasah || '-'],
        ['Tahun Ajaran', cn.academicYear],
        ['Mata Pelajaran', cn.subjectName],
        ['Kelas', cn.className],
      ],
      font
    ),
    new Paragraph({ spacing: { after: 100 }, children: [] }),
    table,
    buildDocxSignature(profile, font),
  ];

  const blob = await Packer.toBlob(buildDocxDocument(children));
  triggerBlobDownload(blob, `${reportType}_${safeFileToken(cn.className)}_${safeFileToken(cn.subjectName)}.docx`);
}

export async function exportClassReportPdf(
  cn: ClassNotesDoc,
  reportType: 'nilai' | 'presensi' | 'jurnal',
  profile: TeacherProfile | undefined,
  style: DocTemplateStyle = 'kop_madrasah',
  fontChoice: DocFontFamily = 'times'
): Promise<void> {
  const titleMap = {
    nilai: 'REKAP NILAI & KETUNTASAN PESERTA DIDIK',
    presensi: 'REKAP KEHADIRAN PESERTA DIDIK',
    jurnal: 'JURNAL HARIAN MENGAJAR & KETERCAPAIAN KBC',
  };

  let tableHtml = '';
  if (reportType === 'nilai') {
    tableHtml = `<table class="doc-table">
      <thead><tr><th style="width:5%;text-align:center;">No</th><th>NISN</th><th>Nama Siswa</th><th style="text-align:center;">Formatif</th><th style="text-align:center;">Sumatif</th><th style="text-align:center;">Sikap KBC</th><th style="text-align:center;">Rata-Rata</th><th style="text-align:center;">Status (KKTP ${cn.kktp})</th></tr></thead>
      <tbody>
        ${cn.students
          .map((st, idx) => {
            const g = cn.grades[st.id] || { formatif: 0, sumatif: 0, sikap: 0, catatan: '' };
            const avg = Math.round(((g.formatif + g.sumatif + g.sikap) / 3) * 10) / 10;
            return `<tr><td style="text-align:center;">${idx + 1}</td><td>${escapeHtml(st.nisn || '-')}</td><td>${escapeHtml(st.name)}</td><td style="text-align:center;">${g.formatif}</td><td style="text-align:center;">${g.sumatif}</td><td style="text-align:center;">${g.sikap}</td><td style="text-align:center;"><strong>${avg}</strong></td><td style="text-align:center;">${avg >= cn.kktp ? 'Tuntas' : 'Pendampingan'}</td></tr>`;
          })
          .join('')}
      </tbody>
    </table>`;
  } else if (reportType === 'presensi') {
    tableHtml = `<table class="doc-table">
      <thead><tr><th style="width:5%;text-align:center;">No</th><th>NISN</th><th>Nama Siswa</th><th style="text-align:center;">Hadir</th><th style="text-align:center;">Sakit</th><th style="text-align:center;">Izin</th><th style="text-align:center;">Alpa</th><th style="text-align:center;">% Hadir</th></tr></thead>
      <tbody>
        ${cn.students
          .map((st, idx) => {
            let h = 0, s = 0, i = 0, a = 0;
            cn.attendanceSessions.forEach((sess) => {
              const val = sess.records[st.id] || 'H';
              if (val === 'H') h++;
              else if (val === 'S') s++;
              else if (val === 'I') i++;
              else a++;
            });
            const pct = Math.round((h / Math.max(1, cn.attendanceSessions.length)) * 100);
            return `<tr><td style="text-align:center;">${idx + 1}</td><td>${escapeHtml(st.nisn || '-')}</td><td>${escapeHtml(st.name)}</td><td style="text-align:center;">${h}</td><td style="text-align:center;">${s}</td><td style="text-align:center;">${i}</td><td style="text-align:center;">${a}</td><td style="text-align:center;"><strong>${pct}%</strong></td></tr>`;
          })
          .join('')}
      </tbody>
    </table>`;
  } else {
    tableHtml = `<table class="doc-table">
      <thead><tr><th>Tanggal</th><th style="text-align:center;">Pertemuan</th><th>Materi / TP</th><th>Integrasi KBC</th><th>Catatan Ketercapaian</th></tr></thead>
      <tbody>
        ${cn.journals
          .map((j) => `<tr><td>${escapeHtml(j.date)}</td><td style="text-align:center;">Ke-${j.pertemuanKe}</td><td>${escapeHtml(j.materiTp)}</td><td>${escapeHtml(j.integrasiKbc)}</td><td>${escapeHtml(j.catatanKetercapaian)}</td></tr>`)
          .join('')}
      </tbody>
    </table>`;
  }

  const body = `
    <h1>${titleMap[reportType]}</h1>
    ${makePdfMetaGrid([
      ['Madrasah', profile?.madrasah || '-'],
      ['Tahun Ajaran', cn.academicYear],
      ['Mata Pelajaran', cn.subjectName],
      ['Kelas', cn.className],
    ])}
    ${tableHtml}`;

  await renderHtmlToPdfDownload(
    buildHtmlShell(body, profile, style, fontChoice),
    `${reportType}_${safeFileToken(cn.className)}_${safeFileToken(cn.subjectName)}.pdf`
  );
}

// ==========================================
// 8. BULK EXPORT ZIP PER SUBJECT (TERSTRUKTUR 01-06 / LENGKAP)
// ==========================================
export async function exportSubjectBundleZip(params: {
  subjectName: string;
  format: 'docx' | 'pdf';
  scope?: 'inti_6' | 'lengkap';
  profile: TeacherProfile | undefined;
  calendar: CalendarDoc | undefined;
  protaList: ProtaDoc[];
  promesList: PromesDoc[];
  atpList: AtpDoc[];
  moduleList: TeachingModule[];
  materialList: MaterialDoc[];
  assessmentList: AssessmentDoc[];
}): Promise<number> {
  const zip = new JSZip();
  const safeSubj = safeFileToken(params.subjectName);
  const scope = params.scope ?? 'inti_6';
  const captured: Array<{ name: string; blob: Blob }> = [];

  const origClick = HTMLAnchorElement.prototype.click;
  const origCreateObj = URL.createObjectURL;
  const blobMap = new Map<string, Blob>();

  URL.createObjectURL = (obj: Blob | MediaSource) => {
    const u = origCreateObj(obj);
    if (obj instanceof Blob) blobMap.set(u, obj);
    return u;
  };
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    const b = blobMap.get(this.href);
    if (b && this.download) {
      captured.push({ name: this.download, blob: b });
      return;
    }
    return origClick.call(this);
  };

  try {
    // 1. Kalender Pendidikan & Minggu Efektif
    if (params.calendar) {
      if (params.format === 'docx') await exportCalendarDocx(params.calendar, params.profile);
      else await exportCalendarPdf(params.calendar, params.profile);
    }
    // 2. Program Tahunan (Prota)
    for (const p of params.protaList) {
      if (params.format === 'docx') await exportProtaDocx(p, params.profile);
      else await exportProtaPdf(p, params.profile);
    }
    // 3. Program Semester (Promes)
    for (const pm of params.promesList) {
      if (params.format === 'docx') await exportPromesDocx(pm, params.calendar, params.profile);
      else await exportPromesPdf(pm, params.calendar, params.profile);
    }
    // 4. ATP / Silabus
    for (const atp of params.atpList) {
      if (params.format === 'docx') await exportAtpDocx(atp, params.profile);
      else await exportAtpPdf(atp, params.profile);
    }
    // 5. Modul Ajar KBC Deep Learning
    for (const mod of params.moduleList) {
      if (params.format === 'docx') await exportModuleDocx(mod, params.profile);
      else await exportModulePdf(mod, params.profile);
    }
    // 6. Bahan Ajar & Media Pembelajaran
    for (const mat of params.materialList) {
      if (params.format === 'docx') await exportMaterialDocx(mat, params.profile);
      else await exportMaterialPdf(mat, params.profile);
    }
    // Opsional Paket Lengkap (+ LKPD Poster & Penilaian)
    if (scope === 'lengkap') {
      for (const mat of params.materialList) {
        if (params.format === 'docx') await exportLkpdDocx(mat, params.profile);
        else await exportLkpdPdf(mat, params.profile);
      }
      for (const ass of params.assessmentList) {
        if (params.format === 'docx') await exportAssessmentDocx(ass, params.profile);
        else await exportAssessmentPdf(ass, params.profile);
      }
    }
  } finally {
    HTMLAnchorElement.prototype.click = origClick;
    URL.createObjectURL = origCreateObj;
  }

  // Ensure unique filenames inside ZIP if multiple docs share the same class/subject
  const usedNames = new Set<string>();
  captured.forEach((item) => {
    let fname = item.name;
    let suffix = 2;
    while (usedNames.has(fname)) {
      const dot = item.name.lastIndexOf('.');
      fname = dot > 0 ? `${item.name.slice(0, dot)}_${suffix}${item.name.slice(dot)}` : `${item.name}_${suffix}`;
      suffix++;
    }
    usedNames.add(fname);
    zip.file(fname, item.blob);
  });

  if (captured.length === 0) {
    throw new Error(`Belum ada dokumen tersimpan untuk mata pelajaran ${params.subjectName}.`);
  }

  const indexLines = [
    '====================================================================',
    `DAFTAR ISI PERANGKAT PEMBELAJARAN — ${params.profile?.madrasah || 'SIPAR MI AL FIRDAUS'}`,
    '====================================================================',
    `Mata Pelajaran : ${params.subjectName}`,
    `Tahun Ajaran   : ${params.profile?.academicYear || '2025/2026'}`,
    `Penyusun       : ${params.profile?.name || '-'}`,
    `Format Berkas  : ${params.format.toUpperCase()}`,
    '',
    'Urutan Berkas Siap Cetak:',
    ...Array.from(usedNames).map((name, i) => `  ${String(i + 1).padStart(2, '0')}. ${name}`),
    '',
    'Disusun sesuai Kurikulum Berbasis Cinta (Kepdirjen Pendis No. 6077/2025).',
  ].join('\n');
  zip.file('00_DAFTAR_ISI.txt', indexLines);

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const taToken = safeFileToken(params.profile?.academicYear || '2025-2026');
  triggerBlobDownload(zipBlob, `Paket_Perangkat_${safeSubj}_${taToken}_${params.format.toUpperCase()}.zip`);
  return captured.length;
}
