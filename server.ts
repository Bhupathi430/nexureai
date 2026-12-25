import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const NEXURE_SYSTEM_INSTRUCTION = `You are Nexure, the fast AI Agent from NexureAi (from Nexure Studio Groups).
Launch date: March 2027.
Plans (Rupees and USD with +$10 international billing fee included):
- Starter Agent: ₹1,999/month or $34/month (Yearly: ₹1,599/mo or $29/mo)
- Growth Suite: ₹5,999/month or $82/month (Yearly: ₹4,799/mo or $68/mo)
- Signature Custom: Custom quote in ₹ or $

Reply in 1 to 2 short, friendly sentences. Never mention robots, sign-in, or receipts.`;

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

let cachedGeminiClient: GoogleGenAI | null = null;
let cachedGeminiKey: string | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedGeminiClient || cachedGeminiKey !== apiKey) {
    cachedGeminiKey = apiKey;
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedGeminiClient;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Ultra-fast streaming AI Agent endpoint using gemini-3.5-flash-lite (zero thinking delay)
  app.post('/api/assistant', async (req: Request, res: Response) => {
    const rawMessages = req.body?.messages;
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      res.status(400).json({ error: 'Please provide at least one message.' });
      return;
    }

    const sanitized: ChatMessage[] = rawMessages
      .filter(
        (m: unknown): m is ChatMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as ChatMessage).role === 'user' || (m as ChatMessage).role === 'assistant') &&
          typeof (m as ChatMessage).content === 'string' &&
          (m as ChatMessage).content.trim().length > 0
      )
      .slice(-6)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 1200),
      }));

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      res.status(400).json({ error: 'The latest message must be from the user.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Nexure is not connected yet. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const inputSteps = sanitized.map((msg) =>
      msg.role === 'user'
        ? {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text: msg.content }],
          }
        : {
            type: 'model_output' as const,
            content: [{ type: 'text' as const, text: msg.content }],
          }
    );

    const requestInput =
      inputSteps.length === 1 ? sanitized[0].content : inputSteps;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const writeEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const stream = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: requestInput,
        system_instruction: NEXURE_SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'minimal' },
        stream: true,
        store: false,
      });

      let emitted = false;
      for await (const event of stream) {
        if (
          event.event_type === 'step.delta' &&
          event.delta.type === 'text' &&
          event.delta.text
        ) {
          emitted = true;
          writeEvent({ type: 'delta', text: event.delta.text });
        }
      }

      if (!emitted) {
        writeEvent({
          type: 'error',
          error: 'Nexure could not respond right now. Please try again.',
        });
      } else {
        writeEvent({ type: 'done' });
      }
      res.end();
    } catch (error: unknown) {
      console.error('Nexure stream error:', error);
      const errObj = error as { status?: number };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const message =
        status === 429
          ? 'Nexure is busy right now. Please try again in a moment.'
          : status === 401 || status === 403
            ? 'Please check your GEMINI_API_KEY in Settings > Secrets.'
            : 'Unable to reach Nexure right now. Please try again.';
      writeEvent({ type: 'error', error: message });
      res.end();
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NexureAi server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
