import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  UnderlineType,
  VerticalAlign,
  WidthType,
} from 'docx';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import DOMPurify from 'dompurify';
import type {
  AtpDoc,
  CalendarDoc,
  DocFontFamily,
  DocTemplateStyle,
  PromesDoc,
  ProtaDoc,
  TeacherProfile,
  TeachingModule,
} from '../types/sipar';
import { getPromesWeekGrid } from './calendarMath';

// ==========================================
// CONSTANTS & HELPERS
// ==========================================
const A4_WIDTH_TWIPS = 11906;
const A4_HEIGHT_TWIPS = 16838;
const MARGIN_254CM_TWIPS = 1440; // 2.54 cm = 1 inch = 1440 twips
export const CONTENT_WIDTH_TWIPS = A4_WIDTH_TWIPS - MARGIN_254CM_TWIPS * 2; // 9026 twips

const ARABIC_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

export function hasArabic(text: string): boolean {
  return ARABIC_REGEX.test(text);
}

export function getFontName(font: DocFontFamily): string {
  return font === 'arial' ? 'Arial' : 'Times New Roman';
}

export function todayIndo(): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

export function safeFileToken(str: string): string {
  return String(str || '')
    .trim()
    .replace(/\//g, '-')
    .replace(/&/g, 'dan')
    .replace(/[^a-zA-Z0-9\u00C0-\u024F_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '');
}

const MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatIndoDateShort(isoDate: string): string {
  const m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate || '-';
  const monthIdx = Math.max(0, Math.min(11, Number(m[2]) - 1));
  return `${Number(m[3])} ${MONTH_SHORT_ID[monthIdx]} ${m[1]}`;
}

export function formatEventTypeLabel(type: string): string {
  const map: Record<string, string> = {
    libur_nasional: 'Libur Nasional',
    libur_semester: 'Libur Semester',
    cuti_bersama: 'Cuti Bersama',
    libur_madrasah: 'Libur Madrasah',
    kegiatan_madrasah: 'Kegiatan Madrasah',
  };
  return map[type] || type.replace(/_/g, ' ');
}

export function isNonEmptyRealHtml(html: string | undefined): boolean {
  if (!html) return false;
  const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!plain || plain === '-') return false;
  const boilerplate = [
    'Tuliskan ringkasan konsep utama',
    'Berikan kisah nyata atau studi kasus',
    'Sertakan contoh konkret penerapan materi',
    'Ringkasan materi ajar guru dan peserta didik sesuai buku teks Kemenag RI.',
    'Latihan 3–5 butir soal HOTS terintegrasi konteks kehidupan madrasah.',
  ];
  return !boilerplate.some((b) => plain.startsWith(b));
}

export function makeDocxMetaGrid(pairs: Array<[string, string]>, font: string): Table {
  const rows: TableRow[] = [];
  const labelW = 1900;
  const valLeftW = 2613;
  const valRightW = CONTENT_WIDTH_TWIPS - labelW * 2 - valLeftW;
  const colWidths = [labelW, valLeftW, labelW, valRightW];

  for (let i = 0; i < pairs.length; i += 2) {
    const left = pairs[i];
    const right = pairs[i + 1];
    rows.push(
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: colWidths[0], type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
            margins: { top: 70, bottom: 70, left: 90, right: 90 },
            children: [makeParagraph(left[0], font, { bold: true, sizeHalfPt: 20, spaceAfter: 0, color: '334155' })],
          }),
          new TableCell({
            width: { size: colWidths[1], type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 70, bottom: 70, left: 90, right: 90 },
            children: [makeParagraph(left[1] || '-', font, { sizeHalfPt: 20, spaceAfter: 0 })],
          }),
          new TableCell({
            width: { size: colWidths[2], type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
            margins: { top: 70, bottom: 70, left: 90, right: 90 },
            children: [makeParagraph(right ? right[0] : '', font, { bold: true, sizeHalfPt: 20, spaceAfter: 0, color: '334155' })],
          }),
          new TableCell({
            width: { size: colWidths[3], type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 70, bottom: 70, left: 90, right: 90 },
            children: [makeParagraph(right ? right[1] || '-' : '', font, { sizeHalfPt: 20, spaceAfter: 0 })],
          }),
        ],
      })
    );
  }
  return new Table({
    width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
    columnWidths: colWidths,
    layout: TableLayoutType.FIXED,
    borders: TABLE_BORDERS,
    rows,
  });
}

export function makePdfMetaGrid(pairs: Array<[string, string]>): string {
  const trs: string[] = [];
  for (let i = 0; i < pairs.length; i += 2) {
    const left = pairs[i];
    const right = pairs[i + 1];
    trs.push(`
      <tr>
        <th style="width:19%;background:#f8fafc;color:#334155;">${escapeHtml(left[0])}</th>
        <td style="width:31%;">${escapeHtml(left[1] || '-')}</td>
        <th style="width:19%;background:#f8fafc;color:#334155;">${right ? escapeHtml(right[0]) : ''}</th>
        <td style="width:31%;">${right ? escapeHtml(right[1] || '-') : ''}</td>
      </tr>`);
  }
  return `<table class="doc-table meta-grid-table" style="font-size:10pt;margin-bottom:12px;table-layout:fixed;">${trs.join('')}</table>`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function dataUrlToUint8Array(dataUrl: string): { bytes: Uint8Array; type: 'png' | 'jpg' } | null {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!match) return null;
  const ext = match[1].toLowerCase();
  const bin = atob(match[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, type: ext === 'png' ? 'png' : 'jpg' };
}

export function createTextRun(
  text: string,
  font: string,
  opts: { bold?: boolean; italics?: boolean; underline?: boolean; sizeHalfPt?: number; color?: string } = {}
): TextRun {
  const arabic = hasArabic(text);
  return new TextRun({
    text,
    font: arabic ? 'Amiri' : font,
    bold: opts.bold,
    italics: opts.italics,
    underline: opts.underline ? { type: UnderlineType.SINGLE } : undefined,
    size: opts.sizeHalfPt ?? 24, // 24 half-pt = 12pt
    color: opts.color ?? '1E293B',
    rightToLeft: arabic,
  });
}

export function makeParagraph(
  text: string,
  font: string,
  opts: {
    bold?: boolean;
    italics?: boolean;
    underline?: boolean;
    sizeHalfPt?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceAfter?: number;
    color?: string;
    keepNext?: boolean;
    keepLines?: boolean;
  } = {}
): Paragraph {
  const arabic = hasArabic(text);
  return new Paragraph({
    alignment: arabic ? AlignmentType.RIGHT : opts.align ?? AlignmentType.LEFT,
    bidirectional: arabic,
    keepNext: opts.keepNext,
    keepLines: opts.keepLines,
    spacing: { after: opts.spaceAfter ?? 100, line: 276 },
    children: [createTextRun(text, font, opts)],
  });
}

// Converts simple rich HTML (<p>, <ul>, <ol>, <li>, <strong>, <em>, <table>, dir="rtl") into DOCX Paragraphs/Tables
export function htmlToDocxElements(html: string, font: string): Array<Paragraph | Table> {
  const clean = DOMPurify.sanitize(html || '<p>-</p>');
  const doc = new DOMParser().parseFromString(`<div>${clean}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return [makeParagraph('-', font)];

  const elements: Array<Paragraph | Table> = [];

  function extractRuns(node: Node, inherited: { bold?: boolean; italics?: boolean } = {}): TextRun[] {
    const runs: TextRun[] = [];
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const txt = child.textContent ?? '';
        if (txt) runs.push(createTextRun(txt, font, inherited));
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        const tag = el.tagName.toLowerCase();
        if (tag === 'br') {
          runs.push(new TextRun({ break: 1 }));
        } else {
          runs.push(
            ...extractRuns(el, {
              bold: inherited.bold || tag === 'strong' || tag === 'b' || tag === 'th',
              italics: inherited.italics || tag === 'em' || tag === 'i',
            })
          );
        }
      }
    });
    return runs;
  }

  function walk(container: Element): void {
    Array.from(container.children).forEach((el) => {
      const tag = el.tagName.toLowerCase();
      if (tag === 'ul' || tag === 'ol') {
        const items = Array.from(el.children).filter((c) => c.tagName.toLowerCase() === 'li');
        items.forEach((li, idx) => {
          const prefix = tag === 'ol' ? `${idx + 1}. ` : '• ';
          const txt = li.textContent ?? '';
          const rtl = el.getAttribute('dir') === 'rtl' || li.getAttribute('dir') === 'rtl' || hasArabic(txt);
          elements.push(
            new Paragraph({
              bidirectional: rtl,
              alignment: rtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
              indent: { left: 360 },
              spacing: { after: 60, line: 276 },
              children: [createTextRun(prefix, font), ...extractRuns(li)],
            })
          );
        });
      } else if (tag === 'table') {
        const trs = Array.from(el.querySelectorAll('tr'));
        if (trs.length > 0) {
          const colCount = Math.max(1, trs[0]?.children.length || 1);
          const colWidth = Math.floor(CONTENT_WIDTH_TWIPS / colCount);
          const colWidths = Array.from({ length: colCount }, (_, cIdx) =>
            cIdx === colCount - 1 ? CONTENT_WIDTH_TWIPS - colWidth * (colCount - 1) : colWidth
          );
          const rows = trs.map((tr, rIdx) => {
            const cells = Array.from(tr.children).filter((c) => c.tagName === 'TD' || c.tagName === 'TH');
            return new TableRow({
              tableHeader: rIdx === 0 && cells.some((c) => c.tagName === 'TH'),
              cantSplit: true,
              children: cells.map((cell, cIdx) => {
                const isHeader = cell.tagName === 'TH' || rIdx === 0;
                const txt = cell.textContent ?? '';
                const rtl = hasArabic(txt);
                return new TableCell({
                  width: { size: colWidths[cIdx] ?? colWidth, type: WidthType.DXA },
                  verticalAlign: VerticalAlign.CENTER,
                  shading: isHeader ? { type: ShadingType.CLEAR, fill: 'ECFDF5' } : undefined,
                  margins: { top: 80, bottom: 80, left: 100, right: 100 },
                  children: [
                    new Paragraph({
                      bidirectional: rtl,
                      alignment: rtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                      spacing: { after: 0, line: 260 },
                      children: extractRuns(cell, { bold: isHeader }),
                    }),
                  ],
                });
              }),
            });
          });
          elements.push(
            new Table({
              width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
              columnWidths: colWidths,
              layout: TableLayoutType.FIXED,
              borders: TABLE_BORDERS,
              rows,
            })
          );
        }
      } else if (tag === 'div' && el.children.length > 0) {
        walk(el);
      } else {
        const txt = el.textContent ?? '';
        if (!txt.trim()) return;
        const rtl = el.getAttribute('dir') === 'rtl' || hasArabic(txt);
        const runs = extractRuns(el);
        if (runs.length > 0) {
          elements.push(
            new Paragraph({
              bidirectional: rtl,
              alignment: rtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
              spacing: { after: 80, line: 276 },
              children: runs,
            })
          );
        }
      }
    });
  }

  walk(root);
  if (elements.length === 0) {
    const plain = root.textContent?.trim() || '-';
    elements.push(makeParagraph(plain, font));
  }
  return elements;
}

export const TABLE_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 6, color: '475569' },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: '475569' },
  left: { style: BorderStyle.SINGLE, size: 6, color: '475569' },
  right: { style: BorderStyle.SINGLE, size: 6, color: '475569' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
};

export function buildDocxKop(profile: TeacherProfile | undefined, style: DocTemplateStyle, font: string): Array<Paragraph | Table> {
  if (style === 'formal_sederhana' || !profile) return [];

  const imgData = dataUrlToUint8Array(profile.logoDataUrl);
  const logoCellChildren: Paragraph[] = imgData
    ? [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              data: imgData.bytes,
              type: imgData.type,
              transformation: { width: 64, height: 64 },
            }),
          ],
        }),
      ]
    : [makeParagraph('', font)];

  const kopWidths = [1400, CONTENT_WIDTH_TWIPS - 1400];
  const headerTable = new Table({
    width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
    columnWidths: kopWidths,
    layout: TableLayoutType.FIXED,
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.DOUBLE, size: 12, color: '065F46' },
    },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: kopWidths[0], type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            margins: { bottom: 100 },
            children: logoCellChildren,
          }),
          new TableCell({
            width: { size: kopWidths[1], type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            margins: { bottom: 100 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 30 },
                children: [createTextRun('KEMENTERIAN AGAMA REPUBLIK INDONESIA', font, { bold: true, sizeHalfPt: 22, color: '065F46' })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 30 },
                children: [createTextRun(profile.madrasah.toUpperCase(), font, { bold: true, sizeHalfPt: 28, color: '0F172A' })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 20 },
                children: [
                  createTextRun(
                    `${profile.address}${profile.city ? ` — ${profile.city}` : ''}`,
                    font,
                    { sizeHalfPt: 20, color: '475569' }
                  ),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  return [headerTable, new Paragraph({ spacing: { after: 160 }, children: [] })];
}

export function buildDocxSignature(profile: TeacherProfile | undefined, font: string): Table {
  const half = Math.floor(CONTENT_WIDTH_TWIPS / 2);
  const sigWidths = [half, CONTENT_WIDTH_TWIPS - half];
  const city = profile?.city || 'Madrasah';
  return new Table({
    width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
    columnWidths: sigWidths,
    layout: TableLayoutType.FIXED,
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: sigWidths[0], type: WidthType.DXA },
            margins: { top: 240, right: 160 },
            children: [
              makeParagraph('Mengetahui,', font, { spaceAfter: 30, sizeHalfPt: 22 }),
              makeParagraph('Kepala Madrasah', font, { spaceAfter: 640, sizeHalfPt: 22 }),
              makeParagraph(profile?.headmasterName || '________________________', font, { bold: true, underline: true, spaceAfter: 20, sizeHalfPt: 22 }),
              makeParagraph(`NIP. ${profile?.headmasterNip || '-'}`, font, { spaceAfter: 20, sizeHalfPt: 21 }),
            ],
          }),
          new TableCell({
            width: { size: sigWidths[1], type: WidthType.DXA },
            margins: { top: 240, left: 240 },
            children: [
              makeParagraph(`${city}, ${todayIndo()}`, font, { spaceAfter: 30, sizeHalfPt: 22 }),
              makeParagraph('Guru Mata Pelajaran', font, { spaceAfter: 640, sizeHalfPt: 22 }),
              makeParagraph(profile?.name || '________________________', font, { bold: true, underline: true, spaceAfter: 20, sizeHalfPt: 22 }),
              makeParagraph(`NIP/NUPTK. ${profile?.nip || '-'}`, font, { spaceAfter: 20, sizeHalfPt: 21 }),
            ],
          }),
        ],
      }),
    ],
  });
}

export function buildDocxDocument(children: Array<Paragraph | Table>): Document {
  return new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: A4_WIDTH_TWIPS, height: A4_HEIGHT_TWIPS },
            margin: {
              top: MARGIN_254CM_TWIPS,
              right: MARGIN_254CM_TWIPS,
              bottom: MARGIN_254CM_TWIPS,
              left: MARGIN_254CM_TWIPS,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: 'SIPAR MI AL FIRDAUS  ·  Halaman ', font: 'Arial', size: 17, color: '64748B' }),
                  new TextRun({ children: [PageNumber.CURRENT], font: 'Arial', size: 17, color: '64748B' }),
                  new TextRun({ text: ' dari ', font: 'Arial', size: 17, color: '64748B' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], font: 'Arial', size: 17, color: '64748B' }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });
}

export interface DocxTableOptions {
  centerCols?: number[];
  rowStyles?: Record<number, { fill?: string; bold?: boolean; color?: string }>;
  zebra?: boolean;
}

export function makeDocxTable(
  headers: string[],
  rows: string[][],
  colWidths: number[],
  font: string,
  options?: DocxTableOptions
): Table {
  const centerSet = new Set(options?.centerCols ?? []);
  const useZebra = options?.zebra ?? true;

  return new Table({
    width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
    columnWidths: colWidths,
    layout: TableLayoutType.FIXED,
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: headers.map((h, idx) =>
          new TableCell({
            width: { size: colWidths[idx], type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            shading: { type: ShadingType.CLEAR, fill: 'D1FAE5' },
            margins: { top: 90, bottom: 90, left: 80, right: 80 },
            children: [
              makeParagraph(h, font, {
                bold: true,
                sizeHalfPt: 20,
                align: centerSet.has(idx) ? AlignmentType.CENTER : AlignmentType.LEFT,
                spaceAfter: 0,
                color: '064E3B',
              }),
            ],
          })
        ),
      }),
      ...rows.map((row, rowIdx) => {
        const customStyle = options?.rowStyles?.[rowIdx];
        const rowFill = customStyle?.fill ?? (useZebra && rowIdx % 2 === 1 ? 'F8FAFC' : undefined);
        const isBold = Boolean(customStyle?.bold);
        const textColor = customStyle?.color ?? '1E293B';

        return new TableRow({
          cantSplit: true,
          children: row.map((cellText, colIdx) => {
            const rtl = hasArabic(cellText);
            const lines = String(cellText || '-').split('\n');
            return new TableCell({
              width: { size: colWidths[colIdx], type: WidthType.DXA },
              verticalAlign: VerticalAlign.CENTER,
              shading: rowFill ? { type: ShadingType.CLEAR, fill: rowFill } : undefined,
              margins: { top: 80, bottom: 80, left: 80, right: 80 },
              children: lines.map((line, lIdx) =>
                new Paragraph({
                  bidirectional: hasArabic(line) || rtl,
                  alignment:
                    hasArabic(line) || rtl
                      ? AlignmentType.RIGHT
                      : centerSet.has(colIdx)
                      ? AlignmentType.CENTER
                      : AlignmentType.LEFT,
                  spacing: { after: lIdx < lines.length - 1 ? 30 : 0, line: 260 },
                  children: [createTextRun(line || '-', font, { sizeHalfPt: 20, bold: isBold, color: textColor })],
                })
              ),
            });
          }),
        });
      }),
    ],
  });
}

// ==========================================
// PDF RENDERER (Isolated A4 Iframe + jsPDF + html2canvas)
// Preserves Arabic RTL ligatures, Noto Naskh Arabic/Amiri, 2.54cm A4 margins, Kop, & crisp tables
// ==========================================
export function buildHtmlShell(
  bodyHtml: string,
  profile: TeacherProfile | undefined,
  templateStyle: DocTemplateStyle,
  font: DocFontFamily,
  options?: { hideSignature?: boolean; compactPadding?: boolean }
): string {
  const fontCss =
    font === 'arial'
      ? 'Arial, "Liberation Sans", sans-serif'
      : '"Times New Roman", "Liberation Serif", serif';

  const kopHtml =
    templateStyle === 'kop_madrasah' && profile
      ? `
      <div class="kop-header" style="display:flex;align-items:center;gap:14px;border-bottom:3px double #065f46;padding-bottom:10px;margin-bottom:16px;">
        ${
          profile.logoDataUrl
            ? `<img src="${DOMPurify.sanitize(profile.logoDataUrl)}" alt="Logo" style="width:66px;height:66px;object-fit:contain;flex-shrink:0;" />`
            : ''
        }
        <div style="flex:1;text-align:center;">
          <div style="font-size:10.5pt;font-weight:700;color:#065f46;letter-spacing:0.5px;">KEMENTERIAN AGAMA REPUBLIK INDONESIA</div>
          <div style="font-size:14pt;font-weight:700;color:#0f172a;margin-top:2px;">${escapeHtml(profile.madrasah.toUpperCase())}</div>
          <div style="font-size:9.5pt;color:#475569;margin-top:2px;">${escapeHtml(profile.address)}${profile.city ? ` — ${escapeHtml(profile.city)}` : ''}</div>
        </div>
      </div>`
      : '';

  const signHtml = options?.hideSignature
    ? ''
    : `
    <div class="sign-block" style="margin-top:24px;">
      <table style="width:100%;border:none;border-collapse:collapse;">
        <tr>
          <td style="width:50%;border:none;padding:4px 12px 4px 0;vertical-align:top;font-size:11pt;">
            <div>Mengetahui,</div>
            <div>Kepala Madrasah</div>
            <div style="height:56px;"></div>
            <div style="font-weight:700;text-decoration:underline;">${escapeHtml(profile?.headmasterName || '________________________')}</div>
            <div>NIP. ${escapeHtml(profile?.headmasterNip || '-')}</div>
          </td>
          <td style="width:50%;border:none;padding:4px 0 4px 28px;vertical-align:top;font-size:11pt;">
            <div>${escapeHtml(profile?.city || 'Madrasah')}, ${escapeHtml(todayIndo())}</div>
            <div>Guru Mata Pelajaran</div>
            <div style="height:56px;"></div>
            <div style="font-weight:700;text-decoration:underline;">${escapeHtml(profile?.name || '________________________')}</div>
            <div>NIP/NUPTK. ${escapeHtml(profile?.nip || '-')}</div>
          </td>
        </tr>
      </table>
    </div>`;

  const compact = Boolean(options?.compactPadding);
  const pagePad = compact ? '9mm 10mm' : '25.4mm';

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Fredoka:wght@600;700&family=Noto+Naskh+Arabic:wght@400;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
<style>
  @page { size: A4; margin: ${compact ? '1cm' : '2.54cm'}; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #0f172a;
    font-family: ${fontCss};
    font-size: 11.5pt;
    line-height: 1.45;
  }
  .a4-page {
    width: 794px;
    padding: ${pagePad};
    background: #ffffff;
  }
  .pdf-page {
    width: 794px;
    height: 1123px;
    padding: ${compact ? '34px 38px' : '96px 96px 76px 96px'};
    background: #ffffff;
    position: relative;
    overflow: hidden;
  }
  .pdf-page-footer {
    position: absolute;
    left: 96px;
    right: 96px;
    bottom: 36px;
    border-top: 1px solid #e2e8f0;
    padding-top: 6px;
    display: flex;
    justify-content: space-between;
    font-family: Arial, sans-serif;
    font-size: 8.5pt;
    color: #64748b;
  }
  h1 { font-size: 13.5pt; font-weight: 700; text-align: center; margin: 0 0 8px 0; color: #064e3b; letter-spacing: 0.2px; }
  h2 { font-size: 11.5pt; font-weight: 700; margin: 14px 0 6px 0; color: #065f46; border-left: 3.5px solid #059669; border-bottom: 1px solid #d1fae5; padding: 2px 0 3px 8px; }
  h3 { font-size: 11pt; font-weight: 700; margin: 10px 0 5px 0; color: #1e293b; }
  p { margin: 3px 0 5px 0; }
  ul, ol { margin: 3px 0 6px 20px; padding: 0; }
  li { margin-bottom: 2px; }
  table.doc-table { width: 100%; border-collapse: collapse; margin: 6px 0 12px 0; font-size: 10pt; line-height: 1.38; }
  table.doc-table th, table.doc-table td { border: 1px solid #64748b; padding: 5px 7px; vertical-align: middle; text-align: left; word-wrap: break-word; }
  table.doc-table th { background: #d1fae5; color: #064e3b; font-weight: 700; }
  table.doc-table.kv-table td, table.doc-table.kv-table th { vertical-align: top; }
  .keep-block { break-inside: avoid; page-break-inside: avoid; }
  [dir="rtl"], .font-arabic {
    font-family: "Amiri", "Noto Naskh Arabic", serif !important;
    direction: rtl;
    text-align: right;
    font-size: 13.5pt;
    line-height: 1.95;
  }
  .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 10.5pt; }
  .meta-table td { padding: 2px 4px; vertical-align: top; border: none; }
</style>
</head>
<body>
  <div class="a4-page" data-compact="${compact ? '1' : '0'}">
    ${kopHtml}
    ${bodyHtml}
    ${signHtml}
  </div>
</body>
</html>`;
}

export function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatTextMaybeArabic(str: string): string {
  const safe = escapeHtml(str);
  if (hasArabic(str)) {
    return `<div dir="rtl" class="font-arabic">${safe}</div>`;
  }
  return safe;
}

function paginateStagingToA4Pages(doc: globalThis.Document, sourceRoot: HTMLElement, compact: boolean): HTMLElement[] {
  const PAGE_H = 1123;
  const PAD_TOP = compact ? 34 : 96;
  const PAD_BOTTOM = compact ? 34 : 76;
  const CONTENT_MAX_H = PAGE_H - PAD_TOP - PAD_BOTTOM;

  const pages: HTMLElement[] = [];

  const createPage = (): HTMLElement => {
    const page = doc.createElement('div');
    page.className = 'pdf-page';
    pages.push(page);
    return page;
  };

  let curPage = createPage();
  let curH = 0;

  const isHeading = (el: HTMLElement) => /^H[1-4]$/.test(el.tagName);

  const measureInPage = (el: HTMLElement): number => {
    const prevVis = el.style.visibility;
    el.style.visibility = 'hidden';
    curPage.appendChild(el);
    const style = doc.defaultView?.getComputedStyle(el);
    const mt = parseFloat(style?.marginTop || '0') || 0;
    const mb = parseFloat(style?.marginBottom || '0') || 0;
    const h = el.getBoundingClientRect().height + mt + mb;
    curPage.removeChild(el);
    el.style.visibility = prevVis;
    return h;
  };

  const appendBlock = (el: HTMLElement, measuredH?: number) => {
    const h = measuredH ?? measureInPage(el);
    curPage.appendChild(el);
    curH += h;
  };

  const startNewPage = () => {
    if (curPage.children.length > 0) {
      curPage = createPage();
      curH = 0;
    }
  };

  const splitAndPlaceTable = (table: HTMLTableElement) => {
    const thead = table.querySelector('thead');
    const tbody = table.querySelector('tbody');
    const rows = tbody
      ? (Array.from(tbody.children) as HTMLTableRowElement[])
      : (Array.from(table.querySelectorAll('tr')) as HTMLTableRowElement[]);

    if (rows.length === 0) {
      const clone = table.cloneNode(true) as HTMLElement;
      const h = measureInPage(clone);
      if (curH > 0 && curH + h > CONTENT_MAX_H) startNewPage();
      appendBlock(clone, h);
      return;
    }

    let idx = 0;
    while (idx < rows.length) {
      const shell = table.cloneNode(false) as HTMLTableElement;
      if (thead) shell.appendChild(thead.cloneNode(true));
      const newBody = doc.createElement('tbody');
      shell.appendChild(newBody);

      curPage.appendChild(shell);
      const theadH = shell.getBoundingClientRect().height;

      // Append rows greedily while fitting within remaining height on curPage
      let added = 0;
      while (idx < rows.length) {
        const rowClone = rows[idx].cloneNode(true) as HTMLTableRowElement;
        newBody.appendChild(rowClone);
        const totalShellH = shell.getBoundingClientRect().height + 16;

        if (curH + totalShellH <= CONTENT_MAX_H) {
          idx++;
          added++;
        } else {
          // Row overflows current page
          if (added === 0 && curPage.children.length === 1) {
            // Single massive row or brand new page with big thead — keep at least 1 row to guarantee progress
            idx++;
            added++;
            break;
          }
          newBody.removeChild(rowClone);
          break;
        }
      }

      if (added === 0) {
        // Nothing fit on current page cleanly -> remove empty shell and jump to next page
        curPage.removeChild(shell);
        startNewPage();
      } else {
        curH += shell.getBoundingClientRect().height + 14;
        if (idx < rows.length) {
          startNewPage();
        }
      }
      void theadH;
    }
  };

  const children = Array.from(sourceRoot.children) as HTMLElement[];
  for (let i = 0; i < children.length; i++) {
    const orig = children[i];
    if (orig.tagName === 'STYLE') continue;

    if (orig.tagName === 'TABLE') {
      splitAndPlaceTable(orig as HTMLTableElement);
      continue;
    }

    const clone = orig.cloneNode(true) as HTMLElement;
    const h = measureInPage(clone);

    // Keep heading attached to at least ~80px of the following element
    if (isHeading(orig) && i + 1 < children.length) {
      const nextClone = children[i + 1].cloneNode(true) as HTMLElement;
      const nextH = children[i + 1].tagName === 'TABLE' ? 110 : Math.min(measureInPage(nextClone), 140);
      if (curH > 0 && curH + h + nextH > CONTENT_MAX_H) {
        startNewPage();
      }
      appendBlock(clone, h);
      continue;
    }

    if (curH > 0 && curH + h > CONTENT_MAX_H) {
      startNewPage();
    }
    appendBlock(clone, h);
  }

  // Stamp crisp page numbers on multi-page or standard official documents
  if (!compact) {
    const totalPages = pages.length;
    pages.forEach((p, idx) => {
      const footer = doc.createElement('div');
      footer.className = 'pdf-page-footer';
      footer.innerHTML = `<span>SIPAR MI AL FIRDAUS · Kurikulum Berbasis Cinta</span><span>Halaman ${idx + 1} dari ${totalPages}</span>`;
      p.appendChild(footer);
    });
  }

  return pages;
}

export async function renderHtmlToPdfBlob(fullHtml: string): Promise<Blob> {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '794px';
  iframe.style.height = '1123px';
  iframe.style.border = 'none';
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument;
    if (!doc) throw new Error('Gagal menyiapkan kanvas PDF.');
    doc.open();
    doc.write(fullHtml);
    doc.close();

    await new Promise((r) => setTimeout(r, 450));
    if (doc.fonts && doc.fonts.ready) {
      await doc.fonts.ready;
    }

    const container = doc.querySelector('.a4-page') as HTMLElement | null;
    if (!container) throw new Error('Kontainer A4 tidak ditemukan.');
    const compact = container.getAttribute('data-compact') === '1';

    // Keep single-page LKPD poster crisp if it fits naturally on 1 page
    if (compact && container.scrollHeight <= 1123) {
      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        windowWidth: 794,
      });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const imgHeight = Math.min(297, (canvas.height * 210) / canvas.width);
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 210, imgHeight);
      return pdf.output('blob');
    }

    const pages = paginateStagingToA4Pages(doc, container, compact);
    container.style.display = 'none';
    const pagesHost = doc.createElement('div');
    pages.forEach((p) => pagesHost.appendChild(p));
    doc.body.appendChild(pagesHost);

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    for (let i = 0; i < pages.length; i++) {
      if (i > 0) pdf.addPage();
      const canvas = await html2canvas(pages[i], {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        width: 794,
        height: 1123,
        windowWidth: 794,
      });
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 210, 297);
    }

    return pdf.output('blob');
  } finally {
    document.body.removeChild(iframe);
  }
}

export async function renderHtmlToPdfDownload(fullHtml: string, filename: string): Promise<void> {
  const blob = await renderHtmlToPdfBlob(fullHtml);
  triggerBlobDownload(blob, filename);
}

// ==========================================
// 1. KALENDER PENDIDIKAN & MINGGU EFEKTIF
// ==========================================
export async function exportCalendarDocx(
  cal: CalendarDoc,
  profile: TeacherProfile | undefined,
  style: DocTemplateStyle = 'kop_madrasah',
  fontChoice: DocFontFamily = 'times'
): Promise<void> {
  const font = getFontName(fontChoice);
  const sem1 = cal.monthRows.filter((r) => r.semester === 1);
  const sem2 = cal.monthRows.filter((r) => r.semester === 2);
  const sum = (arr: typeof cal.monthRows) => ({
    totalWeeks: arr.reduce((a, b) => a + b.totalWeeks, 0),
    ineff: arr.reduce((a, b) => a + b.ineffectiveWeeks, 0),
    eff: arr.reduce((a, b) => a + b.effectiveWeeks, 0),
    days: arr.reduce((a, b) => a + b.effectiveDays, 0),
  });
  const s1 = sum(sem1);
  const s2 = sum(sem2);

  const sortedEvents = [...cal.events].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const rowCount = cal.monthRows.length;

  const children: Array<Paragraph | Table> = [
    ...buildDocxKop(profile, style, font),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_1,
      keepNext: true,
      spacing: { after: 120 },
      children: [createTextRun('KALENDER PENDIDIKAN & RINCIAN MINGGU EFEKTIF', font, { bold: true, sizeHalfPt: 26, color: '064E3B' })],
    }),
    makeDocxMetaGrid(
      [
        ['Madrasah', profile?.madrasah || '-'],
        ['Tahun Ajaran', cal.academicYear],
        ['Jenjang / Pola', `${cal.jenjang} · ${cal.workdaysPerWeek} Hari Belajar/Pekan`],
        ['Total Minggu Efektif', `${s1.eff + s2.eff} Pekan (${s1.days + s2.days} Hari)`],
      ],
      font
    ),
    new Paragraph({ spacing: { after: 80 }, children: [] }),
    makeParagraph('A. Rincian Minggu Efektif per Bulan & Semester', font, { bold: true, keepNext: true, spaceAfter: 60, color: '065F46' }),
    makeDocxTable(
      ['Smt', 'Bulan', 'Jml Pekan', 'Tdk Efektif', 'Pekan Efektif', 'Hari Efektif', 'Keterangan'],
      [
        ...cal.monthRows.map((r) => [
          `Smt ${r.semester}`,
          r.monthLabel,
          String(r.totalWeeks),
          String(r.ineffectiveWeeks),
          String(r.effectiveWeeks),
          String(r.effectiveDays),
          r.notes || '-',
        ]),
        ['Smt 1', 'Jumlah Semester Ganjil', String(s1.totalWeeks), String(s1.ineff), String(s1.eff), String(s1.days), '-'],
        ['Smt 2', 'Jumlah Semester Genap', String(s2.totalWeeks), String(s2.ineff), String(s2.eff), String(s2.days), '-'],
        ['Total', 'Total Tahun Ajaran', String(s1.totalWeeks + s2.totalWeeks), String(s1.ineff + s2.ineff), String(s1.eff + s2.eff), String(s1.days + s2.days), '-'],
      ],
      [700, 1800, 950, 1000, 1100, 1000, 2476],
      font,
      {
        centerCols: [0, 2, 3, 4, 5],
        rowStyles: {
          [rowCount]: { fill: 'F1F5F9', bold: true },
          [rowCount + 1]: { fill: 'F1F5F9', bold: true },
          [rowCount + 2]: { fill: 'D1FAE5', bold: true, color: '064E3B' },
        },
      }
    ),
    new Paragraph({ spacing: { after: 120 }, children: [] }),
    makeParagraph('B. Daftar Hari Libur dan Agenda Kegiatan Madrasah', font, { bold: true, keepNext: true, spaceAfter: 60, color: '065F46' }),
    makeDocxTable(
      ['Tanggal', 'Agenda / Hari Libur', 'Kategori', 'Status'],
      sortedEvents.map((e) => [
        e.startDate === e.endDate
          ? formatIndoDateShort(e.startDate)
          : `${formatIndoDateShort(e.startDate)} – ${formatIndoDateShort(e.endDate)}`,
        e.title,
        formatEventTypeLabel(e.type),
        e.isEffective ? 'Kegiatan Efektif' : 'Libur / Non-KBM',
      ]),
      [2300, 3426, 1700, 1600],
      font
    ),
    buildDocxSignature(profile, font),
  ];

  const blob = await Packer.toBlob(buildDocxDocument(children));
  triggerBlobDownload(blob, `01_Kalender_Minggu_Efektif_${safeFileToken(cal.academicYear)}.docx`);
}

export async function exportCalendarPdf(
  cal: CalendarDoc,
  profile: TeacherProfile | undefined,
  style: DocTemplateStyle = 'kop_madrasah',
  fontChoice: DocFontFamily = 'times'
): Promise<void> {
  const sem1 = cal.monthRows.filter((r) => r.semester === 1);
  const sem2 = cal.monthRows.filter((r) => r.semester === 2);
  const sum = (arr: typeof cal.monthRows) => ({
    totalWeeks: arr.reduce((a, b) => a + b.totalWeeks, 0),
    ineff: arr.reduce((a, b) => a + b.ineffectiveWeeks, 0),
    eff: arr.reduce((a, b) => a + b.effectiveWeeks, 0),
    days: arr.reduce((a, b) => a + b.effectiveDays, 0),
  });
  const s1 = sum(sem1);
  const s2 = sum(sem2);

  const body = `
    <h1>KALENDER PENDIDIKAN & RINCIAN MINGGU EFEKTIF</h1>
    ${makePdfMetaGrid([
      ['Madrasah', profile?.madrasah || '-'],
      ['Tahun Ajaran', cal.academicYear],
      ['Jenjang / Pola', `${cal.jenjang} · ${cal.workdaysPerWeek} Hari Belajar/Pekan`],
      ['Total Pekan Efektif', `${s1.eff + s2.eff} Pekan (${s1.days + s2.days} Hari)`],
    ])}
    <h2>A. Rincian Minggu Efektif per Bulan & Semester</h2>
    <table class="doc-table">
      <thead>
        <tr><th style="width:7%;text-align:center;">Smt</th><th style="width:19%;">Bulan</th><th style="width:9%;text-align:center;">Jml Pekan</th><th style="width:10%;text-align:center;">Tdk Efektif</th><th style="width:11%;text-align:center;">Pekan Efektif</th><th style="width:10%;text-align:center;">Hari Efektif</th><th style="width:34%;">Keterangan</th></tr>
      </thead>
      <tbody>
        ${cal.monthRows
          .map(
            (r) =>
              `<tr><td>Smt ${r.semester}</td><td>${escapeHtml(r.monthLabel)}</td><td style="text-align:center;">${r.totalWeeks}</td><td style="text-align:center;">${r.ineffectiveWeeks}</td><td style="text-align:center;"><strong>${r.effectiveWeeks}</strong></td><td style="text-align:center;">${r.effectiveDays}</td><td>${escapeHtml(r.notes || '-')}</td></tr>`
          )
          .join('')}
        <tr style="background:#f1f5f9;font-weight:700;"><td colspan="2">Jumlah Semester Ganjil</td><td style="text-align:center;">${s1.totalWeeks}</td><td style="text-align:center;">${s1.ineff}</td><td style="text-align:center;">${s1.eff}</td><td style="text-align:center;">${s1.days}</td><td></td></tr>
        <tr style="background:#f1f5f9;font-weight:700;"><td colspan="2">Jumlah Semester Genap</td><td style="text-align:center;">${s2.totalWeeks}</td><td style="text-align:center;">${s2.ineff}</td><td style="text-align:center;">${s2.eff}</td><td style="text-align:center;">${s2.days}</td><td></td></tr>
        <tr style="background:#d1fae5;font-weight:700;"><td colspan="2">Total Satu Tahun Ajaran</td><td style="text-align:center;">${s1.totalWeeks + s2.totalWeeks}</td><td style="text-align:center;">${s1.ineff + s2.ineff}</td><td style="text-align:center;">${s1.eff + s2.eff}</td><td style="text-align:center;">${s1.days + s2.days}</td><td></td></tr>
      </tbody>
    </table>
    <h2>B. Daftar Hari Libur dan Agenda Kegiatan Madrasah</h2>
    <table class="doc-table">
      <thead><tr><th style="width:24%;">Tanggal</th><th style="width:38%;">Agenda / Hari Libur</th><th style="width:20%;">Kategori</th><th style="width:18%;">Status</th></tr></thead>
      <tbody>
        ${[...cal.events]
          .sort((a, b) => a.startDate.localeCompare(b.startDate))
          .map((e) => {
            const dt =
              e.startDate === e.endDate
                ? formatIndoDateShort(e.startDate)
                : `${formatIndoDateShort(e.startDate)} – ${formatIndoDateShort(e.endDate)}`;
            return `<tr><td>${escapeHtml(dt)}</td><td>${escapeHtml(e.title)}</td><td>${escapeHtml(formatEventTypeLabel(e.type))}</td><td>${e.isEffective ? 'Kegiatan Efektif' : 'Libur / Non-KBM'}</td></tr>`;
          })
          .join('')}
      </tbody>
    </table>`;

  await renderHtmlToPdfDownload(
    buildHtmlShell(body, profile, style, fontChoice),
    `01_Kalender_Minggu_Efektif_${safeFileToken(cal.academicYear)}.pdf`
  );
}

// ==========================================
// 2. PROGRAM TAHUNAN (PROTA)
// ==========================================
export async function exportProtaDocx(
  prota: ProtaDoc,
  profile: TeacherProfile | undefined,
  style: DocTemplateStyle = 'kop_madrasah',
  fontChoice: DocFontFamily = 'times'
): Promise<void> {
  const font = getFontName(fontChoice);
  const sem1Items = prota.items.filter((i) => i.semester === 1);
  const sem2Items = prota.items.filter((i) => i.semester === 2);
  const sem1Jp = sem1Items.reduce((acc, i) => acc + Number(i.jp || 0), 0);
  const sem2Jp = sem2Items.reduce((acc, i) => acc + Number(i.jp || 0), 0);
  const totalJp = sem1Jp + sem2Jp;

  const mapRows = (items: typeof prota.items) =>
    items.map((item, idx) => [
      String(idx + 1),
      `Smt ${item.semester}`,
      item.bab,
      item.tujuanPembelajaran,
      `KBC: ${item.pancaCinta.join(', ') || '-'}\nDPL: ${item.dpl.join(', ') || '-'}`,
      `${item.jp} JP`,
    ]);

  const protaRows: string[][] = [];
  const protaRowStyles: Record<number, { fill?: string; bold?: boolean; color?: string }> = {};
  protaRows.push(...mapRows(sem1Items));
  if (sem1Items.length > 0) {
    protaRowStyles[protaRows.length] = { fill: 'F1F5F9', bold: true };
    protaRows.push(['', 'Smt 1', 'Jumlah Semester 1 (Ganjil)', '-', '-', `${sem1Jp} JP`]);
  }
  protaRows.push(...mapRows(sem2Items));
  if (sem2Items.length > 0) {
    protaRowStyles[protaRows.length] = { fill: 'F1F5F9', bold: true };
    protaRows.push(['', 'Smt 2', 'Jumlah Semester 2 (Genap)', '-', '-', `${sem2Jp} JP`]);
  }
  protaRowStyles[protaRows.length] = { fill: 'D1FAE5', bold: true, color: '064E3B' };
  protaRows.push(['', 'Total', 'TOTAL ALOKASI WAKTU TAHUNAN', '-', '-', `${totalJp} JP`]);

  const children: Array<Paragraph | Table> = [
    ...buildDocxKop(profile, style, font),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { after: 120 },
      children: [createTextRun('PROGRAM TAHUNAN (PROTA) KURIKULUM BERBASIS CINTA', font, { bold: true, sizeHalfPt: 26, color: '064E3B' })],
    }),
    makeDocxMetaGrid(
      [
        ['Madrasah', profile?.madrasah || '-'],
        ['Tahun Ajaran', profile?.academicYear || '2025/2026'],
        ['Mata Pelajaran', prota.subjectName],
        ['Jenjang / Fase / Kelas', `${prota.jenjang} / ${prota.fase} / ${prota.kelas}`],
        ['Alokasi per Pekan', `${prota.jpPerWeek} JP / Pekan`],
        ['Total Alokasi Tahunan', `${totalJp} JP (Smt 1: ${sem1Jp} JP · Smt 2: ${sem2Jp} JP)`],
      ],
      font
    ),
    new Paragraph({ spacing: { after: 100 }, children: [] }),
    makeDocxTable(
      ['No', 'Smt', 'Bab / Lingkup Materi', 'Tujuan Pembelajaran', 'Panca Cinta & DPL', 'JP'],
      protaRows,
      [500, 700, 2000, 2900, 2176, 750],
      font,
      { centerCols: [0, 1, 5], rowStyles: protaRowStyles }
    ),
    buildDocxSignature(profile, font),
  ];

  const blob = await Packer.toBlob(buildDocxDocument(children));
  triggerBlobDownload(blob, `02_Prota_${safeFileToken(prota.subjectName)}_${safeFileToken(prota.kelas)}.docx`);
}

export async function exportProtaPdf(
  prota: ProtaDoc,
  profile: TeacherProfile | undefined,
  style: DocTemplateStyle = 'kop_madrasah',
  fontChoice: DocFontFamily = 'times'
): Promise<void> {
  const sem1Items = prota.items.filter((i) => i.semester === 1);
  const sem2Items = prota.items.filter((i) => i.semester === 2);
  const sem1Jp = sem1Items.reduce((acc, i) => acc + Number(i.jp || 0), 0);
  const sem2Jp = sem2Items.reduce((acc, i) => acc + Number(i.jp || 0), 0);
  const totalJp = sem1Jp + sem2Jp;

  const renderRows = (items: typeof prota.items) =>
    items
      .map(
        (i, idx) =>
          `<tr><td style="text-align:center;">${idx + 1}</td><td>Smt ${i.semester}</td><td><strong>${formatTextMaybeArabic(i.bab)}</strong></td><td>${formatTextMaybeArabic(i.tujuanPembelajaran)}</td><td><strong>KBC:</strong> ${escapeHtml(i.pancaCinta.join(', ') || '-')}<br/><strong>DPL:</strong> ${escapeHtml(i.dpl.join(', ') || '-')}</td><td style="text-align:center;">${i.jp} JP</td></tr>`
      )
      .join('');

  const body = `
    <h1>PROGRAM TAHUNAN (PROTA) KURIKULUM BERBASIS CINTA</h1>
    ${makePdfMetaGrid([
      ['Madrasah', profile?.madrasah || '-'],
      ['Tahun Ajaran', profile?.academicYear || '2025/2026'],
      ['Mata Pelajaran', prota.subjectName],
      ['Jenjang / Fase / Kelas', `${prota.jenjang} / ${prota.fase} / ${prota.kelas}`],
      ['Alokasi per Pekan', `${prota.jpPerWeek} JP / Pekan`],
      ['Total Tahunan', `${totalJp} JP`],
    ])}
    <table class="doc-table">
      <thead><tr><th style="width:5%;text-align:center;">No</th><th style="width:7%;text-align:center;">Smt</th><th style="width:22%;">Bab / Lingkup Materi</th><th style="width:33%;">Tujuan Pembelajaran</th><th style="width:25%;">Panca Cinta & DPL</th><th style="width:8%;text-align:center;">Waktu</th></tr></thead>
      <tbody>
        ${renderRows(sem1Items)}
        ${sem1Items.length > 0 ? `<tr style="background:#f1f5f9;font-weight:700;"><td colspan="5" style="text-align:right;">Jumlah Semester 1 (Ganjil)</td><td style="text-align:center;">${sem1Jp} JP</td></tr>` : ''}
        ${renderRows(sem2Items)}
        ${sem2Items.length > 0 ? `<tr style="background:#f1f5f9;font-weight:700;"><td colspan="5" style="text-align:right;">Jumlah Semester 2 (Genap)</td><td style="text-align:center;">${sem2Jp} JP</td></tr>` : ''}
        <tr style="background:#d1fae5;font-weight:700;"><td colspan="5" style="text-align:right;">Total Alokasi Waktu Tahunan</td><td style="text-align:center;">${totalJp} JP</td></tr>
      </tbody>
    </table>`;

  await renderHtmlToPdfDownload(
    buildHtmlShell(body, profile, style, fontChoice),
    `02_Prota_${safeFileToken(prota.subjectName)}_${safeFileToken(prota.kelas)}.pdf`
  );
}

// ==========================================
// 3. PROGRAM SEMESTER (PROMES)
// ==========================================
export async function exportPromesDocx(
  promes: PromesDoc,
  calendar: CalendarDoc | undefined,
  profile: TeacherProfile | undefined,
  style: DocTemplateStyle = 'kop_madrasah',
  fontChoice: DocFontFamily = 'times'
): Promise<void> {
  const font = getFontName(fontChoice);
  const grid = getPromesWeekGrid(calendar, promes.semester);
  const flatWeeks = grid.months.flatMap((m) => m.weeks);
  const totalJp = promes.rows.reduce((acc, r) => acc + Number(r.jp || 0), 0);
  const noW = 400;
  const jpW = 480;
  const ketW = 720;
  const babW = 2000;
  const weekCount = Math.max(1, flatWeeks.length);
  const remainWeeksTotal = CONTENT_WIDTH_TWIPS - (noW + babW + jpW + ketW);
  const weekColWidth = Math.floor(remainWeeksTotal / weekCount);
  const adjustedBabW = CONTENT_WIDTH_TWIPS - (noW + jpW + ketW + weekColWidth * weekCount);
  const promesColWidths = [noW, adjustedBabW, jpW, ...flatWeeks.map(() => weekColWidth), ketW];

  const headerRow1 = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      new TableCell({ width: { size: noW, type: WidthType.DXA }, rowSpan: 2, verticalAlign: VerticalAlign.CENTER, shading: { type: ShadingType.CLEAR, fill: 'D1FAE5' }, children: [makeParagraph('No', font, { bold: true, sizeHalfPt: 17, align: AlignmentType.CENTER, spaceAfter: 0, color: '064E3B' })] }),
      new TableCell({ width: { size: adjustedBabW, type: WidthType.DXA }, rowSpan: 2, verticalAlign: VerticalAlign.CENTER, shading: { type: ShadingType.CLEAR, fill: 'D1FAE5' }, children: [makeParagraph('Bab / Materi Pokok', font, { bold: true, sizeHalfPt: 18, spaceAfter: 0, color: '064E3B' })] }),
      new TableCell({ width: { size: jpW, type: WidthType.DXA }, rowSpan: 2, verticalAlign: VerticalAlign.CENTER, shading: { type: ShadingType.CLEAR, fill: 'D1FAE5' }, children: [makeParagraph('JP', font, { bold: true, sizeHalfPt: 18, align: AlignmentType.CENTER, spaceAfter: 0, color: '064E3B' })] }),
      ...grid.months.map((m) =>
        new TableCell({
          columnSpan: m.weeks.length,
          width: { size: weekColWidth * m.weeks.length, type: WidthType.DXA },
          verticalAlign: VerticalAlign.CENTER,
          shading: { type: ShadingType.CLEAR, fill: 'D1FAE5' },
          children: [makeParagraph(m.monthLabel.split(' ')[0].slice(0, 3), font, { bold: true, sizeHalfPt: 17, align: AlignmentType.CENTER, spaceAfter: 0, color: '064E3B' })],
        })
      ),
      new TableCell({ width: { size: ketW, type: WidthType.DXA }, rowSpan: 2, verticalAlign: VerticalAlign.CENTER, shading: { type: ShadingType.CLEAR, fill: 'D1FAE5' }, children: [makeParagraph('Ket.', font, { bold: true, sizeHalfPt: 18, align: AlignmentType.CENTER, spaceAfter: 0, color: '064E3B' })] }),
    ],
  });

  const headerRow2 = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: flatWeeks.map((w) =>
      new TableCell({
        width: { size: weekColWidth, type: WidthType.DXA },
        verticalAlign: VerticalAlign.CENTER,
        shading: { type: ShadingType.CLEAR, fill: w.isBlocked ? 'CBD5E1' : 'ECFDF5' },
        children: [makeParagraph(String(w.weekNum), font, { bold: true, sizeHalfPt: 15, align: AlignmentType.CENTER, spaceAfter: 0 })],
      })
    ),
  });

  const dataRows = promes.rows.map((r, idx) =>
    new TableRow({
      cantSplit: true,
      children: [
        new TableCell({ width: { size: noW, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, margins: { top: 60, bottom: 60, left: 40, right: 40 }, children: [makeParagraph(String(idx + 1), font, { sizeHalfPt: 17, align: AlignmentType.CENTER, spaceAfter: 0 })] }),
        new TableCell({ width: { size: adjustedBabW, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, margins: { top: 60, bottom: 60, left: 70, right: 70 }, children: [makeParagraph(r.bab, font, { sizeHalfPt: 18, spaceAfter: 0 })] }),
        new TableCell({ width: { size: jpW, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, margins: { top: 60, bottom: 60, left: 40, right: 40 }, children: [makeParagraph(String(r.jp), font, { sizeHalfPt: 18, align: AlignmentType.CENTER, spaceAfter: 0 })] }),
        ...flatWeeks.map((w) => {
          const checked = !w.isBlocked && Boolean(r.weeks[w.key]);
          return new TableCell({
            width: { size: weekColWidth, type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            shading: w.isBlocked ? { type: ShadingType.CLEAR, fill: 'E2E8F0' } : checked ? { type: ShadingType.CLEAR, fill: '10B981' } : undefined,
            children: [makeParagraph(checked ? '✓' : '', font, { bold: true, sizeHalfPt: 16, align: AlignmentType.CENTER, spaceAfter: 0, color: 'FFFFFF' })],
          });
        }),
        new TableCell({ width: { size: ketW, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, margins: { top: 60, bottom: 60, left: 50, right: 50 }, children: [makeParagraph(r.keterangan || '-', font, { sizeHalfPt: 17, spaceAfter: 0 })] }),
      ],
    })
  );

  const totalRow = new TableRow({
    cantSplit: true,
    children: [
      new TableCell({
        columnSpan: 2,
        width: { size: noW + adjustedBabW, type: WidthType.DXA },
        verticalAlign: VerticalAlign.CENTER,
        shading: { type: ShadingType.CLEAR, fill: 'ECFDF5' },
        margins: { top: 70, bottom: 70, left: 70, right: 70 },
        children: [makeParagraph(`TOTAL JP SEMESTER ${promes.semester === 1 ? 'GANJIL' : 'GENAP'}`, font, { bold: true, sizeHalfPt: 18, align: AlignmentType.RIGHT, spaceAfter: 0, color: '064E3B' })],
      }),
      new TableCell({
        width: { size: jpW, type: WidthType.DXA },
        verticalAlign: VerticalAlign.CENTER,
        shading: { type: ShadingType.CLEAR, fill: 'ECFDF5' },
        children: [makeParagraph(String(totalJp), font, { bold: true, sizeHalfPt: 18, align: AlignmentType.CENTER, spaceAfter: 0, color: '064E3B' })],
      }),
      new TableCell({
        columnSpan: flatWeeks.length + 1,
        width: { size: weekColWidth * weekCount + ketW, type: WidthType.DXA },
        verticalAlign: VerticalAlign.CENTER,
        shading: { type: ShadingType.CLEAR, fill: 'ECFDF5' },
        margins: { top: 70, bottom: 70, left: 80, right: 80 },
        children: [makeParagraph('Keterangan: ✓ = Pelaksanaan KBM  |  Abu-abu = Minggu Tidak Efektif', font, { sizeHalfPt: 17, spaceAfter: 0, color: '475569' })],
      }),
    ],
  });

  const children: Array<Paragraph | Table> = [
    ...buildDocxKop(profile, style, font),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { after: 120 },
      children: [createTextRun(`PROGRAM SEMESTER ${promes.semester === 1 ? 'GANJIL' : 'GENAP'} (PROMES)`, font, { bold: true, sizeHalfPt: 26, color: '064E3B' })],
    }),
    makeDocxMetaGrid(
      [
        ['Madrasah', profile?.madrasah || '-'],
        ['Tahun Ajaran', profile?.academicYear || '2025/2026'],
        ['Mata Pelajaran', promes.subjectName],
        ['Jenjang / Fase / Kelas', `${promes.jenjang} / ${promes.fase} / ${promes.kelas}`],
      ],
      font
    ),
    new Paragraph({ spacing: { after: 100 }, children: [] }),
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: promesColWidths,
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS,
      rows: [headerRow1, headerRow2, ...dataRows, totalRow],
    }),
    buildDocxSignature(profile, font),
  ];

  const blob = await Packer.toBlob(buildDocxDocument(children));
  triggerBlobDownload(blob, `03_Promes_Smt${promes.semester}_${safeFileToken(promes.subjectName)}_${safeFileToken(promes.kelas)}.docx`);
}

export async function exportPromesPdf(
  promes: PromesDoc,
  calendar: CalendarDoc | undefined,
  profile: TeacherProfile | undefined,
  style: DocTemplateStyle = 'kop_madrasah',
  fontChoice: DocFontFamily = 'times'
): Promise<void> {
  const grid = getPromesWeekGrid(calendar, promes.semester);
  const flatWeeks = grid.months.flatMap((m) => m.weeks);
  const totalJp = promes.rows.reduce((acc, r) => acc + Number(r.jp || 0), 0);
  const body = `
    <h1>PROGRAM SEMESTER ${promes.semester === 1 ? 'GANJIL' : 'GENAP'} (PROMES)</h1>
    ${makePdfMetaGrid([
      ['Madrasah', profile?.madrasah || '-'],
      ['Tahun Ajaran', profile?.academicYear || '2025/2026'],
      ['Mata Pelajaran', promes.subjectName],
      ['Jenjang / Fase / Kelas', `${promes.jenjang} / ${promes.fase} / ${promes.kelas}`],
    ])}
    <table class="doc-table" style="font-size:9pt;">
      <thead>
        <tr>
          <th rowspan="2" style="width:4%;text-align:center;">No</th>
          <th rowspan="2" style="width:24%;">Bab / Materi Pokok</th>
          <th rowspan="2" style="width:5%;text-align:center;">JP</th>
          ${grid.months.map((m) => `<th colspan="${m.weeks.length}" style="text-align:center;">${escapeHtml(m.monthLabel.split(' ')[0].slice(0, 3))}</th>`).join('')}
          <th rowspan="2" style="width:10%;">Ket.</th>
        </tr>
        <tr>
          ${flatWeeks.map((w) => `<th style="text-align:center;padding:2px;background:${w.isBlocked ? '#cbd5e1' : '#ecfdf5'};">${w.weekNum}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${promes.rows
          .map(
            (r, idx) => `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td>${formatTextMaybeArabic(r.bab)}</td>
            <td style="text-align:center;">${r.jp}</td>
            ${flatWeeks
              .map((w) => {
                const checked = !w.isBlocked && Boolean(r.weeks[w.key]);
                const bg = w.isBlocked ? '#e2e8f0' : checked ? '#059669' : '#ffffff';
                return `<td style="text-align:center;background:${bg};color:#fff;font-weight:700;padding:2px;">${checked ? '✓' : ''}</td>`;
              })
              .join('')}
            <td>${escapeHtml(r.keterangan || '-')}</td>
          </tr>`
          )
          .join('')}
        <tr style="background:#d1fae5;font-weight:700;">
          <td colspan="2" style="text-align:right;">Total JP Semester ${promes.semester === 1 ? 'Ganjil' : 'Genap'}</td>
          <td style="text-align:center;">${totalJp}</td>
          <td colspan="${flatWeeks.length + 1}" style="font-weight:400;color:#334155;">✓ = Pelaksanaan KBM · Kolom abu-abu = Minggu tidak efektif</td>
        </tr>
      </tbody>
    </table>`;

  await renderHtmlToPdfDownload(
    buildHtmlShell(body, profile, style, fontChoice),
    `03_Promes_Smt${promes.semester}_${safeFileToken(promes.subjectName)}_${safeFileToken(promes.kelas)}.pdf`
  );
}

// ==========================================
// 4. ATP / SILABUS BERBASIS KBC
// ==========================================
export async function exportAtpDocx(
  atp: AtpDoc,
  profile: TeacherProfile | undefined,
  style: DocTemplateStyle = 'kop_madrasah',
  fontChoice: DocFontFamily = 'times'
): Promise<void> {
  const font = getFontName(fontChoice);
  const isSilabus = atp.viewMode === 'silabus';

  const uniqueCps = Array.from(new Set(atp.rows.map((r) => (r.cp || '').trim()).filter(Boolean)));
  const sharedCp = uniqueCps.length === 1 ? uniqueCps[0] : uniqueCps.join(' | ');

  const headers = isSilabus
    ? ['No', 'Tujuan Pembelajaran', 'Materi Pokok', 'Kegiatan Pembelajaran', 'Penilaian', 'Alokasi & Sumber', 'Panca Cinta & DPL']
    : ['Alur', 'Elemen', 'Tujuan Pembelajaran (TP)', 'Materi Pokok & JP', 'DPL', 'Panca Cinta & Materi Insersi', 'Asesmen'];

  const rows = atp.rows.map((r) =>
    isSilabus
      ? [
          String(r.alurUrut),
          r.tp,
          r.materiPokok,
          r.silabusKegiatan || '-',
          r.asesmen,
          `${r.alokasiWaktu}\nSumber: ${r.silabusSumber || '-'}`,
          `KBC: ${r.pancaCinta.join(', ')}\nInsersi: ${r.materiInsersi}\nDPL: ${r.dpl.join(', ')}`,
        ]
      : [
          String(r.alurUrut),
          r.elemen || '-',
          r.tp,
          `${r.materiPokok}\n(${r.alokasiWaktu})`,
          r.dpl.join(', ') || '-',
          `Topik: ${r.pancaCinta.join(', ')}\nInsersi: ${r.materiInsersi}`,
          r.asesmen,
        ]
  );

  const widths = isSilabus
    ? [480, 1520, 1280, 1920, 1180, 1220, 1426]
    : [500, 1100, 2100, 1300, 1100, 1826, 1100];

  const cpColWidths = [1800, CONTENT_WIDTH_TWIPS - 1800];
  const children: Array<Paragraph | Table> = [
    ...buildDocxKop(profile, style, font),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { after: 120 },
      children: [createTextRun(isSilabus ? 'SILABUS PEMBELAJARAN BERBASIS KBC' : 'ALUR TUJUAN PEMBELAJARAN (ATP) BERBASIS KBC', font, { bold: true, sizeHalfPt: 26, color: '064E3B' })],
    }),
    makeDocxMetaGrid(
      [
        ['Madrasah', profile?.madrasah || '-'],
        ['Tahun Ajaran', profile?.academicYear || '2025/2026'],
        ['Mata Pelajaran', atp.subjectName],
        ['Jenjang / Fase / Kelas', `${atp.jenjang} / ${atp.fase} / ${atp.kelas}`],
      ],
      font
    ),
    ...(sharedCp
      ? [
          new Paragraph({ spacing: { after: 80 }, children: [] }),
          new Table({
            width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
            columnWidths: cpColWidths,
            layout: TableLayoutType.FIXED,
            borders: TABLE_BORDERS,
            rows: [
              new TableRow({
                cantSplit: true,
                children: [
                  new TableCell({
                    width: { size: cpColWidths[0], type: WidthType.DXA },
                    verticalAlign: VerticalAlign.CENTER,
                    shading: { type: ShadingType.CLEAR, fill: 'ECFDF5' },
                    margins: { top: 70, bottom: 70, left: 90, right: 90 },
                    children: [makeParagraph('Capaian Pembelajaran (CP)', font, { bold: true, sizeHalfPt: 20, spaceAfter: 0, color: '064E3B' })],
                  }),
                  new TableCell({
                    width: { size: cpColWidths[1], type: WidthType.DXA },
                    verticalAlign: VerticalAlign.CENTER,
                    margins: { top: 70, bottom: 70, left: 90, right: 90 },
                    children: [makeParagraph(sharedCp, font, { sizeHalfPt: 20, spaceAfter: 0 })],
                  }),
                ],
              }),
            ],
          }),
        ]
      : []),
    new Paragraph({ spacing: { after: 100 }, children: [] }),
    makeDocxTable(headers, rows, widths, font, { centerCols: [0] }),
    buildDocxSignature(profile, font),
  ];

  const blob = await Packer.toBlob(buildDocxDocument(children));
  triggerBlobDownload(blob, `04_${isSilabus ? 'Silabus' : 'ATP'}_${safeFileToken(atp.subjectName)}_${safeFileToken(atp.kelas)}.docx`);
}

export async function exportAtpPdf(
  atp: AtpDoc,
  profile: TeacherProfile | undefined,
  style: DocTemplateStyle = 'kop_madrasah',
  fontChoice: DocFontFamily = 'times'
): Promise<void> {
  const isSilabus = atp.viewMode === 'silabus';
  const uniqueCps = Array.from(new Set(atp.rows.map((r) => (r.cp || '').trim()).filter(Boolean)));
  const sharedCp = uniqueCps.length === 1 ? uniqueCps[0] : uniqueCps.join(' | ');

  const body = `
    <h1>${isSilabus ? 'SILABUS PEMBELAJARAN BERBASIS KBC' : 'ALUR TUJUAN PEMBELAJARAN (ATP) BERBASIS KBC'}</h1>
    ${makePdfMetaGrid([
      ['Madrasah', profile?.madrasah || '-'],
      ['Tahun Ajaran', profile?.academicYear || '2025/2026'],
      ['Mata Pelajaran', atp.subjectName],
      ['Jenjang / Fase / Kelas', `${atp.jenjang} / ${atp.fase} / ${atp.kelas}`],
    ])}
    ${
      sharedCp
        ? `<table class="doc-table" style="font-size:10pt;margin-bottom:10px;"><tr><th style="width:22%;background:#ecfdf5;">Capaian Pembelajaran</th><td>${formatTextMaybeArabic(sharedCp)}</td></tr></table>`
        : ''
    }
    <table class="doc-table" style="font-size:9.5pt;">
      <thead>
        ${
          isSilabus
            ? '<tr><th style="width:5%;text-align:center;">No</th><th>Tujuan Pembelajaran</th><th>Materi Pokok</th><th>Kegiatan Pembelajaran</th><th>Penilaian</th><th>Waktu & Sumber</th><th>Panca Cinta & DPL</th></tr>'
            : '<tr><th style="width:5%;text-align:center;">Alur</th><th>Elemen</th><th>Tujuan Pembelajaran</th><th>Materi & JP</th><th>DPL</th><th>Panca Cinta & Insersi</th><th>Asesmen</th></tr>'
        }
      </thead>
      <tbody>
        ${atp.rows
          .map((r) =>
            isSilabus
              ? `<tr><td style="text-align:center;">${r.alurUrut}</td><td>${formatTextMaybeArabic(r.tp)}</td><td>${formatTextMaybeArabic(r.materiPokok)}</td><td>${formatTextMaybeArabic(r.silabusKegiatan || '-')}</td><td>${escapeHtml(r.asesmen)}</td><td>${escapeHtml(r.alokasiWaktu)}<br/><small>${escapeHtml(r.silabusSumber || '-')}</small></td><td><strong>KBC:</strong> ${escapeHtml(r.pancaCinta.join(', '))}<br/><strong>Insersi:</strong> ${escapeHtml(r.materiInsersi)}<br/><strong>DPL:</strong> ${escapeHtml(r.dpl.join(', '))}</td></tr>`
              : `<tr><td style="text-align:center;">${r.alurUrut}</td><td><strong>${escapeHtml(r.elemen || '-')}</strong></td><td>${formatTextMaybeArabic(r.tp)}</td><td>${formatTextMaybeArabic(r.materiPokok)}<br/><strong>(${escapeHtml(r.alokasiWaktu)})</strong></td><td>${escapeHtml(r.dpl.join(', ') || '-')}</td><td><strong>Topik:</strong> ${escapeHtml(r.pancaCinta.join(', '))}<br/><strong>Insersi:</strong> ${escapeHtml(r.materiInsersi)}</td><td>${escapeHtml(r.asesmen)}</td></tr>`
          )
          .join('')}
      </tbody>
    </table>`;

  await renderHtmlToPdfDownload(
    buildHtmlShell(body, profile, style, fontChoice),
    `04_${isSilabus ? 'Silabus' : 'ATP'}_${safeFileToken(atp.subjectName)}_${safeFileToken(atp.kelas)}.pdf`
  );
}

// ==========================================
// 5. MODUL AJAR / RPP (KBC - DEEP LEARNING) — RINGKAS & PADAT KAIDAH RESMI
// ==========================================
export async function exportModuleDocx(
  mod: TeachingModule,
  profile: TeacherProfile | undefined
): Promise<void> {
  const font = getFontName(mod.fontFamily);
  const labelW = 2600;
  const valW = CONTENT_WIDTH_TWIPS - labelW;

  const kvWidths = [labelW, valW];
  const kvRow = (label: string, valHtml: string) =>
    new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: labelW, type: WidthType.DXA },
          shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
          margins: { top: 70, bottom: 70, left: 90, right: 90 },
          children: [makeParagraph(label, font, { bold: true, sizeHalfPt: 20, spaceAfter: 0, color: '334155' })],
        }),
        new TableCell({
          width: { size: valW, type: WidthType.DXA },
          margins: { top: 70, bottom: 70, left: 90, right: 90 },
          children: htmlToDocxElements(valHtml, font),
        }),
      ],
    });

  const sectionHeading = (text: string) =>
    new Paragraph({
      keepNext: true,
      spacing: { before: 160, after: 70 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '059669' } },
      children: [createTextRun(text, font, { bold: true, sizeHalfPt: 23, color: '065F46' })],
    });

  const kesiapanSummaryHtml = [
    `<p><strong>Pengetahuan Awal & Minat:</strong> ${mod.kesiapan.pengetahuanAwalHtml.replace(/<[^>]+>/g, ' ').trim()} ${mod.kesiapan.minatHtml.replace(/<[^>]+>/g, ' ').trim()}</p>`,
    `<p><strong>Gaya Belajar & Diferensiasi:</strong> ${mod.kesiapan.gayaBelajarHtml.replace(/<[^>]+>/g, ' ').trim()} ${mod.kesiapan.kebutuhanKhususHtml.replace(/<[^>]+>/g, ' ').trim()}</p>`,
  ].join('');

  const lingkunganDigitalHtml = [
    mod.desain.lingkunganBelajarHtml,
    mod.desain.kemitraanHtml,
    mod.desain.pemanfaatanDigitalHtml,
  ]
    .filter((x) => isNonEmptyRealHtml(x))
    .join('');

  const lampiranRows: TableRow[] = [];
  if (isNonEmptyRealHtml(mod.lampiran.bahanBacaanHtml)) {
    lampiranRows.push(kvRow('Bahan Bacaan Ringkas', mod.lampiran.bahanBacaanHtml));
  }
  if (isNonEmptyRealHtml(mod.lampiran.rubrikSoalHtml)) {
    lampiranRows.push(kvRow('Latihan Soal Pendalaman', mod.lampiran.rubrikSoalHtml));
  }

  const children: Array<Paragraph | Table> = [
    ...buildDocxKop(profile, mod.templateStyle, font),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [createTextRun('MODUL AJAR / RPP BERBASIS CINTA (DEEP LEARNING)', font, { bold: true, sizeHalfPt: 26, color: '064E3B' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 140 },
      children: [createTextRun(mod.title, font, { bold: true, sizeHalfPt: 22, color: '1E293B' })],
    }),

    sectionHeading('A. Identitas Modul'),
    makeDocxMetaGrid(
      [
        ['Madrasah', mod.identitas.madrasah],
        ['Tahun Ajaran', mod.identitas.tahunAjaran],
        ['Penyusun / NIP', `${mod.identitas.penyusun} (${mod.identitas.nipPenyusun || '-'})`],
        ['Mata Pelajaran', mod.identitas.mapel],
        ['Fase / Kelas / Smt', mod.identitas.faseKelasSemester],
        ['Alokasi Waktu', mod.identitas.alokasiWaktu],
      ],
      font
    ),

    sectionHeading('B. Muatan Kurikulum Berbasis Cinta (KBC), DPL & Kesiapan Siswa'),
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: kvWidths,
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS,
      rows: [
        kvRow('Topik Panca Cinta (KBC)', `<p><strong>${escapeHtml(mod.temaKbc.pancaCinta.join(', ') || '-')}</strong></p>`),
        kvRow('Materi Insersi Cinta', mod.temaKbc.materiInsersiHtml),
        kvRow('Dimensi Profil Lulusan (DPL)', `<p>${escapeHtml(mod.dpl.map((d, i) => `${i + 1}. ${d}`).join('  ·  ') || '-')}</p>`),
        kvRow('Kesiapan & Diferensiasi', kesiapanSummaryHtml),
      ],
    }),

    sectionHeading('C. Desain Pembelajaran'),
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: kvWidths,
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS,
      rows: [
        kvRow('Capaian Pembelajaran (CP)', mod.desain.capaianPembelajaranHtml),
        kvRow('Tujuan Pembelajaran (TP)', mod.desain.tujuanPembelajaranHtml),
        kvRow('Topik & Lintas Disiplin', `${mod.desain.topikPembelajaranHtml}${isNonEmptyRealHtml(mod.desain.lintasDisiplinHtml) ? mod.desain.lintasDisiplinHtml : ''}`),
        kvRow('Praktik Pedagogis (Deep Learning)', mod.desain.praktikPedagogisHtml),
        ...(lingkunganDigitalHtml ? [kvRow('Lingkungan, Kemitraan & Digital', lingkunganDigitalHtml)] : []),
      ],
    }),

    sectionHeading('D. Langkah Pembelajaran Deep Learning'),
    ...mod.pertemuan.flatMap((p) => [
      makeParagraph(`Pertemuan ${p.pertemuanKe}: ${p.judulPertemuan}`, font, { bold: true, keepNext: true, spaceAfter: 50, color: '064E3B' }),
      new Table({
        width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: kvWidths,
        layout: TableLayoutType.FIXED,
        borders: TABLE_BORDERS,
        rows: [
          kvRow(`1. Memahami (Awal · Berkesadaran / Mindful · ${p.memahamiMenit} mnt)`, p.memahamiHtml),
          kvRow(`2. Mengaplikasi (Inti · Bermakna / Meaningful · ${p.mengaplikasiMenit} mnt)`, p.mengaplikasiHtml),
          kvRow(`3. Merefleksi (Penutup · Menggembirakan / Joyful · ${p.merefleksiMenit} mnt)`, p.merefleksiHtml),
        ],
      }),
      new Paragraph({ spacing: { after: 80 }, children: [] }),
    ]),

    sectionHeading('E. Asesmen & Refleksi'),
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: kvWidths,
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS,
      rows: [
        kvRow('Asesmen Awal (Diagnostik)', mod.asesmen.diagnostikHtml),
        kvRow('Asesmen Proses (Formatif)', mod.asesmen.formatifHtml),
        kvRow('Asesmen Akhir (Sumatif)', mod.asesmen.sumatifHtml),
        ...(isNonEmptyRealHtml(mod.asesmen.rubrikHtml) ? [kvRow('Rubrik Penilaian', mod.asesmen.rubrikHtml)] : []),
        kvRow('Refleksi Guru & Siswa', `<p><strong>Guru:</strong> ${mod.refleksi.refleksiGuruHtml.replace(/<[^>]+>/g, ' ').trim()}</p><p><strong>Siswa:</strong> ${mod.refleksi.refleksiPesertaDidikHtml.replace(/<[^>]+>/g, ' ').trim()}</p>`),
      ],
    }),

    ...(lampiranRows.length > 0
      ? [
          sectionHeading('F. Lampiran Pendukung'),
          new Table({
            width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
            columnWidths: kvWidths,
            layout: TableLayoutType.FIXED,
            borders: TABLE_BORDERS,
            rows: lampiranRows,
          }),
        ]
      : []),

    buildDocxSignature(profile, font),
  ];

  const blob = await Packer.toBlob(buildDocxDocument(children));
  triggerBlobDownload(blob, `05_Modul_Ajar_KBC_${safeFileToken(mod.subjectName)}_${safeFileToken(mod.kelas)}.docx`);
}

export async function exportModulePdf(
  mod: TeachingModule,
  profile: TeacherProfile | undefined
): Promise<void> {
  const s = (html: string) => DOMPurify.sanitize(html || '<p>-</p>');
  const plain = (html: string) => escapeHtml((html || '').replace(/<[^>]+>/g, ' ').trim() || '-');

  const lingkunganDigitalHtml = [
    mod.desain.lingkunganBelajarHtml,
    mod.desain.kemitraanHtml,
    mod.desain.pemanfaatanDigitalHtml,
  ]
    .filter((x) => isNonEmptyRealHtml(x))
    .join('');

  const hasLampiran = isNonEmptyRealHtml(mod.lampiran.bahanBacaanHtml) || isNonEmptyRealHtml(mod.lampiran.rubrikSoalHtml);

  const body = `
    <h1>MODUL AJAR / RPP BERBASIS CINTA (DEEP LEARNING)</h1>
    <p style="text-align:center;font-weight:700;margin-bottom:12px;">${escapeHtml(mod.title)}</p>

    <h2>A. Identitas Modul</h2>
    ${makePdfMetaGrid([
      ['Madrasah', mod.identitas.madrasah],
      ['Tahun Ajaran', mod.identitas.tahunAjaran],
      ['Penyusun / NIP', `${mod.identitas.penyusun} (${mod.identitas.nipPenyusun || '-'})`],
      ['Mata Pelajaran', mod.identitas.mapel],
      ['Fase / Kelas / Smt', mod.identitas.faseKelasSemester],
      ['Alokasi Waktu', mod.identitas.alokasiWaktu],
    ])}

    <h2>B. Muatan Kurikulum Berbasis Cinta (KBC), DPL & Kesiapan Siswa</h2>
    <table class="doc-table kv-table">
      <tr><th style="width:28%;">Topik Panca Cinta</th><td><strong>${escapeHtml(mod.temaKbc.pancaCinta.join(', ') || '-')}</strong></td></tr>
      <tr><th>Materi Insersi Cinta</th><td>${s(mod.temaKbc.materiInsersiHtml)}</td></tr>
      <tr><th>Dimensi Profil Lulusan</th><td>${escapeHtml(mod.dpl.map((d, i) => `${i + 1}. ${d}`).join('  ·  ') || '-')}</td></tr>
      <tr><th>Kesiapan & Diferensiasi</th><td><p><strong>Pengetahuan & Minat:</strong> ${plain(mod.kesiapan.pengetahuanAwalHtml)} ${plain(mod.kesiapan.minatHtml)}</p><p><strong>Gaya Belajar & Dukungan:</strong> ${plain(mod.kesiapan.gayaBelajarHtml)} ${plain(mod.kesiapan.kebutuhanKhususHtml)}</p></td></tr>
    </table>

    <h2>C. Desain Pembelajaran</h2>
    <table class="doc-table kv-table">
      <tr><th style="width:28%;">Capaian Pembelajaran</th><td>${s(mod.desain.capaianPembelajaranHtml)}</td></tr>
      <tr><th>Tujuan Pembelajaran</th><td>${s(mod.desain.tujuanPembelajaranHtml)}</td></tr>
      <tr><th>Topik & Lintas Disiplin</th><td>${s(mod.desain.topikPembelajaranHtml)}${isNonEmptyRealHtml(mod.desain.lintasDisiplinHtml) ? s(mod.desain.lintasDisiplinHtml) : ''}</td></tr>
      <tr><th>Praktik Pedagogis</th><td>${s(mod.desain.praktikPedagogisHtml)}</td></tr>
      ${lingkunganDigitalHtml ? `<tr><th>Lingkungan, Kemitraan & Digital</th><td>${s(lingkunganDigitalHtml)}</td></tr>` : ''}
    </table>

    <h2>D. Langkah Pembelajaran Deep Learning</h2>
    ${mod.pertemuan
      .map(
        (p) => `
      <h3>Pertemuan ${p.pertemuanKe}: ${escapeHtml(p.judulPertemuan)}</h3>
      <table class="doc-table kv-table">
        <tr><th style="width:28%;">1. Memahami (Awal · Mindful · ${p.memahamiMenit} mnt)</th><td>${s(p.memahamiHtml)}</td></tr>
        <tr><th>2. Mengaplikasi (Inti · Meaningful · ${p.mengaplikasiMenit} mnt)</th><td>${s(p.mengaplikasiHtml)}</td></tr>
        <tr><th>3. Merefleksi (Penutup · Joyful · ${p.merefleksiMenit} mnt)</th><td>${s(p.merefleksiHtml)}</td></tr>
      </table>`
      )
      .join('')}

    <h2>E. Asesmen & Refleksi</h2>
    <table class="doc-table kv-table">
      <tr><th style="width:28%;">Asesmen Awal (Diagnostik)</th><td>${s(mod.asesmen.diagnostikHtml)}</td></tr>
      <tr><th>Asesmen Proses (Formatif)</th><td>${s(mod.asesmen.formatifHtml)}</td></tr>
      <tr><th>Asesmen Akhir (Sumatif)</th><td>${s(mod.asesmen.sumatifHtml)}</td></tr>
      ${isNonEmptyRealHtml(mod.asesmen.rubrikHtml) ? `<tr><th>Rubrik Penilaian</th><td>${s(mod.asesmen.rubrikHtml)}</td></tr>` : ''}
      <tr><th>Refleksi Guru & Siswa</th><td><p><strong>Guru:</strong> ${plain(mod.refleksi.refleksiGuruHtml)}</p><p><strong>Siswa:</strong> ${plain(mod.refleksi.refleksiPesertaDidikHtml)}</p></td></tr>
    </table>

    ${
      hasLampiran
        ? `<h2>F. Lampiran Pendukung</h2>
           <table class="doc-table kv-table">
             ${isNonEmptyRealHtml(mod.lampiran.bahanBacaanHtml) ? `<tr><th style="width:28%;">Bahan Bacaan</th><td>${s(mod.lampiran.bahanBacaanHtml)}</td></tr>` : ''}
             ${isNonEmptyRealHtml(mod.lampiran.rubrikSoalHtml) ? `<tr><th>Latihan Soal</th><td>${s(mod.lampiran.rubrikSoalHtml)}</td></tr>` : ''}
           </table>`
        : ''
    }`;

  await renderHtmlToPdfDownload(
    buildHtmlShell(body, profile, mod.templateStyle, mod.fontFamily),
    `05_Modul_Ajar_KBC_${safeFileToken(mod.subjectName)}_${safeFileToken(mod.kelas)}.pdf`
  );
}
