import React, { useState } from 'react';

import { X, Copy, Check, Printer, Code, FileText } from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  text: string;
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, text }) => {
  const [copiedType, setCopiedType] = useState<string | null>(null);

  if (!isOpen) return null;

  const content = text || 'Aucun texte à exporter.';

  // Format HTML avec vraies entités typographiques
  const generateHTML = () => {
    const paragraphs = content.split(/\n\s*\n/).filter(Boolean);
    return paragraphs
      .map((p) => {
        // Convertit les espaces insécables en entités HTML &nbsp;
        const htmlP = p
          .replace(/\u00A0/g, '&nbsp;')
          .replace(/\u202F/g, '&#8239;');
        return `<p>${htmlP}</p>`;
      })
      .join('\n\n');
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
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Exporter le texte typographié
            </h3>
            <p className="text-xs text-slate-500">
              Choisissez le format d’export adapté à votre publication
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {/* Option 1 : Texte brut Unicode */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-indigo-500 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Texte brut Unicode</h4>
                <p className="text-[11px] text-slate-500">Contient les véritables espaces insécables U+00A0 et ligatures</p>
              </div>
            </div>
            <button
              onClick={handleCopyRaw}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            >
              {copiedType === 'raw' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedType === 'raw' ? 'Copié' : 'Copier'}</span>
            </button>
          </div>

          {/* Option 2 : HTML avec entités &nbsp; */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Code className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">HTML enrichi</h4>
                <p className="text-[11px] text-slate-500">Paragraphes &lt;p&gt; et entités web standard &amp;nbsp; et &amp;#8239;</p>
              </div>
            </div>
            <button
              onClick={handleCopyHTML}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
            >
              {copiedType === 'html' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedType === 'html' ? 'Copié' : 'Copier HTML'}</span>
            </button>
          </div>

          {/* Option 3 : Impression / PDF Typographique */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Printer className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Impression & Enregistrement PDF</h4>
                <p className="text-[11px] text-slate-500">Mise en page éditoriale de livre avec marges et polices de haute tenue</p>
              </div>
            </div>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimer / PDF</span>
            </button>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
