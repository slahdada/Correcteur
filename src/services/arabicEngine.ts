/**
 * محرك التدقيق الإملائي والترقيم والطباعة العربية
 * مبني وفقاً لقواعد مجمع اللغة العربية وضوابط علامات الترقيم في اللغة العربية
 */

import { TypoCorrectionItem, EngineResult } from './orthotypographyEngine';

// 1. تصحيح همزة القطع في الكلمات والحروف الشائعة
const HAMZAT_QAT: Array<[RegExp, string, string]> = [
  [/\bالي\b/g, 'إلى', 'همزة القطع مكسورة في حرف الجر «إلى»'],
  [/\bان\b/g, 'إن', 'همزة القطع في «إن» أو «أن»'],
  [/\bاذا\b/g, 'إذا', 'همزة القطع مكسورة في «إذا» الشرطية والظرفية'],
  [/\bاو\b/g, 'أو', 'همزة القطع مفتوحة في حرف العطف «أو»'],
  [/\bام\b/g, 'أم', 'همزة القطع في حرف العطف «أم»'],
  [/\bايضا\b/g, 'أيضاً', 'همزة القطع وتنوين النصب في «أيضاً»'],
  [/\bاي\b/g, 'أي', 'همزة القطع في اسم/حرف «أي»'],
  [/\bالان\b/g, 'الآن', 'المدة على الألف في «الآن»'],
  [/\bاكثر\b/g, 'أكثر', 'همزة القطع في اسم التفضيل «أكثر»'],
  [/\bاكبر\b/g, 'أكبر', 'همزة القطع في «أكبر»'],
  [/\bاصغر\b/g, 'أصغر', 'همزة القطع في «أصغر»'],
  [/\bافضل\b/g, 'أفضل', 'همزة القطع في «أفضل»'],
  [/\baهم\b/g, 'أهم', 'همزة القطع في «أهم»'],
  [/\bاصبح\b/g, 'أصبح', 'همزة القطع في الفعل الماضي الرباعي «أصبح»'],
  [/\bاعلن\b/g, 'أعلن', 'همزة القطع في الفعل الماضي الرباعي «أعلن»'],
  [/\bاكد\b/g, 'أكد', 'همزة القطع في الفعل «أكد»'],
  [/\bانجز\b/g, 'أنجز', 'همزة القطع في الفعل «أنجز»'],
  [/\bاعرب\b/g, 'أعرب', 'همزة القطع في «أعرب»'],
  [/\bاول\b/g, 'أول', 'همزة القطع في «أول»'],
  [/\bاخير\b/g, 'أخير', 'همزة القطع في «أخير»'],
];

// 2. تصحيح الألف المقصورة والياء المتطرفة
const ALIF_MAQSURA: Array<[RegExp, string, string]> = [
  [/\bعلي\b(?=\s+[ا-ي]+)/g, 'على', 'الألف المقصورة في حرف الجر «على» (تمييزاً له عن الاسم عَليّ)'],
  [/\bحتي\b/g, 'حتى', 'الألف المقصورة في حرف الغاية «حتى»'],
  [/\bبلي\b/g, 'بلى', 'الألف المقصورة في حرف الجواب «بلى»'],
  [/\bلدي\b/g, 'لدى', 'الألف المقصورة في الظرف «لدى»'],
  [/\bمتي\b/g, 'متى', 'الألف المقصورة في اسم الاستفهام «متى»'],
  [/\bراي\b/g, 'رأى', 'كتابة الفعل «رأى» بهمزة على الألف وألف مقصورة'],
];

// 3. تصحيح التاء المربوطة التي تُكتب هاءً سهواً
const TAA_MARBUTA: Array<[RegExp, string, string]> = [
  [/\bمدرسه\b/g, 'مدرسة', 'التاء المربوطة في «مدرسة»'],
  [/\bمدينه\b/g, 'مدينة', 'التاء المربوطة في «مدينة»'],
  [/\bجامعه\b/g, 'جامعة', 'التاء المربوطة في «جامعة»'],
  [/\bحياه\b/g, 'حياة', 'التاء المربوطة في «حياة»'],
  [/\bشركه\b/g, 'شركة', 'التاء المربوطة في «شركة»'],
  [/\bفتره\b/g, 'فترة', 'التاء المربوطة في «فترة»'],
  [/\bخطه\b/g, 'خطة', 'التاء المربوطة في «خطة»'],
  [/\bطريقه\b/g, 'طريقة', 'التاء المربوطة في «طريقة»'],
  [/\bمنطقه\b/g, 'منطقة', 'التاء المربوطة في «منطقة»'],
  [/\bنسبه\b/g, 'نسبة', 'التاء المربوطة في «نسبة»'],
  [/\bثقافه\b/g, 'ثقافة', 'التاء المربوطة في «ثقافة»'],
  [/\bرساله\b/g, 'رسالة', 'التاء المربوطة في «رسالة»'],
  [/\bلغه\b/g, 'لغة', 'التاء المربوطة في «لغة»'],
  [/\bامه\b/g, 'أمة', 'الهمزة والتاء المربوطة في «أمة»'],
  [/\bدوله\b/g, 'دولة', 'التاء المربوطة في «دولة»'],
];

// 4. تصحيحات الأخطاء الإملائية والتركيبية الشائعة
const COMMON_ARABIC_MISTAKES: Array<[RegExp, string, string]> = [
  [/\bإنشاء\s+الله\b/g, 'إن شاء الله', '«إن شاء الله» تكتب منفصلة، لأن «إنشاء» تعني خلق وإيجاد'],
  [/\bانشاء\s+الله\b/g, 'إن شاء الله', 'كتابة «إن شاء الله» منفصلة مع همزة إن'],
  [/\bشكرن\b/g, 'شكراً', 'تنوين النصب بالألف «شكراً» وليس نوناً'],
  [/\bعفون\b/g, 'عفواً', 'تنوين النصب «عفواً»'],
  [/\bاهلن\b/g, 'أهلاً', 'تنوين النصب «أهلاً» مع همزة القطع'],
  [/\bمرحبنبك\b/g, 'مرحباً بك', 'الفصل والتنوين في «مرحباً بك»'],
  [/\bهاذا\b/g, 'هذا', 'حذف الألف بعد الهاء كتابةً في اسم الإشارة «هذا»'],
  [/\bهاذه\b/g, 'هذه', 'حذف الألف بعد الهاء في «هذه»'],
  [/\bهاؤلاء\b/g, 'هؤلاء', 'حذف الألف في «هؤلاء»'],
  [/\bذالك\b/g, 'ذلك', 'حذف الألف بعد الذال في «ذلك»'],
  [/\bلاكن\b/g, 'لكن', 'حذف الألف بعد اللام في حرف الاستدراك «لكن»'],
  [/\bاللذي\b/g, 'الذي', 'كتابة لام واحدة في الاسم الموصول «الذي»'],
  [/\bاللتي\b/g, 'التي', 'كتابة لام واحدة في «التي»'],
  [/\bانتي\b/g, 'أنتِ', 'ضمير المخاطبة «أنتِ» بالكسرة وليس بالياء'],
  [/\bإنتي\b/g, 'أنتِ', 'الصواب «أنتِ» بكسر التاء'],
  [/\bجزاك\s+الله\s+خير\b/g, 'جزاك الله خيراً', 'تنوين النصب في المفعول به «خيراً»'],
  [/\bصباح\s+الخير\b/g, 'صباح الخير', 'تحية الصباح الفصيحة'],
];

// 5. الحشو والتعابير الركيكة (الأسلوب)
const ARABIC_STYLE_PLEONASMS: Array<[RegExp, string, string]> = [
  [/\bقام\s+ب(زيارة|دراسة|تحليل|إنجاز|كتابة|بحث)\b/g, 'تولى $1', 'تجنب الصيغة المترجمة «قام بـ» واستبدالها بالفعل المباشر'],
  [/\bلعب\s+دوراً\b/g, 'أدّى دوراً', 'الدور يؤدَّى فصاحة ولا يُلعب في المقامات الجادة'],
  [/\bفي\s+نفس\s+الوقت\b/g, 'في الوقت ذاته', 'تقديم المؤكد فصاحة: «في الوقت ذاته» أو «معاً»'],
  [/\bبشكل\s+كامل\b/g, 'تماماً', 'استعمال الحال الفصيح «تماماً» أو «كلياً» عوضاً عن «بشكل كامل»'],
  [/\bبشكل\s+عام\b/g, 'عموماً', 'استعمال «عموماً» أو «بوجه عام»'],
  [/\bمن\s+أجل\b/g, 'لـ', 'التخفيف باستعمال لام التعليل'],
  [/\bنظراً\s+لكون\b/g, 'نظراً إلى أن', '«نظر إلى» يتعدى بإلى وليس باللام'],
  [/\bلا\s+شك\s+فيه\b/g, 'لا شك فيه', 'تثبيت التعبير الفصيح'],
];

/**
 * معالجة النصوص العربية وتطبيق ضوابط الإملاء والترقيم الفصيحة
 */
export function processArabicOrthotypography(inputText: string): EngineResult {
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

  function record(
    category: TypoCorrectionItem['category'],
    title: string,
    original: string,
    replacement: string,
    explanation: string,
    ruleCitation?: string
  ) {
    corrections.push({
      id: `ar-corr-${corrections.length + 1}-${Math.random().toString(36).substring(2, 6)}`,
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

  // 0. اختزال الفراغات المتكررة
  if (/[ \t]{2,}/.test(text)) {
    text = text.replace(/[ \t]{2,}/g, ' ');
    record(
      'orthotypographie',
      'فراغات متكررة',
      '  ',
      ' ',
      'اختزال الفراغات المتعددة المتتالية إلى فراغ طباعي واحد.',
      'أصول الرسم الطباعي'
    );
  }

  // 1. استبدال علامات الترقيم اللاتينية بنظيراتها العربية المعتمدة
  // علامة الاستفهام العربية ؟
  if (/\?/.test(text)) {
    text = text.replace(/\?/g, '؟');
    record(
      'orthotypographie',
      'علامة الاستفهام العربية (؟)',
      '?',
      '؟',
      'في اللغة العربية تُستخدم علامة الاستفهام المقلوبة يميناً (U+061F) بدلاً من اللاتينية.',
      'مجمع اللغة العربية'
    );
  }

  // الفاصلة العربية ،
  if (/,/.test(text)) {
    text = text.replace(/,/g, '،');
    record(
      'orthotypographie',
      'الفاصلة العربية (،)',
      ',',
      '،',
      'تُكتب الفاصلة في العربية متجهة لأعلى (U+060C) تمييزاً لها عن الواو والفاصلة اللاتينية.',
      'أصول الترقيم في العربية'
    );
  }

  // الفاصلة المنقوطة العربية ؛
  if (/;/.test(text)) {
    text = text.replace(/;/g, '؛');
    record(
      'orthotypographie',
      'الفاصلة المنقوطة العربية (؛)',
      ';',
      '؛',
      'الفاصلة المنقوطة العربية (U+061B) توضع بين جملتين إحداهما سبب للأخرى.',
      'قواعد الإملاء والترقيم'
    );
  }

  // 2. ضوابط التصاق علامات الترقيم بالكلمة السابقة (بدون فراغ قبلها) وفراغ بعدها
  // إزالة الفراغ قبل الفاصلة والنقطة وعلامة الاستفهام والتعجب: "كلمة ،" -> "كلمة، "
  const detachedPunctuationRegex = /\s+([،؛.؟!])/g;
  if (detachedPunctuationRegex.test(text)) {
    text = text.replace(detachedPunctuationRegex, '$1');
    record(
      'orthotypographie',
      'إلصاق علامة الترقيم بما قبلها',
      ' كلمة ،',
      ' كلمة،',
      'في الطباعة العربية تلتصق علامات الترقيم بالكلمة التي تسبقها دون فاصل، ويليها فراغ واحد.',
      'أصول ضبط النصوص'
    );
  }

  // ضمان فراغ بعد علامات الترقيم إذا كان بعدها حرف عربي
  const missingSpaceAfterPunctuation = /([،؛.؟!])([ا-ي])/g;
  if (missingSpaceAfterPunctuation.test(text)) {
    text = text.replace(missingSpaceAfterPunctuation, '$1 $2');
    record(
      'orthotypographie',
      'فراغ بعد علامة الترقيم',
      '،كلمة',
      '، كلمة',
      'يجب وضع فراغ طباعي يفصل بين علامة الترقيم والكلمة التالية لها.',
      'ضوابط النشر المعتمدة'
    );
  }

  // 3. التصاق واو العطف بالكلمة المعطوفة: "و محمد" -> "ومحمد"
  const floatingWawRegex = /(\s|^)و\s+([ا-ي])/g;
  if (floatingWawRegex.test(text)) {
    text = text.replace(floatingWawRegex, '$1و$2');
    record(
      'orthotypographie',
      'وصل واو العطف بالمعطوف',
      'و محمد',
      'ومحمد',
      'واو العطف كلمة أحادية الحرف لا يجوز فصلها بفراغ عما بعدها في الرسم العربي الفصيح.',
      'مجمع اللغة العربية بالقاهرة'
    );
  }

  // 4. تصحيح همزات القطع
  for (const [regex, replacement, explanation] of HAMZAT_QAT) {
    if (regex.test(text)) {
      const match = text.match(regex)?.[0] || '';
      text = text.replace(regex, replacement);
      record(
        'orthographe',
        'تصحيح همزة القطع',
        match,
        replacement,
        explanation,
        'باب الهمزات في الإملاء العربي'
      );
    }
  }

  // 5. تصحيح الألف المقصورة والياء
  for (const [regex, replacement, explanation] of ALIF_MAQSURA) {
    if (regex.test(text)) {
      const match = text.match(regex)?.[0] || '';
      text = text.replace(regex, replacement);
      record(
        'orthographe',
        'الألف المقصورة والياء',
        match,
        replacement,
        explanation,
        'قواعد رسم الألف اللينة'
      );
    }
  }

  // 6. تصحيح التاء المربوطة
  for (const [regex, replacement, explanation] of TAA_MARBUTA) {
    if (regex.test(text)) {
      const match = text.match(regex)?.[0] || '';
      text = text.replace(regex, replacement);
      record(
        'orthographe',
        'التاء المربوطة والهاء',
        match,
        replacement,
        explanation,
        'التمييز بين التاء المربوطة والهاء'
      );
    }
  }

  // 7. الأخطاء الشائعة
  for (const [regex, replacement, explanation] of COMMON_ARABIC_MISTAKES) {
    if (regex.test(text)) {
      const match = text.match(regex)?.[0] || '';
      text = text.replace(regex, replacement);
      record(
        'grammaire',
        'تصحيح خطأ شائع',
        match,
        replacement,
        explanation,
        'معجم تصحيح لغة الإعلام والحديث'
      );
    }
  }

  // 8. تحسينات الأسلوب والحشو
  for (const [regex, replacement, explanation] of ARABIC_STYLE_PLEONASMS) {
    if (regex.test(text)) {
      const match = text.match(regex)?.[0] || '';
      text = text.replace(regex, replacement);
      record(
        'style',
        'فصاحة الأسلوب ونبذ الحشو',
        match,
        replacement,
        explanation,
        'فقه اللغة وسر العربية'
      );
    }
  }

  const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const executionTimeMs = Math.max(0.1, Math.round((endTime - startTime) * 10) / 10);

  const stats = {
    orthotypographyCount: corrections.filter((c) => c.category === 'orthotypographie').length,
    spellingCount: corrections.filter((c) => c.category === 'orthographe').length,
    grammarCount: corrections.filter((c) => c.category === 'grammaire').length,
    styleCount: corrections.filter((c) => c.category === 'style').length,
  };

  return {
    cleanedText: text,
    corrections,
    executionTimeMs,
    stats,
  };
}

/**
 * حساب إحصائيات النصوص ومؤشرات المقروئية باللغة العربية
 */
export function calculateArabicMetrics(text: string) {
  if (!text || !text.trim()) {
    return {
      wordCount: 0,
      charCountWithSpaces: 0,
      charCountNoSpaces: 0,
      sentenceCount: 0,
      paragraphCount: 0,
      readingTimeMinutes: 0,
      readabilityScore: 100,
      readabilityGrade: 'سهل وميسر جداً',
    };
  }

  const clean = text.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const charCountWithSpaces = clean.length;
  const charCountNoSpaces = clean.replace(/\s+/g, '').length;

  const sentences = clean.split(/[.؟!؛]+/).filter((s) => s.trim().length > 0);
  const sentenceCount = Math.max(1, sentences.length);

  const paragraphs = clean.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  const paragraphCount = Math.max(1, paragraphs.length);

  // معدل سرعة القراءة بالعربية: 180 كلمة بالدقيقة
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 180));

  // مقياس المقروئية العربي (معدل طول الجملة وطول الكلمات)
  const asl = wordCount / sentenceCount;
  const avgWordLength = charCountNoSpaces / wordCount;

  // صيغة استرشادية للمقروئية العربية
  let score = Math.round(110 - (asl * 0.9) - (avgWordLength * 12));
  score = Math.max(10, Math.min(100, score));

  let readabilityGrade = 'متوازن وسلس';
  if (score >= 80) readabilityGrade = 'بسيط وجلي للمبتدئين';
  else if (score >= 60) readabilityGrade = 'سلس ومباشر للجمهور العام';
  else if (score >= 45) readabilityGrade = 'إعلامي ومتقن';
  else if (score >= 30) readabilityGrade = 'أكاديمي ومتخصص';
  else readabilityGrade = 'معقد وجزل الصياغة';

  return {
    wordCount,
    charCountWithSpaces,
    charCountNoSpaces,
    sentenceCount,
    paragraphCount,
    readingTimeMinutes,
    readabilityScore: score,
    readabilityGrade,
  };
}
