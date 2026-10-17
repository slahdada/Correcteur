import React, { useState } from 'react';
import { X, Copy, Check, Printer, Code, FileText } from 'lucide-react';
import { AppLanguage, TRANSLATIONS } from '../services/i18n';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  text: string;
  language?: AppLanguage;
  isArabic?: boolean;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  text,
  language = 'fr',
  isArabic = false,
}) => {
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const t = TRANSLATIONS[language];

  if (!isOpen) return null;

  const content = text || (isArabic ? 'لا يوجد نص للتصدير.' : 'Aucun texte à exporter.');

  // Format HTML avec vraies entités typographiques et direction
  const generateHTML = () => {
    const paragraphs = content.split(/\n\s*\n/).filter(Boolean);
    const htmlParagraphs = paragraphs
      .map((p) => {
        const htmlP = p
          .replace(/\u00A0/g, '&nbsp;')
          .replace(/\u202F/g, '&#8239;');
        return `  <p>${htmlP}</p>`;
      })
      .join('\n\n');

    if (isArabic) {
      return `<div dir="rtl" lang="ar" style="font-family: 'Amiri', 'Cairo', serif; text-align: justify; line-height: 1.8;">\n${htmlParagraphs}\n</div>`;
    }
    return `<div lang="fr" style="font-family: 'Fraunces', 'Lora', serif; text-align: justify; line-height: 1.6;">\n${htmlParagraphs}\n</div>`;
  };

  const handleCopyRaw = async () => {
    await navigator.clipboard.writeText(content);
    setCopiedType('raw');
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleCopyHTML = async () => {
    await navigator.clipboard.writeText(generateHTML());
    setCopiedType('html');
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleCopyMarkdown = async () => {
    await navigator.clipboard.writeText(content);
    setCopiedType('md');
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-6 space-y-5"
        dir={isArabic ? 'rtl' : 'ltr'}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {isArabic ? 'تصدير النص المضبوط طباعياً' : 'Exporter le texte typographié'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isArabic
                ? 'خيارات متعددة لنسخ النص، استخراجه بترميز HTML، أو تصديره كملف PDF'
                : 'Choisissez le format idéal selon votre publication'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Aperçu du texte à exporter */}
        <div className="max-h-36 overflow-y-auto p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-700 dark:text-slate-300">
          <p className={`line-clamp-4 leading-relaxed ${isArabic ? 'font-amiri text-sm' : 'font-serif'}`}>
            {content}
          </p>
        </div>

        {/* Grille d'options d'export */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Format Texte Brut */}
          <button
            onClick={handleCopyRaw}
            className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-all text-left cursor-pointer group shadow-xs"
          >
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform">
              <FileText className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                <span>{isArabic ? 'نص خالص' : 'Texte brut'}</span>
                {copiedType === 'raw' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
              </div>
              <span className="text-[11px] text-slate-500 truncate block">
                {isArabic ? 'مع مسافات وعلامات الترقيم' : 'Caractères U+00A0 réels'}
              </span>
            </div>
          </button>

          {/* Format Code HTML */}
          <button
            onClick={handleCopyHTML}
            className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-all text-left cursor-pointer group shadow-xs"
          >
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform">
              <Code className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                <span>{isArabic ? 'كود HTML' : 'HTML enrichi'}</span>
                {copiedType === 'html' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
              </div>
              <span className="text-[11px] text-slate-500 truncate block">
                {isArabic ? 'مع وسوم &nbsp; والاتجاه' : 'Balises <p> et &nbsp;'}
              </span>
            </div>
          </button>

          {/* Format Markdown */}
          <button
            onClick={handleCopyMarkdown}
            className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-all text-left cursor-pointer group shadow-xs"
          >
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform">
              <Copy className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                <span>Markdown</span>
                {copiedType === 'md' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
              </div>
              <span className="text-[11px] text-slate-500 truncate block">
                {isArabic ? 'جاهز للنشر على GitHub / Notion' : 'Pour Notion, Obsidian, web'}
              </span>
            </div>
          </button>

          {/* Impression / Export PDF */}
          <button
            onClick={handlePrint}
            className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-all text-left cursor-pointer group shadow-xs"
          >
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform">
              <Printer className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                <span>{isArabic ? 'طباعة / PDF' : 'Imprimer / PDF'}</span>
              </div>
              <span className="text-[11px] text-slate-500 truncate block">
                {isArabic ? 'تنسيق كتابي مع إخراج احترافي' : 'Feuille de style livre'}
              </span>
            </div>
          </button>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {isArabic ? 'إغلاق' : 'Fermer'}
          </button>
        </div>
      </div>
    </div>
  );
};
