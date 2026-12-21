import type {
  AgentApiPayload,
  AgentApiResponse,
  EngineSettings,
  LocalEngineConfig,
} from '../types/dmrv.ts';
import {
  buildAgentSystemInstruction,
  buildAgentUserPrompt,
  extractStructuredOutput,
} from './agents.ts';

function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('URL Endpoint Lokal tidak valid. Contoh: http://localhost:11434/v1');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('URL Endpoint Lokal wajib menggunakan protokol http:// atau https://.');
  }
  return parsed.toString().replace(/\/+$/, '');
}

export async function runAgentTask(
  payload: AgentApiPayload,
  settings: EngineSettings
): Promise<AgentApiResponse> {
  if (settings.mode === 'local') {
    return runLocalOpenAiAgent(payload, settings.local);
  }

  const response = await fetch('/api/agents/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<AgentApiResponse> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      data.error || `Gagal menjalankan ${payload.agentId} (HTTP ${response.status}).`
    );
  }

  return {
    agentId: payload.agentId,
    markdown: data.markdown ?? '',
    structured: data.structured ?? {},
    engineLabel: data.engineLabel ?? 'Gemini Cloud',
  };
}

async function runLocalOpenAiAgent(
  payload: AgentApiPayload,
  localConfig: LocalEngineConfig
): Promise<AgentApiResponse> {
  const baseUrl = normalizeBaseUrl(localConfig.baseUrl);
  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl}/chat/completions`;
  const model = localConfig.model.trim() || 'qwen2.5:14b';
  const timeoutMs = Math.max(15, Math.min(300, localConfig.timeoutSec || 90)) * 1000;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: buildAgentSystemInstruction(payload.agentId) },
          { role: 'user', content: buildAgentUserPrompt(payload) },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(
        `Endpoint lokal merespons HTTP ${response.status}. ${errText.slice(0, 180)}`
      );
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = json.choices?.[0]?.message?.content?.trim();
    if (!rawContent) {
      throw new Error(
        'Endpoint lokal tidak mengembalikan teks. Pastikan nama model benar dan server aktif.'
      );
    }

    const parsed = extractStructuredOutput(payload.agentId, rawContent);
    return {
      agentId: payload.agentId,
      markdown: parsed.markdown,
      structured: parsed.structured,
      engineLabel: `Lokal · ${model}`,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        `Batas waktu (${localConfig.timeoutSec} dtk) habis saat menunggu respons endpoint lokal.`
      );
    }
    const message = err instanceof Error ? err.message : String(err);
    if (/Failed to fetch|NetworkError|Load failed/i.test(message)) {
      throw new Error(
        `Tidak dapat terhubung ke ${endpoint}. Pastikan llama-server/Ollama aktif dan CORS diizinkan (mis. OLLAMA_ORIGINS=* atau --cors pada llama-server).`
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function testLocalEndpoint(localConfig: LocalEngineConfig): Promise<{
  ok: boolean;
  message: string;
  models: string[];
}> {
  const baseUrl = normalizeBaseUrl(localConfig.baseUrl);
  const modelsUrl = baseUrl.endsWith('/chat/completions')
    ? baseUrl.replace(/\/chat\/completions$/, '/models')
    : `${baseUrl}/models`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(modelsUrl, { signal: controller.signal });
    if (!res.ok) {
      return {
        ok: false,
        message: `Server merespons HTTP ${res.status} pada ${modelsUrl}.`,
        models: [],
      };
    }
    const data = (await res.json().catch(() => ({}))) as {
      data?: Array<{ id?: string }>;
    };
    const models = Array.isArray(data.data)
      ? data.data.map((m) => String(m.id ?? '')).filter(Boolean)
      : [];
    return {
      ok: true,
      message:
        models.length > 0
          ? `Terhubung. ${models.length} model terdeteksi.`
          : 'Terhubung ke endpoint lokal.',
      models,
    };
  } catch {
    return {
      ok: false,
      message: `Gagal menjangkau ${modelsUrl}. Periksa server lokal dan izin CORS (OLLAMA_ORIGINS=*).`,
      models: [],
    };
  } finally {
    window.clearTimeout(timer);
  }
}
