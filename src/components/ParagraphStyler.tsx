import React, { useState } from 'react';
import {
  Sparkles,
  Type,
  AlignJustify,
  AlignLeft,
  AlignCenter,
  Palette,
  Check,
  Copy,
  Sliders,
  RefreshCw,
  BookOpen,
  Star,
} from 'lucide-react';
import {
  STYLE_TONE_PRESETS,
  VisualParagraphConfig,
  DEFAULT_VISUAL_CONFIG,
  StyleTonePreset,
  transformParagraphInstantly,
} from '../services/paragraphStyling';
import { restyleParagraphWithAI } from '../services/apiService';
import { UseWebSpeechReturn, isArabicText } from '../hooks/useWebSpeech';
import { SpeechControls } from './SpeechControls';
import { DictationButton } from './DictationButton';

interface ParagraphStylerProps {
  currentText: string;
  speech: UseWebSpeechReturn;
  onSaveFavorite?: (text: string, category: 'correction' | 'style') => void;
}

export const ParagraphStyler: React.FC<ParagraphStylerProps> = ({ currentText, speech, onSaveFavorite }) => {
  const [selectedStyleId, setSelectedStyleId] = useState<string>('academique');
  const [customInstructions, setCustomInstructions] = useState<string>('');
  const [inputParagraph, setInputParagraph] = useState<string>(() => {
    return (
      currentText ||
      'Notre équipe a constaté que les résultats du premier trimestre sont plutôt encourageants, même si certains retards de livraison ont pu mécontenter quelques clients importants. Il faudrait qu’on mette en place de nouveaux processus pour aller plus vite.'
    );
  });
  const [restyledResult, setRestyledResult] = useState<string>('');
  const [toneAnalysis, setToneAnalysis] = useState<string>('');
  const [keyAdjustments, setKeyAdjustments] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  // Configuration visuelle typographique
  const [visualConfig, setVisualConfig] = useState<VisualParagraphConfig>(DEFAULT_VISUAL_CONFIG);
  const [latencyMs, setLatencyMs] = useState<number>(0.1);

  const selectedPreset: StyleTonePreset =
    STYLE_TONE_PRESETS.find((p) => p.id === selectedStyleId) || STYLE_TONE_PRESETS[0];

  // Transformation instantanée locale (0 ms)
  const applyInstantStyle = (styleId: string = selectedStyleId) => {
    if (!inputParagraph.trim()) return;
    const res = transformParagraphInstantly(inputParagraph, styleId);
    setRestyledResult(res.restyledText);
    setToneAnalysis(res.toneAnalysis);
    setKeyAdjustments(res.keyAdjustments);
    setLatencyMs(res.executionTimeMs);
  };

  // Restylage initial
  React.useEffect(() => {
    if (!restyledResult && inputParagraph) {
      applyInstantStyle(selectedStyleId);
    }
  }, []);

  const handleSelectPreset = (presetId: string) => {
    setSelectedStyleId(presetId);
    applyInstantStyle(presetId);
  };

  const handleDeepAIRestyle = async () => {
    if (!inputParagraph.trim()) return;
    setIsProcessing(true);
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const response = await restyleParagraphWithAI(
        inputParagraph,
        selectedStyleId,
        customInstructions
      );
      setRestyledResult(response.restyledParagraph);
      setToneAnalysis(response.toneAnalysis);
      setKeyAdjustments(response.keyAdjustments || []);
      setLatencyMs(typeof performance !== 'undefined' ? Math.round((performance.now() - t0) * 10) / 10 : 300);
    } catch (err) {
      console.error(err);
      applyInstantStyle();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopyStyled = async () => {
    const textToCopy = restyledResult || inputParagraph;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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

  // Helper pour la police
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

  // Helper pour l'interligne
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

  // Helper pour l'alignement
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

  const previewText = restyledResult || inputParagraph;
  const firstLetter = previewText.trim().charAt(0) || '';
  const remainingText = previewText.trim().slice(1);

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 transition-colors">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Titre et introduction */}
        <div>
          <h2 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
            Atelier de Stylisation de Paragraphes
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Ajustez le registre linguistique (tonalité, rythme, précision lexicale) et personnalisez la composition typographique (lettrine, alinéa, justification, papier).
          </p>
        </div>

        {/* Grille principale : Paramètres de style à gauche, Prévisualisation à droite */}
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

            {/* 2. Paragraphe source & Consignes additionnelles */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-900 dark:text-white block">
                  2. Paragraphe à transformer
                </label>
                <DictationButton onAppendText={(text) => setInputParagraph(inputParagraph ? `${inputParagraph} ${text}` : text)} />
              </div>

              <textarea
                dir={isArabicText(inputParagraph) ? 'rtl' : 'ltr'}
                value={inputParagraph}
                onChange={(e) => {
                  setInputParagraph(e.target.value);
                }}
                rows={4}
                className={`w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed ${
                  isArabicText(inputParagraph) ? 'text-right font-sans text-base' : 'font-serif'
                }`}
                placeholder="Entrez le paragraphe à styliser…"
              />

              <div>
                <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                  Consignes stylistiques sur mesure (optionnel) :
                </label>
                <input
                  type="text"
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  placeholder="Ex : Utiliser des analogies maritimes, ton plus direct, 2 phrases maximum…"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => applyInstantStyle(selectedStyleId)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xs hover:bg-slate-800 dark:hover:bg-slate-100 transition-all cursor-pointer active:scale-98"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-500 fill-current" />
                  <span>Appliquer le style (instantané · 0ms)</span>
                </button>

                <button
                  onClick={handleDeepAIRestyle}
                  disabled={isProcessing || !inputParagraph.trim()}
                  title="Analyse et reformulation avancée avec Gemini"
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                  <span>{isProcessing ? 'IA…' : 'Approfondir par IA'}</span>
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
                      onClick={() => setVisualConfig({ ...visualConfig, fontFamily: 'serif' })}
                      className={`flex-1 py-1 rounded text-center text-[11px] font-serif ${
                        visualConfig.fontFamily === 'serif' ? 'bg-white dark:bg-slate-700 shadow-xs font-bold' : ''
                      }`}
                    >
                      Serif
                    </button>
                    <button
                      onClick={() => setVisualConfig({ ...visualConfig, fontFamily: 'sans' })}
                      className={`flex-1 py-1 rounded text-center text-[11px] font-sans ${
                        visualConfig.fontFamily === 'sans' ? 'bg-white dark:bg-slate-700 shadow-xs font-bold' : ''
                      }`}
                    >
                      Sans
                    </button>
                    <button
                      onClick={() => setVisualConfig({ ...visualConfig, fontFamily: 'mono' })}
                      className={`flex-1 py-1 rounded text-center text-[11px] font-mono ${
                        visualConfig.fontFamily === 'mono' ? 'bg-white dark:bg-slate-700 shadow-xs font-bold' : ''
                      }`}
                    >
                      Mono
                    </button>
                  </div>
                </div>

                {/* Lettrine (Drop cap) */}
                <div>
                  <span className="text-slate-500 block mb-1 text-[11px]">Lettrine (Drop Cap) :</span>
                  <button
                    onClick={() => setVisualConfig({ ...visualConfig, dropCap: !visualConfig.dropCap })}
                    className={`w-full py-1.5 px-2 rounded-lg border text-center text-[11px] font-medium transition-colors cursor-pointer ${
                      visualConfig.dropCap
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {visualConfig.dropCap ? '✓ Lettrine active' : 'Sans lettrine'}
                  </button>
                </div>

                {/* Alinéa (Retrait première ligne) */}
                <div>
                  <span className="text-slate-500 block mb-1 text-[11px]">Alinéa de 1re ligne :</span>
                  <button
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
                      onClick={() => setVisualConfig({ ...visualConfig, alignment: 'justify' })}
                      title="Justifié avec césures"
                      className={`flex-1 py-1 rounded flex justify-center ${
                        visualConfig.alignment === 'justify' ? 'bg-white dark:bg-slate-700 shadow-xs' : ''
                      }`}
                    >
                      <AlignJustify className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setVisualConfig({ ...visualConfig, alignment: 'left' })}
                      title="Fer à gauche"
                      className={`flex-1 py-1 rounded flex justify-center ${
                        visualConfig.alignment === 'left' ? 'bg-white dark:bg-slate-700 shadow-xs' : ''
                      }`}
                    >
                      <AlignLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setVisualConfig({ ...visualConfig, alignment: 'center' })}
                      title="Centré"
                      className={`flex-1 py-1 rounded flex justify-center ${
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
                        lineHeight: e.target.value as any,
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
                        paperTheme: e.target.value as any,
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

          {/* Colonne de prévisualisation typographique (5 cols sur desktop) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Rendu typographique en direct
                </h3>
                {latencyMs > 0 && (
                  <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-medium">
                    ⚡ {latencyMs < 1000 ? `${latencyMs} ms` : `${(latencyMs / 1000).toFixed(2)} s`}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <SpeechControls speech={speech} textToSpeak={previewText} label="Écouter" />
                <button
                  onClick={handleCopyStyled}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 shadow-xs cursor-pointer transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copié !' : 'Copier'}</span>
                </button>

                {onSaveFavorite && (
                  <button
                    onClick={() => onSaveFavorite(previewText, 'style')}
                    title="Enregistrer ce paragraphe stylisé dans les favoris"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-medium hover:bg-amber-100 transition-colors cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    <span className="hidden sm:inline">Favori</span>
                  </button>
                )}
              </div>
            </div>

            {/* Feuille de composition typographique */}
            <div
              dir={isArabicText(previewText) ? 'rtl' : 'ltr'}
              className={`p-6 sm:p-8 rounded-2xl border shadow-md transition-all ${getPaperClasses()}`}
            >
              <div
                className={`text-base sm:text-lg ${getFontFamilyClass()} ${getLineHeightClass()} ${
                  isArabicText(previewText) ? 'text-right font-sans' : getAlignmentClass()
                }`}
                style={{
                  textIndent: visualConfig.firstLineIndent && !visualConfig.dropCap && !isArabicText(previewText) ? '2rem' : '0',
                }}
              >
                {visualConfig.dropCap && !isArabicText(previewText) ? (
                  <p>
                    <span
                      className="float-left text-5xl sm:text-6xl font-bold font-serif leading-none mr-3 mt-1 select-none"
                      style={{ color: visualConfig.dropCapColor }}
                    >
                      {firstLetter}
                    </span>
                    {remainingText}
                  </p>
                ) : (
                  <p>{previewText}</p>
                )}
              </div>
            </div>

            {/* Note d'analyse stylistique si disponible */}
            {toneAnalysis && (
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                <span className="font-semibold text-indigo-600 dark:text-indigo-400 block">
                  Analyse de la transformation
                </span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {toneAnalysis}
                </p>
                {keyAdjustments.length > 0 && (
                  <ul className="list-disc list-inside space-y-1 text-slate-500 dark:text-slate-400 pt-1">
                    {keyAdjustments.map((adj, i) => (
                      <li key={i}>{adj}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
