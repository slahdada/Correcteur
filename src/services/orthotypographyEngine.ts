/**
 * Moteur de règles orthotypographiques et linguistiques françaises
 * Conforme au Lexique des règles typographiques de l'Imprimerie nationale
 * et aux recommandations de l'Académie française.
 */

export interface TypoCorrectionItem {
  id: string;
  category: 'orthotypographie' | 'orthographe' | 'grammaire' | 'style';
  title: string;
  original: string;
  replacement: string;
  explanation: string;
  ruleCitation?: string;
  index: number;
  length: number;
  applied: boolean;
}

export interface EngineResult {
  cleanedText: string;
  corrections: TypoCorrectionItem[];
  executionTimeMs: number;
  stats: {
    orthotypographyCount: number;
    spellingCount: number;
    grammarCount: number;
    styleCount: number;
  };
}

// Dictionnaire de ligatures françaises obligatoires
const LIGATURES_OE: Array<[RegExp, string]> = [
  [/\b(c)oeur(s?)\b/gi, '$1œur$2'],
  [/\b(s)oeur(s?)\b/gi, '$1œur$2'],
  [/\b(o)eil\b/gi, '$1œil'],
  [/\b(y)eux\b/gi, '$1eux'],
  [/\b(o)euf(s?)\b/gi, '$1œuf$2'],
  [/\b(m)oeurs\b/gi, '$1œurs'],
  [/\b(n)oeud(s?)\b/gi, '$1œud$2'],
  [/\b(v)oeu(x?)\b/gi, '$1œu$2'],
  [/\b(o)euvre(s?)\b/gi, '$1œuvre$2'],
  [/\b(m)anoeuvre(s?)\b/gi, '$1anœuvre$2'],
  [/\b(c)hef[- ]d['’]oeuvres?\b/gi, 'chef-d’œuvre'],
  [/\b(f)oetus\b/gi, '$1œtus'],
  [/\b(o)edipe\b/gi, '$1edipe'],
  [/\b(o)estrog[eè]nes?\b/gi, 'œstrogène'],
];

const LIGATURES_AE: Array<[RegExp, string]> = [
  [/\bex[- ]aequo\b/gi, 'ex æquo'],
  [/\bet[- ]caetera\b/gi, 'et cætera'],
  [/\bcurriculum[- ]vitae\b/gi, 'curriculum vitæ'],
  [/\blaetitia\b/gi, 'Lætitia'],
  [/\btaenia\b/gi, 'tænia'],
];

// Dictionnaire de majuscules accentuées obligatoires
const MAJUSCULES_ACCENTUEES: Array<[RegExp, string, string]> = [
  [/(^|[.!?»]\s+|^["«]\s*)A\s+la\s+fois\b/g, '$1À la fois', '« À » majuscule accentuée obligatoire'],
  [/(^|[.!?»]\s+|^["«]\s*)A\s+(l['’]époque|ce\s+moment|titre|présent|travers|vrai\s+dire|cause|défaut|peine|nouveau)\b/g, '$1À $2', 'Préposition « À » en début de phrase'],
  [/(^|[.!?»]\s+|^["«]\s*)A\s+bient[oô]t\b/g, '$1À bientôt', 'Salutation « À bientôt » avec A accentué'],
  [/(^|[.!?»]\s+|^["«]\s*)A\s+demain\b/g, '$1À demain', 'Salutation « À demain » avec A accentué'],
  [/(^|[.!?»]\s+|^["«]\s*)Ca\s+(va|fait|alors|suffit|marche|semble|donne)\b/g, '$1Ça $2', 'Pronom « Ça » avec cédille majuscule'],
  [/(^|[.!?»]\s+|^["«]\s*)C['’]etait\b/g, '$1C’était', '« C’était » avec E accentué'],
  [/(^|[.!?»]\s+|^["«]\s*)C['’]est-a-dire\b/g, '$1C’est-à-dire', '« C’est-à-dire » avec À accentué'],
  [/(^|[.!?»]\s+|^["«]\s*)Etre\b/g, '$1Être', 'Verbe « Être » avec accent circonflexe'],
  [/(^|[.!?»]\s+|^["«]\s*)Etat(s?)\b/g, '$1État$2', 'Nom « État » avec E majuscule accent aigu'],
  [/(^|[.!?»]\s+|^["«]\s*)Etats-Unis\b/g, '$1États-Unis', 'Nom propre « États-Unis » avec accent'],
  [/(^|[.!?»]\s+|^["«]\s*)Eglise(s?)\b/g, '$1Église$2', 'Nom « Église » avec accent aigu'],
  [/(^|[.!?»]\s+|^["«]\s*)Ecole(s?)\b/g, '$1École$2', 'Nom « École » avec accent aigu'],
  [/(^|[.!?»]\s+|^["«]\s*)Equipe(s?)\b/g, '$1Équipe$2', 'Nom « Équipe » avec accent aigu'],
  [/(^|[.!?»]\s+|^["«]\s*)Evenement(s?)\b/g, '$1Événement$2', 'Nom « Événement » avec accent aigu'],
  [/(^|[.!?»]\s+|^["«]\s*)Epoque(s?)\b/g, '$1Époque$2', 'Nom « Époque » avec accent aigu'],
  [/(^|[.!?»]\s+|^["«]\s*)Etude(s?)\b/g, '$1Étude$2', 'Nom « Étude » avec accent aigu'],
  [/(^|[.!?»]\s+|^["«]\s*)Edition(s?)\b/g, '$1Édition$2', 'Nom « Édition » avec accent aigu'],
  [/(^|[.!?»]\s+|^["«]\s*)Element(s?)\b/g, '$1Élément$2', 'Nom « Élément » avec accents'],
  [/(^|[.!?»]\s+|^["«]\s*)Ile(s?)\b/g, '$1Île$2', 'Nom « Île » avec accent circonflexe'],
  [/(^|[.!?»]\s+|^["«]\s*)Ou\s+(en\s+est|se\s+trouve|sont|allez|va|allez-vous)\b/g, '$1Où $2', 'Adverbe de lieu interrogatif « Où »'],
];

// Pléonasmes fréquents à corriger ou signaler
const PLEONASMES: Array<[RegExp, string, string]> = [
  [/\bmonter\s+en\s+haut\b/gi, 'monter', '« Monter en haut » est un pléonasme vicieux : monter suffit.'],
  [/\bdescendre\s+en\s+bas\b/gi, 'descendre', '« Descendre en bas » est un pléonasme : descendre suffit.'],
  [/\breculer\s+en\s+arri[eè]re\b/gi, 'reculer', '« Reculer en arrière » est un pléonasme : reculer indique déjà la direction.'],
  [/\bavancer\s+en\s+avant\b/gi, 'avancer', '« Avancer en avant » est redondant.'],
  [/\bau\s+jour\s+d['’]aujourd['’]hui\b/gi, 'aujourd’hui', '« Au jour d’aujourd’hui » est une lourdeur pléonastique : préférez « aujourd’hui » ou « de nos jours ».'],
  [/\bvoire\s+m[eê]me\b/gi, 'voire', '« Voire même » est un pléonasme : « voire » signifie déjà « et même ».'],
  [/\bhasard\s+impr[eé]vu\b/gi, 'hasard', 'Le hasard est par nature imprévu.'],
  [/\bpanac[eé]e\s+universelle\b/gi, 'panacée', 'Une panacée guérit par définition tous les maux.'],
  [/\bcollaborer\s+ensemble\b/gi, 'collaborer', 'Collaborer signifie déjà travailler ensemble.'],
  [/\bpr[eé]voir\s+[aà]\s+l['’]avance\b/gi, 'prévoir', 'Prévoir signifie par étymologie voir à l’avance.'],
  [/\br[eé]p[eé]ter\s+deux\s+fois\b/gi, 'répéter', 'Répéter suffit pour exprimer une seconde occurrence.'],
  [/\bcomparer\s+entre\s+eux\b/gi, 'comparer', 'Comparer s’effectue nécessairement entre plusieurs éléments.'],
];

// Fautes de grammaire / orthographe courantes
const FAUTES_COURANTES: Array<[RegExp, string, string]> = [
  [/\bcomme\s+m[eê]me\b/gi, 'quand même', 'La locution correcte est « quand même » et non « comme même ».'],
  [/\bfaute\s+d['’]inattention\b/gi, 'faute d’inattention', 'Orthographe correcte avec un seul n initial.'],
  [/\bc['’]est\s+de\s+sa\s+faute\b/gi, 'c’est sa faute', 'Dites « c’est sa faute » ou « c’est de son fait » plutôt que « c’est de sa faute ».'],
  [/\bpar\s+contre\b/gi, 'en revanche', 'L’Académie française recommande « en revanche » ou « d’un autre côté » dans un registre soigné.'],
  [/\bmalgr[eé]\s+que\b/gi, 'bien que', '« Malgré que » ne s’emploie correctement qu’avec le verbe en avoir (« malgré qu’il en ait »). Préférez « bien que » suivi du subjonctif.'],
  [/\bautour\s+de\s+(\d+)\s+heure\b/gi, 'vers $1 heure', '« Autour de » s’applique à l’espace physique, « vers » au temps.'],
  [/\btout\s+[aà]\s+fait\b/gi, 'tout à fait', 'Accent obligatoire sur le « à » dans « tout à fait ».'],
  [/\b[aà]\s+nouveau\b/gi, 'de nouveau', '« À nouveau » signifie refaire d’une autre manière ; « de nouveau » signifie répéter à l’identique.'],
  [/\bchiffre\s+d['’]affaire\b/gi, 'chiffre d’affaires', 'Le chiffre d’affaires prend toujours un « s » à affaires.'],
  [/\bcompte-rendu\b/gi, 'compte rendu', '« Compte rendu » s’écrit sans trait d’union.'],
  [/\bpeut\s+etre\b/gi, 'peut-être', '« Peut-être » prend un trait d’union et un accent circonflexe.'],
  [/\bparceque\b/gi, 'parce que', '« Parce que » s’écrit toujours en deux mots.'],
  [/\bdeja\b/gi, 'déjà', '« Déjà » s’écrit avec accents aigu et grave.'],
  [/\bbientot\b/gi, 'bientôt', '« Bientôt » prend un accent circonflexe sur le o.'],
  [/\btres\b/g, 'très', '« Très » prend un accent grave.'],
  [/\bapres\b/g, 'après', '« Après » prend un accent grave.'],
  [/\bpres\s+de\b/gi, 'près de', '« Près de » prend un accent grave.'],
  [/\bdes\s+que\b/gi, 'dès que', '« Dès que » prend un accent grave sur le dès.'],
  [/\bgrace\s+[aà]\b/gi, 'grâce à', '« Grâce à » prend un accent circonflexe et un accent grave.'],
  [/\bvis\s*[-–—]?\s*[aà]\s*[-–—]?\s*vis\b/gi, 'vis-à-vis', '« Vis-à-vis » s’écrit avec deux traits d’union et un accent sur le à.'],
  [/\bc['’]est[- ]a[- ]dire\b/gi, 'c’est-à-dire', '« C’est-à-dire » prend des traits d’union et un accent grave.'],
  [/\bpeu\s+[aà]\s+peu\b/gi, 'peu à peu', '« Peu à peu » prend un accent sur le à.'],
  [/\bau\s+fur\s+et\s+[aà]\s+mesure\b/gi, 'au fur et à mesure', '« Au fur et à mesure » prend un accent sur le à.'],
  [/\bquant\s+[aà]\b/gi, 'quant à', '« Quant à » prend un accent grave sur le à.'],
  [/\bface\s+[aà]\b/gi, 'face à', '« Face à » prend un accent grave sur le à.'],
  [/\bpret\s+[aà]\b/gi, 'prêt à', '« Prêt à » prend un accent circonflexe et un accent grave.'],
  [/\bevenement(s?)\b/gi, 'événement$1', '« Événement » s’écrit avec accents aigus.'],
  [/\bconnaitre\b/gi, 'connaître', '« Connaître » prend un accent circonflexe sur le i.'],
  [/\bapparaitre\b/gi, 'apparaître', '« Apparaître » prend un accent circonflexe sur le i.'],
  [/\bplutot\b/gi, 'plutôt', '« Plutôt » prend un accent circonflexe sur le o.'],
];

// Abréviations courantes selon l'Imprimerie nationale
const ABREVIATIONS: Array<[RegExp, string, string]> = [
  [/\bMr\.?\s+/g, 'M. ', 'En français, l’abréviation de « Monsieur » est « M. » (« Mr » est l’abréviation anglaise de Mister).'],
  [/\bMrs\.?\s+/g, 'Mme ', 'L’abréviation de « Madame » est « Mme » sans point abréviatif.'],
  [/\bMme\.\s+/g, 'Mme ', '« Mme » ne prend pas de point abréviatif car la dernière lettre du mot abrégé est présente.'],
  [/\bMlle\.\s+/g, 'Mlle ', '« Mlle » s’écrit sans point abréviatif.'],
  [/\bDr\.\s+/g, 'Dr ', '« Dr » s’écrit sans point abréviatif en français.'],
  [/\bMe\.\s+/g, 'Me ', '« Me » (Maître) s’écrit sans point abréviatif.'],
  [/\bno\s+(\d+)/gi, 'n°\u00A0$1', 'Abréviation de « numéro » : « n° » suivi d’une espace insécable.'],
  [/\bN[oO]\.?\s*(\d+)/g, 'N°\u00A0$1', 'Majuscule : « N° » avec signe degré et espace insécable.'],
  [/\b1(er|ère)\b/g, '1er', 'Ordinal : 1er (premier)'],
  [/\b2(ème|eme)\b/gi, '2e', 'L’Imprimerie nationale proscrit « 2ème » au profit de « 2e ».'],
  [/\b3(ème|eme)\b/gi, '3e', 'L’abréviation académique de troisième est « 3e » et non « 3ème ».'],
  [/\b4(ème|eme)\b/gi, '4e', 'L’abréviation académique de quatrième est « 4e ».'],
];

/**
 * Corrige et nettoie le texte selon toutes les règles orthotypographiques
 */
export function processOrthotypography(inputText: string): EngineResult {
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  if (!inputText || !inputText.trim()) {
    return {
      cleanedText: '',
      corrections: [],
      executionTimeMs: 0,
      stats: { orthotypographyCount: 0, spellingCount: 0, grammarCount: 0, styleCount: 0 },
    };
  }

  let text = inputText;
  const corrections: TypoCorrectionItem[] = [];

  // Helper pour ajouter une correction si remplacement effectif
  function recordCorrection(
    category: TypoCorrectionItem['category'],
    title: string,
    original: string,
    replacement: string,
    explanation: string,
    ruleCitation?: string
  ) {
    corrections.push({
      id: `corr-${corrections.length + 1}-${Math.random().toString(36).substring(2, 6)}`,
      category,
      title,
      original,
      replacement,
      explanation,
      ruleCitation,
      index: 0,
      length: original.length,
      applied: true,
    });
  }

  // 0. Réduction des espaces multiples consécutifs
  if (/[ \t]{2,}/.test(text)) {
    text = text.replace(/[ \t]{2,}/g, ' ');
    recordCorrection(
      'orthotypographie',
      'Espaces multiples',
      '  ',
      ' ',
      'Les espaces multiples consécutifs doivent être réduits à une espace simple.',
      'Lexique des règles typographiques'
    );
  }

  // 0b. Suppression de l’espace indue avant la virgule et le point
  if (/\s+([,\.])/.test(text)) {
    text = text.replace(/\s+([,\.])/g, '$1');
    recordCorrection(
      'orthotypographie',
      'Espace proscrite avant virgule ou point',
      ' , ou .',
      ', ou .',
      'En typographie française, la ponctuation simple (virgule et point) est immédiatement accolée au mot qui la précède sans aucune espace.',
      'Imprimerie nationale : « Le point et la virgule se collent au mot précédent. »'
    );
  }

  // 0c. Espace manquante après la virgule
  if (/,([^\s\d,\.])/g.test(text)) {
    text = text.replace(/,([^\s\d,\.])/g, ', $1');
    recordCorrection(
      'orthotypographie',
      'Espace obligatoire après virgule',
      ',mot',
      ', mot',
      'Toute virgule doit être immédiatement suivie d’une espace.',
      'Imprimerie nationale'
    );
  }

  // 0d. Suppression des espaces superflues à l’intérieur des parenthèses
  if (/\(\s+|\s+\)/.test(text)) {
    text = text.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
    recordCorrection(
      'orthotypographie',
      'Espaces dans les parenthèses',
      '( mot )',
      '(mot)',
      'Aucune espace ne doit être insérée à l’intérieur des parenthèses ouvrantes et fermantes.',
      'Imprimerie nationale'
    );
  }

  // 1. Remplacement des 3 points (...) par l'ellipse typographique (…)
  if (text.includes('...')) {
    const matchCount = (text.match(/\.\.\./g) || []).length;
    text = text.replace(/\.{3,}/g, '…');
    recordCorrection(
      'orthotypographie',
      'Points de suspension',
      '...',
      '…',
      'Les trois points ordinaires doivent être remplacés par le caractère unique d’ellipse typographique (U+2026).',
      'Imprimerie nationale : « Les points de suspension sont toujours au nombre de trois, fondus en un seul œil. »'
    );
  }

  // 2. Conversion de l'apostrophe dactylo (') en apostrophe typographique (’)
  if (text.includes("'")) {
    const apostropheRegex = /([a-zA-ZÀ-ÿ0-9])'([a-zA-ZÀ-ÿ])/g;
    if (apostropheRegex.test(text)) {
      text = text.replace(apostropheRegex, '$1’$2');
      recordCorrection(
        'orthotypographie',
        'Apostrophe typographique',
        "'",
        '’',
        'L’apostrophe dactylographique droite (U+0027) est une survivance des machines à écrire. La typographie soignée exige l’apostrophe courbée (U+2019).',
        'Lexique des règles typographiques de l’Imprimerie nationale'
      );
    }
  }

  // 3. Normalisation des guillemets : guillemets anglais/dactylographiques -> guillemets français « »
  // Guillemets dactylographiques doubles "texte"
  const guillemetsDoubles = /"([^"]+)"/g;
  if (guillemetsDoubles.test(text)) {
    text = text.replace(guillemetsDoubles, '«\u00A0$1\u00A0»');
    recordCorrection(
      'orthotypographie',
      'Guillemets français',
      '"..."',
      '«\u00A0...\u00A0»',
      'En français, les guillemets dactylographiques ou anglais doivent être remplacés par les guillemets en chevrons (« ») encadrés d’espaces insécables.',
      'Académie française & Imprimerie nationale'
    );
  }

  // Guillemets courbes anglais “texte”
  const guillemetsAnglais = /[“]([^”]+)[”]/g;
  if (guillemetsAnglais.test(text)) {
    text = text.replace(guillemetsAnglais, '«\u00A0$1\u00A0»');
    recordCorrection(
      'orthotypographie',
      'Guillemets en chevrons',
      '“...”',
      '«\u00A0...\u00A0»',
      'Remplacement des guillemets anglais courbes par les véritables guillemets français.',
      'Imprimerie nationale'
    );
  }

  // 4. Espaces insécables autour des guillemets français existants
  // Espace insécable après «
  if (/«(?!\u00A0|\u202F)\s*/.test(text)) {
    text = text.replace(/«(?!\u00A0|\u202F)\s*/g, '«\u00A0');
    recordCorrection(
      'orthotypographie',
      'Espace insécable après guillemet ouvrant',
      '« ',
      '«\u00A0',
      'Une espace insécable est requise immédiatement après le guillemet ouvrant pour éviter qu’il ne reste orphelin en fin de ligne.',
      'Règle typographique française'
    );
  }

  // Espace insécable avant »
  if (/\s*(?<!\u00A0|\u202F)»/.test(text)) {
    text = text.replace(/\s*(?<!\u00A0|\u202F)»/g, '\u00A0»');
    recordCorrection(
      'orthotypographie',
      'Espace insécable avant guillemet fermant',
      ' »',
      '\u00A0»',
      'Une espace insécable est requise immédiatement avant le guillemet fermant.',
      'Règle typographique française'
    );
  }

  // 5. Espaces insécables devant la ponctuation double (: ; ! ?)
  // Deux-points (:) : requiert une espace insécable avant
  const colonRegex = /(\S)\s*:(?=\s|$)/g;
  if (colonRegex.test(text)) {
    text = text.replace(colonRegex, '$1\u00A0:');
    recordCorrection(
      'orthotypographie',
      'Espace insécable avant les deux-points',
      ':',
      '\u00A0:',
      'Le signe deux-points doit toujours être précédé d’une espace insécable et suivi d’une espace sécable.',
      'Imprimerie nationale'
    );
  }

  // Point-virgule (;) : espace insécable avant
  const semiColonRegex = /(\S)\s*;(?=\s|$)/g;
  if (semiColonRegex.test(text)) {
    text = text.replace(semiColonRegex, '$1\u00A0;');
    recordCorrection(
      'orthotypographie',
      'Espace insécable avant le point-virgule',
      ';',
      '\u00A0;',
      'Le point-virgule est précédé d’une espace insécable (fine de préférence) et suivi d’une espace sécable.',
      'Imprimerie nationale'
    );
  }

  // Point d'interrogation (?) : espace insécable avant
  const questionRegex = /(\S)\s*\?(?=\s|$|[«»"”])/g;
  if (questionRegex.test(text)) {
    text = text.replace(questionRegex, '$1\u00A0?');
    recordCorrection(
      'orthotypographie',
      'Espace insécable avant le point d’interrogation',
      '?',
      '\u00A0?',
      'Le point d’interrogation est précédé d’une espace insécable pour ne jamais être rejeté seul en début de ligne suivante.',
      'Imprimerie nationale'
    );
  }

  // Point d'exclamation (!) : espace insécable avant
  const exclamationRegex = /(\S)\s*!(?=\s|$|[«»"”])/g;
  if (exclamationRegex.test(text)) {
    text = text.replace(exclamationRegex, '$1\u00A0!');
    recordCorrection(
      'orthotypographie',
      'Espace insécable avant le point d’exclamation',
      '!',
      '\u00A0!',
      'Le point d’exclamation est précédé d’une espace insécable.',
      'Imprimerie nationale'
    );
  }

  // 6. Espaces insécables avant symboles %, €, $, £
  const symbolesRegex = /(\d+)\s*(%|‰|€|\$|£|CHF)\b/g;
  if (symbolesRegex.test(text)) {
    text = text.replace(symbolesRegex, '$1\u00A0$2');
    recordCorrection(
      'orthotypographie',
      'Espace insécable avant unité ou symbole monétaire',
      '100 € / 50 %',
      '100\u00A0€ / 50\u00A0%',
      'Les symboles de pourcentages et monétaires doivent être séparés du nombre par une espace insécable.',
      'Règle du Code typographique'
    );
  }

  // 7. Espaces insécables de millier dans les nombres (ex: 10 000)
  const thousandsRegex = /\b(\d{1,3})\s+(\d{3})\b/g;
  if (thousandsRegex.test(text)) {
    text = text.replace(thousandsRegex, '$1\u00A0$2');
    recordCorrection(
      'orthotypographie',
      'Séparateur de millier insécable',
      '10 000',
      '10\u00A0000',
      'Les tranches de trois chiffres dans les nombres sont séparées par une espace insécable (et non une espace ordinaire ou un point).',
      'Bureau international des poids et mesures & Imprimerie nationale'
    );
  }

  // 8. Tirets cadratins pour incises ou dialogues
  // Remplacement de " - " entouré d'espaces par " — " ou " – "
  const dashInciseRegex = /\s+-\s+/g;
  if (dashInciseRegex.test(text)) {
    text = text.replace(dashInciseRegex, '\u00A0— ');
    recordCorrection(
      'orthotypographie',
      'Tiret cadratin d’incise',
      ' - ',
      '\u00A0— ',
      'Le tiret court (trait d’union) ne doit pas être utilisé pour les incises ou les dialogues. On emploie le tiret demi-cadratin ou cadratin.',
      'Lexique des règles typographiques'
    );
  }

  // Tiret de dialogue en début de ligne
  const dialogueDashRegex = /(^|\n)\s*-\s+/g;
  if (dialogueDashRegex.test(text)) {
    text = text.replace(dialogueDashRegex, '$1—\u00A0');
    recordCorrection(
      'orthotypographie',
      'Tiret de dialogue cadratin',
      '- dialogue',
      '—\u00A0dialogue',
      'Chaque réplique de dialogue commence par un tiret cadratin suivi d’une espace insécable.',
      'Imprimerie nationale'
    );
  }

  // 9. Ligatures françaises obligatoires (œ et æ)
  for (const [regex, replacement] of LIGATURES_OE) {
    if (regex.test(text)) {
      const match = text.match(regex)?.[0] || 'oe';
      text = text.replace(regex, replacement);
      recordCorrection(
        'orthotypographie',
        'Ligature française œ',
        match,
        replacement.replace('$1', match[0]),
        'La ligature œ (e dans l’o) est obligatoire en français dans les mots d’origine latine et grecque (cœur, sœur, œil, œuf, œuvre, etc.).',
        'Académie française'
      );
    }
  }

  for (const [regex, replacement] of LIGATURES_AE) {
    if (regex.test(text)) {
      const match = text.match(regex)?.[0] || 'ae';
      text = text.replace(regex, replacement);
      recordCorrection(
        'orthotypographie',
        'Ligature latine æ',
        match,
        replacement,
        'La ligature æ (a dans l’e) est requise pour les locutions latines intégrées à la langue française (ex æquo, et cætera, curriculum vitæ).',
        'Académie française'
      );
    }
  }

  // 10. Majuscules accentuées obligatoires
  for (const [regex, replacement, title] of MAJUSCULES_ACCENTUEES) {
    if (regex.test(text)) {
      const sampleMatch = text.match(regex)?.[0] || '';
      text = text.replace(regex, replacement);
      recordCorrection(
        'orthographe',
        title,
        sampleMatch.trim(),
        replacement.replace('$1', '').replace('$2', '').trim(),
        'En français, l’accent a pleine valeur orthographique sur les majuscules comme sur les minuscules. Son omission est une faute.',
        'Académie française : « On veille scrupuleusement à l’utilisation des majuscules accentuées. »'
      );
    }
  }

  // 11. Abréviations courantes (Mr -> M., etc.)
  for (const [regex, replacement, explanation] of ABREVIATIONS) {
    if (regex.test(text)) {
      const sampleMatch = text.match(regex)?.[0] || '';
      text = text.replace(regex, replacement);
      recordCorrection(
        'orthotypographie',
        'Normalisation d’abréviation',
        sampleMatch.trim(),
        replacement.trim(),
        explanation,
        'Imprimerie nationale'
      );
    }
  }

  // 12. Détection des pléonasmes
  for (const [regex, replacement, explanation] of PLEONASMES) {
    if (regex.test(text)) {
      const sampleMatch = text.match(regex)?.[0] || '';
      text = text.replace(regex, replacement);
      recordCorrection(
        'style',
        'Suppression de pléonasme',
        sampleMatch.trim(),
        replacement,
        explanation,
        'Style éditorial & Dictionnaire des difficultés'
      );
    }
  }

  // 13. Détection des fautes d'usage courantes
  for (const [regex, replacement, explanation] of FAUTES_COURANTES) {
    if (regex.test(text)) {
      const sampleMatch = text.match(regex)?.[0] || '';
      text = text.replace(regex, replacement);
      recordCorrection(
        'grammaire',
        'Correction d’usage linguistique',
        sampleMatch.trim(),
        replacement,
        explanation,
        'Académie française'
      );
    }
  }

  // Calcul des statistiques
  const stats = {
    orthotypographyCount: corrections.filter((c) => c.category === 'orthotypographie').length,
    spellingCount: corrections.filter((c) => c.category === 'orthographe').length,
    grammarCount: corrections.filter((c) => c.category === 'grammaire').length,
    styleCount: corrections.filter((c) => c.category === 'style').length,
  };

  const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const executionTimeMs = Math.max(0.1, Math.round((endTime - startTime) * 10) / 10);

  return {
    cleanedText: text,
    corrections,
    executionTimeMs,
    stats,
  };
}

/**
 * Calculateur de métriques de texte françaises (lisibilité, temps de lecture, etc.)
 */
export function calculateFrenchTextMetrics(text: string) {
  if (!text || !text.trim()) {
    return {
      wordCount: 0,
      charCountWithSpaces: 0,
      charCountNoSpaces: 0,
      sentenceCount: 0,
      paragraphCount: 0,
      readingTimeMinutes: 0,
      readabilityScore: 100,
      readabilityGrade: 'Très accessible',
    };
  }

  const clean = text.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const charCountWithSpaces = clean.length;
  const charCountNoSpaces = clean.replace(/\s+/g, '').length;

  const sentences = clean.split(/[.!?…]+/).filter((s) => s.trim().length > 0);
  const sentenceCount = Math.max(1, sentences.length);

  const paragraphs = clean.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  const paragraphCount = Math.max(1, paragraphs.length);

  // Temps de lecture moyen : 200 mots / minute
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

  // Score de lisibilité adapté au français (formule de Kandel-Moles dérivée de Flesch)
  // Score = 207 - (1.015 * ASL) - (73.6 * ASW)
  // ASL = longueur moyenne de phrase en mots
  // ASW = longueur moyenne de mot en syllabes (~1.6 en français moyen)
  const asl = wordCount / sentenceCount;
  // Approximation des syllabes par voyelles
  const syllables = clean.match(/[aeiouyàâäéèêëîïôöùûüœæ]/gi)?.length || wordCount;
  const asw = Math.max(1, syllables / wordCount);

  let rawScore = Math.round(207 - 1.015 * asl - 73.6 * asw);
  rawScore = Math.max(0, Math.min(100, rawScore));

  let readabilityGrade = 'Équilibré';
  if (rawScore >= 80) readabilityGrade = 'Très fluide & accessible';
  else if (rawScore >= 60) readabilityGrade = 'Clair & direct';
  else if (rawScore >= 45) readabilityGrade = 'Soutenu & journalistique';
  else if (rawScore >= 30) readabilityGrade = 'Complexe & académique';
  else readabilityGrade = 'Dense & technique';

  return {
    wordCount,
    charCountWithSpaces,
    charCountNoSpaces,
    sentenceCount,
    paragraphCount,
    readingTimeMinutes,
    readabilityScore: rawScore,
    readabilityGrade,
  };
}
