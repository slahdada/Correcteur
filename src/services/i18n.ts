/**
 * نظام الترجمة واللغات (Français & العربية)
 */

export type AppLanguage = 'fr' | 'ar';

export interface Translations {
  appName: string;
  brandTagline: string;
  correctionTab: string;
  stylerTab: string;
  guideTab: string;
  installApp: string;
  export: string;
  listen: string;
  instantClean: string;
  aiAnalyze: string;
  sampleTextBtn: string;
  revealSpaces: string;
  originalText: string;
  cleanedText: string;
  detectedImprovements: string;
  applyAll: string;
  apply: string;
  dismiss: string;
  words: string;
  characters: string;
  withoutSpaces: string;
  sentences: string;
  readingTime: string;
  readability: string;
  adjustments: string;
  copy: string;
  copied: string;
  clear: string;
  emptySourcePrompt: string;
  emptyCleanPrompt: string;
  offlineNotice: string;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  fr: {
    appName: 'Correcteur Graph',
    brandTagline: 'Correcteur & Styliste',
    correctionTab: 'Correction & Orthotypo',
    stylerTab: 'Stylisation de Paragraphes',
    guideTab: 'Guide des Règles',
    installApp: 'Installer l’app',
    export: 'Exporter',
    listen: 'Écouter la lecture',
    instantClean: 'Corriger (0ms)',
    aiAnalyze: 'Analyse IA Rapide',
    sampleTextBtn: 'Exemple',
    revealSpaces: 'Révéler insécables (⍽)',
    originalText: 'Texte source (saisie ou import)',
    cleanedText: 'Texte typographiquement soigné',
    detectedImprovements: 'Améliorations détectées',
    applyAll: 'Tout appliquer',
    apply: 'Appliquer',
    dismiss: 'Ignorer',
    words: 'mots',
    characters: 'signes',
    withoutSpaces: 'sans esp.',
    sentences: 'phrases',
    readingTime: 'min de lecture',
    readability: 'Lisibilité',
    adjustments: 'Ajustements',
    copy: 'Copier',
    copied: 'Copié !',
    clear: 'Effacer',
    emptySourcePrompt: 'Saisissez ou collez votre texte ici…',
    emptyCleanPrompt: 'Tapez ou collez votre texte à gauche, puis cliquez sur Corriger pour afficher le résultat.',
    offlineNotice: 'Mode hors ligne actif · Moteur typographique local 100% opérationnel',
  },
  ar: {
    appName: 'تايبوغراف',
    brandTagline: 'تدقيق وضبط أسلوبي',
    correctionTab: 'التدقيق والترقيم العربي',
    stylerTab: 'تحوير أساليب الفقرات',
    guideTab: 'قواعد الإملاء والترقيم',
    installApp: 'تثبيت التطبيق',
    export: 'تصدير النص',
    listen: 'استماع صوتي',
    instantClean: 'تدقيق فوري (0ms)',
    aiAnalyze: 'تدقيق الذكاء الاصطناعي',
    sampleTextBtn: 'نص تجريبي',
    revealSpaces: 'إظهار المسافات (⍽)',
    originalText: 'النص الأصلي (إدخال أو لصق)',
    cleanedText: 'النص المصوّب والمضبوط طباعياً',
    detectedImprovements: 'التصويبات المقترحة',
    applyAll: 'تطبيق الكل',
    apply: 'تطبيق',
    dismiss: 'تجاهل',
    words: 'كلمة',
    characters: 'حرف',
    withoutSpaces: 'دون فراغات',
    sentences: 'جملة',
    readingTime: 'دقيقة قراءة',
    readability: 'المقروئية',
    adjustments: 'تعديلات',
    copy: 'نسخ النص',
    copied: 'تم النسخ !',
    clear: 'مسح',
    emptySourcePrompt: 'اكتب أو الصق نصك العربي هنا…',
    emptyCleanPrompt: 'اكتب نصك في المساحة المقابلة ثم اضغط «تدقيق فوري» لمشاهدة النص مصوّباً ومشكولاً.',
    offlineNotice: 'الوضع دون اتصال نشط · محرك التدقيق العربي المحلي يعمل بنسبة 100%',
  },
};

export const SAMPLE_TEXT_FR = `A la fois surpris et emus, les membres de l'equipe ont declare: "C'est un grand pas en avant, voire meme une reussite totale!"
En effet, pres de 10000 personnes ont repondu present... Mr Dupont a souligne que le chiffre d'affaire avait grimpe de 15% pour atteindre 1500000 € .
Ca va sans dire, le coeur et l'oeil du public etaient conquis!`;

export const SAMPLE_TEXT_AR = `في الحقيقه ، قام الاستاذ بزيارة المدرسه و قال : " هاذا يوم عظيم ، و شكراً لكم جميعن ! " .
ان شاء الله سوف نستمر علي هاذا المنوال في نفس الوقت .
هل تعلم ان عدد الطلاب وصل الي 15000 طالب ؟`;
