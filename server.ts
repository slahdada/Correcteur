import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '5mb' }));

// Initialize GoogleGenAI SDK on server
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    hasApiKey: Boolean(apiKey),
    timestamp: new Date().toISOString(),
  });
});

// Fast in-memory cache for recent responses
const proofreadCache = new Map<string, any>();
const restyleCache = new Map<string, any>();

// Endpoint: AI Advanced Proofreading (Orthographe, Grammaire, Orthotypographie, Style, العربية)
app.post('/api/ai/proofread', async (req: Request, res: Response): Promise<void> => {
  try {
    const { text, language } = req.body;

    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Texte requis pour la correction' });
      return;
    }

    const trimmed = text.trim();
    const isArabic = language === 'ar' || /[\u0600-\u06FF]/.test(trimmed);
    const cacheKey = `${isArabic ? 'ar' : 'fr'}:::${trimmed}`;

    if (proofreadCache.has(cacheKey)) {
      res.json(proofreadCache.get(cacheKey));
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'Clé API Gemini non configurée',
        fallback: true,
      });
      return;
    }

    const systemInstruction = isArabic
      ? `أنت مدقق لغوي ومحرر طباعي خبير في مجمع اللغة العربية وضوابط الترقيم والطباعة العربية الفصيحة.
مهمتك التدقيق والتصويب الدقيق للنص العربي:
1. علامات الترقيم العربية السليمة: الفاصلة العربية المقلوبة («،»)، علامة الاستفهام العربية («؟»)، الفاصلة المنقوطة («؛»)، علامتا التنصيص المزدوجتان («...»)، والنقطتان («:»)، مع إلصاق علامات الترقيم بالكلمة السابقة مباشرة دون فراغ قبلها وفراغ واحد بعدها.
2. التمييز الدقيق بين همزة الوصل وهمزة القطع (إلى، إن، أن، إذا، أصبح، إنجاز، أهم، أكبر...).
3. التمييز الحاسم بين التاء المربوطة (ـة / ة) والهاء (ـه / ه) المتطرفة (مدرسة، مدينة، حياة...).
4. التمييز بين الألف المقصورة (ى) والياء (ي) في أواخر الكلمات (على، حتى، إلى، لدى، متى...).
5. تنوين النصب بالألف (شكراً، عفواً، مرحباً، خيراً، أيضاً...).
6. تصويب الكلمات الشائعة (هذا، هذه، هؤلاء، ذلك، لكن، إن شاء الله...).
7. تصويب الركاكة والتراكيب المترجمة والحشو الأسلوبي وتثبيت الفصاحة.
أعد النص كاملاً مصوّباً ومضبوطاً، وقدم ملخصاً عربياً موجزاً وقائمة بأهم التصويبات.`
      : `Tu es un réviseur et typographe d'élite en langue française (Imprimerie nationale et Académie française).
Corrige rapidement et avec une précision absolue :
- Majuscules accentuées obligatoires (À, É, È, Ê, Ç).
- Espaces insécables devant la ponctuation double (: ; ? ! % € $ ») et après «.
- Vrais guillemets français (« et »).
- Tirets cadratins (—) ou demi-cadratins (–) pour incises ou dialogues.
- Points de suspension typographiques (…).
- Ligatures obligatoires (œ et æ).
- Apostrophe courbée (’).
- Accords grammaticaux et fautes d'usage.`;

    const userPrompt = isArabic
      ? `قم بتدقيق وتصويب وضبط هذا النص باللغة العربية إملائياً وترقيمياً وأسلوبياً:\n\n"""\n${trimmed}\n"""`
      : `Corrige et analyse ce texte en français :\n\n"""\n${trimmed}\n"""`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: userPrompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            correctedText: {
              type: Type.STRING,
              description: 'Le texte intégral parfaitement corrigé / النص المصوب كاملاً',
            },
            summary: {
              type: Type.STRING,
              description: 'Synthèse éditoriale concise / ملخص موجز للتعديلات',
            },
            corrections: {
              type: Type.ARRAY,
              description: 'Liste des corrections principales / قائمة التصويبات',
              items: {
                type: Type.OBJECT,
                properties: {
                  original: {
                    type: Type.STRING,
                    description: 'Terme ou fragment original / الكلمة أو العبارة الأصلية',
                  },
                  replacement: {
                    type: Type.STRING,
                    description: 'Terme corrigé / التصويب المعتمد',
                  },
                  category: {
                    type: Type.STRING,
                    description: 'Catégorie : "orthographe", "orthotypographie", "grammaire", "syntaxe" ou "style"',
                  },
                  explanation: {
                    type: Type.STRING,
                    description: "Explication claire de la règle / سبب وقاعدة التصويب",
                  },
                },
                required: ['original', 'replacement', 'category', 'explanation'],
              },
            },
          },
          required: ['correctedText', 'summary', 'corrections'],
        },
      },
    });

    const parsedData = JSON.parse(response.text || '{}');
    if (proofreadCache.size > 200) proofreadCache.clear();
    proofreadCache.set(cacheKey, parsedData);
    res.json(parsedData);
  } catch (error: any) {
    console.error('Erreur API Gemini /proofread:', error);
    res.status(500).json({
      error: 'Erreur lors de l’analyse linguistique avec Gemini',
      message: error?.message || 'Erreur inconnue',
    });
  }
});

// Endpoint: AI Paragraph Restyling (Tone, Rhythm & Vocabulary Shift, FR & AR)
app.post('/api/ai/restyle', async (req: Request, res: Response): Promise<void> => {
  try {
    const { paragraph, styleKey, customInstructions, language } = req.body;

    if (!paragraph || typeof paragraph !== 'string') {
      res.status(400).json({ error: 'Paragraphe requis pour la restylisation' });
      return;
    }

    const trimmedPara = paragraph.trim();
    const isArabic = language === 'ar' || /[\u0600-\u06FF]/.test(trimmedPara);
    const cacheKey = `${isArabic ? 'ar' : 'fr'}:::${styleKey}:::${(customInstructions || '').trim()}:::${trimmedPara}`;

    if (restyleCache.has(cacheKey)) {
      res.json(restyleCache.get(cacheKey));
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'Clé API Gemini non configurée',
        fallback: true,
      });
      return;
    }

    const frenchStyleDescriptions: Record<string, string> = {
      academique: 'Universitaire, rigoureux, vocabulaire soutenu, tournures conceptuelles et argumentation structurée.',
      dirigeant: 'Cadre dirigeant, pragmatique, axé sur les résultats, ton stratégique, concis et assertif.',
      journalistique: 'Style journalistique de référence (type Le Monde ou Courrier International), factuel, rythmé, accroche percutante.',
      concis: 'Minimalisme d’orfèvre, chaque mot compte, suppression de tous les adverbes et tournures passives inutiles.',
      litteraire: 'Élégance classique, harmonie prosodique, métaphores nuancées, richesse lexicale et cadences fluides.',
      accessible: 'Vulgarisation claire et engageante, pédagogique, phrases courtes, analogique sans être infantile.',
      percutant: 'Punchy, dynamique, captivant, optimisé pour capter l’attention immédiate (discours, pitch, publication clé).',
      administratif: 'Protocolaire, courtois, respectueux des formules d’usage et de la neutralité institutionnelle.',
    };

    const arabicStyleDescriptions: Record<string, string> = {
      academique: 'أكاديمي وبحثي رصين: دقة استدلالية، مصطلحات علمية محكمة، وموضوعية استقصائية.',
      dirigeant: 'تنفيذي ومؤسسي (B2B): براغماتية استراتيجية، تركيز على الأثر والمردود، ولغة قرار حاسمة.',
      journalistique: 'إعلامي وصحفي استقصائي: سرد وقائعي رشيق، استهلال جاذب، وإيقاع تدفقي متماسك.',
      concis: 'مقتضب وموجز: إيجاز بليغ، إسقاط الحشو والاستدراك، وبلوغ جوهر المعنى بأقل عدد من الألفاظ.',
      litteraire: 'أدبي وبلاغي فاخر: جزالة اللفظ، تناغم الفواصل، وسجع لطيف وبيان رفيع وسليم العبارة.',
      accessible: 'مبسط وتربوي ميسر: وضوح جلي، تفكيك المفاهيم الصعبة، وتشابيه مقربة لأذهان الجمهور العام.',
      percutant: 'حماسي ومؤثر: لغة نداء محفزة، جمل قصيرة، ووقع قوي للمنشورات والخطب التسويقية.',
      administratif: 'رسمي وديواني بروتوكولي: وقار مؤسسي، عبارات التقدير والتشريف المعتمدة في المراسلات الرسمية.',
    };

    const targetDescription = isArabic
      ? arabicStyleDescriptions[styleKey] || 'صياغة عربية بليغة وجزلة'
      : frenchStyleDescriptions[styleKey] || 'Style élégant et soigné';

    const systemInstruction = isArabic
      ? `أنت كاتب ومحرر أسلوبي خبير في اللغة العربية وبلاغتها وأساليب الصياغة الحديثة.
تقوم بإعادة صياغة الفقرات وتغيير نبرتها وأسلوبها وفق النمط المطلوب بدقة وبلاغة مع الحفاظ التام على المعنى الأصلي والبيانات والأفكار الأساسية، وتطبيق ضوابط الترقيم العربي السليم.`
      : `Tu es un maître styliste de la langue française et rédacteur éditorial d'élite.
Tu réécris des paragraphes pour leur donner une tonalité précise tout en préservant scrupuleusement le sens, les données et les intentions de départ.
Tu appliques sans concession les règles orthotypographiques de l'Imprimerie Nationale (espaces insécables, guillemets français, majuscules accentuées).`;

    const prompt = isArabic
      ? `أعد صياغة الفقرة التالية باللغة العربية وفق الأسلوب المطلوب :
النمط المستهدف : "${styleKey}" (${targetDescription})
${customInstructions ? `توجيهات إضافية : ${customInstructions}\n` : ''}

الفقرة الأصلية :
"""
${trimmedPara}
"""`
      : `Réécris le paragraphe suivant selon le style demandé :
Style cible : "${styleKey}" (${targetDescription})
${customInstructions ? `Consignes additionnelles : ${customInstructions}\n` : ''}

Paragraphe d'origine :
"""
${trimmedPara}
"""`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        temperature: 0.35,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            restyledParagraph: {
              type: Type.STRING,
              description: 'Le paragraphe réécrit / الفقرة المصاغة بالأسلوب المختار',
            },
            toneAnalysis: {
              type: Type.STRING,
              description: 'Courte analyse de la transformation / تحليل موجز للتحوير الأسلوبي',
            },
            keyAdjustments: {
              type: Type.ARRAY,
              description: 'Liste des ajustements majeurs / أبرز التعديلات الأسلوبية',
              items: {
                type: Type.STRING,
              },
            },
          },
          required: ['restyledParagraph', 'toneAnalysis', 'keyAdjustments'],
        },
      },
    });

    const parsedData = JSON.parse(response.text || '{}');
    if (restyleCache.size > 200) restyleCache.clear();
    restyleCache.set(cacheKey, parsedData);
    res.json(parsedData);
  } catch (error: any) {
    console.error('Erreur API Gemini /restyle:', error);
    res.status(500).json({
      error: 'Erreur lors du restylage du paragraphe',
      message: error?.message || 'Erreur inconnue',
    });
  }
});

// Setup Vite Dev Middleware or Static File Serving
async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TypoGraph server running on http://0.0.0.0:${PORT} (env: ${process.env.NODE_ENV || 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
