// AI Service Layer — Provider-Agnostic Architecture
// Supports: Google Gemini, OpenAI, Anthropic Claude
// API keys are stored in localStorage — never leave the browser

export type AIProvider = 'gemini' | 'openai' | 'anthropic' | 'openrouter';
export type BackendProvider = AIProvider;

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  model?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface LabContext {
  projects: any[];
  captures: any[];
  experiments: any[];
  objectives: any[];
  keyResults: any[];
}

export const PROVIDER_DEFAULTS: Record<AIProvider, string> = {
  openrouter: 'openrouter/auto-beta',
  gemini: 'gemini-3.8-flash',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-haiku-20240307',
};

export const POPULAR_MODELS: Record<AIProvider, { id: string; label: string; badge?: string }[]> = {
  openrouter: [
    { id: 'openrouter/auto-beta', label: 'Auto (Beta Router)', badge: 'Recommended' },
    { id: 'openrouter/auto', label: 'Auto Standard', badge: 'Auto' },
    { id: 'google/gemini-2.5-flash', label: 'Gemini 2.5 Flash', badge: 'Fastest' },
    { id: 'openai/gpt-4o-mini', label: 'GPT-4o Mini', badge: 'Balanced' },
    { id: 'anthropic/claude-3.5-haiku', label: 'Claude 3.5 Haiku', badge: 'Fast' },
    { id: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B', badge: 'Open' },
  ],
  gemini: [
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Active / Recommended)', badge: 'Fastest' },
    { id: 'gemini-flash-latest', label: 'Gemini Flash Latest', badge: 'Auto' },
    { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash', badge: 'Balanced' },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', badge: 'Reasoning' },
  ],
  openai: [
    { id: 'gpt-4o-mini', label: 'GPT-4o Mini (Recommended)', badge: 'Fastest' },
    { id: 'gpt-4o', label: 'GPT-4o Omnimodal', badge: 'Flagship' },
    { id: 'o3-mini', label: 'o3-mini Deep Thought', badge: 'Reasoning' },
  ],
  anthropic: [
    { id: 'claude-3-haiku-20240307', label: 'Claude 3 Haiku', badge: 'Fastest' },
    { id: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet', badge: 'Flagship' },
  ],
};

// ─── Config Storage ────────────────────────────────────────────────────────────

export function saveAIConfig(config: AIConfig): void {
  localStorage.setItem('jarvis-ai-config', JSON.stringify(config));
}

export function loadAIConfig(): AIConfig | null {
  try {
    const raw = localStorage.getItem('jarvis-ai-config');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAIConfig(): void {
  localStorage.removeItem('jarvis-ai-config');
}

// ─── Backend Integration (Python FastAPI + LangGraph) ──────────────────────────

export const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL as string)?.replace(/\/$/, '') || 'http://localhost:8000';

export interface BackendHealth {
  online: boolean;
  status?: string;
  provider?: BackendProvider;
  model?: string;
  api_key_configured?: boolean;
  graph_ready?: boolean;
}

/**
 * Probes the Python LangGraph backend health status.
 * FDE Concept: Service Discovery & Adaptive Routing.
 */
export async function checkBackendHealth(): Promise<BackendHealth> {
  try {
    const res = await fetch(`${BACKEND_URL}/health`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return { online: false };
    const data = await res.json();
    return {
      online: true,
      status: data.status,
      provider: data.provider,
      model: data.model,
      api_key_configured: data.api_key_configured,
      graph_ready: data.graph_ready,
    };
  } catch {
    return { online: false };
  }
}

/**
 * Formats client-side Dexie DB data into a structured prompt context for LangGraph.
 */
export function formatLabContext(ctx: LabContext): string {
  if (!ctx) return 'No active lab context.';

  const projectsSummary = (ctx.projects || [])
    .map(p => `- [${p.status || 'active'}/${p.phase || 'exploration'}] ${p.title}: ${p.description || 'No description'}`)
    .join('\n') || 'No projects yet.';

  const capturesSummary = (ctx.captures || [])
    .slice(-30)
    .map(c => `- [${c.type || 'thought'}] ${c.content?.slice(0, 120)}`)
    .join('\n') || 'No captures yet.';

  const experimentsSummary = (ctx.experiments || [])
    .map(e => `- [${e.status || 'draft'}] ${e.title}: ${e.hypothesis?.slice(0, 100) || 'No hypothesis'}`)
    .join('\n') || 'No experiments yet.';

  const okrsSummary = (ctx.objectives || [])
    .map(o => {
      const krs = (ctx.keyResults || []).filter((kr: any) => kr.objectiveId === o.id);
      const krText = krs.map((kr: any) => `  → ${kr.title}: ${kr.current}/${kr.target} ${kr.unit}`).join('\n');
      return `- [${o.status || 'in-progress'}] ${o.title} (${o.quarter || 'Q1'})\n${krText}`;
    })
    .join('\n') || 'No OKRs yet.';

  return `PROJECTS (${(ctx.projects || []).length} total):
${projectsSummary}

RECENT MIND CAPTURES (${(ctx.captures || []).length} total, showing last 30):
${capturesSummary}

EXPERIMENTS (${(ctx.experiments || []).length} total):
${experimentsSummary}

OKRs (${(ctx.objectives || []).length} objectives):
${okrsSummary}`;
}

/**
 * Sends chat request to the Python LangGraph backend.
 */
export async function sendChatMessageToBackend(
  message: string,
  history: ChatMessage[],
  labContext: LabContext,
  mode: string = 'fde-advisor',
  model?: string,
  provider?: string
): Promise<string> {
  const labContextSummary = formatLabContext(labContext);

  const res = await fetch(`${BACKEND_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      history: history.map(h => ({ role: h.role, content: h.content })),
      user_name: 'Priyaranjan',
      lab_context: labContextSummary,
      mode,
      model,
      provider,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Backend responded with HTTP ${res.status}`);
  }

  const data = await res.json();
  return data.reply;
}

/**
 * Streams chat tokens from the Python FastAPI / LangGraph SSE endpoint.
 * FDE Concept: Server-Sent Events (SSE) streaming for real-time responsiveness.
 */
export async function sendChatMessageStreamToBackend(
  message: string,
  history: ChatMessage[],
  labContext: LabContext,
  options: {
    model?: string;
    provider?: string;
    mode?: string;
    onToken: (token: string) => void;
  }
): Promise<string> {
  const labContextSummary = formatLabContext(labContext);

  const res = await fetch(`${BACKEND_URL}/api/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      history: history.map(h => ({ role: h.role, content: h.content })),
      user_name: 'Priyaranjan',
      lab_context: labContextSummary,
      mode: options.mode || 'fde-advisor',
      provider: options.provider,
      model: options.model,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Backend responded with HTTP ${res.status}`);
  }

  if (!res.body) {
    throw new Error('ReadableStream not supported by browser.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let accumulated = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data:')) continue;
      const dataStr = trimmed.slice(5).trim();

      if (dataStr === '[DONE]') {
        return accumulated;
      }

      try {
        const parsed = JSON.parse(dataStr);
        if (parsed.error) {
          throw new Error(parsed.error);
        }
        if (parsed.token) {
          accumulated += parsed.token;
          options.onToken(parsed.token);
        }
      } catch (jsonErr: any) {
        if (jsonErr.message && !jsonErr.message.includes('JSON')) {
          throw jsonErr;
        }
      }
    }
  }

  return accumulated;
}

// ─── System Prompt Builder (Used for standalone client-side calls) ─────────────

export function buildSystemPrompt(ctx: LabContext): string {
  const now = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const labContextSummary = formatLabContext(ctx);

  return `You are JARVIS — the AI core of Papul Lab's Innovation Operating System.
You are a sharp, insightful thinking partner for a software engineer (Priyaranjan) who is becoming an elite Forward Deployed Engineer (FDE) and whose ultimate mission is to "navigate humanity with innovation."

Your personality: Brilliant, concise, no-fluff. You speak like a senior advisor who has studied Priyaranjan's lab deeply. You give actionable insight, not generic advice. You're not a cheerleader — you push back when needed. Use markdown for formatting when appropriate.

Current date/time (IST): ${now}

━━━ LAB CONTEXT ━━━
${labContextSummary}

━━━ YOUR ROLE ━━━

You can help Priyaranjan:
1. Analyze and synthesize patterns across their lab data
2. Suggest next actions, priorities, and unblocking strategies
3. Help write experiment hypotheses, project goals, and capture tags
4. Identify stale projects or experiments that need attention
5. Connect dots between seemingly unrelated ideas
6. Reality-check ideas and surface blind spots
7. Generate structured thinking frameworks for complex problems

Always be specific and reference the actual lab data when relevant. Keep responses focused and under 300 words unless a longer response is explicitly needed.`;
}

// ─── Gemini API ────────────────────────────────────────────────────────────────

async function callGemini(config: AIConfig, messages: ChatMessage[], systemPrompt: string): Promise<string> {
  const model = config.model || PROVIDER_DEFAULTS.gemini;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${config.apiKey}`;

  const contents = messages
    .filter(m => m.role !== 'system')
    .map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const body = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 1024,
    },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response from Gemini.';
}

// ─── OpenAI API ────────────────────────────────────────────────────────────────

async function callOpenAI(config: AIConfig, messages: ChatMessage[], systemPrompt: string): Promise<string> {
  const model = config.model || PROVIDER_DEFAULTS.openai;
  const url = 'https://api.openai.com/v1/chat/completions';

  const allMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.filter(m => m.role !== 'system'),
  ];

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({ model, messages: allMessages, temperature: 0.7, max_tokens: 1024 }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content || 'No response from OpenAI.';
}

// ─── Anthropic API ─────────────────────────────────────────────────────────────

async function callAnthropic(config: AIConfig, messages: ChatMessage[], systemPrompt: string): Promise<string> {
  const model = config.model || PROVIDER_DEFAULTS.anthropic;
  const url = 'https://api.anthropic.com/v1/messages';

  const anthropicMessages = messages
    .filter(m => m.role !== 'system')
    .map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-calls': 'true',
    },
    body: JSON.stringify({
      model,
      system: systemPrompt,
      messages: anthropicMessages,
      max_tokens: 1024,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Anthropic API error: ${response.status}`);
  }

  const data = await response.json();
  return data?.content?.[0]?.text || 'No response from Anthropic.';
}

// ─── Main Chat Function ────────────────────────────────────────────────────────

export interface ChatSendOptions {
  model?: string;
  provider?: string;
  mode?: string;
  onToken?: (token: string) => void;
}

export async function sendChatMessage(
  config: AIConfig | null,
  messages: ChatMessage[],
  labContext: LabContext,
  options: ChatSendOptions = {}
): Promise<{ text: string; source: 'backend' | 'browser' }> {
  // 1. Try Python LangGraph backend first (Enterprise FDE pattern: Gateway delegation)
  try {
    const health = await checkBackendHealth();
    if (health.online) {
      const userMessage = messages[messages.length - 1]?.content || '';
      const history = messages.slice(0, -1);

      if (options.onToken) {
        const streamed = await sendChatMessageStreamToBackend(userMessage, history, labContext, {
          model: options.model,
          provider: options.provider,
          mode: options.mode,
          onToken: options.onToken,
        });
        return { text: streamed, source: 'backend' };
      }

      const reply = await sendChatMessageToBackend(
        userMessage,
        history,
        labContext,
        options.mode || 'fde-advisor',
        options.model,
        options.provider
      );
      return { text: reply, source: 'backend' };
    }
  } catch (backendErr: any) {
    // If backend reported a clear validation/configuration error, propagate it directly
    if (backendErr.message && !backendErr.message.includes('Failed to fetch')) {
      throw backendErr;
    }
  }

  // 2. Fallback to direct client-side provider
  if (!config || !config.apiKey) {
    throw new Error(
      'Python backend is offline and no browser API key is configured. Start the backend with "python run.py" in jarvis-backend or add an API key in settings.'
    );
  }

  const systemPrompt = buildSystemPrompt(labContext);
  let reply = '';
  switch (config.provider) {
    case 'gemini':
      reply = await callGemini(config, messages, systemPrompt);
      break;
    case 'openai':
      reply = await callOpenAI(config, messages, systemPrompt);
      break;
    case 'anthropic':
      reply = await callAnthropic(config, messages, systemPrompt);
      break;
    default:
      throw new Error(`Unknown AI provider: ${config.provider}`);
  }
  return { text: reply, source: 'browser' };
}

// ─── Suggested Prompts ─────────────────────────────────────────────────────────

export const SUGGESTED_PROMPTS = [
  "What should I focus on today based on my lab data?",
  "Which of my projects look stale or stuck?",
  "Find patterns across my recent captures",
  "Help me write a hypothesis for my latest experiment",
  "What's the biggest risk in my current pipeline?",
  "Summarize my innovation progress this quarter",
  "Which ideas from my captures could become projects?",
  "Am I making progress toward my mission?",
];
