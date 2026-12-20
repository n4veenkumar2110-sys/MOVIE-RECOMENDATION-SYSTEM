import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';
const GEMINI_TIMEOUT_MS = 15000;

function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiClient;
}

const MAX_CACHE_ENTRIES = 200;
const explanationCache = new Map<string, string>();
let requestInFlight = false;

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (out.length >= maxItems) break;
    const cleaned = sanitizeText(item, maxLen);
    if (cleaned) out.push(cleaned);
  }
  return out;
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { status?: unknown; code?: unknown; message?: unknown };
  const status = record.status ?? record.code;
  if (status === 429 || status === 'RESOURCE_EXHAUSTED') return true;
  if (typeof record.message === 'string') {
    return /429|quota|resource_exhausted|rate limit/i.test(record.message);
  }
  return false;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('Upstream request timed out.')), ms);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '32kb' }));

  app.get('/api/gemini/status', (_req: Request, res: Response) => {
    res.json({ available: hasGeminiKey() });
  });

  app.post('/api/gemini/explain', async (req: Request, res: Response) => {
    if (!hasGeminiKey()) {
      res.status(503).json({ error: 'Gemini is not configured on this server.' });
      return;
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Request body must be a valid JSON object.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const likedTitles = sanitizeStringArray(body.likedTitles, 15, 120);
    const title = sanitizeText(body.title, 160);
    const genres = sanitizeStringArray(body.genres, 10, 40);
    const overview = sanitizeText(body.overview, 1000);

    if (likedTitles.length === 0 || !title) {
      res.status(400).json({ error: 'Missing required liked titles or target movie title.' });
      return;
    }

    const cacheKey = JSON.stringify({
      liked: [...likedTitles].sort((a, b) => a.localeCompare(b)),
      title,
    });

    const cached = explanationCache.get(cacheKey);
    if (cached) {
      res.json({ explanation: cached, cached: true });
      return;
    }

    if (requestInFlight) {
      res.status(429).json({ error: 'One explanation request at a time. Please wait a moment.' });
      return;
    }

    requestInFlight = true;
    try {
      const prompt = `In 2 sentences, explain why someone who liked ${likedTitles.join(', ')} might enjoy ${title}. Genres: ${genres.length > 0 ? genres.join(', ') : 'Unknown'}, overview: ${overview || 'No overview available.'}`;

      const interaction = await withTimeout(
        getGeminiClient().interactions.create({
          model: 'gemini-3.5-flash-lite',
          input: prompt,
          system_instruction:
            'You are a concise film recommender. Respond in exactly 2 natural, engaging sentences with no markdown, no bullet points, and no title prefix.',
          store: false,
        }),
        GEMINI_TIMEOUT_MS
      );

      const explanation = interaction.output_text?.trim();
      if (!explanation) {
        res.status(502).json({ error: 'No explanation was returned. Please try again.' });
        return;
      }

      if (explanationCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = explanationCache.keys().next().value;
        if (oldestKey !== undefined) explanationCache.delete(oldestKey);
      }
      explanationCache.set(cacheKey, explanation);

      res.json({ explanation, cached: false });
    } catch (err: unknown) {
      if (isQuotaError(err)) {
        res.status(429).json({ error: 'Free quota reached, try again in a minute' });
        return;
      }
      console.error('Gemini explain error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(502).json({ error: 'Unable to generate explanation right now. Please try again.' });
    } finally {
      requestInFlight = false;
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^\/(?!api\/).*/, (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  // Global error handler (handles malformed JSON bodies and unexpected errors safely)
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const statusErr = err as { status?: number; statusCode?: number; type?: string };
    if (statusErr?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid JSON payload.' });
      return;
    }
    const status =
      typeof statusErr?.status === 'number'
        ? statusErr.status
        : typeof statusErr?.statusCode === 'number'
          ? statusErr.statusCode
          : 500;
    if (req.path.startsWith('/api/')) {
      res.status(status).json({ error: status >= 500 ? 'Internal server error.' : 'Invalid request.' });
      return;
    }
    res.status(status).send('Unexpected server error.');
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CineMatch server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
