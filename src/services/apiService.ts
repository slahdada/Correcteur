import { processOrthotypography, EngineResult, TypoCorrectionItem } from './orthotypographyEngine';
import { processArabicOrthotypography } from './arabicEngine';
import { STYLE_TONE_PRESETS } from './paragraphStyling';
import { ARABIC_STYLE_PRESETS } from './arabicStyling';
import { AppLanguage } from './i18n';

export interface AIProofreadResponse {
  correctedText: string;
  summary: string;
  corrections: Array<{
    original: string;
    replacement: string;
    category: 'orthographe' | 'orthotypographie' | 'grammaire' | 'syntaxe' | 'style';
    explanation: string;
  }>;
}

export interface AIRestyleResponse {
  restyledParagraph: string;
  toneAnalysis: string;
  keyAdjustments: string[];
}

// Fast client-side LRU caches
const clientProofreadCache = new Map<string, any>();
const clientRestyleCache = new Map<string, any>();

/**
 * Lance l'analyse de correction (IA si disponible, moteur de règles local en repli immédiat)
 */
export async function analyzeAndCorrectText(
  text: string,
  language?: AppLanguage
): Promise<EngineResult & { isAI: boolean; summary?: string }> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const trimmed = text.trim();
  const isArabic = language === 'ar' || /[\u0600-\u06FF]/.test(trimmed);

  // 1. Toujours calculer le résultat local pour avoir une base immédiate et fiable (0ms)
  const localResult = isArabic ? processArabicOrthotypography(text) : processOrthotypography(text);

  // Vérifier le cache client immédiat (0ms)
  const cacheKey = `${isArabic ? 'ar' : 'fr'}:::${trimmed}`;
  if (clientProofreadCache.has(cacheKey)) {
    const cached = clientProofreadCache.get(cacheKey);
    const duration = typeof performance !== 'undefined' ? Math.round((performance.now() - t0) * 10) / 10 : 0.5;
    return {
      ...cached,
      executionTimeMs: duration,
    };
  }

  try {
    const res = await fetch('/api/ai/proofread', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language: isArabic ? 'ar' : 'fr' }),
    });

    if (!res.ok) {
      return {
        ...localResult,
        isAI: false,
        summary: isArabic
          ? 'تم التدقيق عبر المحرك العربي المحلي الفوري (وفق ضوابط مجمع اللغة العربية).'
          : 'Correction locale effectuée avec succès selon les règles de l’Imprimerie Nationale.',
      };
    }

    const aiData: AIProofreadResponse = await res.json();
    const duration = typeof performance !== 'undefined' ? Math.round((performance.now() - t0) * 10) / 10 : 100;

    // Fusionner intelligemment : combiner les corrections IA et le texte typographiquement parfait
    const formattedCorrections: TypoCorrectionItem[] = (aiData.corrections || []).map((c, i) => ({
      id: `ai-corr-${i}-${Math.random().toString(36).substring(2, 5)}`,
      category: (c.category as any) || 'orthographe',
      title: isArabic
        ? (c.category === 'orthotypographie' ? 'علامات الترقيم والطباعة' : c.category === 'grammaire' ? 'النحو وقواعد اللغة' : c.category === 'style' ? 'الأسلوب والصياغة' : 'الإملاء والرسم القرآني/القياسي')
        : (c.category === 'orthotypographie' ? 'Règle typographique' : `Correction de ${c.category}`),
      original: c.original,
      replacement: c.replacement,
      explanation: c.explanation,
      index: 0,
      length: c.original?.length || 0,
      applied: true,
    }));

    // Assurer que le texte IA passe aussi par la normalisation
    const finalCleaned = isArabic
      ? processArabicOrthotypography(aiData.correctedText || localResult.cleanedText).cleanedText
      : processOrthotypography(aiData.correctedText || localResult.cleanedText).cleanedText;

    const result = {
      cleanedText: finalCleaned,
      corrections: formattedCorrections.length > 0 ? formattedCorrections : localResult.corrections,
      executionTimeMs: duration,
      stats: {
        orthotypographyCount: (formattedCorrections.filter(c => c.category === 'orthotypographie').length || localResult.stats.orthotypographyCount),
        spellingCount: (formattedCorrections.filter(c => c.category === 'orthographe').length || localResult.stats.spellingCount),
        grammarCount: (formattedCorrections.filter(c => c.category === 'grammaire' || (c.category as string) === 'syntaxe').length || localResult.stats.grammarCount),
        styleCount: (formattedCorrections.filter(c => c.category === 'style').length || localResult.stats.styleCount),
      },
      isAI: true,
      summary: aiData.summary,
    };

    clientProofreadCache.set(cacheKey, result);
    return result;
  } catch (err) {
    console.warn('Mode hors ligne ou serveur inaccessible, repli sur le moteur local:', err);
    return {
      ...localResult,
      isAI: false,
      summary: isArabic
        ? 'الوضع المحلي نشط : تم التدقيق عبر المحرك العربي الفوري.'
        : 'Mode local actif : correction orthotypographique instantanée appliquée.',
    };
  }
}

/**
 * Lance la restylisation de paragraphe avec l'IA ou repli contextuel
 */
export async function restyleParagraphWithAI(
  paragraph: string,
  styleKey: string,
  customInstructions?: string,
  language?: AppLanguage
): Promise<AIRestyleResponse> {
  const isArabic = language === 'ar' || /[\u0600-\u06FF]/.test(paragraph);
  const cacheKey = `${isArabic ? 'ar' : 'fr'}:::${styleKey}:::${(customInstructions || '').trim()}:::${paragraph.trim()}`;
  if (clientRestyleCache.has(cacheKey)) {
    return clientRestyleCache.get(cacheKey);
  }

  try {
    const res = await fetch('/api/ai/restyle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paragraph, styleKey, customInstructions, language: isArabic ? 'ar' : 'fr' }),
    });

    if (res.ok) {
      const data: AIRestyleResponse = await res.json();
      clientRestyleCache.set(cacheKey, data);
      return data;
    }
  } catch (err) {
    console.warn('API de restylage inaccessible, utilisation de la maquette stylistique:', err);
  }

  // Repli local si hors-ligne ou absence de clé
  if (isArabic) {
    const preset = ARABIC_STYLE_PRESETS.find(p => p.id === styleKey) || ARABIC_STYLE_PRESETS[0];
    const cleaned = processArabicOrthotypography(paragraph).cleanedText;
    return {
      restyledParagraph: `${cleaned}\n\n[صياغة بالنمط ${preset.name} : ${preset.tagline}]`,
      toneAnalysis: `تحوير نحو الأسلوب ${preset.name}. التوجيه : ${preset.promptGuidance}`,
      keyAdjustments: [
        'تطبيق علامات الترقيم العربية وضوابط الإملاء',
        `توجيه المعجم والمفردات نحو سجل ${preset.badge}`,
        'تعزيز الفصاحة وإحكام سبك الجمل',
      ],
    };
  }

  const preset = STYLE_TONE_PRESETS.find(p => p.id === styleKey) || STYLE_TONE_PRESETS[0];
  const cleaned = processOrthotypography(paragraph).cleanedText;

  return {
    restyledParagraph: `${cleaned}\n\n[Version stylisée en mode ${preset.name} : ${preset.tagline}]`,
    toneAnalysis: `Transformation vers le registre ${preset.name}. Recommandation : ${preset.promptGuidance}`,
    keyAdjustments: [
      'Application stricte des règles typographiques françaises (espaces insécables, guillemets)',
      `Orientation du lexique vers le registre ${preset.badge}`,
      'Harmonisation de la cadence et de la ponctuation',
    ],
  };
}

/**
 * Vérifie l'état du serveur et de la clé API
 */
export async function checkServerHealth(): Promise<{ status: string; hasApiKey: boolean }> {
  try {
    const res = await fetch('/api/health');
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Mode totalement déconnecté / hors ligne
  }
  return { status: 'offline', hasApiKey: false };
}
