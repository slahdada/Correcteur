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

// Endpoint: AI Advanced Proofreading (Orthographe, Grammaire, Orthotypographie, Style)
app.post('/api/ai/proofread', async (req: Request, res: Response): Promise<void> => {
  try {
    const { text } = req.body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Texte requis pour la correction' });
      return;
    }

    const trimmed = text.trim();
    if (proofreadCache.has(trimmed)) {
      res.json(proofreadCache.get(trimmed));
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'Clé API Gemini non configurée',
        fallback: true,
      });
      return;
    }

    const systemInstruction = `Tu es un réviseur et typographe d'élite en langue française (Imprimerie nationale et Académie française).
Corrige avec une précision absolue :
- Majuscules accentuées obligatoires (À, É, È, Ê, Ç).
- Espaces insécables devant la ponctuation double (: ; ? ! % € $ ») et après «.
- Vrais guillemets français (« et »).
- Tirets cadratins (—) ou demi-cadratins (–) pour incises ou dialogues.
- Points de suspension typographiques (…).
- Ligatures obligatoires (œ et æ).
- Apostrophe courbée (’).
- Accords grammaticaux, orthographe et syntaxe.`;

    const modelToUse = 'gemini-3.1-flash-lite';
    const response = await ai.models.generateContent({
      model: modelToUse,
      contents: `Corrige et analyse ce texte en français :\n\n"""\n${trimmed}\n"""`,
      config: {
        systemInstruction,
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            correctedText: {
              type: Type.STRING,
              description: 'Le texte intégral parfaitement corrigé et typographié',
            },
            summary: {
              type: Type.STRING,
              description: 'Synthèse éditoriale concise des améliorations apportées',
            },
            corrections: {
              type: Type.ARRAY,
              description: 'Liste des corrections principales',
              items: {
                type: Type.OBJECT,
                properties: {
                  original: {
                    type: Type.STRING,
                    description: 'Terme ou fragment original avec erreur',
                  },
                  replacement: {
                    type: Type.STRING,
                    description: 'Terme ou fragment corrigé',
                  },
                  category: {
                    type: Type.STRING,
                    description: 'Catégorie : "orthographe", "orthotypographie", "grammaire", "syntaxe" ou "style"',
                  },
                  explanation: {
                    type: Type.STRING,
                    description: "Explication claire de la règle",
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
    proofreadCache.set(trimmed, parsedData);
    res.json(parsedData);
  } catch (error: any) {
    console.error('Erreur API Gemini /proofread:', error);
    const errText = error?.message || '';
    const isQuota = errText.includes('429') || errText.includes('RESOURCE_EXHAUSTED') || errText.includes('quota');
    const isAuth = errText.includes('API_KEY_INVALID') || errText.includes('API key') || errText.includes('401') || errText.includes('403');

    let clientMessage = 'Erreur lors de l’analyse linguistique avec le service de correction.';
    let errorCode = 'SERVER_ERROR';

    if (isQuota) {
      clientMessage = 'Quota de requêtes de l’API temporairement atteint. Veuillez patienter un instant ou réessayer.';
      errorCode = 'QUOTA_EXCEEDED';
    } else if (isAuth) {
      clientMessage = 'Clé API Gemini invalide ou non autorisée. Veuillez vérifier la configuration des secrets.';
      errorCode = 'INVALID_API_KEY';
    }

    res.status(500).json({
      error: clientMessage,
      code: errorCode,
      detail: isQuota ? 'Quota dépassé' : isAuth ? 'Problème d’authentification' : 'Erreur interne',
    });
  }
});

// Endpoint: AI Paragraph Restyling (Tone, Rhythm & Vocabulary Shift)
app.post('/api/ai/restyle', async (req: Request, res: Response): Promise<void> => {
  try {
    const { paragraph, styleKey, customInstructions } = req.body;

    if (!paragraph || typeof paragraph !== 'string') {
      res.status(400).json({ error: 'Paragraphe requis pour la restylisation' });
      return;
    }

    const cacheKey = `${styleKey}:::${(customInstructions || '').trim()}:::${paragraph.trim()}`;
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

    const styleDescriptions: Record<string, string> = {
      academique: 'Universitaire, rigoureux, vocabulaire soutenu, tournures conceptuelles et argumentation structurée.',
      dirigeant: 'Cadre dirigeant, pragmatique, axé sur les résultats, ton stratégique, concis et assertif.',
      journalistique: 'Style journalistique de référence (type Le Monde ou Courrier International), factuel, rythmé, accroche percutante.',
      concis: 'Minimalisme d’orfèvre, chaque mot compte, suppression de tous les adverbes et tournures passives inutiles.',
      litteraire: 'Élégance classique, harmonie prosodique, métaphores nuancées, richesse lexicale et cadences fluides.',
      accessible: 'Vulgarisation claire et engageante, pédagogique, phrases courtes, analogique sans être infantile.',
      percutant: 'Punchy, dynamique, captivant, optimisé pour capter l’attention immédiate (discours, pitch, publication clé).',
      administratif: 'Protocolaire, courtois, respectueux des formules d’usage et de la neutralité institutionnelle.',
    };

    const targetDescription = styleDescriptions[styleKey] || 'Style élégant et soigné';

    const systemInstruction = `Tu es un maître styliste de la langue française et rédacteur éditorial d'élite.
Tu réécris uniquement le texte fourni par l'utilisateur selon le registre demandé.
RÈGLES STRICTES :
- Respecte scrupuleusement le sens, les noms propres, les chiffres, les faits et la structure en paragraphes du texte source.
- N'ajoute JAMAIS de phrase d'exemple, de commentaire, d'introduction (comme "Voici votre texte transformé"), ni de conclusion ou d'idée absente du texte source.
- N'entoure jamais le résultat de guillemets artificiels s'ils ne figurent pas dans le texte d'origine.
- N'utilise aucun balisage Markdown ni bloc de code.
- Applique les règles orthotypographiques de l'Imprimerie nationale (espaces insécables, apostrophes courbes, majuscules accentuées).`;

    const prompt = `Transforme uniquement le texte suivant selon le registre demandé, sans rien ajouter d'extérieur :
Registre cible : "${styleKey}" (${targetDescription})
${customInstructions ? `Consignes additionnelles : ${customInstructions}\n` : ''}
Texte à transformer :
${paragraph}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.4,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            restyledParagraph: {
              type: Type.STRING,
              description: 'Le paragraphe réécrit dans le style cible demandé',
            },
            toneAnalysis: {
              type: Type.STRING,
              description: 'Courte analyse de la transformation stylistique et des choix lexicaux',
            },
            keyAdjustments: {
              type: Type.ARRAY,
              description: 'Liste des ajustements majeurs (rythme, vocabulaire, structure)',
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

// Endpoint: AI Online TTS (Fallback synthèse vocale haute fidélité pour l'arabe ou le français)
app.post('/api/ai/tts', async (req: Request, res: Response): Promise<void> => {
  try {
    const { text, lang } = req.body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Texte requis pour la synthèse vocale' });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'Service vocal en ligne non configuré',
        message: 'La clé API Gemini n’est pas configurée pour la synthèse vocale serveur.',
      });
      return;
    }

    const trimmedText = text.trim().slice(0, 1500);
    const isArabic = lang === 'ar' || /[\u0600-\u06FF]/.test(trimmedText);

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [{ role: 'user', parts: [{ text: trimmedText }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: isArabic ? 'Kore' : 'Zephyr' },
          },
        },
      },
    });

    const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      res.status(500).json({ error: 'Aucun flux audio généré par le service vocal' });
      return;
    }

    res.json({
      audioBase64,
      mimeType: 'audio/wav',
    });
  } catch (error: any) {
    console.error('Erreur API Gemini /tts:', error);
    res.status(500).json({
      error: 'Erreur lors de la génération de la synthèse vocale en ligne',
      message: error?.message || 'Erreur inconnue',
    });
  }
});

// Endpoint: AI Audio Transcription using gemini-3.5-transcribe
app.post('/api/ai/transcribe', async (req: Request, res: Response): Promise<void> => {
  try {
    const { audioBase64, mimeType, lang } = req.body;

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.status(400).json({ error: 'Données audio requises pour la transcription' });
      return;
    }

    if (!ai) {
      res.status(503).json({ error: 'Clé API Gemini non configurée pour la transcription' });
      return;
    }

    const audioPart = {
      inlineData: {
        mimeType: mimeType || 'audio/webm',
        data: audioBase64,
      },
    };

    const prompt = lang === 'ar' || lang?.startsWith('ar')
      ? 'Transcris cet enregistrement audio fidèlement en arabe littéraire (Fusha).'
      : 'Transcris cet enregistrement audio fidèlement en français.';

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: { parts: [audioPart, { text: prompt }] },
    });

    const transcript = (response.text || '').trim();
    res.json({ transcript });
  } catch (error: any) {
    console.error('Erreur API Gemini /transcribe:', error);
    res.status(500).json({
      error: 'Erreur lors de la transcription audio par Gemini',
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
