import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AGENT_ORDER,
  buildAgentSystemInstruction,
  buildAgentUserPrompt,
  extractStructuredOutput,
} from './src/lib/agents.ts';
import type { AgentApiPayload, AgentId } from './src/types/dmrv.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-helium';

const apiKey = process.env.GEMINI_API_KEY?.trim();
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

function isValidAgentId(value: unknown): value is AgentId {
  return typeof value === 'string' && (AGENT_ORDER as string[]).includes(value);
}

async function callGeminiWithRetry(
  systemInstruction: string,
  userInput: string
): Promise<string> {
  if (!ai) {
    const err = new Error(
      'GEMINI_API_KEY belum tersedia di server. Pastikan kunci API dikonfigurasi pada panel Secrets, atau gunakan mode Endpoint Lokal (Ollama / llama-server) untuk berjalan offline.'
    );
    (err as Error & { status?: number }).status = 503;
    throw err;
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: systemInstruction,
        input: userInput,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        throw new Error('Model mengembalikan respons kosong. Silakan coba kembali.');
      }
      return text;
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      const isRetryable = /429|500|502|503|504|temporar|overloaded/i.test(message);
      if (!isRetryable || attempt === 1) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 900 * (attempt + 1)));
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(ai),
    model: MODEL_NAME,
  });
});

app.post('/api/agents/run', async (req: Request, res: Response) => {
  try {
    const body = req.body as Partial<AgentApiPayload>;
    if (!isValidAgentId(body?.agentId)) {
      res.status(400).json({ error: 'agentId tidak valid.' });
      return;
    }
    if (!body.project || typeof body.project !== 'object') {
      res.status(400).json({ error: 'Data profil proyek tidak valid.' });
      return;
    }

    const payload: AgentApiPayload = {
      agentId: body.agentId,
      project: {
        name: String(body.project.name ?? '').slice(0, 200),
        location: String(body.project.location ?? '').slice(0, 300),
        sector:
          body.project.sector === 'energi-terbarukan' ||
          body.project.sector === 'kehutanan-agroforestri'
            ? body.project.sector
            : 'biomassa-biochar',
        period: String(body.project.period ?? '').slice(0, 120),
        rawLogs: String(body.project.rawLogs ?? '').slice(0, 40000),
        methodologyNote: String(body.project.methodologyNote ?? '').slice(0, 1000),
      },
      dmrvState: {
        normalizedLogs: Array.isArray(body.dmrvState?.normalizedLogs)
          ? body.dmrvState.normalizedLogs.slice(0, 200)
          : [],
        metrics: body.dmrvState?.metrics ?? null,
        audit: body.dmrvState?.audit ?? null,
        monitoringReportMd: String(body.dmrvState?.monitoringReportMd ?? '').slice(
          0,
          40000
        ),
        lastUpdated: body.dmrvState?.lastUpdated ?? null,
      },
      userPrompt: String(body.userPrompt ?? '').slice(0, 6000),
      chatHistory: Array.isArray(body.chatHistory)
        ? body.chatHistory.slice(-12).map((h) => ({
            role: h.role === 'user' ? 'user' : 'agent',
            speaker: String(h.speaker ?? '').slice(0, 80),
            content: String(h.content ?? '').slice(0, 2000),
          }))
        : [],
      mode: body.mode === 'pipeline' ? 'pipeline' : 'chat',
    };

    const systemInstruction = buildAgentSystemInstruction(payload.agentId);
    const userInput = buildAgentUserPrompt(payload);
    const rawOutput = await callGeminiWithRetry(systemInstruction, userInput);
    const parsed = extractStructuredOutput(payload.agentId, rawOutput);

    res.json({
      agentId: payload.agentId,
      markdown: parsed.markdown,
      structured: parsed.structured,
      engineLabel: `Gemini Cloud · ${MODEL_NAME}`,
    });
  } catch (err) {
    const status =
      typeof (err as { status?: number })?.status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message =
      err instanceof Error ? err.message : 'Gagal menghubungi layanan Gemini API.';
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KarbonLog dMRV Studio berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
