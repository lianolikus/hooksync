import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const LANGUAGE_NAMES: Record<'ru' | 'uk' | 'en', string> = {
  ru: 'Russian',
  uk: 'Ukrainian',
  en: 'English',
};

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_MEDIA_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function extractApiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Gemini API quota exceeded. Please try again shortly or check Settings > Secrets.',
    };
  }
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    return {
      status: 403,
      message: 'Gemini API key was rejected. Please verify your key in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: rawMessage.slice(0, 280) || 'Unexpected Gemini API error.',
  };
}

const rescueSchema = z.object({
  imageBase64: z.string().min(10).max(16_000_000),
  mimeType: z.string().refine((v) => ALLOWED_IMAGE_MIMES.has(v), 'Unsupported image format'),
  note: z.string().max(600).optional(),
  language: z.enum(['ru', 'uk', 'en']).default('ru'),
});

const patternSchema = z.object({
  mode: z.enum(['idea', 'media', 'youtube', 'text']),
  prompt: z.string().max(8000).optional(),
  url: z.string().max(1000).optional(),
  mediaBase64: z.string().max(18_000_000).optional(),
  mediaMimeType: z.string().optional(),
  skillLevel: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  hookSize: z.string().max(40).default('4.0 mm'),
  yarnWeight: z.string().max(80).default('Cotton DK'),
  language: z.enum(['ru', 'uk', 'en']).default('ru'),
});

const chatTurnSchema = z.object({
  role: z.enum(['user', 'assistant']),
  text: z.string().min(1).max(1200),
});

const rescueFollowupSchema = z.object({
  reportSummary: z.string().min(1).max(1500),
  errorsSummary: z.string().max(1500).optional(),
  unravelSummary: z.string().max(1200).optional(),
  twistsSummary: z.string().max(1200).optional(),
  history: z.array(chatTurnSchema).max(16).optional(),
  question: z.string().min(1).max(600),
  language: z.enum(['ru', 'uk', 'en']).default('ru'),
});

const voiceAskSchema = z.object({
  question: z.string().min(1).max(500),
  projectTitle: z.string().max(200).optional(),
  currentRow: z.number().int().min(1).max(500).optional(),
  currentStitch: z.number().int().min(0).max(1000).optional(),
  rowInstruction: z.string().max(1000).optional(),
  history: z.array(chatTurnSchema).max(12).optional(),
  language: z.enum(['ru', 'uk', 'en']).default('ru'),
});

const patternAuditSchema = z.object({
  title: z.string().min(1).max(200),
  hookSize: z.string().max(60).optional(),
  yarnWeight: z.string().max(120).optional(),
  skillLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  rows: z
    .array(
      z.object({
        rowNumber: z.number().int().min(1).max(500),
        stitches: z.number().int().min(1).max(2000),
        instruction: z.string().max(1200),
      })
    )
    .min(1)
    .max(120),
  language: z.enum(['ru', 'uk', 'en']).default('ru'),
});

const generatedPatternRowSchema = z.object({
  rowNumber: z.number().int().min(1).max(500),
  stitches: z.number().int().min(1).max(2000),
  instruction: z.string().min(1).max(1200),
  recoveryTip: z.string().max(800),
  abbreviationHint: z.string().max(240).optional(),
  referencePage: z.number().int().min(1).max(1000).nullable(),
  referencePhoto: z.boolean(),
  referenceCaption: z.string().max(200).nullable(),
});

const generatedPatternSchema = z.object({
  title: z.string().min(1).max(200),
  subtitle: z.string().max(1000),
  skillLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  hookSize: z.string().max(40),
  yarnWeight: z.string().max(80),
  materials: z.array(z.string().max(240)).max(40),
  glossary: z
    .array(
      z.object({
        abbr: z.string().max(40),
        name: z.string().max(120),
        description: z.string().max(500),
      })
    )
    .max(60),
  rows: z.array(generatedPatternRowSchema).min(1).max(120),
  sizeOptions: z
    .array(
      z.object({
        size: z.enum(['xs', 's', 'm', 'l', 'xl']),
        rows: z.array(generatedPatternRowSchema).min(1).max(120),
      })
    )
    .max(5),
  sourceImageIsFinishedProduct: z.boolean(),
  finishedProductPage: z.number().int().min(1).max(1000).nullable(),
});

const patternAuditResultSchema = z.object({
  status: z.enum(['ready', 'check', 'fix']),
  score: z.number().int().min(0).max(100),
  summary: z.string().min(1).max(1000),
  issues: z
    .array(
      z.object({
        rowNumber: z.number().int().min(1).max(500).nullable(),
        category: z.enum([
          'count-mismatch',
          'shaping-jump',
          'sequence',
          'missing-info',
          'author-error',
        ]),
        severity: z.enum(['low', 'medium', 'high']),
        title: z.string().min(1).max(160),
        detail: z.string().min(1).max(1000),
        suggestion: z.string().min(1).max(1000),
      })
    )
    .max(120),
  correctedRows: z
    .array(
      z.object({
        rowNumber: z.number().int().min(1).max(500),
        stitches: z.number().int().min(1).max(2000),
        instruction: z.string().min(1).max(1200),
      })
    )
    .max(120),
});

const explainRowSchema = z.object({
  line: z.string().min(2).max(1500),
  rowNumber: z.number().int().min(1).max(500).optional(),
  expectedStitches: z.number().int().min(1).max(2000).optional(),
  prevRowStitches: z.number().int().min(1).max(2000).optional(),
  projectTitle: z.string().max(200).optional(),
  glossaryText: z.string().max(2000).optional(),
  language: z.enum(['ru', 'uk', 'en']).default('ru'),
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/rescue/analyze', async (req: Request, res: Response) => {
    const parsed = rescueSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid image payload or parameters.' });
      return;
    }

    const { imageBase64, mimeType, note, language } = parsed.data;
    const langName = LANGUAGE_NAMES[language];
    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `You are HookSync, an encouraging, expert crochet rescue coach whose specialty is helping crocheters RECOVER projects instead of starting over. Always respond exclusively in ${langName} using idiomatic crochet terminology for ${langName}. Inspect the photo closely for missed stitches, accidental increases/decreases, uneven tension, twisted turning chains, wrong loop placement, or color-change gaps. Always prioritize the SMALLEST possible unravel plan first, AND provide 2 creative ways to turn the flaw into an intentional design detail if the crocheter wants to skip unraveling.`,
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: note
              ? `Analyze this crochet section for mistakes. Maker's note: ${note}`
              : 'Analyze this crochet section for mistakes, suggest the smallest section to unravel, and suggest creative design twists.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              confidenceLabel: { type: 'string' },
              verdict: {
                type: 'object',
                properties: {
                  decision: { type: 'string', enum: ['frog', 'keep', 'hybrid'] },
                  headline: { type: 'string' },
                  reason: { type: 'string' },
                  effortScore: { type: 'integer' },
                },
                required: ['decision', 'headline', 'reason', 'effortScore'],
              },
              errors: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    type: { type: 'string' },
                    location: { type: 'string' },
                    severity: { type: 'string', enum: ['low', 'medium', 'high'] },
                    explanation: { type: 'string' },
                  },
                  required: ['type', 'location', 'severity', 'explanation'],
                },
              },
              unravelPlan: {
                type: 'object',
                properties: {
                  rowsToUnravel: { type: 'integer' },
                  stitchesToUnravel: { type: 'integer' },
                  safeStopMarker: { type: 'string' },
                  steps: { type: 'array', items: { type: 'string' } },
                },
                required: ['rowsToUnravel', 'stitchesToUnravel', 'safeStopMarker', 'steps'],
              },
              creativeTwists: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    technique: { type: 'string' },
                    whyItWorks: { type: 'string' },
                    difficulty: { type: 'string', enum: ['easy', 'medium', 'bold'] },
                  },
                  required: ['title', 'technique', 'whyItWorks', 'difficulty'],
                },
              },
              preventionTip: { type: 'string' },
            },
            required: [
              'summary',
              'confidenceLabel',
              'verdict',
              'errors',
              'unravelPlan',
              'creativeTwists',
              'preventionTip',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty rescue analysis.' });
        return;
      }

      const report = JSON.parse(rawText);
      res.json({ report });
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  app.post('/api/patterns/generate', async (req: Request, res: Response) => {
    const parsed = patternSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid pattern request parameters.' });
      return;
    }

    const { mode, prompt, url, mediaBase64, mediaMimeType, skillLevel, hookSize, yarnWeight, language } =
      parsed.data;
    const langName = LANGUAGE_NAMES[language];

    const inputs: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'document'; mime_type: string; data: string }
    > = [];

    let useUrlContext = false;

    if (mode === 'media') {
      if (!mediaBase64 || !mediaMimeType || !ALLOWED_MEDIA_MIMES.has(mediaMimeType)) {
        res.status(400).json({ error: 'Please attach a valid JPG, PNG, WEBP, or PDF file.' });
        return;
      }
      const cleanBase64 = mediaBase64.includes(',') ? mediaBase64.split(',')[1] : mediaBase64;
      if (mediaMimeType === 'application/pdf') {
        inputs.push({ type: 'document', mime_type: 'application/pdf', data: cleanBase64 });
      } else {
        inputs.push({ type: 'image', mime_type: mediaMimeType, data: cleanBase64 });
      }
      inputs.push({
        type: 'text',
        text: `Convert this uploaded crochet ${mediaMimeType === 'application/pdf' ? 'PDF pattern' : 'photo'} into a clear, friendly, step-by-step row-by-row tutorial with stitch counts and a practical recovery tip for each row. Preserve all exact size variants explicitly present in the source. For PDFs, include the one-based page number for a process photo relevant to a row, and identify the finished-product photo page when present. For uploaded images, mark a row as photo-referenced only when the image clearly illustrates that step. Give each reference a short accurate caption, or null if there is no reference. Never invent page numbers or claim an image exists when it does not. Target level: ${skillLevel}, hook: ${hookSize}, yarn: ${yarnWeight}. ${prompt ? `Extra notes: ${prompt}` : ''}`,
      });
    } else if (mode === 'youtube') {
      if (url && !isSafeExternalUrl(url)) {
        res.status(400).json({ error: 'Please provide a valid public http(s) URL.' });
        return;
      }
      if (!url && (!prompt || prompt.trim().length < 5)) {
        res.status(400).json({ error: 'Provide a YouTube/pattern URL or paste pattern instructions.' });
        return;
      }
      if (url) {
        useUrlContext = true;
      }
      inputs.push({
        type: 'text',
        text: `Turn the following crochet tutorial source into a clean, comfortable step-by-step row-by-row pattern with exact stitch counts, abbreviations glossary, materials, and a helpful recovery tip for each row.\n${url ? `Source URL: ${url}\n` : ''}${prompt ? `Pattern notes/text:\n${prompt}\n` : ''}Skill: ${skillLevel}, Hook: ${hookSize}, Yarn: ${yarnWeight}. If a video page cannot be fully read, clearly infer a practical tutorial structure from the URL title/notes and state assumptions in the subtitle.`,
      });
    } else if (mode === 'text') {
      if (!prompt || prompt.trim().length < 5) {
        res.status(400).json({ error: 'Please paste your pattern text.' });
        return;
      }
      inputs.push({
        type: 'text',
        text: `Format and enrich this raw crochet pattern text into a clean step-by-step tutorial with exact stitch counts and recovery tips for every row:\n\n${prompt}`,
      });
    } else {
      if (!prompt || prompt.trim().length < 3) {
        res.status(400).json({ error: 'Please describe the crochet item you want to make.' });
        return;
      }
      inputs.push({
        type: 'text',
        text: `Design a complete, realistic crochet pattern for: "${prompt}". Skill level: ${skillLevel}. Recommended hook: ${hookSize}. Yarn: ${yarnWeight}. Produce between 6 and 12 clearly structured rows with realistic stitch counts, abbreviations glossary, materials list, and one practical "if you mess up this row" recovery tip per row.`,
      });
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `You are HookSync Pattern Studio, a master crochet designer and friendly teacher. Respond exclusively in ${langName} with accurate crochet abbreviations and terms for ${langName}. Every row MUST include a positive integer "stitches" count and a practical "recoveryTip" explaining how to rescue that specific row without starting over. Include exact sizeOptions only when the source explicitly provides them; otherwise return an empty array. Include source page/photo references only when directly visible in the uploaded source. Set sourceImageIsFinishedProduct true only when an uploaded image clearly shows the completed item.`,
        input: inputs,
        ...(useUrlContext ? { tools: [{ type: 'url_context' as const }] } : {}),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              subtitle: { type: 'string' },
              skillLevel: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
              hookSize: { type: 'string' },
              yarnWeight: { type: 'string' },
              materials: { type: 'array', items: { type: 'string' } },
              glossary: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    abbr: { type: 'string' },
                    name: { type: 'string' },
                    description: { type: 'string' },
                  },
                  required: ['abbr', 'name', 'description'],
                },
              },
              rows: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    rowNumber: { type: 'integer' },
                    stitches: { type: 'integer' },
                    instruction: { type: 'string' },
                    recoveryTip: { type: 'string' },
                    abbreviationHint: { type: 'string' },
                    referencePage: { type: ['integer', 'null'] },
                    referencePhoto: { type: 'boolean' },
                    referenceCaption: { type: ['string', 'null'] },
                  },
                  required: [
                    'rowNumber',
                    'stitches',
                    'instruction',
                    'recoveryTip',
                    'referencePage',
                    'referencePhoto',
                    'referenceCaption',
                  ],
                },
              },
              sizeOptions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    size: { type: 'string', enum: ['xs', 's', 'm', 'l', 'xl'] },
                    rows: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          rowNumber: { type: 'integer' },
                          stitches: { type: 'integer' },
                          instruction: { type: 'string' },
                          recoveryTip: { type: 'string' },
                          abbreviationHint: { type: 'string' },
                          referencePage: { type: ['integer', 'null'] },
                          referencePhoto: { type: 'boolean' },
                          referenceCaption: { type: ['string', 'null'] },
                        },
                        required: [
                          'rowNumber',
                          'stitches',
                          'instruction',
                          'recoveryTip',
                          'referencePage',
                          'referencePhoto',
                          'referenceCaption',
                        ],
                      },
                    },
                  },
                  required: ['size', 'rows'],
                },
              },
              sourceImageIsFinishedProduct: { type: 'boolean' },
              finishedProductPage: { type: ['integer', 'null'] },
            },
            required: [
              'title',
              'subtitle',
              'skillLevel',
              'hookSize',
              'yarnWeight',
              'materials',
              'glossary',
              'rows',
              'sizeOptions',
              'sourceImageIsFinishedProduct',
              'finishedProductPage',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty pattern.' });
        return;
      }
      const generated = generatedPatternSchema.safeParse(JSON.parse(rawText));
      if (!generated.success) {
        res.status(502).json({ error: 'Gemini returned a pattern with invalid row, size, or photo data.' });
        return;
      }
      const pattern = generated.data;
      const sizeRows = new Set<string>();
      for (const option of pattern.sizeOptions) {
        if (sizeRows.has(option.size)) {
          res.status(502).json({ error: 'Gemini returned a duplicate size variant.' });
          return;
        }
        sizeRows.add(option.size);
      }
      res.json({ pattern });
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  app.post('/api/rescue/followup', async (req: Request, res: Response) => {
    const parsed = rescueFollowupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid follow-up question.' });
      return;
    }

    const { reportSummary, errorsSummary, unravelSummary, twistsSummary, history, question, language } =
      parsed.data;
    const langName = LANGUAGE_NAMES[language];
    const transcript = (history ?? [])
      .slice(-10)
      .map((turn) => `${turn.role === 'user' ? 'Crocheter' : 'HookSync'}: ${turn.text}`)
      .join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `You are HookSync Mistake Rescue Coach helping a crocheter step-by-step after analyzing their mistake. Reply exclusively in ${langName} in 2 to 3 crisp, practical sentences (no markdown headers). Focus on the smallest safe fix, stitch counts, or turning the quirk into design.`,
        input: [
          `Rescue diagnosis summary: ${reportSummary}`,
          errorsSummary ? `Detected issues: ${errorsSummary}` : '',
          unravelSummary ? `Minimal unravel plan: ${unravelSummary}` : '',
          twistsSummary ? `Creative twists: ${twistsSummary}` : '',
          transcript ? `Conversation so far:\n${transcript}` : '',
          `Follow-up question from crocheter: ${question}`,
        ]
          .filter(Boolean)
          .join('\n\n'),
      });
      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Empty rescue follow-up response.' });
        return;
      }
      res.json({ reply });
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  app.post('/api/voice/ask', async (req: Request, res: Response) => {
    const parsed = voiceAskSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid voice question.' });
      return;
    }

    const { question, projectTitle, currentRow, currentStitch, rowInstruction, history, language } =
      parsed.data;
    const langName = LANGUAGE_NAMES[language];
    const transcript = (history ?? [])
      .slice(-8)
      .map((turn) => `${turn.role === 'user' ? 'User' : 'HookSync'}: ${turn.text}`)
      .join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `You are HookSync, a warm hands-free multi-turn voice crochet coach. Reply in ${langName} in 1 to 2 short, spoken-friendly sentences (no markdown, no bullet lists, no emojis) so it sounds natural when read aloud while the user's hands are busy with yarn. Use conversation history to answer follow-up questions accurately.`,
        input: [
          `Project: ${projectTitle ?? 'Custom'}. Current row: ${currentRow ?? 1}, stitch: ${currentStitch ?? 0}. Current row instruction: ${rowInstruction ?? 'Freeform'}.`,
          transcript ? `Recent conversation:\n${transcript}` : '',
          `User said: "${question}"`,
        ]
          .filter(Boolean)
          .join('\n\n'),
      });
      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Empty voice response.' });
        return;
      }
      res.json({ reply });
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  app.post('/api/patterns/audit', async (req: Request, res: Response) => {
    const parsed = patternAuditSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid pattern data for audit.' });
      return;
    }

    const { title, hookSize, yarnWeight, skillLevel, rows, language } = parsed.data;
    const langName = LANGUAGE_NAMES[language];
    const formattedRows = rows
      .map((r) => `Row ${r.rowNumber} (target ${r.stitches} st): ${r.instruction}`)
      .join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `You are HookSync Pattern Auditor — a technical crochet editor who checks patterns BEFORE the maker starts crocheting. Respond exclusively in ${langName}. Verify stitch math row by row, check whether increases/decreases explain stitch count deltas, look for suspicious jumps, symmetry errors, or likely author typos, and assess whether the shaping makes sense for the finished item ("${title}"). Be honest, concrete, and concise.`,
        input: [
          `Pattern: ${title}`,
          hookSize ? `Hook: ${hookSize}` : '',
          yarnWeight ? `Yarn: ${yarnWeight}` : '',
          skillLevel ? `Level: ${skillLevel}` : '',
          `Rows:\n${formattedRows}`,
          `Return a pre-flight readiness verdict ("ready", "check", or "fix"), integer score 0-100, concise summary, and any specific issues (empty array if spotless). Include correctedRows as rowNumber/stitches/instruction edits only when you can determine an unambiguous repair from the provided pattern; return an empty array when the source is ambiguous. Keep the original instructions and values for rows that do not need a correction.`,
        ]
          .filter(Boolean)
          .join('\n'),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['ready', 'check', 'fix'] },
              score: { type: 'integer' },
              summary: { type: 'string' },
              issues: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    rowNumber: { type: ['integer', 'null'] },
                    category: {
                      type: 'string',
                      enum: ['count-mismatch', 'shaping-jump', 'sequence', 'missing-info', 'author-error'],
                    },
                    severity: { type: 'string', enum: ['low', 'medium', 'high'] },
                    title: { type: 'string' },
                    detail: { type: 'string' },
                    suggestion: { type: 'string' },
                  },
                  required: ['rowNumber', 'category', 'severity', 'title', 'detail', 'suggestion'],
                },
              },
              correctedRows: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    rowNumber: { type: 'integer' },
                    stitches: { type: 'integer' },
                    instruction: { type: 'string' },
                  },
                  required: ['rowNumber', 'stitches', 'instruction'],
                },
              },
            },
            required: ['status', 'score', 'summary', 'issues', 'correctedRows'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty audit report.' });
        return;
      }
      const validatedAudit = patternAuditResultSchema.safeParse(JSON.parse(rawText));
      if (!validatedAudit.success) {
        res.status(502).json({ error: 'Gemini returned an invalid pattern audit or correction.' });
        return;
      }
      const audit = validatedAudit.data;
      const sourceRows = new Set(rows.map((row) => row.rowNumber));
      const correctedRowNumbers = new Set<number>();
      for (const correction of audit.correctedRows) {
        if (!sourceRows.has(correction.rowNumber) || correctedRowNumbers.has(correction.rowNumber)) {
          res.status(502).json({ error: 'Gemini returned a correction for an unknown or duplicate row.' });
          return;
        }
        correctedRowNumbers.add(correction.rowNumber);
      }
      res.json({
        report: {
          ...audit,
          checkedByAi: true,
          checkedAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  app.post('/api/patterns/explain-row', async (req: Request, res: Response) => {
    const parsed = explainRowSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid row line for explanation.' });
      return;
    }

    const { line, rowNumber, expectedStitches, prevRowStitches, projectTitle, glossaryText, language } =
      parsed.data;
    const langName = LANGUAGE_NAMES[language];

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `You are HookSync Pattern Translator. Explain a confusing crochet pattern line or PDF excerpt in plain, friendly everyday ${langName}. Show what it physically shapes in the garment, list the exact sequence of actions as short steps, give a crystal-clear stitch-counting walkthrough example, and highlight one mistake to watch out for.`,
        input: [
          projectTitle ? `Project: ${projectTitle}` : '',
          rowNumber ? `Row number: ${rowNumber}` : '',
          prevRowStitches ? `Previous row stitch count: ${prevRowStitches}` : '',
          expectedStitches ? `Declared target stitch count: ${expectedStitches}` : '',
          glossaryText ? `Abbreviations glossary:\n${glossaryText}` : '',
          `Line to explain:\n"${line}"`,
        ]
          .filter(Boolean)
          .join('\n'),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              plainSummary: { type: 'string' },
              steps: { type: 'array', items: { type: 'string' } },
              countExample: { type: 'string' },
              stitchTotalExpected: { type: ['integer', 'null'] },
              watchOut: { type: 'string' },
            },
            required: ['plainSummary', 'steps', 'countExample', 'stitchTotalExpected', 'watchOut'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty row explanation.' });
        return;
      }
      const explanation = JSON.parse(rawText);
      res.json({ explanation });
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    // Vite 8 still injects /@vite/client and connects to ws://...:24678 in middlewareMode
    // even when hmr and ws are disabled. Serve a minimal ESM shim with no WebSocket connection.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends (typeof HTMLElement !== 'undefined' ? HTMLElement : class {}) {}
`.trimStart());
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HookSync server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HookSync server:', err);
  process.exit(1);
});
