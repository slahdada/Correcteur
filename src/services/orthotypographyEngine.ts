/**
 * Moteur de règles orthotypographiques, grammaticales, de conjugaison et d'orthographe françaises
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
  [/(^|[.!?…»]\s+|^["«]\s*)A\s+la\s+fois\b/g, '$1À la fois', '« À » majuscule accentuée obligatoire'],
  [/(^|[.!?…»]\s+|^["«]\s*)A\s+(l['’]époque|ce\s+moment|titre|présent|travers|vrai\s+dire|cause|défaut|peine|nouveau|partir|cet\s+égard)\b/g, '$1À $2', 'Préposition « À » en début de phrase'],
  [/(^|[.!?…»]\s+|^["«]\s*)A\s+bient[oô]t\b/g, '$1À bientôt', 'Salutation « À bientôt » avec A accentué'],
  [/(^|[.!?…»]\s+|^["«]\s*)A\s+demain\b/g, '$1À demain', 'Salutation « À demain » avec A accentué'],
  [/(^|[.!?…»]\s+|^["«]\s*)Ca\s+(va|fait|alors|suffit|marche|semble|donne|permet|dépend)\b/g, '$1Ça $2', 'Pronom « Ça » avec cédille majuscule'],
  [/(^|[.!?…»]\s+|^["«]\s*)C['’]etait\b/g, '$1C’était', '« C’était » avec E accentué'],
  [/(^|[.!?…»]\s+|^["«]\s*)C['’]est-a-dire\b/g, '$1C’est-à-dire', '« C’est-à-dire » avec À accentué'],
  [/(^|[.!?…»]\s+|^["«]\s*)Etre\b/g, '$1Être', 'Verbe « Être » avec accent circonflexe'],
  [/(^|[.!?…»]\s+|^["«]\s*)Etat(s?)\b/g, '$1État$2', 'Nom « État » avec E majuscule accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Etats-Unis\b/g, '$1États-Unis', 'Nom propre « États-Unis » avec accent'],
  [/(^|[.!?…»]\s+|^["«]\s*)Eglise(s?)\b/g, '$1Église$2', 'Nom « Église » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Ecole(s?)\b/g, '$1École$2', 'Nom « École » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Equipe(s?)\b/g, '$1Équipe$2', 'Nom « Équipe » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Evenement(s?)\b/g, '$1Événement$2', 'Nom « Événement » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Epoque(s?)\b/g, '$1Époque$2', 'Nom « Époque » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Etude(s?)\b/g, '$1Étude$2', 'Nom « Étude » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Edition(s?)\b/g, '$1Édition$2', 'Nom « Édition » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Element(s?)\b/g, '$1Élément$2', 'Nom « Élément » avec accents'],
  [/(^|[.!?…»]\s+|^["«]\s*)Ile(s?)\b/g, '$1Île$2', 'Nom « Île » avec accent circonflexe'],
  [/(^|[.!?…»]\s+|^["«]\s*)Ou\s+(en\s+est|se\s+trouve|sont|allez|va|allez-vous|vas-tu|est)\b/g, '$1Où $2', 'Adverbe de lieu interrogatif « Où »'],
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

// Fautes de grammaire / usage courantes
const FAUTES_COURANTES: Array<[RegExp, string, string]> = [
  [/\bcomme\s+m[eê]me\b/gi, 'quand même', 'La locution correcte est « quand même » et non « comme même ».'],
  [/\bfaute\s+d['’]innattention\b/gi, 'faute d’inattention', 'Orthographe correcte avec un seul « n » après le préfixe « in- ».'],
  [/\bc['’]est\s+de\s+sa\s+faute\b/gi, 'c’est sa faute', 'Dites « c’est sa faute » ou « c’est de son fait » plutôt que « c’est de sa faute ».'],
  [/\bpar\s+contre\b/gi, 'en revanche', 'L’Académie française recommande « en revanche » ou « d’un autre côté » dans un registre soigné.'],
  [/\bmalgr[eé]\s+que\b/gi, 'bien que', '« Malgré que » est déconseillé. Préférez « bien que » suivi du subjonctif.'],
  [/\bautour\s+de\s+(\d+)\s+heures?\b/gi, 'vers $1 heures', '« Autour de » s’applique à l’espace physique, « vers » au temps.'],
  [/\btout\s+a\s+fait\b/gi, 'tout à fait', 'Accent grave obligatoire sur la préposition « à » dans « tout à fait ».'],
  [/\bc['’]est[- ]a[- ]dire\b/gi, 'c’est-à-dire', '« C’est-à-dire » s’écrit avec des traits d’union et un accent grave sur « à ».'],
  [/\bpeut\s+[eê]tre\s+que\b/gi, 'peut-être que', 'L’adverbe « peut-être » prend un trait d’union lorsqu’il précède « que ».'],
  [/\bquelque\s+soit\b/gi, 'quel que soit', 'Devant le verbe être au subjonctif, « quel que » s’écrit en deux mots.'],
  [/\bquelques\s+soient\b/gi, 'quels que soient', 'Devant le verbe être au subjonctif, « quels que » s’écrit en deux mots.'],
  [/\bchiffre\s+d['’]affaire\b/gi, 'chiffre d’affaires', 'Le chiffre d’affaires prend toujours un « s » à affaires.'],
  [/\bsa\s+(va|marche|fonctionne|fait|suffit|dépend|permet|change|commence|continue|semble|donne|coûte|prend)\b/gi, 'ça $1', 'Devant un verbe, il faut employer le pronom démonstratif « ça » (cela) et non l’adjectif possessif « sa ».'],
  [/\b(commencer|continuer|aider|apprendre|chercher|hésiter|réussir|tendre|obliger|inviter|autoriser|penser|veiller|servir|prêt|prête|prêts|prêtes)\s+a\s+([a-zàâäéèêëîïôöùûüçœ]+er)\b/gi, '$1 à $2', 'Devant un verbe à l’infinitif, on emploie la préposition « à » avec un accent grave (et non le verbe avoir « a »).'],
];

// Fautes d'orthographe lexicale fréquentes
const ORTHOGRAPHE_LEXICALE: Array<[RegExp, string, string]> = [
  [/\blanguage(s?)\b/gi, 'langage$1', 'En français, « langage » s’écrit sans « u » après le « g » (contrairement à l’anglais).'],
  [/\bconnection(s?)\b/gi, 'connexion$1', 'En français, « connexion » s’écrit avec un « x » et non « ct ».'],
  [/\bd[eé]veloper\b/gi, 'développer', 'Le verbe « développer » prend deux « p ».'],
  [/\bd[eé]velopement\b/gi, 'développement', 'Le nom « développement » prend deux « p ».'],
  [/\bacceuil\b/gi, 'accueil', 'Après le « c », on écrit « uei » (« accueil ») pour conserver le son [k].'],
  [/\bacceuillir\b/gi, 'accueillir', 'Le verbe « accueillir » s’écrit avec « uei ».'],
  [/\bparmis\b/gi, 'parmi', 'La préposition « parmi » est invariable et ne prend jamais de « s » final.'],
  [/\bmalgr[eé]s\b/gi, 'malgré', 'La préposition « malgré » est invariable et ne prend jamais de « s » final.'],
  [/\btoujour\b/gi, 'toujours', 'L’adverbe « toujours » prend toujours un « s » final.'],
  [/\bplusieur\b/gi, 'plusieurs', 'Le déterminant indéfini « plusieurs » prend toujours un « s » final.'],
  [/\bdiscour\b/gi, 'discours', 'Le nom « discours » prend toujours un « s » final au singulier comme au pluriel.'],
  [/\bprobl[eé]me(s?)\b/gi, 'problème$1', 'Le nom « problème » s’écrit avec un accent grave (« è »).'],
  [/\bprobleme(s?)\b/gi, 'problème$1', 'Le nom « problème » s’écrit avec un accent grave (« è »).'],
  [/\bsyst[eé]me(s?)\b/gi, 'système$1', 'Le nom « système » s’écrit avec un accent grave (« è »).'],
  [/\bsysteme(s?)\b/gi, 'système$1', 'Le nom « système » s’écrit avec un accent grave (« è »).'],
  [/\bmod[eé]le(s?)\b/gi, 'modèle$1', 'Le nom « modèle » s’écrit avec un accent grave (« è »).'],
  [/\bmodele(s?)\b/gi, 'modèle$1', 'Le nom « modèle » s’écrit avec un accent grave (« è »).'],
  [/\br[eé]gle(s?)\b/gi, 'règle$1', 'Le nom « règle » s’écrit avec un accent grave (« è »).'],
  [/\bd[eè]ja\b/gi, 'déjà', 'L’adverbe « déjà » prend un accent aigu sur le « é » et un accent grave sur le « à ».'],
  [/\bdeja\b/gi, 'déjà', 'L’adverbe « déjà » prend un accent aigu sur le « é » et un accent grave sur le « à ».'],
  [/\btr[eé]s\b/gi, 'très', 'L’adverbe « très » s’écrit avec un accent grave (« è »).'],
  [/\btres\b/gi, 'très', 'L’adverbe « très » s’écrit avec un accent grave (« è »).'],
  [/\bapr[eé]s\b/gi, 'après', 'La préposition « après » s’écrit avec un accent grave (« è »).'],
  [/\bapres\b/gi, 'après', 'La préposition « après » s’écrit avec un accent grave (« è »).'],
  [/\bbientot\b/gi, 'bientôt', 'L’adverbe « bientôt » prend un accent circonflexe sur le « ô ».'],
  [/\bplutot\b/gi, 'plutôt', 'L’adverbe « plutôt » prend un accent circonflexe sur le « ô ».'],
  [/\bmeme(s?)\b/gi, 'même$1', 'Le mot « même » prend un accent circonflexe sur le premier « e ».'],
  [/\betre\b/gi, 'être', 'Le verbe « être » prend un accent circonflexe sur le premier « e ».'],
  [/\bint[eéè]ret(s?)\b/gi, 'intérêt$1', 'Le nom « intérêt » s’écrit avec un accent aigu puis un accent circonflexe (« intérêt »).'],
  [/\binteret(s?)\b/gi, 'intérêt$1', 'Le nom « intérêt » s’écrit avec un accent aigu puis un accent circonflexe (« intérêt »).'],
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

// Mots invariables ou pronoms se terminant par -e qui peuvent suivre "tu" sans être un verbe conjugué
const NON_VERBS_AFTER_TU = new Set([
  'me', 'te', 'se', 'le', 'ne', 'que', 'de', 'ce', 'même', 'presque', 'juste',
  'encore', 'autre', 'chaque', 'quelque', 'contre', 'entre', 'outre', 'notre', 'votre',
]);

// Verbes irréguliers ou des 2e/3e groupes fréquents mal conjugués après "tu"
const IRREGULAR_TU_MAP: Record<string, string> = {
  est: 'es',
  a: 'as',
  va: 'vas',
  fait: 'fais',
  dit: 'dis',
  peut: 'peux',
  peu: 'peux',
  veut: 'veux',
  doit: 'dois',
  sait: 'sais',
  voit: 'vois',
  croit: 'crois',
  prend: 'prends',
  comprend: 'comprends',
  apprend: 'apprends',
  vient: 'viens',
  tient: 'tiens',
  devient: 'deviens',
  met: 'mets',
  permet: 'permets',
  promet: 'promets',
  part: 'pars',
  sort: 'sors',
  dort: 'dors',
  sert: 'sers',
  écrit: 'écris',
  lit: 'lis',
  finit: 'finis',
  fini: 'finis',
  choisit: 'choisis',
  choisi: 'choisis',
  réussit: 'réussis',
  réussi: 'réussis',
  réfléchit: 'réfléchis',
  réfléchi: 'réfléchis',
  soit: 'sois',
  aie: 'aies',
  puisse: 'puisses',
  fasse: 'fasses',
  sache: 'saches',
  aille: 'ailles',
  veuille: 'veuilles',
  vienne: 'viennes',
  prenne: 'prennes',
  dise: 'dises',
};

// Verbes irréguliers mal conjugués après "je"
const IRREGULAR_JE_MAP: Record<string, string> = {
  vas: 'vais',
  est: 'suis',
  as: 'ai',
  fait: 'fais',
  dit: 'dis',
  voit: 'vois',
  croit: 'crois',
  sait: 'sais',
  peut: 'peux',
  peu: 'peux',
  veut: 'veux',
  doit: 'dois',
  met: 'mets',
  permet: 'permets',
  promet: 'promets',
  prend: 'prends',
  comprend: 'comprends',
  apprend: 'apprends',
  vient: 'viens',
  tient: 'tiens',
  devient: 'deviens',
  part: 'pars',
  sort: 'sors',
  dort: 'dors',
  sert: 'sers',
  écrit: 'écris',
  lit: 'lis',
  finit: 'finis',
  fini: 'finis',
  choisit: 'choisis',
  choisi: 'choisis',
  réussit: 'réussis',
  réussi: 'réussis',
  parles: 'parle',
  manges: 'mange',
  penses: 'pense',
  travailles: 'travaille',
  regardes: 'regarde',
  écoutes: 'écoute',
  marches: 'marche',
  cherches: 'cherche',
  trouves: 'trouve',
  donnes: 'donne',
  demandes: 'demande',
  restes: 'reste',
  passes: 'passe',
  commences: 'commence',
  continues: 'continue',
  oublies: 'oublie',
  aimes: 'aime',
  arrives: 'arrive',
  changes: 'change',
  corriges: 'corrige',
  utilises: 'utilise',
  expliques: 'explique',
  partages: 'partage',
  acceptes: 'accepte',
  refuses: 'refuse',
  décides: 'décide',
  espères: 'espère',
};

// Verbes mal conjugués après "il / elle / on"
const IRREGULAR_IL_MAP: Record<string, string> = {
  vas: 'va',
  as: 'a',
  es: 'est',
  sont: 'est',
  ont: 'a',
  vont: 'va',
  font: 'fait',
  fais: 'fait',
  dis: 'dit',
  vois: 'voit',
  crois: 'croit',
  sais: 'sait',
  peux: 'peut',
  peu: 'peut',
  veux: 'veut',
  dois: 'doit',
  mets: 'met',
  permets: 'permet',
  promets: 'promet',
  prends: 'prend',
  comprends: 'comprend',
  apprends: 'apprend',
  viens: 'vient',
  tiens: 'tient',
  deviens: 'devient',
  pars: 'part',
  sors: 'sort',
  dors: 'dort',
  sers: 'sert',
  écris: 'écrit',
  lis: 'lit',
  finis: 'finit',
  fini: 'finit',
  choisis: 'choisit',
  choisi: 'choisit',
  réussis: 'réussit',
  réussi: 'réussit',
  parles: 'parle',
  parlent: 'parle',
  manges: 'mange',
  mangent: 'mange',
  penses: 'pense',
  pensent: 'pense',
  travailles: 'travaille',
  travaillent: 'travaille',
  regardes: 'regarde',
  regardent: 'regarde',
  cherches: 'cherche',
  cherchent: 'cherche',
  trouves: 'trouve',
  trouvent: 'trouve',
  donnes: 'donne',
  donnent: 'donne',
  demandes: 'demande',
  demandent: 'demande',
  restes: 'reste',
  restent: 'reste',
  passes: 'passe',
  passent: 'passe',
  commences: 'commence',
  commencent: 'commence',
  continues: 'continue',
  continuent: 'continue',
  aimes: 'aime',
  aiment: 'aime',
  arrives: 'arrive',
  arrivent: 'arrive',
  changes: 'change',
  changent: 'change',
  corriges: 'corrige',
  corrigent: 'corrige',
  utilises: 'utilise',
  utilisent: 'utilise',
};

// Verbes mal conjugués après "ils / elles"
const IRREGULAR_ILS_MAP: Record<string, string> = {
  son: 'sont',
  est: 'sont',
  es: 'sont',
  on: 'ont',
  a: 'ont',
  as: 'ont',
  von: 'vont',
  va: 'vont',
  vas: 'vont',
  fait: 'font',
  fais: 'font',
  dit: 'disent',
  dis: 'disent',
  voit: 'voient',
  vois: 'voient',
  croit: 'croient',
  crois: 'croient',
  sait: 'savent',
  sais: 'savent',
  peut: 'peuvent',
  peux: 'peuvent',
  veut: 'veulent',
  veux: 'veulent',
  doit: 'doivent',
  dois: 'doivent',
  prend: 'prennent',
  prends: 'prennent',
  comprend: 'comprennent',
  comprends: 'comprennent',
  vient: 'viennent',
  viens: 'viennent',
  tient: 'tiennent',
  tiens: 'tiennent',
  met: 'mettent',
  mets: 'mettent',
  part: 'partent',
  pars: 'partent',
  sort: 'sortent',
  sors: 'sortent',
  parle: 'parlent',
  parles: 'parlent',
  mange: 'mangent',
  manges: 'mangent',
  pense: 'pensent',
  penses: 'pensent',
  travaille: 'travaillent',
  travailles: 'travaillent',
  regarde: 'regardent',
  regardes: 'regardent',
  cherche: 'cherchent',
  cherches: 'cherchent',
  trouve: 'trouvent',
  trouves: 'trouvent',
  donne: 'donnent',
  donnes: 'donnent',
  demande: 'demandent',
  demandes: 'demandent',
  reste: 'restent',
  restes: 'restent',
  passe: 'passent',
  passes: 'passent',
  commence: 'commencent',
  commences: 'commencent',
  continue: 'continuent',
  continues: 'continuent',
  aime: 'aiment',
  aimes: 'aiment',
  arrive: 'arrivent',
  arrives: 'arrivent',
  change: 'changent',
  changes: 'changent',
  corrige: 'corrigent',
  corriges: 'corrigent',
  utilise: 'utilisent',
  utilises: 'utilisent',
};

// Radicaux de verbes courants du 1er groupe pour la règle -é / -er
const COMMON_ER_STEMS =
  'parl|mang|travaill|regard|écout|march|cherch|trouv|donn|demand|rest|pass|commenc|continu|oubli|aim|arriv|rentr|montr|présent|prépar|propos|souhait|chang|corrig|utilis|développ|expliqu|partag|accept|refus|décid|espér|envoy|achet|appel|cré|essay|pay|jou|laiss|manqu|not|pens|port|pos|quitt|racont|rappel|sembl|termin|tomb|touch|tourn|visit|voyag|test|constat|remarqu|réalis|vérifi|valid';

/**
 * Corrige et nettoie le texte selon toutes les règles orthotypographiques, grammaticales et orthographiques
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
    if (!original || original === replacement) return;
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

  // 0. Suppression des espaces multiples et normalisation de la ponctuation simple
  if (/[ \t]{2,}/.test(text)) {
    text = text.replace(/[ \t]{2,}/g, ' ');
    recordCorrection(
      'orthotypographie',
      'Suppression des espaces doubles',
      '  ',
      ' ',
      'Deux espaces consécutives ne doivent jamais figurer dans un texte composé.',
      'Code typographique'
    );
  }

  if (/(\S)[ \t]+([,.])(?=\s|$)/.test(text)) {
    const match = text.match(/(\S)[ \t]+([,.])(?=\s|$)/)?.[0] || ' ,';
    text = text.replace(/(\S)[ \t]+([,.])(?=\s|$)/g, '$1$2');
    recordCorrection(
      'orthotypographie',
      'Suppression d’espace avant signe simple',
      match,
      match.replace(/[ \t]+/, ''),
      'Le point et la virgule sont des signes simples : ils collent au mot qui les précède et sont suivis d’une espace.',
      'Imprimerie nationale'
    );
  }

  // 1. Remplacement des 3 points (...) par l'ellipse typographique (…)
  if (text.includes('...')) {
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

  // 4. Espaces insécables autour des guillemets français existants (uniquement si non déjà insécables)
  if (/«(?![\u00A0\u202F])[ \t]*/.test(text)) {
    text = text.replace(/«(?![\u00A0\u202F])[ \t]*/g, '«\u00A0');
    recordCorrection(
      'orthotypographie',
      'Espace insécable après guillemet ouvrant',
      '« ',
      '«\u00A0',
      'Une espace insécable est requise immédiatement après le guillemet ouvrant pour éviter qu’il ne reste orphelin en fin de ligne.',
      'Règle typographique française'
    );
  }

  if (/[ \t]*(?<![\u00A0\u202F])»/.test(text)) {
    text = text.replace(/[ \t]*(?<![\u00A0\u202F])»/g, '\u00A0»');
    recordCorrection(
      'orthotypographie',
      'Espace insécable avant guillemet fermant',
      ' »',
      '\u00A0»',
      'Une espace insécable est requise immédiatement avant le guillemet fermant.',
      'Règle typographique française'
    );
  }

  // 5. Espaces insécables devant la ponctuation double (: ; ! ?) uniquement si non déjà présentes
  const colonRegex = /(\S)(?:[ \t]+|(?<![\u00A0\u202F])):(?=\s|$)/g;
  if (colonRegex.test(text)) {
    text = text.replace(colonRegex, '$1\u00A0:');
    recordCorrection(
      'orthotypographie',
      'Espace insécable avant les deux-points',
      ' :',
      '\u00A0:',
      'Le signe deux-points doit toujours être précédé d’une espace insécable et suivi d’une espace sécable.',
      'Imprimerie nationale'
    );
  }

  const semiColonRegex = /(\S)(?:[ \t]+|(?<![\u00A0\u202F]));(?=\s|$)/g;
  if (semiColonRegex.test(text)) {
    text = text.replace(semiColonRegex, '$1\u00A0;');
    recordCorrection(
      'orthotypographie',
      'Espace insécable avant le point-virgule',
      ' ;',
      '\u00A0;',
      'Le point-virgule est précédé d’une espace insécable et suivi d’une espace sécable.',
      'Imprimerie nationale'
    );
  }

  const questionRegex = /(\S)(?:[ \t]+|(?<![\u00A0\u202F]))\?(?=\s|$|[«»"”])/g;
  if (questionRegex.test(text)) {
    text = text.replace(questionRegex, '$1\u00A0?');
    recordCorrection(
      'orthotypographie',
      'Espace insécable avant le point d’interrogation',
      ' ?',
      '\u00A0?',
      'Le point d’interrogation est précédé d’une espace insécable pour ne jamais être rejeté seul en début de ligne suivante.',
      'Imprimerie nationale'
    );
  }

  const exclamationRegex = /(\S)(?:[ \t]+|(?<![\u00A0\u202F]))!(?=\s|$|[«»"”])/g;
  if (exclamationRegex.test(text)) {
    text = text.replace(exclamationRegex, '$1\u00A0!');
    recordCorrection(
      'orthotypographie',
      'Espace insécable avant le point d’exclamation',
      ' !',
      '\u00A0!',
      'Le point d’exclamation est précédé d’une espace insécable.',
      'Imprimerie nationale'
    );
  }

  // 6. Espaces insécables avant symboles %, €, $, £
  const symbolesRegex = /(\d+)(?:[ \t]+|(?<![\u00A0\u202F]))(%|‰|€|\$|£|CHF)\b/g;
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
  const thousandsRegex = /\b(\d{1,3})[ \t]+(\d{3})\b/g;
  if (thousandsRegex.test(text)) {
    text = text.replace(thousandsRegex, '$1\u00A0$2');
    recordCorrection(
      'orthotypographie',
      'Séparateur de millier insécable',
      '10 000',
      '10\u00A0000',
      'Les tranches de trois chiffres dans les nombres sont séparées par une espace insécable.',
      'Bureau international des poids et mesures & Imprimerie nationale'
    );
  }

  // 8. Tirets cadratins pour incises ou dialogues
  const dashInciseRegex = /[ \t]+-[ \t]+/g;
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

  const dialogueDashRegex = /(^|\n)[ \t]*-[ \t]+/g;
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
        replacement.replace('$1', match[0]).replace('$2', match.endsWith('s') ? 's' : ''),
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

  // 10. Orthographe lexicale courante
  for (const [regex, replacement, explanation] of ORTHOGRAPHE_LEXICALE) {
    if (regex.test(text)) {
      const sampleMatch = text.match(regex)?.[0] || '';
      const sampleReplaced = sampleMatch.replace(regex, replacement);
      text = text.replace(regex, replacement);
      recordCorrection(
        'orthographe',
        'Correction orthographique lexicale',
        sampleMatch,
        sampleReplaced,
        explanation,
        'Dictionnaire de l’Académie française'
      );
    }
  }

  // 11. Détection des fautes d'usage et homophones courants
  for (const [regex, replacement, explanation] of FAUTES_COURANTES) {
    if (regex.test(text)) {
      const sampleMatch = text.match(regex)?.[0] || '';
      const sampleReplaced = sampleMatch.replace(regex, replacement);
      text = text.replace(regex, replacement);
      recordCorrection(
        'grammaire',
        'Correction grammaticale et d’usage',
        sampleMatch.trim(),
        sampleReplaced.trim(),
        explanation,
        'Académie française'
      );
    }
  }

  // 12. Conjugaison : Accord du verbe avec « tu » (indicatif présent & subjonctif présent)
  // Ex: "je veux que tu ne parle plus" -> "tu ne parles plus", "tu mange" -> "tu manges", "tu fait" -> "tu fais"
  const tuVerbRegex = /\b(tu(?:\s+ne|\s+n’)?(?:\s+(?:me|m’|te|t’|se|s’|le|la|les|lui|leur|nous|y|en))?\s+)([a-zàâäéèêëîïôöùûüçœ]+)\b/gi;
  text = text.replace(tuVerbRegex, (fullMatch, prefix: string, word: string) => {
    const lowerWord = word.toLowerCase();
    if (NON_VERBS_AFTER_TU.has(lowerWord)) {
      return fullMatch;
    }

    // Cas des verbes irréguliers ou des 2e/3e groupes
    if (IRREGULAR_TU_MAP[lowerWord]) {
      const correctedWord = IRREGULAR_TU_MAP[lowerWord];
      recordCorrection(
        'grammaire',
        'Conjugaison avec le pronom « tu »',
        word,
        correctedWord,
        `Avec le pronom sujet « tu », le verbe prend la terminaison de la 2e personne du singulier (« tu ${correctedWord} »).`,
        'Grammaire de l’Académie française'
      );
      return `${prefix}${correctedWord}`;
    }

    // Cas des verbes du 1er groupe (ou subjonctif présent) se terminant par -e sans -s
    if (lowerWord.length >= 3 && lowerWord.endsWith('e') && !lowerWord.endsWith('es')) {
      const correctedWord = `${word}s`;
      recordCorrection(
        'grammaire',
        'Accord du verbe avec le pronom « tu »',
        word,
        correctedWord,
        `Au présent de l’indicatif comme au présent du subjonctif, tout verbe conjugué avec « tu » prend un « -s » final (« ${prefix.trim()} ${correctedWord} »).`,
        'Règle d’accord sujet-verbe'
      );
      return `${prefix}${correctedWord}`;
    }

    return fullMatch;
  });

  // 13. Conjugaison : Accord du verbe avec « je »
  const jeVerbRegex = /\b(je(?:\s+ne|\s+n’)?(?:\s+(?:me|m’|te|t’|se|s’|le|la|les|lui|leur|vous|y|en))?\s+)([a-zàâäéèêëîïôöùûüçœ]+)\b/gi;
  text = text.replace(jeVerbRegex, (fullMatch, prefix: string, word: string) => {
    const lowerWord = word.toLowerCase();
    if (IRREGULAR_JE_MAP[lowerWord]) {
      const correctedWord = IRREGULAR_JE_MAP[lowerWord];
      recordCorrection(
        'grammaire',
        'Accord du verbe avec le pronom « je »',
        word,
        correctedWord,
        `Avec le pronom de la 1re personne « je », la forme conjuguée correcte est « ${correctedWord} ».`,
        'Grammaire de l’Académie française'
      );
      return `${prefix}${correctedWord}`;
    }
    return fullMatch;
  });

  // 14. Conjugaison : Accord du verbe avec « il / elle / on »
  const ilVerbRegex = /\b((?:il|elle|on)(?:\s+ne|\s+n’)?(?:\s+(?:me|m’|te|t’|se|s’|le|la|les|lui|leur|nous|vous|y|en))?\s+)([a-zàâäéèêëîïôöùûüçœ]+)\b/gi;
  text = text.replace(ilVerbRegex, (fullMatch, prefix: string, word: string) => {
    const lowerWord = word.toLowerCase();
    if (IRREGULAR_IL_MAP[lowerWord]) {
      const correctedWord = IRREGULAR_IL_MAP[lowerWord];
      recordCorrection(
        'grammaire',
        'Accord du verbe à la 3e personne du singulier',
        word,
        correctedWord,
        `Avec le sujet singulier « ${prefix.trim().split(/\s+/)[0]} », le verbe se conjugue à la 3e personne du singulier (« ${correctedWord} »).`,
        'Règle d’accord sujet-verbe'
      );
      return `${prefix}${correctedWord}`;
    }
    return fullMatch;
  });

  // 15. Conjugaison : Accord du verbe avec « ils / elles »
  const ilsVerbRegex = /\b((?:ils|elles)(?:\s+ne|\s+n’)?(?:\s+(?:me|m’|te|t’|se|s’|le|la|les|lui|leur|nous|vous|y|en))?\s+)([a-zàâäéèêëîïôöùûüçœ]+)\b/gi;
  text = text.replace(ilsVerbRegex, (fullMatch, prefix: string, word: string) => {
    const lowerWord = word.toLowerCase();
    if (IRREGULAR_ILS_MAP[lowerWord]) {
      const correctedWord = IRREGULAR_ILS_MAP[lowerWord];
      recordCorrection(
        'grammaire',
        'Accord du verbe à la 3e personne du pluriel',
        word,
        correctedWord,
        `Avec le pronom pluriel « ${prefix.trim().split(/\s+/)[0]} », le verbe prend la marque du pluriel (« ${correctedWord} »).`,
        'Règle d’accord sujet-verbe'
      );
      return `${prefix}${correctedWord}`;
    }
    return fullMatch;
  });

  // 16. Distinction Participe passé (-é) vs Infinitif (-er)
  // A) Après auxiliaire avoir/être -> participe passé (-é) au lieu de l'infinitif (-er)
  const auxErRegex = new RegExp(
    `\\b((?:ai|as|a|avons|avez|ont|avais|avait|avions|aviez|avaient|aurai|auras|aura|aurons|aurez|auront|aurais|aurait|avoir|suis|es|est|sommes|êtes|sont|étais|était|étions|étiez|étaient|être)(?:\\s+(?:pas|plus|jamais|déjà|bien|mal|très|beaucoup|vite|enfin|aussi|encore|tout))?\\s+)(${COMMON_ER_STEMS})er\\b`,
    'gi'
  );
  text = text.replace(auxErRegex, (_fullMatch, prefix: string, stem: string) => {
    const originalVerb = `${stem}er`;
    const correctedVerb = `${stem}é`;
    recordCorrection(
      'grammaire',
      'Participe passé en « -é » après auxiliaire',
      originalVerb,
      correctedVerb,
      `Après l’auxiliaire avoir ou être, le verbe se met au participe passé (« ${correctedVerb} ») et non à l’infinitif (« ${originalVerb} »). Astuce : on peut le remplacer par « vendu » ou « pris ».`,
      'Accord du participe passé'
    );
    return `${prefix}${correctedVerb}`;
  });

  // B) Après préposition (pour, sans, de, à) ou verbe conjugué -> infinitif (-er) au lieu de (-é)
  const prepEAccentRegex = new RegExp(
    `\\b((?:pour|sans|avant\\s+de|afin\\s+de|au\\s+lieu\\s+de|vais|vas|va|allons|allez|vont|peux|peut|pouvons|pouvez|peuvent|veux|veut|voulons|voulez|veulent|dois|doit|devons|devez|doivent|faut)(?:\\s+(?:ne\\s+pas|pas|plus|jamais|bien|mieux|vite|le|la|les|lui|leur|me|te|se|nous|vous|y|en))*\\s+)(${COMMON_ER_STEMS})é(?:es?|s)?\\b`,
    'gi'
  );
  text = text.replace(prepEAccentRegex, (fullMatch, prefix: string, stem: string) => {
    const originalVerb = fullMatch.slice(prefix.length);
    const correctedVerb = `${stem}er`;
    recordCorrection(
      'grammaire',
      'Infinitif en « -er » après préposition ou semi-auxiliaire',
      originalVerb,
      correctedVerb,
      `Après une préposition ou un verbe conjugué, le second verbe se met à l’infinitif (« ${correctedVerb} »). Astuce : on peut le remplacer par « vendre » ou « prendre ».`,
      'Règle de l’infinitif'
    );
    return `${prefix}${correctedVerb}`;
  });

  // 17. Majuscules accentuées obligatoires (expressions consacrées)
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

  // 18. Majuscule initiale obligatoire en début de texte et après ponctuation forte (. ! ? …)
  const firstWordRegex = /^(\s*[«"“—–\s]*)([a-zàâäéèêëîïôöùûüçœæ][a-zA-ZÀ-ÿ’'-]*)/;
  const firstWordMatch = text.match(firstWordRegex);
  if (firstWordMatch) {
    const leading = firstWordMatch[1];
    const firstWord = firstWordMatch[2];
    const capitalizedWord = firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
    if (firstWord !== capitalizedWord) {
      text = text.replace(firstWordRegex, `${leading}${capitalizedWord}`);
      recordCorrection(
        'grammaire',
        'Majuscule initiale en début de phrase',
        firstWord,
        capitalizedWord,
        'Toute phrase commence obligatoirement par une lettre majuscule.',
        'Imprimerie nationale & Académie française'
      );
    }
  }

  // Majuscule après point, point d'exclamation, point d'interrogation ou points de suspension
  const afterPunctRegex = /([.!?…](?:[\u00A0\u202F\s]*»)?\s+)([a-zàâäéèêëîïôöùûüçœæ][a-zA-ZÀ-ÿ’'-]*)/g;
  text = text.replace(afterPunctRegex, (fullMatch, punctSpacing: string, word: string) => {
    const capitalizedWord = word.charAt(0).toUpperCase() + word.slice(1);
    if (word !== capitalizedWord) {
      recordCorrection(
        'grammaire',
        'Majuscule après ponctuation de fin de phrase',
        word,
        capitalizedWord,
        'Le premier mot suivant un point, un point d’interrogation, un point d’exclamation ou des points de suspension prend une majuscule.',
        'Règle typographique et grammaticale'
      );
      return `${punctSpacing}${capitalizedWord}`;
    }
    return fullMatch;
  });

  // 19. Abréviations courantes (Mr -> M., etc.)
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

  // 20. Détection des pléonasmes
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

  const asl = wordCount / sentenceCount;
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
