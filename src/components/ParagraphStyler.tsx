import React, { useState } from 'react';
import {
  Sparkles,
  AlignJustify,
  AlignLeft,
  AlignCenter,
  Check,
  Copy,
  Trash2,
  Sliders,
  Star,
  AlertCircle,
  X,
} from 'lucide-react';
import {
  STYLE_TONE_PRESETS,
  VisualParagraphConfig,
  DEFAULT_VISUAL_CONFIG,
  StyleTonePreset,
  transformParagraphInstantly,
  sanitizeTransformedOutput,
} from '../services/paragraphStyling';
import { restyleParagraphWithAI } from '../services/apiService';
import { UseWebSpeechReturn, isArabicText } from '../hooks/useWebSpeech';
import { SpeechControls } from './SpeechControls';
import { DictationButton } from './DictationButton';

interface ParagraphStylerProps {
  currentText?: string;
  speech: UseWebSpeechReturn;
  onSaveFavorite?: (text: string, category: 'correction' | 'style') => void;
}

export const ParagraphStyler: React.FC<ParagraphStylerProps> = ({ speech, onSaveFavorite }) => {
  const [selectedStyleId, setSelectedStyleId] = useState<string>('academique');
  const [customInstructions, setCustomInstructions] = useState<string>('');
  // Au premier affichage, les deux zones sont strictement vides
  const [inputParagraph, setInputParagraph] = useState<string>('');
  const [restyledResult, setRestyledResult] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [transformError, setTransformError] = useState<string | null>(null);

  // États de confirmation discrète « Texte copié » séparés pour chaque zone
  const [copiedSource, setCopiedSource] = useState(false);
  const [copiedResult, setCopiedResult] = useState(false);

  // Configuration visuelle typographique
  const [visualConfig, setVisualConfig] = useState<VisualParagraphConfig>(DEFAULT_VISUAL_CONFIG);

  const selectedPreset: StyleTonePreset =
    STYLE_TONE_PRESETS.find((p) => p.id === selectedStyleId) || STYLE_TONE_PRESETS[0];

  const hasSourceText = inputParagraph.trim().length > 0;
  const hasResultText = restyledResult.trim().length > 0;

  // Transformation instantanée locale uniquement si du texte source est saisi
  const applyInstantStyle = (styleId: string = selectedStyleId) => {
    const trimmed = inputParagraph.trim();
    if (!trimmed) return;
    setTransformError(null);
    const res = transformParagraphInstantly(trimmed, styleId, customInstructions);
    setRestyledResult(sanitizeTransformedOutput(res.restyledText, trimmed));
  };

  const handleSelectPreset = (presetId: string) => {
    setSelectedStyleId(presetId);
    // Ne transformer que si l'utilisateur a saisi du texte et avait déjà lancé une transformation
    if (inputParagraph.trim() && restyledResult.trim()) {
      const trimmed = inputParagraph.trim();
      const res = transformParagraphInstantly(trimmed, presetId, customInstructions);
      setRestyledResult(sanitizeTransformedOutput(res.restyledText, trimmed));
    }
  };

  const handleDeepAIRestyle = async () => {
    const trimmed = inputParagraph.trim();
    if (!trimmed) return;
    setIsProcessing(true);
    setTransformError(null);
    try {
      const response = await restyleParagraphWithAI(
        trimmed,
        selectedStyleId,
        customInstructions
      );
      setRestyledResult(sanitizeTransformedOutput(response.restyledParagraph, trimmed));
    } catch (err: any) {
      console.error(err);
      setTransformError(
        err?.message || 'Une erreur est survenue lors de la transformation du texte.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Actions « Copier » et « Supprimer » indépendantes pour « Paragraphe à transformer »
  const handleCopySource = async () => {
    if (!hasSourceText) return;
    await navigator.clipboard.writeText(inputParagraph);
    setCopiedSource(true);
    setTimeout(() => setCopiedSource(false), 2000);
  };

  const handleClearSource = () => {
    if (!hasSourceText) return;
    setInputParagraph('');
    setCopiedSource(false);
  };

  // Actions « Copier » et « Supprimer » indépendantes pour « Texte transformé »
  const handleCopyResult = async () => {
    if (!hasResultText) return;
    await navigator.clipboard.writeText(restyledResult);
    setCopiedResult(true);
    setTimeout(() => setCopiedResult(false), 2000);
  };

  const handleClearResult = () => {
    if (!hasResultText) return;
    setRestyledResult('');
    setCopiedResult(false);
  };

  // Helper pour les classes de fond papier
  const getPaperClasses = () => {
    switch (visualConfig.paperTheme) {
      case 'parchment':
        return 'bg-[#fbf7ee] text-[#2c2621] border-[#e7dec8] dark:bg-[#25221d] dark:text-[#ede4d3] dark:border-[#3d3830]';
      case 'dark':
        return 'bg-slate-950 text-slate-100 border-slate-800';
      case 'slate':
        return 'bg-slate-900 text-slate-100 border-slate-700';
      case 'classic':
      default:
        return 'bg-white text-slate-900 border-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-800';
    }
  };

  const getFontFamilyClass = () => {
    switch (visualConfig.fontFamily) {
      case 'serif':
        return 'font-serif';
      case 'mono':
        return 'font-mono text-[14px]';
      case 'sans':
      default:
        return 'font-sans';
    }
  };

  const getLineHeightClass = () => {
    switch (visualConfig.lineHeight) {
      case 'tight':
        return 'leading-snug';
      case 'normal':
        return 'leading-normal';
      case 'loose':
        return 'leading-loose';
      case 'relaxed':
      default:
        return 'leading-relaxed';
    }
  };

  const getAlignmentClass = () => {
    switch (visualConfig.alignment) {
      case 'center':
        return 'text-center';
      case 'left':
        return 'text-left';
      case 'justify':
      default:
        return 'text-justify';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 transition-colors">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Titre et introduction */}
        <div>
          <h2 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
            Atelier de Stylisation de Paragraphes
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Ajustez le registre linguistique (tonalité, rythme, précision lexicale) et personnalisez la composition typographique.
          </p>
        </div>

        {/* Grille principale : Paramètres et zone source à gauche, Texte transformé à droite */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Colonne de contrôle (7 cols sur desktop) */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Sélectionneur de registre de ton */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  <span>1. Choisissez un registre d’écriture</span>
                </label>
                <span className="text-[11px] text-slate-500 font-medium">8 styles prédéfinis</span>
              </div>

              {/* Boutons de styles sous forme de grille compacte */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STYLE_TONE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedStyleId === preset.id
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className="block text-xs font-semibold truncate">{preset.name}</span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {preset.badge}
                    </span>
                  </button>
                ))}
              </div>

              {/* Description du style sélectionné */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-xs space-y-1">
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {selectedPreset.name} : {selectedPreset.tagline}
                </p>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                  {selectedPreset.description}
                </p>
              </div>
            </div>

            {/* 2. Zone « Paragraphe à transformer » */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="source-paragraph-textarea"
                  className="text-xs font-semibold text-slate-900 dark:text-white"
                >
                  2. Paragraphe à transformer
                </label>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {copiedSource && (
                    <span
                      role="status"
                      aria-live="polite"
                      className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40"
                    >
                      Texte copié
                    </span>
                  )}

                  <DictationButton
                    onAppendText={(text) =>
                      setInputParagraph(inputParagraph ? `${inputParagraph} ${text}` : text)
                    }
                  />

                  <button
                    type="button"
                    onClick={handleCopySource}
                    disabled={!hasSourceText}
                    title="Copier le paragraphe à transformer"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {copiedSource ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Copier</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearSource}
                    disabled={!hasSourceText}
                    title="Supprimer le paragraphe à transformer"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Supprimer</span>
                  </button>
                </div>
              </div>

              <textarea
                id="source-paragraph-textarea"
                dir={isArabicText(inputParagraph) ? 'rtl' : 'ltr'}
                value={inputParagraph}
                onChange={(e) => {
                  setInputParagraph(e.target.value);
                  if (transformError) setTransformError(null);
                }}
                rows={4}
                className={`w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed ${
                  isArabicText(inputParagraph) ? 'text-right font-sans text-base' : 'font-serif'
                }`}
                placeholder="Saisissez ou collez votre texte à transformer…"
              />

              <div>
                <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                  Consignes stylistiques sur mesure (optionnel) :
                </label>
                <input
                  type="text"
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  placeholder="Ex : Ton plus direct, vouvoiement, phrases courtes…"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => applyInstantStyle(selectedStyleId)}
                  disabled={!hasSourceText || isProcessing}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xs hover:bg-slate-800 dark:hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer active:scale-98"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-500 fill-current" />
                  <span>Transformer</span>
                </button>

                <button
                  type="button"
                  onClick={handleDeepAIRestyle}
                  disabled={isProcessing || !hasSourceText}
                  title="Analyse et reformulation avancée"
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                  <span>{isProcessing ? 'Transformation…' : 'Approfondir par IA'}</span>
                </button>
              </div>
            </div>

            {/* 3. Réglages visuels et typographiques de composition */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
              <label className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-indigo-500" />
                <span>3. Composition typographique du paragraphe</span>
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                {/* Police de caractères */}
                <div>
                  <span className="text-slate-500 block mb-1 text-[11px]">Police :</span>
                  <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
                    <button
                      type="button"
                      onClick={() => setVisualConfig({ ...visualConfig, fontFamily: 'serif' })}
                      className={`flex-1 py-1 rounded text-center text-[11px] font-serif cursor-pointer ${
                        visualConfig.fontFamily === 'serif' ? 'bg-white dark:bg-slate-700 shadow-xs font-bold' : ''
                      }`}
                    >
                      Serif
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisualConfig({ ...visualConfig, fontFamily: 'sans' })}
                      className={`flex-1 py-1 rounded text-center text-[11px] font-sans cursor-pointer ${
                        visualConfig.fontFamily === 'sans' ? 'bg-white dark:bg-slate-700 shadow-xs font-bold' : ''
                      }`}
                    >
                      Sans
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisualConfig({ ...visualConfig, fontFamily: 'mono' })}
                      className={`flex-1 py-1 rounded text-center text-[11px] font-mono cursor-pointer ${
                        visualConfig.fontFamily === 'mono' ? 'bg-white dark:bg-slate-700 shadow-xs font-bold' : ''
                      }`}
                    >
                      Mono
                    </button>
                  </div>
                </div>

                {/* Alinéa (Retrait première ligne) */}
                <div>
                  <span className="text-slate-500 block mb-1 text-[11px]">Alinéa de 1re ligne :</span>
                  <button
                    type="button"
                    onClick={() =>
                      setVisualConfig({
                        ...visualConfig,
                        firstLineIndent: !visualConfig.firstLineIndent,
                      })
                    }
                    className={`w-full py-1.5 px-2 rounded-lg border text-center text-[11px] font-medium transition-colors cursor-pointer ${
                      visualConfig.firstLineIndent
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {visualConfig.firstLineIndent ? '✓ Alinéa (+1.5em)' : 'Sans retrait'}
                  </button>
                </div>

                {/* Alignement */}
                <div>
                  <span className="text-slate-500 block mb-1 text-[11px]">Alignement :</span>
                  <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
                    <button
                      type="button"
                      onClick={() => setVisualConfig({ ...visualConfig, alignment: 'justify' })}
                      title="Justifié"
                      className={`flex-1 py-1 rounded flex justify-center cursor-pointer ${
                        visualConfig.alignment === 'justify' ? 'bg-white dark:bg-slate-700 shadow-xs' : ''
                      }`}
                    >
                      <AlignJustify className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisualConfig({ ...visualConfig, alignment: 'left' })}
                      title="Fer à gauche"
                      className={`flex-1 py-1 rounded flex justify-center cursor-pointer ${
                        visualConfig.alignment === 'left' ? 'bg-white dark:bg-slate-700 shadow-xs' : ''
                      }`}
                    >
                      <AlignLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisualConfig({ ...visualConfig, alignment: 'center' })}
                      title="Centré"
                      className={`flex-1 py-1 rounded flex justify-center cursor-pointer ${
                        visualConfig.alignment === 'center' ? 'bg-white dark:bg-slate-700 shadow-xs' : ''
                      }`}
                    >
                      <AlignCenter className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Interligne */}
                <div>
                  <span className="text-slate-500 block mb-1 text-[11px]">Interligne :</span>
                  <select
                    value={visualConfig.lineHeight}
                    onChange={(e) =>
                      setVisualConfig({
                        ...visualConfig,
                        lineHeight: e.target.value as VisualParagraphConfig['lineHeight'],
                      })
                    }
                    className="w-full py-1 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none"
                  >
                    <option value="tight">Serré (1.35)</option>
                    <option value="normal">Standard (1.5)</option>
                    <option value="relaxed">Aéré (1.75)</option>
                    <option value="loose">Poétique (2.0)</option>
                  </select>
                </div>

                {/* Papier / Thème visuel */}
                <div>
                  <span className="text-slate-500 block mb-1 text-[11px]">Texture Papier :</span>
                  <select
                    value={visualConfig.paperTheme}
                    onChange={(e) =>
                      setVisualConfig({
                        ...visualConfig,
                        paperTheme: e.target.value as VisualParagraphConfig['paperTheme'],
                      })
                    }
                    className="w-full py-1 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none"
                  >
                    <option value="classic">Blanc pur</option>
                    <option value="parchment">Vélin crème / Parchemin</option>
                    <option value="slate">Ardoise moderne</option>
                    <option value="dark">Noir d’encre</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Colonne de droite : Zone « Texte transformé » (5 cols sur desktop) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Texte transformé
              </h3>

              <div className="flex items-center gap-1.5 flex-wrap">
                {copiedResult && (
                  <span
                    role="status"
                    aria-live="polite"
                    className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40"
                  >
                    Texte copié
                  </span>
                )}

                {hasResultText && (
                  <SpeechControls speech={speech} textToSpeak={restyledResult} label="Écouter" />
                )}

                <button
                  type="button"
                  onClick={handleCopyResult}
                  disabled={!hasResultText}
                  title="Copier le texte transformé"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs cursor-pointer transition-colors"
                >
                  {copiedResult ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>Copier</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearResult}
                  disabled={!hasResultText}
                  title="Supprimer le texte transformé"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed shadow-xs cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Supprimer</span>
                </button>

                {onSaveFavorite && hasResultText && (
                  <button
                    type="button"
                    onClick={() => onSaveFavorite(restyledResult, 'style')}
                    title="Enregistrer ce paragraphe transformé dans les favoris"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-medium hover:bg-amber-100 transition-colors cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    <span className="hidden sm:inline">Favori</span>
                  </button>
                )}
              </div>
            </div>

            {/* Affichage séparé en cas d'erreur de transformation (hors du contenu à copier) */}
            {transformError && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{transformError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTransformError(null)}
                  className="p-0.5 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded cursor-pointer"
                  aria-label="Fermer le message d'erreur"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Feuille de résultat « Texte transformé » : affiche exclusivement restyledResult */}
            <div
              dir={isArabicText(restyledResult) ? 'rtl' : 'ltr'}
              className={`min-h-[180px] p-6 sm:p-8 rounded-2xl border shadow-md transition-all ${getPaperClasses()}`}
            >
              {hasResultText ? (
                <div
                  className={`text-base sm:text-lg whitespace-pre-wrap ${getFontFamilyClass()} ${getLineHeightClass()} ${
                    isArabicText(restyledResult) ? 'text-right font-sans' : getAlignmentClass()
                  }`}
                  style={{
                    textIndent:
                      visualConfig.firstLineIndent && !isArabicText(restyledResult) ? '2rem' : '0',
                  }}
                >
                  {restyledResult}
                </div>
              ) : (
                <p className="text-sm text-slate-400 dark:text-slate-500 italic select-none pointer-events-none">
                  Le texte transformé s’affichera ici.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
