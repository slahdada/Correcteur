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

// Frontières de mots Unicode compatibles avec toutes les lettres accentuées françaises et traits d'union
const FR_START = '(?<![a-zA-ZÀ-ÿœæŒÆ0-9_-])';
const FR_END = '(?![a-zA-ZÀ-ÿœæŒÆ0-9_-])';

function frWordRegex(pattern: string, flags = 'gi'): RegExp {
  return new RegExp(`${FR_START}(?:${pattern})${FR_END}`, flags);
}

// Dictionnaire de ligatures françaises obligatoires
const LIGATURES_OE: Array<[RegExp, string]> = [
  [frWordRegex('(c)oeur(s?)'), '$1œur$2'],
  [frWordRegex('(s)oeur(s?)'), '$1œur$2'],
  [frWordRegex('(o)eil'), '$1œil'],
  [frWordRegex('(o)euf(s?)'), '$1œuf$2'],
  [frWordRegex('(m)oeurs'), '$1œurs'],
  [frWordRegex('(n)oeud(s?)'), '$1œud$2'],
  [frWordRegex('(v)oeu(x?)'), '$1œu$2'],
  [frWordRegex('(o)euvre(s?)'), '$1œuvre$2'],
  [frWordRegex('(m)anoeuvre(s?)'), '$1anœuvre$2'],
  [frWordRegex("(c)hef[- ]d['’]oeuvres?"), 'chef-d’œuvre'],
  [frWordRegex('(f)oetus'), '$1œtus'],
  [frWordRegex('(o)edipe'), '$1edipe'],
  [frWordRegex('(o)estrog[eè]nes?'), 'œstrogène'],
];

const LIGATURES_AE: Array<[RegExp, string]> = [
  [frWordRegex('ex[- ]aequo'), 'ex æquo'],
  [frWordRegex('et[- ]caetera'), 'et cætera'],
  [frWordRegex('curriculum[- ]vitae'), 'curriculum vitæ'],
  [frWordRegex('laetitia'), 'Lætitia'],
  [frWordRegex('taenia'), 'tænia'],
];

// Dictionnaire de majuscules accentuées obligatoires
const MAJUSCULES_ACCENTUEES: Array<[RegExp, string, string]> = [
  [/(^|[.!?…»]\s+|^["«]\s*)A\s+la\s+fois(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1À la fois', '« À » majuscule accentuée obligatoire'],
  [/(^|[.!?…»]\s+|^["«]\s*)A\s+(l['’]époque|ce\s+moment|titre|présent|travers|vrai\s+dire|cause|défaut|peine|nouveau|partir|cet\s+égard)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1À $2', 'Préposition « À » en début de phrase'],
  [/(^|[.!?…»]\s+|^["«]\s*)A\s+bient[oô]t(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1À bientôt', 'Salutation « À bientôt » avec A accentué'],
  [/(^|[.!?…»]\s+|^["«]\s*)A\s+demain(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1À demain', 'Salutation « À demain » avec A accentué'],
  [/(^|[.!?…»]\s+|^["«]\s*)Ca\s+(va|fait|alors|suffit|marche|semble|donne|permet|dépend)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1Ça $2', 'Pronom « Ça » avec cédille majuscule'],
  [/(^|[.!?…»]\s+|^["«]\s*)C['’]etait(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1C’était', '« C’était » avec E accentué'],
  [/(^|[.!?…»]\s+|^["«]\s*)C['’]est-a-dire(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1C’est-à-dire', '« C’est-à-dire » avec À accentué'],
  [/(^|[.!?…»]\s+|^["«]\s*)Etre(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1Être', 'Verbe « Être » avec accent circonflexe'],
  [/(^|[.!?…»]\s+|^["«]\s*)Etat(s?)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1État$2', 'Nom « État » avec E majuscule accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Etats-Unis(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1États-Unis', 'Nom propre « États-Unis » avec accent'],
  [/(^|[.!?…»]\s+|^["«]\s*)Eglise(s?)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1Église$2', 'Nom « Église » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Ecole(s?)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1École$2', 'Nom « École » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Equipe(s?)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1Équipe$2', 'Nom « Équipe » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Evenement(s?)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1Événement$2', 'Nom « Événement » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Epoque(s?)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1Époque$2', 'Nom « Époque » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Etude(s?)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1Étude$2', 'Nom « Étude » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Edition(s?)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1Édition$2', 'Nom « Édition » avec accent aigu'],
  [/(^|[.!?…»]\s+|^["«]\s*)Element(s?)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1Élément$2', 'Nom « Élément » avec accents'],
  [/(^|[.!?…»]\s+|^["«]\s*)Ile(s?)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1Île$2', 'Nom « Île » avec accent circonflexe'],
  [/(^|[.!?…»]\s+|^["«]\s*)Ou\s+(en\s+est|se\s+trouve|sont|allez|va|allez-vous|vas-tu|est)(?![a-zA-ZÀ-ÿœæŒÆ])/g, '$1Où $2', 'Adverbe de lieu interrogatif « Où »'],
];

// Pléonasmes fréquents à corriger
const PLEONASMES: Array<[RegExp, string, string]> = [
  [frWordRegex('monter\\s+en\\s+haut'), 'monter', '« Monter en haut » est un pléonasme : monter suffit.'],
  [frWordRegex('descendre\\s+en\\s+bas'), 'descendre', '« Descendre en bas » est un pléonasme : descendre suffit.'],
  [frWordRegex('reculer\\s+en\\s+arri[eè]re'), 'reculer', '« Reculer en arrière » est un pléonasme : reculer indique déjà la direction.'],
  [frWordRegex('avancer\\s+en\\s+avant'), 'avancer', '« Avancer en avant » est redondant.'],
  [frWordRegex("au\\s+jour\\s+d['’]aujourd['’]hui"), 'aujourd’hui', '« Au jour d’aujourd’hui » est une lourdeur pléonastique : préférez « aujourd’hui ».'],
  [frWordRegex('voire\\s+m[eê]me'), 'voire', '« Voire même » est un pléonasme : « voire » signifie déjà « et même ».'],
  [frWordRegex('hasard\\s+impr[eé]vu'), 'hasard', 'Le hasard est par nature imprévu.'],
  [frWordRegex('panac[eé]e\\s+universelle'), 'panacée', 'Une panacée guérit par définition tous les maux.'],
  [frWordRegex('collaborer\\s+ensemble'), 'collaborer', 'Collaborer signifie déjà travailler ensemble.'],
  [frWordRegex("pr[eé]voir\\s+[aà]\\s+l['’]avance"), 'prévoir', 'Prévoir signifie par étymologie voir à l’avance.'],
  [frWordRegex('r[eé]p[eé]ter\\s+deux\\s+fois'), 'répéter', 'Répéter suffit pour exprimer une seconde occurrence.'],
  [frWordRegex('comparer\\s+entre\\s+eux'), 'comparer', 'Comparer s’effectue nécessairement entre plusieurs éléments.'],
];

// Fautes de grammaire / usage courantes
const FAUTES_COURANTES: Array<[RegExp, string, string]> = [
  [frWordRegex('comme\\s+m[eê]me'), 'quand même', 'La locution correcte est « quand même » et non « comme même ».'],
  [frWordRegex("faute\\s+d['’]innattention"), 'faute d’inattention', 'Orthographe correcte avec un seul « n » après le préfixe « in- ».'],
  [frWordRegex("c['’]est\\s+de\\s+sa\\s+faute"), 'c’est sa faute', 'Dites « c’est sa faute » ou « c’est de son fait » plutôt que « c’est de sa faute ».'],
  [frWordRegex('malgr[eé]\\s+que'), 'bien que', '« Malgré que » est déconseillé. Préférez « bien que » suivi du subjonctif.'],
  [frWordRegex('autour\\s+de\\s+(\\d+)\\s+heures?'), 'vers $1 heures', '« Autour de » s’applique à l’espace physique, « vers » au temps.'],
  [frWordRegex('tout\\s+a\\s+fait'), 'tout à fait', 'Accent grave obligatoire sur la préposition « à » dans « tout à fait ».'],
  [frWordRegex("c['’]est[- ]a[- ]dire"), 'c’est-à-dire', '« C’est-à-dire » s’écrit avec des traits d’union et un accent grave sur « à ».'],
  [frWordRegex('peut\\s+[eê]tre\\s+que'), 'peut-être que', 'L’adverbe « peut-être » prend un trait d’union lorsqu’il précède « que ».'],
  [frWordRegex('quelque\\s+soit'), 'quel que soit', 'Devant le verbe être au subjonctif, « quel que » s’écrit en deux mots.'],
  [frWordRegex('quelques\\s+soient'), 'quels que soient', 'Devant le verbe être au subjonctif, « quels que » s’écrit en deux mots.'],
  [frWordRegex("chiffre\\s+d['’]affaire"), 'chiffre d’affaires', 'Le chiffre d’affaires prend toujours un « s » à affaires.'],
  [frWordRegex('sa\\s+(va|marche|fonctionne|fait|suffit|dépend|permet|change|commence|continue|semble|donne|coûte|prend)'), 'ça $1', 'Devant un verbe, il faut employer le pronom démonstratif « ça » (cela) et non l’adjectif possessif « sa ».'],
  [frWordRegex('(commencer|continuer|aider|apprendre|chercher|hésiter|réussir|tendre|obliger|inviter|autoriser|penser|veiller|servir|prêt|prête|prêts|prêtes)\\s+a\\s+([a-zàâäéèêëîïôöùûüçœ]+er)'), '$1 à $2', 'Devant un verbe à l’infinitif, on emploie la préposition « à » avec un accent grave (et non le verbe avoir « a »).'],
];

// Fautes d'orthographe lexicale fréquentes
const ORTHOGRAPHE_LEXICALE: Array<[RegExp, string, string]> = [
  [frWordRegex('language(s?)'), 'langage$1', 'En français, « langage » s’écrit sans « u » après le « g » (contrairement à l’anglais).'],
  [frWordRegex('connection(s?)'), 'connexion$1', 'En français, « connexion » s’écrit avec un « x » et non « ct ».'],
  [frWordRegex('d[eé]veloper'), 'développer', 'Le verbe « développer » prend deux « p ».'],
  [frWordRegex('d[eé]velopement'), 'développement', 'Le nom « développement » prend deux « p ».'],
  [frWordRegex('acceuil'), 'accueil', 'Après le « c », on écrit « uei » (« accueil ») pour conserver le son [k].'],
  [frWordRegex('acceuillir'), 'accueillir', 'Le verbe « accueillir » s’écrit avec « uei ».'],
  [frWordRegex('parmis'), 'parmi', 'La préposition « parmi » est invariable et ne prend jamais de « s » final.'],
  [frWordRegex('malgr[eé]s'), 'malgré', 'La préposition « malgré » est invariable et ne prend jamais de « s » final.'],
  [frWordRegex('toujour'), 'toujours', 'L’adverbe « toujours » prend toujours un « s » final.'],
  [frWordRegex('plusieur'), 'plusieurs', 'Le déterminant indéfini « plusieurs » prend toujours un « s » final.'],
  [frWordRegex('discour'), 'discours', 'Le nom « discours » prend toujours un « s » final au singulier comme au pluriel.'],
  [frWordRegex('probl[eé]me(s?)'), 'problème$1', 'Le nom « problème » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('probleme(s?)'), 'problème$1', 'Le nom « problème » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('syst[eé]me(s?)'), 'système$1', 'Le nom « système » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('systeme(s?)'), 'système$1', 'Le nom « système » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('mod[eé]le(s?)'), 'modèle$1', 'Le nom « modèle » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('modele(s?)'), 'modèle$1', 'Le nom « modèle » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('r[eé]gle(s?)'), 'règle$1', 'Le nom « règle » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('d[eè]ja'), 'déjà', 'L’adverbe « déjà » prend un accent aigu sur le « é » et un accent grave sur le « à ».'],
  [frWordRegex('deja'), 'déjà', 'L’adverbe « déjà » prend un accent aigu sur le « é » et un accent grave sur le « à ».'],
  [frWordRegex('tr[eé]s'), 'très', 'L’adverbe « très » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('tres'), 'très', 'L’adverbe « très » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('apr[eé]s'), 'après', 'La préposition « après » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('apres'), 'après', 'La préposition « après » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('bientot'), 'bientôt', 'L’adverbe « bientôt » prend un accent circonflexe sur le « ô ».'],
  [frWordRegex('plutot'), 'plutôt', 'L’adverbe « plutôt » prend un accent circonflexe sur le « ô ».'],
  [frWordRegex('meme(s?)'), 'même$1', 'Le mot « même » prend un accent circonflexe sur le premier « e ».'],
  [frWordRegex('etre'), 'être', 'Le verbe « être » prend un accent circonflexe sur le premier « e ».'],
  [frWordRegex('int[eéè]ret(s?)'), 'intérêt$1', 'Le nom « intérêt » s’écrit avec un accent aigu puis un accent circonflexe (« intérêt »).'],
  [frWordRegex('interet(s?)'), 'intérêt$1', 'Le nom « intérêt » s’écrit avec un accent aigu puis un accent circonflexe (« intérêt »).'],
  [frWordRegex('chateaux'), 'châteaux', 'Le nom « châteaux » prend un accent circonflexe sur le « â ».'],
  [frWordRegex('chateau'), 'château', 'Le nom « château » prend un accent circonflexe sur le « â ».'],
  [frWordRegex('hopital'), 'hôpital', 'Le nom « hôpital » prend un accent circonflexe sur le « ô ».'],
  [frWordRegex('hopitaux'), 'hôpitaux', 'Le nom « hôpitaux » prend un accent circonflexe sur le « ô ».'],
  [frWordRegex('reunion(s?)'), 'réunion$1', 'Le nom « réunion » prend un accent aigu sur le « é ».'],
  [frWordRegex('resultat(s?)'), 'résultat$1', 'Le nom « résultat » prend un accent aigu sur le « é ».'],
  [frWordRegex('qualite(s?)'), 'qualité$1', 'Le nom « qualité » prend un accent aigu sur le « é » final.'],
  [frWordRegex('quantite(s?)'), 'quantité$1', 'Le nom « quantité » prend un accent aigu sur le « é » final.'],
  [frWordRegex('societe(s?)'), 'société$1', 'Le nom « société » s’écrit avec deux accents aigus (« société »).'],
  [frWordRegex('activite(s?)'), 'activité$1', 'Le nom « activité » prend un accent aigu sur le « é » final.'],
  [frWordRegex('delai(s?)'), 'délai$1', 'Le nom « délai » prend un accent aigu sur le « é ».'],
  [frWordRegex('periode(s?)'), 'période$1', 'Le nom « période » prend un accent aigu sur le « é ».'],
  [frWordRegex('decision(s?)'), 'décision$1', 'Le nom « décision » prend un accent aigu sur le « é ».'],
  [frWordRegex('reponse(s?)'), 'réponse$1', 'Le nom « réponse » prend un accent aigu sur le « é ».'],
  [frWordRegex('equipe(s?)'), 'équipe$1', 'Le nom « équipe » prend un accent aigu sur le « é ».'],
  [frWordRegex('etude(s?)'), 'étude$1', 'Le nom « étude » prend un accent aigu sur le « é ».'],
  [frWordRegex('etape(s?)'), 'étape$1', 'Le nom « étape » prend un accent aigu sur le « é ».'],
  [frWordRegex('methode(s?)'), 'méthode$1', 'Le nom « méthode » prend un accent aigu sur le « é ».'],
  [frWordRegex('experience(s?)'), 'expérience$1', 'Le nom « expérience » prend un accent aigu sur le « é ».'],
  [frWordRegex('difference(s?)'), 'différence$1', 'Le nom « différence » prend un accent aigu sur le « é ».'],
  [frWordRegex('different(e?s?)'), 'différent$1', 'L’adjectif « différent » prend un accent aigu sur le « é ».'],
  [frWordRegex('general(e?s?)'), 'général$1', 'L’adjectif « général » s’écrit avec deux accents aigus.'],
  [frWordRegex('necessaire(s?)'), 'nécessaire$1', 'L’adjectif « nécessaire » prend un accent aigu sur le premier « é ».'],
  [frWordRegex('succ[eé]s'), 'succès', 'Le nom « succès » s’écrit avec un accent grave (« è »).'],
  [frWordRegex('succes'), 'succès', 'Le nom « succès » s’écrit avec un accent grave (« è »).'],
];

// Noms courants pour l'accord en nombre après un déterminant pluriel
const COMMON_SINGULAR_NOUNS =
  'résultat|document|dossier|client|vente|achat|projet|service|équipe|méthode|méthodologie|problème|problématique|solution|objectif|délai|réunion|étude|étape|élément|action|mesure|décision|question|réponse|information|donnée|erreur|faute|règle|phrase|mot|texte|paragraphe|chapitre|article|livre|page| rapport|bilan|compte|chiffre|taux|coût|budget|dépense|recette|produit|offre|demande|marché|entreprise|société|organisme|établissement|école|université|étudiant|élève|professeur|enseignant|employé|collaborateur|salarié|cadre|dirigeant|responsable|directeur|membre|partenaire|fournisseur|utilisateur|usager|citoyen|personne|individu|enfant|parent|ami|collègue|voisin|jour|journée|semaine|mois|année|heure|minute|seconde|moment|période|époque|siècle|lieu|endroit|ville|région|pays|état|route|rue|chemin|place|maison|bâtiment|bureau|salle|table|chaise|porte|fenêtre|voiture|train|avion|ordinateur|téléphone|écran|fichier|message|courriel|lettre|note|idée|opinion|avis|conseil|exemple|modèle|système|processus|procédure|outil|moyen|façon|manière|raison|cause|conséquence|effet|impact|avantage|inconvénient|risque|difficulté|obstacle|effort|progrès|changement|modification|amélioration|augmentation|diminution|baisse|hausse|part|partie|point|aspect|sujet|thème|domaine|secteur|activité|tâche|mission|rôle|fonction|poste|contrat|accord|convention|loi|décret|norme|critère|condition|besoin|attente|souhait|intérêt|valeur|qualité|quantité|capacité|compétence|connaissance|expérience|activité|événement|situation|circonstance|occasion|opportunité';

const FEMININE_NOUN_SET = new Set([
  'vente', 'ventes', 'équipe', 'équipes', 'méthode', 'méthodes', 'méthodologie', 'méthodologies',
  'problématique', 'problématiques', 'solution', 'solutions', 'réunion', 'réunions', 'étude', 'études',
  'étape', 'étapes', 'action', 'actions', 'mesure', 'mesures', 'décision', 'décisions', 'question', 'questions',
  'réponse', 'réponses', 'information', 'informations', 'donnée', 'données', 'erreur', 'erreurs',
  'faute', 'fautes', 'règle', 'règles', 'phrase', 'phrases', 'page', 'pages', 'dépense', 'dépenses',
  'recette', 'recettes', 'offre', 'offres', 'demande', 'demandes', 'entreprise', 'entreprises',
  'société', 'sociétés', 'école', 'écoles', 'université', 'universités', 'personne', 'personnes',
  'journée', 'journées', 'semaine', 'semaines', 'année', 'années', 'heure', 'heures', 'minute', 'minutes',
  'seconde', 'secondes', 'période', 'périodes', 'époque', 'époques', 'ville', 'villes', 'région', 'régions',
  'route', 'routes', 'rue', 'rues', 'place', 'places', 'maison', 'maisons', 'salle', 'salles',
  'table', 'tables', 'chaise', 'chaises', 'porte', 'portes', 'fenêtre', 'fenêtres', 'voiture', 'voitures',
  'lettre', 'lettres', 'note', 'notes', 'idée', 'idées', 'opinion', 'opinions', 'procédure', 'procédures',
  'façon', 'façons', 'manière', 'manières', 'raison', 'raisons', 'cause', 'causes', 'conséquence', 'conséquences',
  'difficulté', 'difficultés', 'modification', 'modifications', 'amélioration', 'améliorations',
  'augmentation', 'augmentations', 'diminution', 'diminutions', 'baisse', 'baisses', 'hausse', 'hausses',
  'part', 'parts', 'partie', 'parties', 'activité', 'activités', 'tâche', 'tâches', 'mission', 'missions',
  'fonction', 'fonctions', 'convention', 'conventions', 'loi', 'lois', 'norme', 'normes', 'condition', 'conditions',
  'attente', 'attentes', 'valeur', 'valeurs', 'qualité', 'qualités', 'quantité', 'quantités', 'capacité', 'capacités',
  'compétence', 'compétences', 'connaissance', 'connaissances', 'expérience', 'expériences',
  'situation', 'situations', 'circonstance', 'circonstances', 'occasion', 'occasions', 'opportunité', 'opportunités',
]);

// Abréviations courantes selon l'Imprimerie nationale
const ABREVIATIONS: Array<[RegExp, string, string]> = [
  [new RegExp(`${FR_START}Mr\\.?\\s+`, 'g'), 'M. ', 'En français, l’abréviation de « Monsieur » est « M. » (« Mr » est l’abréviation anglaise de Mister).'],
  [new RegExp(`${FR_START}Mrs\\.?\\s+`, 'g'), 'Mme ', 'L’abréviation de « Madame » est « Mme » sans point abréviatif.'],
  [new RegExp(`${FR_START}Mme\\.\\s+`, 'g'), 'Mme ', '« Mme » ne prend pas de point abréviatif car la dernière lettre du mot abrégé est présente.'],
  [new RegExp(`${FR_START}Mlle\\.\\s+`, 'g'), 'Mlle ', '« Mlle » s’écrit sans point abréviatif.'],
  [new RegExp(`${FR_START}Dr\\.\\s+`, 'g'), 'Dr ', '« Dr » s’écrit sans point abréviatif en français.'],
  [new RegExp(`${FR_START}Me\\.\\s+`, 'g'), 'Me ', '« Me » (Maître) s’écrit sans point abréviatif.'],
  [frWordRegex('no\\s+(\\d+)'), 'n°\u00A0$1', 'Abréviation de « numéro » : « n° » suivi d’une espace insécable.'],
  [new RegExp(`${FR_START}N[oO]\\.?\\s*(\\d+)${FR_END}`, 'g'), 'N°\u00A0$1', 'Majuscule : « N° » avec signe degré et espace insécable.'],
  [frWordRegex('1(er|ère)', 'g'), '1er', 'Ordinal : 1er (premier)'],
  [frWordRegex('2(ème|eme)'), '2e', 'L’Imprimerie nationale proscrit « 2ème » au profit de « 2e ».'],
  [frWordRegex('3(ème|eme)'), '3e', 'L’abréviation académique de troisième est « 3e » et non « 3ème ».'],
  [frWordRegex('4(ème|eme)'), '4e', 'L’abréviation académique de quatrième est « 4e ».'],
];

// Radicaux de verbes courants du 1er groupe
const COMMON_ER_STEMS =
  'parl|mang|travaill|regard|écout|march|cherch|trouv|donn|demand|rest|pass|commenc|continu|oubli|aim|arriv|rentr|montr|présent|prépar|propos|souhait|chang|corrig|utilis|développ|expliqu|partag|accept|refus|décid|espér|envoy|achet|appel|cré|essay|pay|jou|laiss|manqu|not|pens|port|pos|quitt|racont|rappel|sembl|termin|tomb|touch|tourn|visit|voyag|test|constat|remarqu|réalis|vérifi|valid|ajout|amélior|analys|annonc|apport|assur|augment|avanc|baiss|bloqu|calcul|caus|cibl|collabor|communiqu|compar|complét|compt|concern|confirm|conseill|considér|consult|contact|particip|contrôl|coordonn|coup|coût|couvr|critiqu|début|déclar|déclench|unifi|défin|démarr|démontr|dépass|déplac|dépos|dérang|désir|détermin|détest|diminu|dirig|discut|dispos|distribu|divis|domin|doubl|dur|échang|échou|éclair|économis|écart|évalu|évit|évoqu|examin|exécut|exerc|exist|exig|expériment|exploit|explor|exprim|facilit|ferm|fix|fonctionn|form|formul|fourn|frapp|gagn|gard|génér|gér|guid|habill|habit|hésit|identifi|ignor|illustr|imagin|impliqu|import|impos|indiqu|influenc|inform|insist|inspir|install|intégr|intéress|interrog|interven|invit|jug|justifi|lanc|limit|livr|log|mainten|maîtris|manifest|marqu|men|mentionn|mesur|mérit|modifi|mont|multipli|nécessit|négoci|nettoy|nomm|observ|occup|opér|organis|orient|os|ouvr|particip|patient|perfectionn|persévér|pilot|plaç|planifi|plaisant|pleur|point|port|posséd|postul|pouss|pratiqu|précis|préfér|préoccup|préserv|privilégi|procéd|procur|programm|progress|projet|prolong|prononc|protég|prouv|provoqu|publi|qualifi|questionn|ralent|ramen|rang|rapport|rassur|rat|réag|récapitul|recherch|recommand|recommenc|récompens|récupér|rédig|réduis|référenc|réfléch|réform|regroup|régl|regrett|rejet|relanc|relev|reli|remplaç|remport|rencontr|renforc|renouvel|renseign|répar|répart|répét|répond|report|repos|représent|reproch|réserv|résist|respect|ressembl|ressent|restaur|résult|résum|retir|retourn|retrouv|réuss|réveill|révél|revendiqu|rêv|risqu|roul|sauv|sélectionn|sépar|signal|sign|signifi|simplifi|situ|soign|sollicit|souffl|soulev|soulign|soupçonn|sout|spécifi|stabilis|stimul|structur|succéd|suggér|suppos|supprim|surmont|surpass|surpren|surveill|tâch|téléphon|tent|tir|tolér|trait|transform|transmet|transport|tri|tromp|trouv|valoris|vari|veill|vérifi|vers|vis|vot';

const ER_VERB_EXACT_E_REGEX = new RegExp(`^(${COMMON_ER_STEMS})(e|es|ent)$`, 'i');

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
  va: 'vais',
  est: 'suis',
  es: 'suis',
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
};

// Verbes mal conjugués après "ils / elles" ou un groupe nominal pluriel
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
  devient: 'deviennent',
  deviens: 'deviennent',
  met: 'mettent',
  mets: 'mettent',
  permet: 'permettent',
  permets: 'permettent',
  promet: 'promettent',
  promets: 'promettent',
  part: 'partent',
  pars: 'partent',
  sort: 'sortent',
  sors: 'sortent',
  attend: 'attendent',
  attends: 'attendent',
  répond: 'répondent',
  réponds: 'répondent',
  rend: 'rendent',
  rends: 'rendent',
};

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
    const apostropheRegex = /([a-zA-ZÀ-ÿœæŒÆ0-9])'([a-zA-ZÀ-ÿœæŒÆ])/g;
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

  // 4. Espaces insécables autour des guillemets français existants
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

  // 5. Espaces insécables devant la ponctuation double (: ; ! ?)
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
  const symbolesRegex = new RegExp(`(\\d+)(?:[ \\t]+|(?<![\\u00A0\\u202F]))(%|‰|€|\\$|£|CHF)${FR_END}`, 'g');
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
  const thousandsRegex = new RegExp(`${FR_START}(\\d{1,3})[ \\t]+(\\d{3})${FR_END}`, 'g');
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

  // 11b. Accord en nombre du nom après déterminant pluriel (les, des, ces, mes, tes, ses, nos, vos, leurs, plusieurs, quelques, deux, trois, quatre, nombreux, nombreuses)
  const pluralDetNounRegex = new RegExp(
    `${FR_START}((?:les|des|ces|mes|tes|ses|nos|vos|leurs|plusieurs|quelques|certains|certaines|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|nombreux|nombreuses|différents|différentes)(?:\\s+(?:autres|nouveaux|nouvelles|grands|grandes|petits|petites|bons|bonnes|principaux|principales|premiers|premières|derniers|dernières))?\\s+)(${COMMON_SINGULAR_NOUNS})${FR_END}`,
    'gi'
  );
  text = text.replace(pluralDetNounRegex, (fullMatch, detPrefix: string, singNoun: string) => {
    const lowerNoun = singNoun.toLowerCase();
    // Si le mot se termine déjà par s, x ou z, ne pas le modifier
    if (/[sxz]$/.test(lowerNoun)) return fullMatch;
    const pluralNoun = lowerNoun.endsWith('eau') || lowerNoun.endsWith('eu')
      ? `${singNoun}x`
      : lowerNoun.endsWith('al')
      ? `${singNoun.slice(0, -2)}aux`
      : `${singNoun}s`;
    recordCorrection(
      'grammaire',
      'Accord du nom au pluriel',
      `${detPrefix.trim()} ${singNoun}`,
      `${detPrefix.trim()} ${pluralNoun}`,
      `Après le déterminant pluriel « ${detPrefix.trim()} », le nom « ${singNoun} » s’accorde au pluriel (« ${pluralNoun} »).`,
      'Accord dans le groupe nominal'
    );
    return `${detPrefix}${pluralNoun}`;
  });

  // 12. Conjugaison : Accord du verbe avec « tu » (uniquement lorsque « tu » n'est pas précédé d'un trait d'union d'inversion)
  const tuVerbRegex = new RegExp(
    `${FR_START}(tu(?:\\s+ne|\\s+n’)?(?:\\s+(?:me|m’|te|t’|se|s’|le|la|les|lui|leur|nous|y|en))?\\s+)([a-zàâäéèêëîïôöùûüçœ]+)${FR_END}`,
    'gi'
  );
  text = text.replace(tuVerbRegex, (fullMatch, prefix: string, word: string) => {
    const lowerWord = word.toLowerCase();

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

    // Accord des verbes identifiés du 1er groupe (en -e ou -ent au lieu de -es)
    const erMatch = lowerWord.match(ER_VERB_EXACT_E_REGEX);
    if (erMatch && erMatch[2].toLowerCase() !== 'es') {
      const stem = word.slice(0, word.length - erMatch[2].length);
      const correctedWord = `${stem}es`;
      recordCorrection(
        'grammaire',
        'Accord du verbe avec le pronom « tu »',
        word,
        correctedWord,
        `Au présent de l’indicatif comme au présent du subjonctif, le verbe conjugué avec « tu » prend la terminaison « -es » (« ${prefix.trim()} ${correctedWord} »).`,
        'Règle d’accord sujet-verbe'
      );
      return `${prefix}${correctedWord}`;
    }

    return fullMatch;
  });

  // 13. Conjugaison : Accord du verbe avec « je »
  const jeVerbRegex = new RegExp(
    `${FR_START}(je(?:\\s+ne|\\s+n’)?(?:\\s+(?:me|m’|te|t’|se|s’|le|la|les|lui|leur|vous|y|en))?\\s+)([a-zàâäéèêëîïôöùûüçœ]+)${FR_END}`,
    'gi'
  );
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

    const erMatch = lowerWord.match(ER_VERB_EXACT_E_REGEX);
    if (erMatch && erMatch[2].toLowerCase() !== 'e') {
      const stem = word.slice(0, word.length - erMatch[2].length);
      const correctedWord = `${stem}e`;
      recordCorrection(
        'grammaire',
        'Accord du verbe avec le pronom « je »',
        word,
        correctedWord,
        `Avec le pronom de la 1re personne « je », un verbe du 1er groupe se termine par « -e » (« ${correctedWord} »).`,
        'Grammaire de l’Académie française'
      );
      return `${prefix}${correctedWord}`;
    }

    return fullMatch;
  });

  // 14. Conjugaison : Accord du verbe avec « il / elle / on »
  const ilVerbRegex = new RegExp(
    `${FR_START}((?:il|elle|on)(?:\\s+ne|\\s+n’)?(?:\\s+(?:me|m’|te|t’|se|s’|le|la|les|lui|leur|nous|vous|y|en))?\\s+)([a-zàâäéèêëîïôöùûüçœ]+)${FR_END}`,
    'gi'
  );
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

    const erMatch = lowerWord.match(ER_VERB_EXACT_E_REGEX);
    if (erMatch && erMatch[2].toLowerCase() !== 'e') {
      const stem = word.slice(0, word.length - erMatch[2].length);
      const correctedWord = `${stem}e`;
      recordCorrection(
        'grammaire',
        'Accord du verbe à la 3e personne du singulier',
        word,
        correctedWord,
        `Avec le sujet singulier « ${prefix.trim().split(/\s+/)[0]} », le verbe du 1er groupe prend la terminaison « -e » (« ${correctedWord} »).`,
        'Règle d’accord sujet-verbe'
      );
      return `${prefix}${correctedWord}`;
    }

    return fullMatch;
  });

  // 15. Conjugaison : Accord du verbe avec « ils / elles »
  const ilsVerbRegex = new RegExp(
    `${FR_START}((?:ils|elles)(?:\\s+ne|\\s+n’)?(?:\\s+(?:me|m’|te|t’|se|s’|le|la|les|lui|leur|nous|vous|y|en))?\\s+)([a-zàâäéèêëîïôöùûüçœ]+)${FR_END}`,
    'gi'
  );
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

    const erMatch = lowerWord.match(ER_VERB_EXACT_E_REGEX);
    if (erMatch && erMatch[2].toLowerCase() !== 'ent') {
      const stem = word.slice(0, word.length - erMatch[2].length);
      const correctedWord = `${stem}ent`;
      recordCorrection(
        'grammaire',
        'Accord du verbe à la 3e personne du pluriel',
        word,
        correctedWord,
        `Avec le pronom pluriel « ${prefix.trim().split(/\s+/)[0]} », le verbe du 1er groupe prend la terminaison « -ent » (« ${correctedWord} »).`,
        'Règle d’accord sujet-verbe'
      );
      return `${prefix}${correctedWord}`;
    }

    return fullMatch;
  });

  // 15b. Accord du verbe après un groupe nominal sujet au pluriel (ex: « Les résultats de ce trimestre montre » -> « montrent »)
  const pluralNPVerbRegex = new RegExp(
    `(^|[.!?…;:]\\s+|\\b(?:que|qu’|car|parce\\s+que|puisque|lorsque|quand|si|comme|mais|et)\\s+)((?:les|des|ces|mes|tes|ses|nos|vos|leurs|plusieurs|quelques|certains|certaines|nombreux|nombreuses)\\s+[a-zàâäéèêëîïôöùûüçœ]+[sx](?:\\s+(?:de|du|des|d’|en|sur|dans|pour|avec|sans)\\s+(?:ce|cet|cette|ces|le|la|les|l’|un|une|mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leur|leurs)?\\s*[a-zàâäéèêëîïôöùûüçœ-]+)?(?:\\s+ne|\\s+n’)?(?:\\s+(?:se|s’|le|la|les|lui|leur|nous|vous|y|en))?\\s+)([a-zàâäéèêëîïôöùûüçœ]+)${FR_END}`,
    'gi'
  );
  text = text.replace(pluralNPVerbRegex, (fullMatch, clauseStart: string, npPrefix: string, verbWord: string) => {
    const lowerWord = verbWord.toLowerCase();
    if (IRREGULAR_ILS_MAP[lowerWord]) {
      const correctedWord = IRREGULAR_ILS_MAP[lowerWord];
      recordCorrection(
        'grammaire',
        'Accord du verbe avec le groupe nominal sujet pluriel',
        verbWord,
        correctedWord,
        `Le noyau du groupe sujet (« ${npPrefix.trim()} ») étant au pluriel, le verbe s’accorde à la 3e personne du pluriel (« ${correctedWord} »).`,
        'Accord sujet-verbe'
      );
      return `${clauseStart}${npPrefix}${correctedWord}`;
    }

    const erMatch = lowerWord.match(ER_VERB_EXACT_E_REGEX);
    if (erMatch && erMatch[2].toLowerCase() !== 'ent') {
      const stem = verbWord.slice(0, verbWord.length - erMatch[2].length);
      const correctedWord = `${stem}ent`;
      recordCorrection(
        'grammaire',
        'Accord du verbe avec le groupe nominal sujet pluriel',
        verbWord,
        correctedWord,
        `Le groupe sujet (« ${npPrefix.trim()} ») étant au pluriel, le verbe du 1er groupe prend la terminaison « -ent » (« ${correctedWord} »).`,
        'Accord sujet-verbe'
      );
      return `${clauseStart}${npPrefix}${correctedWord}`;
    }

    return fullMatch;
  });

  // 16. Distinction Participe passé (-é) vs Infinitif (-er)
  // A) Après auxiliaire avoir/être -> participe passé (-é) au lieu de l'infinitif (-er)
  const auxErRegex = new RegExp(
    `${FR_START}((?:ai|as|a|avons|avez|ont|avais|avait|avions|aviez|avaient|aurai|auras|aura|aurons|aurez|auront|aurais|aurait|avoir|suis|es|est|sommes|êtes|sont|étais|était|étions|étiez|étaient|être)(?:\\s+(?:pas|plus|jamais|déjà|bien|mal|très|beaucoup|vite|enfin|aussi|encore|tout))?\\s+)(${COMMON_ER_STEMS})er${FR_END}`,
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
      `Après l’auxiliaire avoir ou être, le verbe se met au participe passé (« ${correctedVerb} ») et non à l’infinitif (« ${originalVerb} »).`,
      'Accord du participe passé'
    );
    return `${prefix}${correctedVerb}`;
  });

  // B) Après préposition (pour, sans, avant de, afin de, au lieu de) ou semi-auxiliaire -> infinitif (-er) au lieu de (-é)
  const prepEAccentRegex = new RegExp(
    `${FR_START}((?:pour|sans|avant\\s+de|afin\\s+de|au\\s+lieu\\s+de|vais|vas|va|allons|allez|vont|peux|peut|pouvons|pouvez|peuvent|veux|veut|voulons|voulez|veulent|dois|doit|devons|devez|doivent|faut)(?:\\s+(?:ne\\s+pas|pas|plus|jamais|bien|mieux|vite|le|la|les|lui|leur|me|te|se|nous|vous|y|en))*\\s+)(${COMMON_ER_STEMS})é(?:es?|s)?${FR_END}`,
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
      `Après une préposition ou un verbe conjugué, le second verbe se met à l’infinitif (« ${correctedVerb} »).`,
      'Règle de l’infinitif'
    );
    return `${prefix}${correctedVerb}`;
  });

  // C) Accord du participe passé employé avec « avoir » lorsque le COD pluriel précède le verbe (ex: « les documents que vous avez demandé » -> « demandés »)
  const codQueParticipleRegex = new RegExp(
    `${FR_START}((?:les|des|ces|mes|tes|ses|nos|vos|leurs|plusieurs|quelques)\\s+)([a-zàâäéèêëîïôöùûüçœ]+[sx])(\\s+(?:que|qu’)\\s*(?:je|j’|tu|il|elle|on|nous|vous|ils|elles)\\s+(?:ai|as|a|avons|avez|ont|avais|avait|avions|aviez|avaient)\\s+)(${COMMON_ER_STEMS})é(e?)${FR_END}`,
    'gi'
  );
  text = text.replace(
    codQueParticipleRegex,
    (_fullMatch, det: string, pluralNoun: string, relClause: string, stem: string, femE: string) => {
      const lowerNoun = pluralNoun.toLowerCase();
      const isFem = Boolean(femE) || FEMININE_NOUN_SET.has(lowerNoun);
      const originalParticiple = `${stem}é${femE}`;
      const agreedParticiple = `${stem}é${isFem ? 'es' : 's'}`;
      recordCorrection(
        'grammaire',
        'Accord du participe passé avec le COD placé avant « avoir »',
        originalParticiple,
        agreedParticiple,
        `Le participe passé conjugué avec l’auxiliaire « avoir » s’accorde en genre et en nombre avec le complément d’objet direct (« ${det.trim()} ${pluralNoun} ») placé avant le verbe (« ${agreedParticiple} »).`,
        'Accord du participe passé avec avoir'
      );
      return `${det}${pluralNoun}${relClause}${agreedParticiple}`;
    }
  );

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
 * Remet toutes les valeurs à 0 lorsque le texte est vide.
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
      readabilityScore: 0,
      readabilityGrade: 'Aucun texte',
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
