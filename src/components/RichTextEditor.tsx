import React, { useEffect, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  AlignRight,
  Bold,
  Italic,
  List,
  ListOrdered,
  Sparkles,
  Loader2,
  Underline,
  Languages,
} from 'lucide-react';
import { Button, cn } from './ui';
import { api } from '../lib/api';

interface RichTextEditorProps {
  label: string;
  value: string;
  onChange: (html: string) => void;
  contextInfo: string;
  isAiDraft?: boolean;
  onMarkAiDraft?: (val: boolean) => void;
  isArabicSubject?: boolean;
  pancaCintaOptions?: string[];
  minHeight?: string;
}

export function RichTextEditor({
  label,
  value,
  onChange,
  contextInfo,
  isAiDraft,
  onMarkAiDraft,
  isArabicSubject = false,
  pancaCintaOptions = [],
  minHeight = '110px',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedKbcFocus, setSelectedKbcFocus] = useState(pancaCintaOptions[0] || '');
  const isInternalChange = useRef(false);

  useEffect(() => {
    if (!editorRef.current) return;
    if (isInternalChange.current) {
      isInternalChange.current = false;
      return;
    }
    const sanitized = DOMPurify.sanitize(value || '');
    if (editorRef.current.innerHTML !== sanitized) {
      editorRef.current.innerHTML = sanitized;
    }
  }, [value]);

  const emitChange = () => {
    if (!editorRef.current) return;
    isInternalChange.current = true;
    const clean = DOMPurify.sanitize(editorRef.current.innerHTML);
    onChange(clean);
  };

  const exec = (cmd: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    emitChange();
  };

  const insertArabicParagraph = () => {
    editorRef.current?.focus();
    const snippet = `<p dir="rtl" class="font-arabic">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ — (ketik teks Arab di sini)</p>`;
    document.execCommand('insertHTML', false, snippet);
    emitChange();
  };

  const toggleBlockRtl = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    let node: Node | null = sel.anchorNode;
    while (node && node !== editorRef.current) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as HTMLElement;
        if (['P', 'DIV', 'LI'].includes(el.tagName)) {
          const isRtl = el.getAttribute('dir') === 'rtl';
          el.setAttribute('dir', isRtl ? 'ltr' : 'rtl');
          el.classList.toggle('font-arabic', !isRtl);
          emitChange();
          return;
        }
      }
      node = node.parentNode;
    }
    insertArabicParagraph();
  };

  const runAi = async (action: 'generate' | 'perbaiki' | 'perpendek' | 'perpanjang' | 'ganti_kbc') => {
    setAiBusy(action);
    setErrorMsg(null);
    try {
      const res = await api.aiRefine({
        action,
        sectionLabel: label,
        currentContent: value,
        contextInfo,
        kbcFocus: selectedKbcFocus,
        isArabicSubject,
      });
      const clean = DOMPurify.sanitize(res.html);
      onChange(clean);
      onMarkAiDraft?.(true);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.');
    } finally {
      setAiBusy(null);
    }
  };

  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">{label}</span>
          {isAiDraft && (
            <span className="text-xs text-amber-700 dark:text-amber-400 font-medium whitespace-nowrap">
              · Draf AI — mohon periksa kembali
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button type="button" variant="secondary" size="sm" className="h-7 px-2.5 text-xs" disabled={aiBusy !== null} onClick={() => runAi('generate')}>
            {aiBusy === 'generate' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            <span>Buat dengan AI</span>
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" disabled={aiBusy !== null || !value} onClick={() => runAi('perbaiki')}>
            {aiBusy === 'perbaiki' ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
            <span>Perbaiki</span>
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" disabled={aiBusy !== null || !value} onClick={() => runAi('perpendek')}>
            {aiBusy === 'perpendek' ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
            <span>Perpendek</span>
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" disabled={aiBusy !== null || !value} onClick={() => runAi('perpanjang')}>
            {aiBusy === 'perpanjang' ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
            <span>Perpanjang</span>
          </Button>
          {pancaCintaOptions.length > 0 && (
            <div className="flex items-center gap-1">
              <select
                aria-label="Pilih fokus KBC"
                value={selectedKbcFocus}
                onChange={(e) => setSelectedKbcFocus(e.target.value)}
                className="h-7 text-xs px-1.5 rounded border border-slate-200 bg-white dark:bg-slate-900 dark:border-slate-700 text-slate-700 dark:text-slate-200 max-w-[140px]"
              >
                {pancaCintaOptions.map((pc) => (
                  <option key={pc} value={pc}>
                    {pc}
                  </option>
                ))}
              </select>
              <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" disabled={aiBusy !== null || !value} onClick={() => runAi('ganti_kbc')}>
                <span>Ganti nuansa KBC</span>
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
        <button type="button" title="Tebal" onClick={() => exec('bold')} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer">
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Miring" onClick={() => exec('italic')} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer">
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Garis Bawah" onClick={() => exec('underline')} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer">
          <Underline className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Daftar Poin" onClick={() => exec('insertUnorderedList')} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer">
          <List className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Daftar Bernomor" onClick={() => exec('insertOrderedList')} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer">
          <ListOrdered className="w-3.5 h-3.5" />
        </button>
        <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
        <button
          type="button"
          onClick={toggleBlockRtl}
          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 cursor-pointer"
          title="Alihkan arah paragraf Arab (RTL)"
        >
          <AlignRight className="w-3.5 h-3.5" />
          <span>RTL Arab</span>
        </button>
        <button
          type="button"
          onClick={insertArabicParagraph}
          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          title="Sisipkan blok teks Arab berharakat"
        >
          <Languages className="w-3.5 h-3.5" />
          <span>Sisipkan Teks Arab</span>
        </button>
      </div>

      {errorMsg && (
        <div className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border-b border-rose-200 dark:border-rose-900">
          {errorMsg}
        </div>
      )}

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        style={{ minHeight }}
        className={cn(
          'sipar-prose p-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none',
          isArabicSubject ? 'leading-relaxed' : ''
        )}
      />
    </div>
  );
}
