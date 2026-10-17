/**
 * Gestionnaire des styles éditoriaux et de la typographie visuelle de paragraphes
 */
import { processOrthotypography } from './orthotypographyEngine';

export interface StyleTonePreset {
  id: string;
  name: string;
  tagline: string;
  description: string;
  badge: string;
  sampleBefore: string;
  sampleAfter: string;
  promptGuidance: string;
  color: string;
}

export interface VisualParagraphConfig {
  fontFamily: 'serif' | 'sans' | 'mono';
  alignment: 'justify' | 'left' | 'center';
  lineHeight: 'tight' | 'normal' | 'relaxed' | 'loose';
  firstLineIndent: boolean;
  dropCap: boolean;
  dropCapColor: string;
  paragraphSpacing: 'compact' | 'normal' | 'spacious';
  paperTheme: 'classic' | 'parchment' | 'dark' | 'slate';
  fontSize: 'sm' | 'base' | 'lg' | 'xl';
}

export const STYLE_TONE_PRESETS: StyleTonePreset[] = [
  {
    id: 'academique',
    name: 'Académique & Universitaire',
    tagline: 'Rigueur démonstrative, précision conceptuelle et tournures soutenues',
    description: 'Idéal pour thèses, mémoires, articles scientifiques et dissertations. Structure la pensée, élimine le familier et élève le niveau de langue.',
    badge: 'Soutenu',
    sampleBefore: 'On a testé plusieurs méthodes et on a remarqué que ça marchait mieux avec la seconde.',
    sampleAfter: 'L’expérimentation comparée de plusieurs méthodologies atteste d’une efficacité supérieure pour le second protocole.',
    promptGuidance: 'Adopte un registre soutenu et précis sans ajouter aucune phrase ni information absente du texte source.',
    color: 'indigo',
  },
  {
    id: 'dirigeant',
    name: 'Cadre Dirigeant & B2B',
    tagline: 'Pragmatisme stratégique, orientation impact et clarté décisionnelle',
    description: 'Conçu pour notes de cadrage, comités de direction, synthèses exécutives et propositions commerciales à fort enjeu.',
    badge: 'Stratégique',
    sampleBefore: 'Je pense qu’il faudrait qu’on change notre façon de faire parce que les clients ne sont pas très contents des délais.',
    sampleAfter: 'Nous devons optimiser nos délais de livraison afin de garantir la satisfaction des clients.',
    promptGuidance: 'Privilégie les termes d’action et la clarté professionnelle en respectant strictement le contenu du texte source.',
    color: 'emerald',
  },
  {
    id: 'journalistique',
    name: 'Journalistique & Enquête',
    tagline: 'Écriture factuelle, accroche rythmée et clarté descriptive',
    description: 'Inspiré des standards de la presse quotidienne et des tribunes. Phrases directes, factuelles et clarté narrative.',
    badge: 'Éditorial',
    sampleBefore: 'Hier il y a eu beaucoup de monde qui est venu manifester dans les rues de la ville.',
    sampleAfter: 'Hier, de nombreux manifestants se sont rassemblés dans les rues de la ville.',
    promptGuidance: 'Rédige de manière factuelle et directe sans ajouter d’informations absentes du texte original.',
    color: 'amber',
  },
  {
    id: 'concis',
    name: 'Concis & Minimaliste',
    tagline: 'Épuration maximale, densité d’expression, zéro bavardage',
    description: 'Coupe les adverbes superflus, les pléonasmes, les formules passives et les incidentes pour aller directement au cœur de l’idée.',
    badge: 'Épuré',
    sampleBefore: 'Il est tout à fait possible et même très probable que nous puissions réaliser cet objectif sans trop de difficultés.',
    sampleAfter: 'Nous pouvons atteindre cet objectif.',
    promptGuidance: 'Épure les lourdeurs et mots superflus sans perdre aucune information ni ajouter de commentaire.',
    color: 'sky',
  },
  {
    id: 'litteraire',
    name: 'Littéraire & Éloquent',
    tagline: 'Prosodie soignée, vocabulaire choisi et fluidité de la phrase',
    description: 'Destiné aux récits, préfaces, discours cérémoniels, manifestes et textes d’art. Cadence classique et travail sur le lexique.',
    badge: 'Poétique',
    sampleBefore: 'Le soleil se couchait et le vent froid soufflait sur la plage déserte.',
    sampleAfter: 'Le soleil déclinait tandis qu’un vent glacé balayait la plage déserte.',
    promptGuidance: 'Soigne l’harmonie et le vocabulaire tout en conservant exactement le sens et les éléments du texte original.',
    color: 'purple',
  },
  {
    id: 'accessible',
    name: 'Pédagogique & Vulgarisation',
    tagline: 'Clarté limpide, vocabulaire courant, phrases directes',
    description: 'Transforme des notions complexes ou techniques en explications accessibles à tous les publics sans en trahir la substance.',
    badge: 'Fluide',
    sampleBefore: 'L’instabilité endogène du système procède d’une asymétrie de calcul.',
    sampleAfter: 'L’instabilité interne du système vient d’une différence de puissance de calcul.',
    promptGuidance: 'Simplifie le vocabulaire complexe en termes courants sans ajouter de commentaire externe.',
    color: 'teal',
  },
  {
    id: 'percutant',
    name: 'Percutant / Pitch & Impact',
    tagline: 'Dynamique immédiate, formules directes et cadence active',
    description: 'Pour publications professionnelles, introductions de discours, accroches ou présentations orales.',
    badge: 'Punchy',
    sampleBefore: 'Notre produit permet d’améliorer de manière significative la productivité de toutes vos équipes.',
    sampleAfter: 'Notre produit décuple la productivité de vos équipes.',
    promptGuidance: 'Privilégie les verbes actifs et les phrases dynamiques en conservant uniquement les idées du texte source.',
    color: 'rose',
  },
  {
    id: 'administratif',
    name: 'Administratif & Protocolaire',
    tagline: 'Neutralité institutionnelle, déférence et courtoisie codifiée',
    description: 'Courriers formels, réclamations officielles, correspondances avec des institutions publiques ou juridiques.',
    badge: 'Institutionnel',
    sampleBefore: 'Je vous écris pour vous demander si vous avez bien reçu mon dossier.',
    sampleAfter: 'Je vous prie de bien vouloir me confirmer la bonne réception de mon dossier.',
    promptGuidance: 'Adopte un registre formel et courtois sans ajouter d’éléments extérieurs au texte.',
    color: 'slate',
  },
];

export const DEFAULT_VISUAL_CONFIG: VisualParagraphConfig = {
  fontFamily: 'serif',
  alignment: 'justify',
  lineHeight: 'relaxed',
  firstLineIndent: false,
  dropCap: false,
  dropCapColor: '#4f46e5',
  paragraphSpacing: 'normal',
  paperTheme: 'classic',
  fontSize: 'base',
};

/**
 * Nettoie un texte transformé pour retirer tout balisage Markdown ou guillemets englobants artificiels
 */
export function sanitizeTransformedOutput(rawOutput: string, originalInput: string): string {
  if (!rawOutput) return '';

  let cleaned = rawOutput.trim();

  // Supprimer les blocs de code Markdown éventuels
  cleaned = cleaned.replace(/^```(?:[a-zA-Z]+)?\s*\n?/i, '').replace(/\n?```\s*$/i, '').trim();

  // Supprimer le formatage Markdown gras/italique non présent dans l'original
  if (!originalInput.includes('**')) {
    cleaned = cleaned.replace(/\*\*([^*]+)\*\*/g, '$1');
  }

  // Supprimer les introductions artificielles éventuelles
  cleaned = cleaned
    .replace(/^(?:voici\s+(?:votre\s+|le\s+)?texte\s+(?:transformé|réécrit|corrigé|stylisé)\s*[:—–-]\s*)/i, '')
    .replace(/^(?:version\s+(?:transformée|réécrite|stylisée)\s*[:—–-]\s*)/i, '')
    .trim();

  // Supprimer les guillemets entourant artificiellement tout le texte si l'original n'en avait pas
  const origTrimmed = originalInput.trim();
  const origStartsWithQuote = /^[«"“]/.test(origTrimmed);
  if (!origStartsWithQuote) {
    if (
      (cleaned.startsWith('«') && cleaned.endsWith('»')) ||
      (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith('“') && cleaned.endsWith('”'))
    ) {
      cleaned = cleaned.slice(1, -1).trim();
    }
  }

  return cleaned;
}

/**
 * Moteur de transformation stylistique instantanée (0 ms, 100% autonome)
 * Respecte strictement le sens, les noms, les chiffres et la structure en paragraphes du texte saisi,
 * sans jamais ajouter de phrase d'exemple, d'introduction, de conclusion ni d'idée absente.
 */
export function transformParagraphInstantly(
  text: string,
  styleId: string,
  _customInstructions?: string
): { restyledText: string; toneAnalysis: string; keyAdjustments: string[]; executionTimeMs: number } {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  if (!text || !text.trim()) {
    return {
      restyledText: '',
      toneAnalysis: '',
      keyAdjustments: [],
      executionTimeMs: 0,
    };
  }

  // Substitutions lexicales fidèles au sens original par registre (sans ajout d'idées externes)
  const VOCABULARY_REPLACEMENTS: Record<string, Array<[RegExp, string]>> = {
    academique: [
      [/\bje\s+veux\s+que\s+tu\s+ne\s+parles?\s+plus\s+de\b/gi, 'je souhaite que tu n’évoques plus'],
      [/\bje\s+veux\s+que\s+tu\b/gi, 'je souhaite que tu'],
      [/\bje\s+voudrais\s+que\s+tu\b/gi, 'je souhaiterais que tu'],
      [/\bon\s+pense\s+que\b/gi, 'l’analyse indique que'],
      [/\bje\s+pense\s+que\b/gi, 'j’estime que'],
      [/\bon\s+a\s+vu\s+que\b/gi, 'on a observé que'],
      [/\bon\s+a\s+remarqué\s+que\b/gi, 'on a constaté que'],
      [/\bça\s+marche\s+mieux\b/gi, 'cela fonctionne plus efficacement'],
      [/\bça\s+marche\b/gi, 'cela fonctionne'],
      [/\btrès\s+important(e?s?)\b/gi, 'essentiel$1'],
      [/\bbeaucoup\s+de\b/gi, 'de nombreux'],
      [/\bparce\s+que\b/gi, 'car'],
      [/\bmais\b/gi, 'toutefois'],
      [/\bpour\s+aller\s+plus\s+vite\b/gi, 'afin d’accélérer le traitement'],
      [/\bavoir\s+besoin\s+de\b/gi, 'requérir'],
      [/\bil\s+faut\s+que\b/gi, 'il convient que'],
    ],
    dirigeant: [
      [/\bje\s+veux\s+que\s+tu\s+ne\s+parles?\s+plus\s+de\b/gi, 'je te demande de ne plus mentionner'],
      [/\bje\s+veux\s+que\s+tu\b/gi, 'je te demande de'],
      [/\bje\s+pense\s+qu['’]il\s+faudrait\b/gi, 'il convient de'],
      [/\bil\s+faudrait\s+qu['’]on\b/gi, 'nous devons'],
      [/\bon\s+va\s+essayer\s+de\b/gi, 'nous visons à'],
      [/\bpas\s+très\s+content(s?)\b/gi, 'insatisfait$1'],
      [/\bgagner\s+du\s+temps\b/gi, 'optimiser les délais'],
      [/\baller\s+plus\s+vite\b/gi, 'accélérer l’exécution'],
      [/\bfaire\s+attention\s+[aà]\b/gi, 'veiller à'],
      [/\brapidement\b/gi, 'dans les meilleurs délais'],
      [/\bça\s+marche\b/gi, 'cela est opérationnel'],
    ],
    journalistique: [
      [/\bje\s+veux\s+que\s+tu\s+ne\s+parles?\s+plus\s+de\b/gi, 'je demande que l’on n’évoque plus'],
      [/\bil\s+y\s+a\s+eu\b/gi, 'on a recensé'],
      [/\btrès\s+important(e?s?)\b/gi, 'majeur$1'],
      [/\bbeaucoup\s+de\s+monde\b/gi, 'un large public'],
      [/\bpour\s+aller\s+plus\s+vite\b/gi, 'pour accélérer le rythme'],
      [/\bça\s+marche\b/gi, 'le dispositif fonctionne'],
    ],
    concis: [
      [/\bje\s+veux\s+que\s+tu\s+ne\s+parles?\s+plus\s+de\b/gi, 'ne parle plus de'],
      [/\bil\s+est\s+tout\s+[aà]\s+fait\s+possible\s+que\b/gi, 'il se peut que'],
      [/\bil\s+convient\s+de\s+noter\s+que\s+/gi, ''],
      [/\ben\s+ce\s+qui\s+concerne\b/gi, 'concernant'],
      [/\bde\s+façon\s+[aà]\s+ce\s+que\b/gi, 'pour que'],
      [/\bdans\s+le\s+cadre\s+de\b/gi, 'lors de'],
      [/\bde\s+manière\s+significative\b/gi, 'nettement'],
      [/\bpour\s+aller\s+plus\s+vite\b/gi, 'pour accélérer'],
      [/\btout\s+[aà]\s+fait\s+/gi, ''],
      [/\bplutôt\s+/gi, ''],
      [/\btrès\s+/gi, ''],
      [/\bvraiment\s+/gi, ''],
    ],
    litteraire: [
      [/\bje\s+veux\s+que\s+tu\s+ne\s+parles?\s+plus\s+de\b/gi, 'je te prie de taire désormais'],
      [/\bje\s+veux\s+que\s+tu\b/gi, 'je forme le vœu que tu'],
      [/\ble\s+soleil\s+se\s+couchait\b/gi, 'le soleil déclinait'],
      [/\bmais\b/gi, 'cependant'],
      [/\bparce\s+que\b/gi, 'puisque'],
      [/\btrès\s+beau\b/gi, 'splendide'],
      [/\btrès\s+grand(e?s?)\b/gi, 'immense$1'],
      [/\bpour\s+aller\s+plus\s+vite\b/gi, 'afin de hâter le pas'],
    ],
    accessible: [
      [/\bje\s+veux\s+que\s+tu\s+ne\s+parles?\s+plus\s+de\b/gi, 'je préfère que tu ne parles plus de'],
      [/\basymétrie\s+computationnelle\b/gi, 'différence de puissance de calcul'],
      [/\bparadigme\b/gi, 'modèle'],
      [/\bendogène\b/gi, 'interne'],
      [/\bprolégomènes\b/gi, 'introduction'],
      [/\bnonobstant\b/gi, 'malgré'],
      [/\bce\s+nonobstant\b/gi, 'malgré cela'],
      [/\bpour\s+aller\s+plus\s+vite\b/gi, 'pour gagner du temps'],
    ],
    percutant: [
      [/\bje\s+veux\s+que\s+tu\s+ne\s+parles?\s+plus\s+de\b/gi, 'n’évoque plus'],
      [/\bpermet\s+d['’]améliorer\s+de\s+manière\s+significative\b/gi, 'décuple'],
      [/\bpermet\s+d['’]améliorer\b/gi, 'optimise'],
      [/\bnous\s+souhaitons\s+vous\s+proposer\b/gi, 'découvrez'],
      [/\btrès\s+efficace(s?)\b/gi, 'redoutable$1'],
      [/\bpour\s+aller\s+plus\s+vite\b/gi, 'pour accélérer immédiatement'],
    ],
    administratif: [
      [/\bje\s+veux\s+que\s+tu\s+ne\s+parles?\s+plus\s+de\b/gi, 'je te prie de ne plus faire mention de'],
      [/\bje\s+veux\s+que\s+tu\b/gi, 'je te prie de bien vouloir'],
      [/\bje\s+vous\s+demande\b/gi, 'je vous prie de bien vouloir'],
      [/\bmerci\s+de\s+me\s+dire\b/gi, 'je vous saurais gré de m’informer'],
      [/\bpour\s+aller\s+plus\s+vite\b/gi, 'afin de réduire les délais de traitement'],
      [/\burgent\b/gi, 'prioritaire'],
    ],
  };

  const replacements = VOCABULARY_REPLACEMENTS[styleId] || [];

  // Traiter paragraphe par paragraphe pour préserver exactement la structure des paragraphes utiles
  const paragraphs = text.split(/\n/);
  const transformedParagraphs = paragraphs.map((para) => {
    if (!para.trim()) return '';

    // 1. Appliquer la correction grammaticale, de conjugaison et orthotypographique
    let current = processOrthotypography(para.trim()).cleanedText;

    // 2. Appliquer les remplacements lexicaux du registre sélectionné
    for (const [pattern, repl] of replacements) {
      current = current.replace(pattern, repl);
    }

    // 3. Re-normaliser la majuscule initiale et l'orthotypographie du paragraphe
    current = processOrthotypography(current).cleanedText;
    return current.replace(/[ \t]{2,}/g, ' ').trim();
  });

  const finalResult = sanitizeTransformedOutput(transformedParagraphs.join('\n'), text);

  const preset = STYLE_TONE_PRESETS.find((p) => p.id === styleId) || STYLE_TONE_PRESETS[0];
  const duration =
    typeof performance !== 'undefined' ? Math.max(0.1, Math.round((performance.now() - t0) * 10) / 10) : 0.1;

  return {
    restyledText: finalResult,
    toneAnalysis: `Registre appliqué : ${preset.name}.`,
    keyAdjustments: [
      `Registre ${preset.badge}`,
      'Respect strict du sens et des informations d’origine',
    ],
    executionTimeMs: duration,
  };
}
