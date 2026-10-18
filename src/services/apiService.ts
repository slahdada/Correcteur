import { processOrthotypography, EngineResult, TypoCorrectionItem } from './orthotypographyEngine';
import { STYLE_TONE_PRESETS, transformParagraphInstantly, sanitizeTransformedOutput } from './paragraphStyling';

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
  executionTimeMs: number;
  adjustmentsCount: number;
  isAI: boolean;
  unchanged?: boolean;
}

interface LanguageToolMatch {
  message: string;
  shortMessage?: string;
  offset: number;
  length: number;
  replacements: Array<{ value: string }>;
  rule?: {
    id: string;
    description: string;
    issueType: string;
    category?: {
      id: string;
      name: string;
    };
  };
}

// Fast client-side LRU caches
const clientProofreadCache = new Map<string, EngineResult & { isAI: boolean; summary?: string }>();
const clientRestyleCache = new Map<string, AIRestyleResponse>();

export class ProofreadServiceError extends Error {
  code: string;
  statusCode?: number;
  constructor(message: string, code = 'ERROR', statusCode?: number) {
    super(message);
    this.name = 'ProofreadServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Moteur hybride autonome (LanguageTool API + Moteur Grammatical & Orthotypographique Local)
 * Fonctionne sur Vercel sans serveur Express ni clé API, ainsi qu'en mode hors-ligne.
 */
async function proofreadWithLanguageToolAndLocal(
  rawText: string,
  t0: number
): Promise<EngineResult & { isAI: boolean; summary: string }> {
  const trimmedRaw = rawText.trim();
  if (clientProofreadCache.has(trimmedRaw)) {
    const cached = clientProofreadCache.get(trimmedRaw)!;
    const duration = typeof performance !== 'undefined' ? Math.max(1, Math.round(performance.now() - t0)) : 5;
    return {
      ...cached,
      executionTimeMs: duration,
      summary: cached.summary || 'Correction appliquée avec succès.',
    };
  }

  // 1. Première passe : moteur grammatical, conjugaison et orthotypographique local
  const localFirstPass = processOrthotypography(rawText);
  let workingText = localFirstPass.cleanedText;
  const collectedCorrections: TypoCorrectionItem[] = [...localFirstPass.corrections];

  // Fonction utilitaire pour choisir la meilleure suggestion LanguageTool (préserve le pluriel si déterminant pluriel)
  const selectBestReplacement = (originalFragment: string, replacements: Array<{ value: string }>): string => {
    if (!replacements || replacements.length === 0) return originalFragment;
    const pluralDetMatch = originalFragment.match(
      /^(les|des|ces|mes|tes|ses|nos|vos|leurs|plusieurs|quelques)\s+/i
    );
    if (pluralDetMatch) {
      const detLower = pluralDetMatch[1].toLowerCase();
      const pluralCandidate = replacements.find((r) =>
        r.value.toLowerCase().startsWith(`${detLower} `)
      );
      if (pluralCandidate) {
        return pluralCandidate.value;
      }
    }
    return replacements[0].value;
  };

  // 2. Deuxième passe : API linguistique française LanguageTool (HTTPS CORS public, sans clé requise)
  let usedLanguageTool = false;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const ltRes = await fetch('https://api.languagetool.org/v2/check', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({
        text: workingText,
        language: 'fr',
      }).toString(),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (ltRes.ok) {
      const ltData = await ltRes.json();
      const matches: LanguageToolMatch[] = Array.isArray(ltData?.matches) ? ltData.matches : [];
      usedLanguageTool = true;

      // Filtrer les correspondances pertinentes ayant au moins une suggestion de remplacement
      const validMatches = matches.filter((m) => {
        if (!m.replacements || m.replacements.length === 0 || m.length <= 0) return false;
        const originalFragment = workingText.slice(m.offset, m.offset + m.length);
        const bestReplacement = selectBestReplacement(originalFragment, m.replacements);
        if (!bestReplacement || originalFragment === bestReplacement) return false;

        // Éviter que LanguageTool ne signale à tort une espace insécable déjà conforme
        if (
          m.rule?.id === 'FRENCH_WHITESPACE' &&
          (originalFragment.includes('\u00A0') || originalFragment.includes('\u202F'))
        ) {
          return false;
        }
        return true;
      });

      // Éliminer les chevauchements éventuels (tri croissant par offset)
      validMatches.sort((a, b) => a.offset - b.offset);
      const nonOverlapping: LanguageToolMatch[] = [];
      let lastEnd = -1;
      for (const m of validMatches) {
        if (m.offset >= lastEnd) {
          nonOverlapping.push(m);
          lastEnd = m.offset + m.length;
        }
      }

      // Appliquer les remplacements de la fin vers le début pour préserver les index exacts
      const descendingMatches = [...nonOverlapping].sort((a, b) => b.offset - a.offset);
      const ltItems: TypoCorrectionItem[] = [];

      for (const m of descendingMatches) {
        const originalFragment = workingText.slice(m.offset, m.offset + m.length);
        const bestReplacement = selectBestReplacement(originalFragment, m.replacements);

        workingText =
          workingText.slice(0, m.offset) +
          bestReplacement +
          workingText.slice(m.offset + m.length);

        const catId = (m.rule?.category?.id || '').toUpperCase();
        const issueType = (m.rule?.issueType || '').toLowerCase();

        let category: TypoCorrectionItem['category'] = 'grammaire';
        if (catId.includes('TYPO') || catId.includes('PUNCTUATION') || issueType === 'typographical') {
          category = 'orthotypographie';
        } else if (catId.includes('SPELL') || catId === 'TYPOS' || issueType === 'misspelling') {
          category = 'orthographe';
        } else if (catId.includes('STYLE') || catId.includes('REDUNDANCY') || issueType === 'style') {
          category = 'style';
        }

        ltItems.unshift({
          id: `lt-${m.offset}-${Math.random().toString(36).substring(2, 6)}`,
          category,
          title: m.shortMessage || m.rule?.description || 'Correction grammaticale et lexicale',
          original: originalFragment,
          replacement: bestReplacement,
          explanation: m.message,
          ruleCitation: m.rule?.category?.name || 'Analyse linguistique française',
          index: m.offset,
          length: m.length,
          applied: true,
        });
      }

      collectedCorrections.push(...ltItems);
    }
  } catch {
    // En mode hors-ligne ou si LanguageTool est inaccessible, on conserve intégralement le résultat du moteur local
  }

  // 3. Passe finale de normalisation orthotypographique (apostrophes courbes, espaces insécables)
  const finalPass = processOrthotypography(workingText);
  const finalCleaned = finalPass.cleanedText;

  for (const extraCorr of finalPass.corrections) {
    const alreadyRecorded = collectedCorrections.some(
      (c) => c.original === extraCorr.original && c.replacement === extraCorr.replacement
    );
    if (!alreadyRecorded) {
      collectedCorrections.push(extraCorr);
    }
  }

  const rawDuration = typeof performance !== 'undefined' ? performance.now() - t0 : 80;
  const duration = Math.max(1, Math.round(rawDuration));

  const stats = {
    orthotypographyCount: collectedCorrections.filter((c) => c.category === 'orthotypographie').length,
    spellingCount: collectedCorrections.filter((c) => c.category === 'orthographe').length,
    grammarCount: collectedCorrections.filter((c) => c.category === 'grammaire').length,
    styleCount: collectedCorrections.filter((c) => c.category === 'style').length,
  };

  const totalCount = collectedCorrections.length;
  const summary =
    totalCount > 0
      ? `${totalCount} correction${totalCount > 1 ? 's' : ''} appliquée${totalCount > 1 ? 's' : ''} (${
          usedLanguageTool ? 'analyse linguistique complète & ' : ''
        }règles de l’Imprimerie nationale).`
      : 'Aucune faute détectée : votre texte respecte les règles grammaticales et orthotypographiques françaises.';

  const computedResult = {
    cleanedText: finalCleaned,
    corrections: collectedCorrections,
    executionTimeMs: duration,
    stats,
    isAI: usedLanguageTool,
    summary,
  };
  clientProofreadCache.set(trimmedRaw, computedResult);
  return computedResult;
}

/**
 * Lance l'analyse de correction complète (Serveur IA Gemini -> Repli transparent LanguageTool + Moteur Local sur Vercel)
 */
export async function analyzeAndCorrectText(
  text: string
): Promise<EngineResult & { isAI: boolean; summary?: string }> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new ProofreadServiceError('Veuillez saisir ou coller un texte à corriger.', 'EMPTY_INPUT');
  }

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  // Vérifier le cache client immédiat
  if (clientProofreadCache.has(trimmed)) {
    const cached = clientProofreadCache.get(trimmed)!;
    const duration = typeof performance !== 'undefined' ? Math.max(1, Math.round(performance.now() - t0)) : 5;
    return {
      ...cached,
      executionTimeMs: duration,
    };
  }

  // 1. Tenter l'appel au serveur backend (/api/ai/proofread) s'il est disponible
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const res = await fetch('/api/ai/proofread', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: trimmed }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (res.ok) {
      const aiData: AIProofreadResponse = await res.json();
      if (aiData && typeof aiData.correctedText === 'string' && aiData.correctedText.trim()) {
        const rawDuration = typeof performance !== 'undefined' ? performance.now() - t0 : 150;
        const duration = Math.max(1, Math.round(rawDuration));

        // Fusionner avec la normalisation orthotypographique locale pour garantir les espaces insécables et ligatures
        const localNormalized = processOrthotypography(aiData.correctedText);
        const finalCleaned = localNormalized.cleanedText;

        const formattedCorrections: TypoCorrectionItem[] = (aiData.corrections || []).map((c, i) => ({
          id: `ai-corr-${i}-${Math.random().toString(36).substring(2, 6)}`,
          category: (c.category?.toLowerCase() === 'syntaxe'
            ? 'grammaire'
            : (c.category?.toLowerCase() as TypoCorrectionItem['category'])) || 'orthographe',
          title:
            c.category === 'orthotypographie'
              ? 'Règle orthotypographique'
              : `Correction (${c.category || 'grammaire'})`,
          original: c.original,
          replacement: c.replacement,
          explanation: c.explanation,
          index: 0,
          length: c.original?.length || 0,
          applied: true,
        }));

        // Ajouter les corrections locales non déjà présentes dans la liste IA
        const preLocal = processOrthotypography(trimmed);
        for (const loc of preLocal.corrections) {
          const exists = formattedCorrections.some(
            (fc) => fc.original === loc.original && fc.replacement === loc.replacement
          );
          if (!exists) {
            formattedCorrections.push(loc);
          }
        }

        const result = {
          cleanedText: finalCleaned,
          corrections: formattedCorrections,
          executionTimeMs: duration,
          stats: {
            orthotypographyCount: formattedCorrections.filter((c) => c.category === 'orthotypographie').length,
            spellingCount: formattedCorrections.filter((c) => c.category === 'orthographe').length,
            grammarCount: formattedCorrections.filter((c) => c.category === 'grammaire').length,
            styleCount: formattedCorrections.filter((c) => c.category === 'style').length,
          },
          isAI: true,
          summary:
            aiData.summary ||
            'Correction linguistique et mise en conformité typographique effectuées avec succès.',
        };

        clientProofreadCache.set(trimmed, result);
        return result;
      }
    }
  } catch {
    // Sur Vercel (statique sans serveur Express) ou hors-ligne, bascule transparente vers le moteur hybride ci-dessous
  }

  // 2. Repli automatique sans erreur bloquante : LanguageTool + Moteur Grammatical & Orthotypographique Local
  const fallbackResult = await proofreadWithLanguageToolAndLocal(trimmed, t0);
  clientProofreadCache.set(trimmed, fallbackResult);
  return fallbackResult;
}

/**
 * Exécution directe du moteur grammatical et typographique local
 */
export function executeLocalTypographyClean(
  text: string
): EngineResult & { isAI: boolean; summary: string } {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const res = processOrthotypography(text.trim());
  const rawDuration = typeof performance !== 'undefined' ? performance.now() - t0 : 2;
  const duration = Math.max(1, Math.round(rawDuration));
  return {
    ...res,
    executionTimeMs: duration,
    isAI: false,
    summary:
      res.corrections.length > 0
        ? `${res.corrections.length} correction${res.corrections.length > 1 ? 's' : ''} grammaticale${
            res.corrections.length > 1 ? 's' : ''
          } et typographique${res.corrections.length > 1 ? 's' : ''} appliquée${
            res.corrections.length > 1 ? 's' : ''
          }.`
        : 'Aucune irrégularité détectée.',
  };
}

/**
 * Lance la restylisation de paragraphe avec l'IA ou repli stylistique complet sur Vercel
 */
export async function restyleParagraphWithAI(
  paragraph: string,
  styleKey: string,
  customInstructions?: string
): Promise<AIRestyleResponse> {
  const trimmedInput = paragraph.trim();
  if (!trimmedInput) {
    throw new ProofreadServiceError(
      'Veuillez saisir ou coller un paragraphe à transformer.',
      'EMPTY_INPUT'
    );
  }

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const cacheKey = `${styleKey}:::${(customInstructions || '').trim()}:::${trimmedInput}`;
  if (clientRestyleCache.has(cacheKey)) {
    const cached = clientRestyleCache.get(cacheKey)!;
    const duration =
      typeof performance !== 'undefined' ? Math.max(1, Math.round(performance.now() - t0)) : 5;
    return {
      ...cached,
      executionTimeMs: duration,
    };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const res = await fetch('/api/ai/restyle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paragraph: trimmedInput,
        styleKey,
        customInstructions: customInstructions?.trim() || undefined,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && typeof data.restyledParagraph === 'string' && data.restyledParagraph.trim()) {
        let finalParagraph = sanitizeTransformedOutput(
          processOrthotypography(data.restyledParagraph).cleanedText,
          trimmedInput
        );

        // Si le modèle renvoie le texte identique, appliquer également les règles locales du registre
        if (finalParagraph === trimmedInput) {
          finalParagraph = transformParagraphInstantly(
            finalParagraph,
            styleKey,
            customInstructions
          ).restyledText;
        }

        const duration =
          typeof performance !== 'undefined'
            ? Math.max(1, Math.round(performance.now() - t0))
            : 120;
        const unchanged = finalParagraph === trimmedInput;
        const aiResult: AIRestyleResponse = {
          restyledParagraph: finalParagraph,
          toneAnalysis: data.toneAnalysis || '',
          keyAdjustments: Array.isArray(data.keyAdjustments) ? data.keyAdjustments : [],
          executionTimeMs: duration,
          adjustmentsCount: unchanged
            ? 0
            : Math.max(1, Array.isArray(data.keyAdjustments) ? data.keyAdjustments.length : 1),
          isAI: true,
          unchanged,
        };
        clientRestyleCache.set(cacheKey, aiResult);
        return aiResult;
      }
    }
  } catch {
    // Repli transparent sur Vercel ou hors-ligne
  }

  // Repli intelligent : corrige d'abord les fautes via LanguageTool + moteur local, puis transforme le style
  const corrected = await proofreadWithLanguageToolAndLocal(trimmedInput, t0);
  const styled = transformParagraphInstantly(
    corrected.cleanedText,
    styleKey,
    customInstructions
  );
  const preset = STYLE_TONE_PRESETS.find((p) => p.id === styleKey) || STYLE_TONE_PRESETS[0];
  const duration =
    typeof performance !== 'undefined' ? Math.max(1, Math.round(performance.now() - t0)) : 50;
  const unchanged = styled.restyledText === trimmedInput;
  const styleChanged = styled.restyledText !== corrected.cleanedText;
  const totalAdjustments =
    corrected.corrections.length + (styleChanged ? 1 : 0);

  const fallbackResponse: AIRestyleResponse = {
    restyledParagraph: styled.restyledText,
    toneAnalysis: `Transformation stylistique vers le registre ${preset.name} (${preset.tagline}).`,
    keyAdjustments: styled.keyAdjustments,
    executionTimeMs: duration,
    adjustmentsCount: unchanged ? 0 : Math.max(1, totalAdjustments),
    isAI: corrected.isAI,
    unchanged,
  };

  clientRestyleCache.set(cacheKey, fallbackResponse);
  return fallbackResponse;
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
    // Mode statique Vercel ou hors-ligne
  }
  return { status: 'standalone', hasApiKey: false };
}
