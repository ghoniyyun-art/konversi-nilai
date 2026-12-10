import React, { useState } from 'react';
import { FileDown, FileText, Loader2 } from 'lucide-react';
import { Button, Select } from './ui';
import type { DocFontFamily, DocTemplateStyle } from '../types/sipar';

interface ExportToolbarProps {
  templateStyle: DocTemplateStyle;
  fontFamily: DocFontFamily;
  onChangeTemplate: (s: DocTemplateStyle) => void;
  onChangeFont: (f: DocFontFamily) => void;
  onExportDocx: () => Promise<void>;
  onExportPdf: () => Promise<void>;
  docxLabel?: string;
  pdfLabel?: string;
}

export function ExportToolbar({
  templateStyle,
  fontFamily,
  onChangeTemplate,
  onChangeFont,
  onExportDocx,
  onExportPdf,
  docxLabel = 'Unduh Word (.docx)',
  pdfLabel = 'Unduh PDF',
}: ExportToolbarProps) {
  const [busy, setBusy] = useState<'docx' | 'pdf' | null>(null);

  const handleDocx = async () => {
    setBusy('docx');
    try {
      await onExportDocx();
    } finally {
      setBusy(null);
    }
  };

  const handlePdf = async () => {
    setBusy('pdf');
    try {
      await onExportPdf();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="w-44">
        <Select
          aria-label="Gaya Template Dokumen"
          className="h-9 text-xs"
          value={templateStyle}
          onChange={(e) => onChangeTemplate(e.target.value as DocTemplateStyle)}
        >
          <option value="kop_madrasah">Berkop Madrasah</option>
          <option value="formal_sederhana">Formal Sederhana</option>
        </Select>
      </div>
      <div className="w-44">
        <Select
          aria-label="Jenis Huruf Dokumen"
          className="h-9 text-xs"
          value={fontFamily}
          onChange={(e) => onChangeFont(e.target.value as DocFontFamily)}
        >
          <option value="times">Times New Roman 12 pt</option>
          <option value="arial">Arial 12 pt</option>
        </Select>
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="h-9"
        disabled={busy !== null}
        onClick={handleDocx}
      >
        {busy === 'docx' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
        <span>{docxLabel}</span>
      </Button>
      <Button
        variant="gold"
        size="sm"
        className="h-9"
        disabled={busy !== null}
        onClick={handlePdf}
      >
        {busy === 'pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
        <span>{pdfLabel}</span>
      </Button>
    </div>
  );
}
