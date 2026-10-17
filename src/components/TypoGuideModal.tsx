import React, { useState } from 'react';
import { BookOpen, X, ChevronRight, CheckCircle2, Globe } from 'lucide-react';
import { AppLanguage } from '../services/i18n';

interface TypoGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: AppLanguage;
}

export const TypoGuideModal: React.FC<TypoGuideModalProps> = ({ isOpen, onClose, language = 'fr' }) => {
  const [guideLang, setGuideLang] = useState<AppLanguage>(language);
  const [selectedSection, setSelectedSection] = useState<number>(0);

  React.useEffect(() => {
    setGuideLang(language);
    setSelectedSection(0);
  }, [language, isOpen]);

  if (!isOpen) return null;

  const isArabicGuide = guideLang === 'ar';

  const sections = [
    {
      title: '1. Ponctuation & Espaces Insécables',
      content: [
        {
          rule: 'Ponctuation double (: ; ! ?)',
          detail: 'En typographie française soignée, toute ponctuation en deux parties est obligatoirement précédée d’une espace insécable (fine ou normale) et suivie d’une espace ordinaire. Cela évite qu’un point d’interrogation ou d’exclamation ne soit rejeté seul au début d’une ligne suivante.',
          exampleGood: 'Partons-nous demain\u00A0? Absolument\u00A0!',
          exampleBad: 'Partons-nous demain ? Absolument ! (avec coupure possible)',
        },
        {
          rule: 'Espaces dans les guillemets français (« »)',
          detail: 'Le guillemet ouvrant « est suivi d’une espace insécable. Le guillemet fermant » est précédé d’une espace insécable.',
          exampleGood: '«\u00A0L’art de la belle typographie\u00A0»',
          exampleBad: '«L\'art de la belle typographie» ou "L\'art..."',
        },
      ],
    },
    {
      title: '2. Majuscules Accentuées Obligatoires',
      content: [
        {
          rule: 'Principe de l’Académie française',
          detail: '« En français, l’accent a pleine valeur orthographique. Son omission est une faute, tout comme l’omission d’une lettre. » Les majuscules doivent porter les accents au même titre que les minuscules.',
          exampleGood: 'À l’époque, l’État finançait l’École et l’Église.',
          exampleBad: 'A l\'epoque, l\'Etat financait l\'Ecole et l\'Eglise.',
        },
        {
          rule: 'Cédille sur le C majuscule (Ç)',
          detail: 'Le C majuscule doit comporter sa cédille lorsqu’il précède un A, un O ou un U pour conserver le son [s].',
          exampleGood: 'Ça commence bien.',
          exampleBad: 'Ca commence bien.',
        },
      ],
    },
    {
      title: '3. Ligatures Françaises (œ et æ)',
      content: [
        {
          rule: 'La ligature œ (e dans l’o)',
          detail: 'La ligature œ est une lettre à part entière en français. Elle est requise dans : cœur, sœur, œil, œuf, bœuf, vœu, nœud, mœurs, œuvre, manœuvre, chef-d’œuvre.',
          exampleGood: 'Mon cœur, ma sœur, l’œuvre d’art.',
          exampleBad: 'Mon coeur, ma soeur, l\'oeuvre d\'art.',
        },
        {
          rule: 'La ligature latine æ (a dans l’e)',
          detail: 'Recommandée dans les locutions latines usuelles : ex æquo, et cætera, curriculum vitæ, tænia.',
          exampleGood: 'Ils sont arrivés ex æquo.',
          exampleBad: 'Ils sont arrivés ex aequo.',
        },
      ],
    },
    {
      title: '4. Tirets : Union, Demi-Cadratin, Cadratin',
      content: [
        {
          rule: 'Tiret court ou trait d’union (-)',
          detail: 'Réservé aux mots composés (arc-en-ciel) et aux liaisons verbales (pensez-vous). Jamais pour les incises ou dialogues.',
          exampleGood: 'Peut-être, va-t-il venir\u00A0?',
          exampleBad: 'Le projet - pourtant ambitieux - a échoué.',
        },
        {
          rule: 'Tiret cadratin (—) ou demi-cadratin (–)',
          detail: 'Le tiret cadratin ou demi-cadratin isole une incise explicative ou introduit une réplique de dialogue.',
          exampleGood: 'Le projet\u00A0— pourtant ambitieux\u00A0— a abouti.',
          exampleBad: 'Le projet - pourtant ambitieux - a abouti.',
        },
      ],
    },
    {
      title: '5. Abréviations Soignées & Nombres',
      content: [
        {
          rule: 'Monsieur et Madame',
          detail: 'En français, l’abréviation de Monsieur est « M. » (et non « Mr » qui est anglais). Madame s’abrège en « Mme » sans point.',
          exampleGood: 'M.\u00A0Durand et Mme\u00A0Martin',
          exampleBad: 'Mr Durand et Mme. Martin',
        },
        {
          rule: 'Ordinaux (1er, 2e, 3e)',
          detail: 'On écrit 1er (premier), 2e (deuxième) et non 2ème ou 3ème qui sont désapprouvés par l’Imprimerie Nationale.',
          exampleGood: 'Le 1er et le 2e trimestre',
          exampleBad: 'Le 1ier et le 2ème trimestre',
        },
        {
          rule: 'Nombres et Symboles monétaires',
          detail: 'Les grands nombres se séparent par des espaces insécables (10\u00A0000 km) et les symboles (€, %, $) sont précédés d’une espace insécable.',
          exampleGood: '50\u00A0% de réduction sur 1\u00A0200\u00A0€',
          exampleBad: '50% de réduction sur 1.200€',
        },
      ],
    },
  ];

  const arabicSections = [
    {
      title: '١. علامات الترقيم وضوابطها',
      content: [
        {
          rule: 'الفاصلة العربية المقلوبة («،») وعلامة الاستفهام («؟»)',
          detail: 'تُكتب الفاصلة العربية متجهة للأعلى «،» تمييزاً لها عن الفاصلة اللاتينية «,». وتُلصق علامات الترقيم (، ؛ . ! ؟ :) بالكلمة السابقة لها مباشرة دون أي مسافة قبلها، ويُوضع فراغ واحد فقط بعدها.',
          exampleGood: 'حضر الطلاب، وشارك المعلم في النقاش.',
          exampleBad: 'حضر الطلاب , وشارك المعلم في النقاش . (فراغات خاطئة)',
        },
        {
          rule: 'الفاصلة المنقوطة («؛») والنقطتان («:»)',
          detail: 'توضع الفاصلة المنقوطة بين جملتين إحداهما سبب للأخرى أو نتيجة لها. وتوضع النقطتان بعد القول أو التقسيم والتفصيل.',
          exampleGood: 'اجتهد التلميذ في دروسه؛ فكانت النتيجة تفوقه الباهر.',
          exampleBad: 'اجتهد التلميذ في دروسه ، فكانت النتيجة تفوقه الباهر.',
        },
        {
          rule: 'علامتا التنصيص المزدوجتان (« ... »)',
          detail: 'تُستعمل علامتا التنصيص العربية «...» لحصر النصوص المنقولة بنصها، وعناوين الكتب والبحوث.',
          exampleGood: 'قال الشاعر: «وما نيل المطالب بالتمني».',
          exampleBad: 'قال الشاعر: "وما نيل المطالب بالتمني".',
        },
      ],
    },
    {
      title: '٢. همزة الوصل وهمزة القطع',
      content: [
        {
          rule: 'التمييز السريع باختبار الواو أو الفاء',
          detail: 'أدخل حرف الواو قبل الكلمة: إذا نطقت الهمزة فهي همزة قطع وتُرسم ألفاً بهمزة (أ/إ): (وأقبلَ -> أقبل)، وإذا سقطت في النطق فهي همزة وصل وتُرسم ألفاً مجردة: (واستغفرَ -> استغفر، وانطلق -> انطلق).',
          exampleGood: 'أنجز أحمد المشروع واستمر في التطوير.',
          exampleBad: 'انجز احمد المشروع وأستمر في التطوير.',
        },
        {
          rule: 'همزة الحروف وأسماء التفضيل',
          detail: 'جميع الحروف همزتها قطع: (إلى، إن، أن، إذا، أو، أم، إلا، ألا) عدا «ال» التعريف. وأسماء التفضيل همزتها قطع دائماً: (أفضل، أكبر، أكثر، أهم).',
          exampleGood: 'ذهب إلى المدرسة وأكد أهمية العلم.',
          exampleBad: 'ذهب الي المدرسة واكد اهمية العلم.',
        },
      ],
    },
    {
      title: '٣. التاء المربوطة والهاء المتطرفة',
      content: [
        {
          rule: 'معيار الوقف بالسكون والوصل بالحركة',
          detail: 'انطق الكلمة بحركة ثم بالسكون: إذا نُطقت تاءً عند الحركة وهاءً عند الوقف بالسكون فهي تاء مربوطة تُنقط بنقطتين (ـة / ة): (مدرسة / مدرسةٌ). أما إذا نُطقت هاءً في الوقف والوصل فهي هاء دون نقط: (وجه / وجهُ، مياهه).',
          exampleGood: 'هذه مدرسةٌ عريقة في مدينةٍ جميلة.',
          exampleBad: 'هذه مدرسه عريقه في مدينه جميله.',
        },
      ],
    },
    {
      title: '٤. الألف المقصورة والياء المتطرفة',
      content: [
        {
          rule: 'الألف المقصورة (ى) والياء (ي)',
          detail: 'تُرسم الألف المقصورة (ى) دون نقط في أواخر الكلمات: حروف الجر والظروف (على، إلى، حتى، لدى، متى، بلى)، والأسماء والأفعال الزائدة عن ثلاثة أحرف (مستشفى، مصطفى، اهتدى)، والأفعال الثلاثية منقلبة الواو/الياء (قضى يقضي، رمى يرمي، رأى). بينما تُنقط الياء إذا نُطقت مدّاً: (في، القاضي، يمشي).',
          exampleGood: 'مشى القاضي إلى المحكمة ورأى المدعي على حق.',
          exampleBad: 'مشي القاضي الي المحكمة وراى المدعي علي حق.',
        },
      ],
    },
    {
      title: '٥. تنوين النصب والأخطاء الشائعة',
      content: [
        {
          rule: 'تنوين النصب بالألف (ـاً / اً)',
          detail: 'يكتب تنوين النصب بالألف: (شكراً، عفواً، مرحباً، جزاءً، خيراً). ولا تُزاد الألف إذا انتهت الكلمة بتاء مربوطة (رحمةً، مدرسةً) أو همزة مسبوقة بألف (ماءً، سماءً، مساءً).',
          exampleGood: 'شكراً جزيلاً ومرحباً بكم مساءً.',
          exampleBad: 'شكرن جزيلن ومرحبنبكم مساءاً.',
        },
        {
          rule: 'حذف الألف في الكلمات السماعية',
          detail: 'تُحذف الألف خطاً وتُثبت لفظاً في: (هذا، هذه، هذان، هؤلاء، ذلك، كذلك، أولئك، لكن، لكنّ، الرحمن، طه، الله).',
          exampleGood: 'هذا أمر رائع، لكن ذلك يتطلب صبراً.',
          exampleBad: 'هاذا أمر رائع، لاكن ذالك يتطلب صبراً.',
        },
      ],
    },
  ];

  const currentSections = isArabicGuide ? arabicSections : sections;
  const activeSection = currentSections[selectedSection] || currentSections[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        dir={isArabicGuide ? 'rtl' : 'ltr'}
      >
        {/* En-tête */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {isArabicGuide ? 'دليل قواعد الإملاء والترقيم والطباعة العربية' : 'Mémento de l’Orthotypographie Française'}
              </h2>
              <p className="text-xs text-slate-500">
                {isArabicGuide ? 'ضوابط مجمع اللغة العربية وقواعد الرسم القياسي الفصيح' : 'Directives de l’Imprimerie nationale et de l’Académie française'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Bouton bascule de langue du guide */}
            <button
              onClick={() => {
                setGuideLang(isArabicGuide ? 'fr' : 'ar');
                setSelectedSection(0);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-indigo-500" />
              <span>{isArabicGuide ? 'Mémento Français' : 'الدليل العربي'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Corps avec onglets horizontaux/verticaux */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Menu latéral des thèmes */}
          <div
            className={`w-full md:w-64 border-b md:border-b-0 ${
              isArabicGuide ? 'md:border-l' : 'md:border-r'
            } border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 p-3 space-y-1 overflow-y-auto`}
          >
            {currentSections.map((sec, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedSection(idx)}
                className={`w-full ${
                  isArabicGuide ? 'text-right' : 'text-left'
                } px-3 py-2 rounded-xl text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                  selectedSection === idx
                    ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{sec.title}</span>
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isArabicGuide ? 'rotate-180' : ''
                  } ${selectedSection === idx ? 'text-white' : 'text-slate-400'}`}
                />
              </button>
            ))}
          </div>

          {/* Contenu détaillé du chapitre sélectionné */}
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            <h3 className={`text-lg font-bold ${isArabicGuide ? 'font-cairo' : 'font-serif'} text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2`}>
              {activeSection.title}
            </h3>

            <div className="space-y-5">
              {activeSection.content.map((item, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 space-y-2.5"
                >
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{item.rule}</span>
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.detail}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-xs" dir={isArabicGuide ? 'rtl' : 'ltr'}>
                    <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200">
                      <span className="text-[10px] uppercase font-sans font-semibold tracking-wider text-emerald-700 dark:text-emerald-400 block mb-0.5">
                        {isArabicGuide ? 'الاستعمال الفصيح والصائب' : 'Usage Conforme'}
                      </span>
                      <span className={isArabicGuide ? 'font-amiri text-sm' : ''}>{item.exampleGood}</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-rose-900 dark:text-rose-200">
                      <span className="text-[10px] uppercase font-sans font-semibold tracking-wider text-rose-700 dark:text-rose-400 block mb-0.5">
                        {isArabicGuide ? 'المحذور والخطأ الشائع' : 'À Proscrire'}
                      </span>
                      <span className={isArabicGuide ? 'font-amiri text-sm' : ''}>{item.exampleBad}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pied de page */}
        <div className="flex items-center justify-end px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {isArabicGuide ? 'إغلاق الدليل' : 'Fermer le mémento'}
          </button>
        </div>
      </div>
    </div>
  );
};
