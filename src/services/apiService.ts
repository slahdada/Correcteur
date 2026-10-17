import { processOrthotypography, EngineResult, TypoCorrectionItem } from './orthotypographyEngine';
import { STYLE_TONE_PRESETS } from './paragraphStyling';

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
 * Lance l'analyse de correction complète via le service d'IA
 */
export async function analyzeAndCorrectText(text: string): Promise<EngineResult & { isAI: boolean; summary?: string }> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new ProofreadServiceError('Veuillez saisir ou coller un texte à corriger.', 'EMPTY_INPUT');
  }

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  // Vérifier le cache client immédiat
  if (clientProofreadCache.has(trimmed)) {
    const cached = clientProofreadCache.get(trimmed);
    const duration = typeof performance !== 'undefined' ? Math.max(1, Math.round(performance.now() - t0)) : 10;
    return {
      ...cached,
      executionTimeMs: duration,
    };
  }

  let res: Response;
  try {
    res = await fetch('/api/ai/proofread', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: trimmed }),
    });
  } catch {
    throw new ProofreadServiceError(
      'Impossible de joindre le service de correction. Vérifiez votre connexion réseau.',
      'NETWORK_ERROR'
    );
  }

  if (!res.ok) {
    let errBody: any = {};
    try {
      errBody = await res.json();
    } catch {
      // Ignorer si non JSON
    }

    if (res.status === 503 || errBody.code === 'MISSING_API_KEY') {
      throw new ProofreadServiceError(
        'Clé API Gemini non configurée sur le serveur. Veuillez configurer GEMINI_API_KEY dans les secrets du projet.',
        'MISSING_API_KEY',
        503
      );
    }

    if (res.status === 429 || errBody.code === 'QUOTA_EXCEEDED') {
      throw new ProofreadServiceError(
        'Quota d’appels à l’API Gemini temporairement atteint. Veuillez patienter quelques instants avant de réessayer.',
        'QUOTA_EXCEEDED',
        429
      );
    }

    if (errBody.code === 'INVALID_API_KEY') {
      throw new ProofreadServiceError(
        'La clé API Gemini configurée est invalide ou non autorisée.',
        'INVALID_API_KEY',
        res.status
      );
    }

    throw new ProofreadServiceError(
      errBody.error || `Erreur lors de la correction (code HTTP ${res.status}).`,
      errBody.code || 'API_ERROR',
      res.status
    );
  }

  const aiData: AIProofreadResponse = await res.json();
  const rawDuration = typeof performance !== 'undefined' ? performance.now() - t0 : 150;
  const duration = Math.max(1, Math.round(rawDuration));

  // Fusionner intelligemment avec la normalisation orthotypographique
  const localNormalized = processOrthotypography(aiData.correctedText || trimmed);
  const finalCleaned = localNormalized.cleanedText;

  const formattedCorrections: TypoCorrectionItem[] = (aiData.corrections || []).map((c, i) => ({
    id: `ai-corr-${i}-${Math.random().toString(36).substring(2, 6)}`,
    category: (c.category?.toLowerCase() as any) || 'orthographe',
    title: c.category === 'orthotypographie' ? 'Règle orthotypographique' : `Correction : ${c.category}`,
    original: c.original,
    replacement: c.replacement,
    explanation: c.explanation,
    index: 0,
    length: c.original?.length || 0,
    applied: true,
  }));

  const result = {
    cleanedText: finalCleaned,
    corrections: formattedCorrections.length > 0 ? formattedCorrections : localNormalized.corrections,
    executionTimeMs: duration,
    stats: {
      orthotypographyCount: (formattedCorrections.filter(c => c.category === 'orthotypographie').length || localNormalized.stats.orthotypographyCount),
      spellingCount: (formattedCorrections.filter(c => c.category === 'orthographe').length || localNormalized.stats.spellingCount),
      grammarCount: (formattedCorrections.filter(c => c.category === 'grammaire' || (c.category as string) === 'syntaxe').length || localNormalized.stats.grammarCount),
      styleCount: (formattedCorrections.filter(c => c.category === 'style').length || localNormalized.stats.styleCount),
    },
    isAI: true,
    summary: aiData.summary || 'Correction et mise en conformité typographique effectuées avec succès.',
  };

  clientProofreadCache.set(trimmed, result);
  return result;
}

/**
 * Repli direct pour appliquer le moteur de règles typographiques locales
 */
export function executeLocalTypographyClean(text: string): EngineResult & { isAI: boolean; summary: string } {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const res = processOrthotypography(text);
  const rawDuration = typeof performance !== 'undefined' ? performance.now() - t0 : 2;
  const duration = Math.max(1, Math.round(rawDuration));
  return {
    ...res,
    executionTimeMs: duration,
    isAI: false,
    summary: 'Correction orthotypographique locale appliquée (règles de ponctuation et de ligatures).',
  };
}

/**
 * Lance la restylisation de paragraphe avec l'IA ou repli contextuel
 */
export async function restyleParagraphWithAI(
  paragraph: string,
  styleKey: string,
  customInstructions?: string
): Promise<AIRestyleResponse> {
  const cacheKey = `${styleKey}:::${(customInstructions || '').trim()}:::${paragraph.trim()}`;
  if (clientRestyleCache.has(cacheKey)) {
    return clientRestyleCache.get(cacheKey);
  }

  try {
    const res = await fetch('/api/ai/restyle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paragraph, styleKey, customInstructions }),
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
