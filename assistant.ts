import { GoogleGenAI } from '@google/genai';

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

type VercelRequestLike = {
  method?: string;
  body?: unknown;
};

type VercelResponseLike = {
  status: (code: number) => VercelResponseLike;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
  flushHeaders?: () => void;
  write: (chunk: string) => void;
  end: () => void;
};

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedKey = apiKey;
    cachedClient = new GoogleGenAI({ apiKey });
  }
  return cachedClient;
}

export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike
) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  let parsedBody: { messages?: unknown } = {};
  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body) as { messages?: unknown };
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
  } else if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as { messages?: unknown };
  }

  const rawMessages = parsedBody.messages;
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
      error: 'Nexure is not connected yet. Please configure GEMINI_API_KEY in Vercel Environment Variables.',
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

  const requestInput = inputSteps.length === 1 ? sanitized[0].content : inputSteps;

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
    console.error('Nexure Vercel stream error:', error);
    const errObj = error as { status?: number };
    const status = typeof errObj?.status === 'number' ? errObj.status : 500;
    const message =
      status === 429
        ? 'Nexure is busy right now. Please try again in a moment.'
        : status === 401 || status === 403
          ? 'Please check your GEMINI_API_KEY in Vercel Environment Variables.'
          : 'Unable to reach Nexure right now. Please try again.';
    writeEvent({ type: 'error', error: message });
    res.end();
  }
}
