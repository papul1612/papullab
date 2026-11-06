// AI Service Layer — Backend-Only Architecture
// All LLM calls go through the Python FastAPI / LangGraph backend.
// API keys are managed in jarvis-backend/.env — never in the browser.

export type AIProvider = 'gemini' | 'openai' | 'anthropic' | 'openrouter';
export type BackendProvider = AIProvider;

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  images?: string[];
}

export interface LabContext {
  projects: any[];
  captures: any[];
  experiments: any[];
  objectives: any[];
  keyResults: any[];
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
      signal: AbortSignal.timeout(4000),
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
  provider?: string,
  signal?: AbortSignal,
  templates?: string[],
  images?: string[]
): Promise<string> {
  const labContextSummary = formatLabContext(labContext);

  const res = await fetch(`${BACKEND_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      message,
      history: history.map(h => ({ role: h.role, content: h.content, images: h.images })),
      images: images && images.length > 0 ? images : undefined,
      user_name: 'Priyaranjan',
      lab_context: labContextSummary,
      mode: templates && templates.length > 0 ? undefined : mode,
      templates: templates && templates.length > 0 ? templates : undefined,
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
    templates?: string[];
    images?: string[];
    signal?: AbortSignal;
    onToken: (token: string) => void;
    onRouting?: (routing: any) => void;
    onTool?: (tool: ToolEventMetadata) => void;
  }
): Promise<string> {
  const labContextSummary = formatLabContext(labContext);

  const res = await fetch(`${BACKEND_URL}/api/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: options.signal,
    body: JSON.stringify({
      message,
      history: history.map(h => ({ role: h.role, content: h.content, images: h.images })),
      images: options.images && options.images.length > 0 ? options.images : undefined,
      user_name: 'Priyaranjan',
      lab_context: labContextSummary,
      mode: options.templates && options.templates.length > 0 ? undefined : (options.mode || 'fde-advisor'),
      templates: options.templates && options.templates.length > 0 ? options.templates : undefined,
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
        if (parsed.routing && options.onRouting) {
          options.onRouting(parsed.routing);
        }
        if (parsed.tool && options.onTool) {
          options.onTool(parsed.tool);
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

// ─── Main Chat Function (Backend-Only) ─────────────────────────────────────────

export interface ToolEventMetadata {
  name: string;
  status: 'searching' | 'completed';
  query?: string;
}

export interface RoutingMetadata {
  source?: string;
  templates?: string[];
  jev_invoked?: boolean;
}

export interface ChatSendOptions {
  model?: string;
  provider?: string;
  mode?: string;
  templates?: string[];
  signal?: AbortSignal;
  images?: string[];
  onToken?: (token: string) => void;
  onRouting?: (routing: RoutingMetadata) => void;
  onTool?: (tool: ToolEventMetadata) => void;
}

export async function sendChatMessage(
  messages: ChatMessage[],
  labContext: LabContext,
  options: ChatSendOptions = {}
): Promise<{ text: string; source: 'backend'; routing?: RoutingMetadata }> {
  const health = await checkBackendHealth();
  if (!health.online) {
    throw new Error(
      'Python backend is offline. Start the backend with "python run.py" in jarvis-backend/, then configure your API key in jarvis-backend/.env'
    );
  }

  const userMessage = messages[messages.length - 1]?.content || '';
  const history = messages.slice(0, -1);
  const images = options.images || messages[messages.length - 1]?.images;

  let capturedRouting: RoutingMetadata | undefined;

  if (options.onToken) {
    const streamed = await sendChatMessageStreamToBackend(userMessage, history, labContext, {
      model: options.model,
      provider: options.provider,
      mode: options.mode,
      templates: options.templates,
      images,
      signal: options.signal,
      onToken: options.onToken,
      onRouting: (r) => {
        capturedRouting = r;
        if (options.onRouting) options.onRouting(r);
      },
      onTool: options.onTool,
    });
    return { text: streamed, source: 'backend', routing: capturedRouting };
  }

  const res = await sendChatMessageToBackend(
    userMessage,
    history,
    labContext,
    options.mode || 'fde-advisor',
    options.model,
    options.provider,
    options.signal,
    options.templates,
    images
  );
  return { text: res, source: 'backend' };
}

// ─── Suggested Prompts ─────────────────────────────────────────────────────────

export const SUGGESTED_PROMPTS = [
  // Strategy & Personal Intelligence
  "Analyze my lab activity and recommend my highest-impact priorities today.",
  "Evaluate my progress toward my long-term mission and identify what needs to change.",

  // Innovation & Discovery
  "Discover hidden patterns and connections across my recent captures.",
  "Identify promising ideas in my knowledge base that could become real products.",
  "Identify emerging technologies and unexplored opportunities worth investigating.",

  // Experiments & Research
  "Help me formulate a testable hypothesis for my latest experiment.",
  "Evaluate my experiment results and recommend the next steps.",

  // Engineering & Execution
  "Review my architecture and identify technical weaknesses or improvement opportunities.",
  "Identify projects that are stalled, neglected, or at risk.",
  "Convert my highest-priority idea into an actionable execution roadmap.",

  // Business & Venture Intelligence
  "Evaluate my business ideas for market potential, scalability and profitability.",
  "Conduct a competitive analysis of my target market.",
  "Identify potential revenue models for my current product ideas.",
  "Build a go-to-market strategy for my latest product.",
  "Estimate the TAM, SAM and SOM for my product.",
  "Think like a venture capitalist. Would you invest in this startup? Why or why not?",

  // Risk & Performance
  "Analyze my current pipeline and identify the biggest risks and bottlenecks.",
  "Summarize my innovation and business progress this quarter.",
];
