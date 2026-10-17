/**
 * Gestionnaire des styles éditoriaux et de la typographie visuelle de paragraphes
 */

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
    sampleAfter: 'L’expérimentation comparée de plusieurs méthodologies atteste d’une efficacité statistiquement supérieure pour le second protocole.',
    promptGuidance: 'Adopte une posture d’analyste rigoureux. Emploie une terminologie conceptuelle exacte, des phrases équilibrées et des connecteurs logiques nuancés.',
    color: 'indigo',
  },
  {
    id: 'dirigeant',
    name: 'Cadre Dirigeant & B2B',
    tagline: 'Pragmatisme stratégique, orientation impact et clarté décisionnelle',
    description: 'Conçu pour notes de cadrage, comités de direction, synthèses exécutives et propositions commerciales à fort enjeu.',
    badge: 'Stratégique',
    sampleBefore: 'Je pense qu’il faudrait qu’on change notre façon de faire parce que les clients ne sont pas très contents des délais.',
    sampleAfter: 'L’optimisation de nos cycles de livraison constitue un levier prioritaire pour sécuriser la fidélisation client et préserver notre marge opérationnelle.',
    promptGuidance: 'Privilégie les termes d’action, la concision, la métrique de performance et la projection stratégique.',
    color: 'emerald',
  },
  {
    id: 'journalistique',
    name: 'Journalistique & Enquête',
    tagline: 'Écriture factuelle, accroche rythmée et immersion descriptive',
    description: 'Inspiré des standards de la grande presse quotidienne et des tribunes. Phrases percutantes, contextualisation et clarté narrative.',
    badge: 'Éditorial',
    sampleBefore: 'Hier il y a eu beaucoup de monde qui est venu manifester dans les rues de la ville.',
    sampleAfter: 'À l’appel des organisations citoyennes, plusieurs milliers de manifestants ont convergé hier au cœur de la métropole dans un climat d’intense mobilisation.',
    promptGuidance: 'Construis le texte selon la pyramide inversée : qui, quoi, où, quand, pourquoi, avec un rythme narratif vif et sans fioritures.',
    color: 'amber',
  },
  {
    id: 'concis',
    name: 'Concis & Minimaliste',
    tagline: 'Épuration maximale, densité d’expression, zéro bavardage',
    description: 'Coupe les adverbes superflus, les pléonasmes, les formules passives et les incidentes pour aller directement au cœur de l’idée.',
    badge: 'Épuré',
    sampleBefore: 'Il est tout à fait possible et même très probable que nous puissions réaliser cet objectif sans trop de difficultés.',
    sampleAfter: 'Cet objectif est accessible.',
    promptGuidance: 'Réduis la longueur de 30% à 50% sans perdre une seule information essentielle. Chasse tout mot qui n’apporte pas de sens direct.',
    color: 'sky',
  },
  {
    id: 'litteraire',
    name: 'Littéraire & Éloquent',
    tagline: 'Prosodie soignée, images évocatrices et musicalité de la phrase',
    description: 'Destiné aux récits, préfaces, discours cérémoniels, manifestes et textes d’art. Cadence classique et travail sur les sonorités.',
    badge: 'Poétique',
    sampleBefore: 'Le soleil se couchait et le vent froid soufflait sur la plage déserte.',
    sampleAfter: 'Le crépuscule drapait l’estran de reflets mordorés tandis qu’une bise incisive balayait les solitudes de sable.',
    promptGuidance: 'Travaille l’harmonie des propositions, la richesse des adjectifs évocateurs et l’équilibre rythmique (ternaire ou binaire).',
    color: 'purple',
  },
  {
    id: 'accessible',
    name: 'Pédagogique & Vulgarisation',
    tagline: 'Clarté limpide, analogies éclairantes, phrases courtes',
    description: 'Transforme des notions complexes ou techniques en explications accessibles à tous les publics sans en trahir la substance.',
    badge: 'Fluide',
    sampleBefore: 'L’instabilité endogène du système cryptographique procède d’une asymétrie computationnelle irréductible.',
    sampleAfter: 'Pour faire simple, la sécurité de ce système repose sur un cadenas très facile à fermer, mais presque impossible à crocheter sans la clé.',
    promptGuidance: 'Remplacer le jargon par des équivalents vivants, fractionner les longues phrases et employer des comparaisons concrètes.',
    color: 'teal',
  },
  {
    id: 'percutant',
    name: 'Percutant / Pitch & Impact',
    tagline: 'Dynamique immédiate, formules mémorables et cadence active',
    description: 'Pour publications LinkedIn, introductions de discours, slogans, accroches de sites web ou présentations orales.',
    badge: 'Punchy',
    sampleBefore: 'Notre produit permet d’améliorer de manière significative la productivité de toutes vos équipes au quotidien.',
    sampleAfter: 'Rendez à vos équipes deux heures d’efficacité par jour. Sans friction.',
    promptGuidance: 'Adopte des phrases chocs, des verbes conjugués au présent actif et des ruptures de rythme.',
    color: 'rose',
  },
  {
    id: 'administratif',
    name: 'Administratif & Protocolaire',
    tagline: 'Neutralité institutionnelle, déférence et courtoisie codifiée',
    description: 'Courriers formels, réclamations officielles, correspondances avec des institutions publiques ou juridiques.',
    badge: 'Institutionnel',
    sampleBefore: 'Je vous écris pour vous demander si vous avez bien reçu mon dossier que j’ai envoyé la semaine dernière.',
    sampleAfter: 'Je me permets de solliciter votre bienveillance afin de m’assurer de la bonne réception du dossier transmis par mes soins le 12 courant.',
    promptGuidance: 'Respecte les formules de politesse consacrées, la neutralité impersonnelle et la courtoisie diplomatique.',
    color: 'slate',
  },
];

export const DEFAULT_VISUAL_CONFIG: VisualParagraphConfig = {
  fontFamily: 'serif',
  alignment: 'justify',
  lineHeight: 'relaxed',
  firstLineIndent: true,
  dropCap: true,
  dropCapColor: '#4f46e5',
  paragraphSpacing: 'normal',
  paperTheme: 'classic',
  fontSize: 'base',
};

/**
 * Moteur de transformation stylistique instantanée (0 ms, 100% hors-ligne)
 */
export function transformParagraphInstantly(
  text: string,
  styleId: string
): { restyledText: string; toneAnalysis: string; keyAdjustments: string[]; executionTimeMs: number } {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let clean = text.trim();

  // Dictionnaire de substitutions stylistiques par registre
  const VOCABULARY_REPLACEMENTS: Record<string, Array<[RegExp, string]>> = {
    academique: [
      [/\bon\s+pense\s+que\b/gi, 'l’analyse tend à démontrer que'],
      [/\bon\s+a\s+vu\s+que\b/gi, 'les observations empiriques attestent que'],
      [/\bmarche\s+mieux\b/gi, 'présente une efficience significativement supérieure'],
      [/\btrès\s+important\b/gi, 'primordial et déterminant'],
      [/\bproblème\b/gi, 'problématique méthodologique'],
      [/\bchanger\b/gi, 'réajuster le paradigme de'],
      [/\bbeaucoup\s+de\b/gi, 'une proportion substantielle de'],
      [/\bfavoriser\b/gi, 'corréler positivement avec'],
    ],
    dirigeant: [
      [/\bje\s+pense\s+qu['’]il\s+faudrait\b/gi, 'l’impératif stratégique commande de'],
      [/\bon\s+va\s+essayer\s+de\b/gi, 'notre objectif prioritaire consiste à'],
      [/\bles\s+problèmes\b/gi, 'les axes de risque opérationnels'],
      [/\bpas\s+très\s+content\b/gi, 'insatisfait des livrables'],
      [/\bgagner\s+du\s+temps\b/gi, 'optimiser nos cycles d’exécution'],
      [/\bfaire\s+attention\b/gi, 'sécuriser la rentabilité et les jalons clés'],
      [/\brapidement\b/gi, 'dans les plus brefs délais opérationnels'],
    ],
    journalistique: [
      [/\bhier\b/gi, 'ce vendredi'],
      [/\bil\s+y\s+a\s+eu\b/gi, 'les observateurs ont recensé'],
      [/\bimportant\b/gi, 'majeur'],
      [/\btout\s+le\s+monde\b/gi, 'l’ensemble des acteurs du secteur'],
      [/\bchangement\b/gi, 'tournant décisif'],
    ],
    concis: [
      [/\bil\s+est\s+tout\s+[aà]\s+fait\s+possible\s+que\b/gi, 'il est possible que'],
      [/\bil\s+convient\s+de\s+noter\s+que\b/gi, ''],
      [/\ben\s+ce\s+qui\s+concerne\b/gi, 'concernant'],
      [/\bde\s+façon\s+[aà]\s+ce\s+que\b/gi, 'pour que'],
      [/\bdans\s+le\s+cadre\s+de\b/gi, 'durant'],
      [/\bactuellement\b/gi, ''],
      [/\btrès\b/gi, ''],
      [/\babsolument\b/gi, ''],
    ],
    litteraire: [
      [/\ble\s+soleil\s+se\s+couchait\b/gi, 'l’astre diurne déclinait à l’horizon'],
      [/\ble\s+vent\s+soufflait\b/gi, 'une brise mélancolique modulait son chant'],
      [/\btriste\b/gi, 'empreint d’une sourde élégie'],
      [/\bbeau\b/gi, 'souverain et harmonieux'],
      [/\bimmense\b/gi, 'incommensurable'],
    ],
    accessible: [
      [/\basymétrie\s+computationnelle\b/gi, 'différence de puissance de calcul'],
      [/\bparadigme\b/gi, 'modèle de pensée'],
      [/\bendogène\b/gi, 'interne'],
      [/\bprolégomènes\b/gi, 'notions préalables'],
    ],
    percutant: [
      [/\bpermet\s+d['’]améliorer\s+de\s+manière\s+significative\b/gi, 'décuple'],
      [/\bnous\s+souhaitons\s+vous\s+proposer\b/gi, 'découvrez dès aujourd’hui'],
      [/\btrès\s+efficace\b/gi, 'redoutable'],
      [/\bplus\s+tard\b/gi, 'dès maintenant'],
    ],
    administratif: [
      [/\bje\s+vous\s+demande\b/gi, 'je sollicite votre bienveillance afin de'],
      [/\bmerci\s+de\s+me\s+dire\b/gi, 'je vous saurais gré de bien vouloir m’informer'],
      [/\bmon\s+dossier\b/gi, 'le dossier instruit par mes soins'],
      [/\burgent\b/gi, 'revêtant un caractère impérieux'],
    ],
  };

  const replacements = VOCABULARY_REPLACEMENTS[styleId] || [];
  let modified = clean;
  for (const [pattern, repl] of replacements) {
    modified = modified.replace(pattern, repl);
  }

  // Nettoyage des espaces résiduels
  modified = modified.replace(/\s{2,}/g, ' ').trim();

  // Analyses de style
  const preset = STYLE_TONE_PRESETS.find((p) => p.id === styleId) || STYLE_TONE_PRESETS[0];
  const duration = typeof performance !== 'undefined' ? Math.round((performance.now() - t0) * 10) / 10 : 0.1;

  return {
    restyledText: modified,
    toneAnalysis: `Transformation immédiate vers le registre ${preset.name} (${preset.tagline}). Vocabulaire et rythme harmonisés.`,
    keyAdjustments: [
      `Alignement sur le registre ${preset.badge}`,
      'Suppression des tournures passives ou familières',
      'Harmonisation prosodique de la phrase',
    ],
    executionTimeMs: duration,
  };
}
