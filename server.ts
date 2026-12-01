import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3001;
const isProd = process.env.NODE_ENV === 'production';

app.use(cors());
app.use(express.json({ limit: '1mb' }));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type Tone = 'warm' | 'professional' | 'milestone';
type Length = 'short' | 'medium' | 'detailed';

interface GenerateBody {
  studentName: string;
  parentName: string;
  className: string;
  ageGroup?: string;
  notes?: string;
  weekLabel: string;
  observations: string;
  tone: Tone;
  length: Length;
  language: string;
  customGuidelines?: string;
  previousSummaries?: Array<{
    weekLabel: string;
    bodyText: string;
    highlights: string[];
  }>;
}

const TONE_GUIDANCE: Record<Tone, string> = {
  warm: 'Warm, caring, and encouraging — like a thoughtful teacher writing to a parent they know well.',
  professional: 'Clear, concise, and professional while remaining kind and respectful.',
  milestone: 'Celebrate growth and developmental milestones with specific, affirming language.',
};

const LENGTH_GUIDANCE: Record<Length, string> = {
  short: '2–3 short paragraphs. Keep it punchy.',
  medium: '3–4 paragraphs with a few concrete examples.',
  detailed: '4–6 paragraphs covering social, emotional, and academic/play observations in some depth.',
};

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post('/api/generate-summary', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const body = req.body as GenerateBody;
    const {
      studentName,
      parentName,
      className,
      ageGroup,
      notes,
      weekLabel,
      observations,
      tone = 'warm',
      length = 'medium',
      language = 'English',
      customGuidelines,
      previousSummaries = [],
    } = body;

    if (!studentName?.trim() || !observations?.trim()) {
      res.status(400).json({
        error: 'studentName and observations are required.',
      });
      return;
    }

    const previousContext =
      previousSummaries.length > 0
        ? previousSummaries
            .slice(0, 3)
            .map(
              (s, i) =>
                `Previous summary ${i + 1} (${s.weekLabel}):\n${s.bodyText}\nHighlights: ${(s.highlights || []).join('; ')}`,
            )
            .join('\n\n')
        : 'None provided.';

    const prompt = `You are an expert early-childhood / elementary classroom teacher writing a weekly development update for a parent.

CRITICAL OUTPUT RULES:
- Return ONLY valid JSON with keys: "subject", "body", "highlights".
- "subject": a short email/message subject line for this week's update.
- "body": the MESSAGE BODY ONLY. Do NOT include greeting/header (e.g. "Dear Parent,") or closing/footer (e.g. "Warm regards"). Those are added separately by the app.
- "highlights": an array of 3–5 short bullet phrases capturing key points from the body.
- Write the entire response in ${language}.
- Do not invent major events not supported by the teacher's notes; you may gently elaborate for warmth and clarity.

Tone: ${TONE_GUIDANCE[tone] ?? TONE_GUIDANCE.warm}
Length: ${LENGTH_GUIDANCE[length] ?? LENGTH_GUIDANCE.medium}
${customGuidelines?.trim() ? `Additional teacher guidelines: ${customGuidelines.trim()}` : ''}

Student: ${studentName}
Parent: ${parentName || 'Parent'}
Class: ${className || 'Class'}
Age group: ${ageGroup || 'not specified'}
Ongoing notes / interests: ${notes || 'none'}
Week covered: ${weekLabel}

Teacher's raw classroom observations for this week:
"""
${observations.trim()}
"""

Recent prior summaries (for continuity — reference growth gently if relevant, do not copy):
${previousContext}`;

    // Use a current Gemini API model with JSON schema support.
    // Override with GEMINI_MODEL in .env if needed.
    const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'object',
          properties: {
            subject: { type: 'string' },
            body: { type: 'string' },
            highlights: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['subject', 'body', 'highlights'],
        },
      },
    });

    const text = response.text ?? '';
    let parsed: { subject?: string; body?: string; highlights?: string[] };

    try {
      parsed = JSON.parse(text);
    } catch {
      res.status(502).json({
        error: 'Model returned unparseable JSON.',
        raw: text,
      });
      return;
    }

    res.json({
      subject: parsed.subject?.trim() || `Weekly update for ${studentName} (${weekLabel})`,
      body: parsed.body?.trim() || '',
      highlights: Array.isArray(parsed.highlights)
        ? parsed.highlights.map((h) => String(h).trim()).filter(Boolean)
        : [],
    });
  } catch (err) {
    console.error('[generate-summary]', err);
    const message = err instanceof Error ? err.message : 'Unknown server error';
    res.status(500).json({ error: message });
  }
});

if (isProd) {
  const distPath = path.join(__dirname, 'dist');
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`SproutNote listening on http://localhost:${PORT}`);
});
