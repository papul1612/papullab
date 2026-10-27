import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  X,
  Send,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Trash2,
  Copy,
  Check,
  Zap,
  Plus,
  MessageSquare,
  Cpu,
  Layers,
  Square,
  SlidersHorizontal,
  Flame,
  Shield,
  Atom,
} from 'lucide-react';
import { db } from '@/lib/db';
import {
  sendChatMessage,
  checkBackendHealth,
  SUGGESTED_PROMPTS,
  type ChatMessage,
  type BackendHealth,
} from '@/lib/ai';

// ─── Futuristic Cybernetic Brain / Neural Synapse Icon ───────────────────────────

function FuturisticBotIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={`${className} flex-shrink-0 drop-shadow-[0_0_8px_rgba(0,243,255,0.75)]`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Central High-Dimensional Neural Core Node */}
      <circle cx="12" cy="12" r="2.2" fill="#ffffff" stroke="#00f3ff" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="4.2" stroke="#00f3ff" strokeOpacity="0.4" strokeWidth="0.8" strokeDasharray="1.5 1.5" />

      {/* Primary Neural Synaptic Pathways (Dendrites & Axons) */}
      <path d="M12 9.8V4" stroke="#00f3ff" strokeWidth="1.5" />
      <path d="M12 14.2V20" stroke="#00f3ff" strokeWidth="1.5" />
      <path d="M9.8 12H4" stroke="#00f3ff" strokeWidth="1.5" />
      <path d="M14.2 12H20" stroke="#00f3ff" strokeWidth="1.5" />

      {/* Diagonal Synaptic Interlinks */}
      <path d="M10.4 10.4L6 6" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.8" />
      <path d="M13.6 10.4L18 6" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.8" />
      <path d="M10.4 13.6L6 18" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.8" />
      <path d="M13.6 13.6L18 18" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.8" />

      {/* Peripheral Brain Hemisphere Curvature Interlinks */}
      <path d="M6 6C8.5 3.5 15.5 3.5 18 6" stroke="#00f3ff" strokeWidth="1" strokeOpacity="0.6" />
      <path d="M6 18C8.5 20.5 15.5 20.5 18 18" stroke="#00f3ff" strokeWidth="1" strokeOpacity="0.6" />
      <path d="M4 12C3.8 8.5 4.8 6.5 6 6" stroke="#00f3ff" strokeWidth="1" strokeOpacity="0.6" />
      <path d="M20 12C20.2 8.5 19.2 6.5 18 6" stroke="#00f3ff" strokeWidth="1" strokeOpacity="0.6" />

      {/* Synaptic Junction Nodes */}
      <circle cx="12" cy="4" r="1.3" fill="#00f3ff" />
      <circle cx="12" cy="20" r="1.3" fill="#00f3ff" />
      <circle cx="4" cy="12" r="1.3" fill="#00f3ff" />
      <circle cx="20" cy="12" r="1.3" fill="#00f3ff" />
      <circle cx="6" cy="6" r="1.2" fill="#38bdf8" />
      <circle cx="18" cy="6" r="1.2" fill="#38bdf8" />
      <circle cx="6" cy="18" r="1.2" fill="#38bdf8" />
      <circle cx="18" cy="18" r="1.2" fill="#38bdf8" />
    </svg>
  );
}

// ─── Simple Markdown Renderer ──────────────────────────────────────────────────

function renderMarkdown(text: string): string {
  if (!text) return '';

  // 1. Normalize line endings
  let raw = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // 2. Extract closed code blocks first to protect them from downstream regexes
  const codeBlocks: string[] = [];
  raw = raw.replace(/```([\w]*)\n?([\s\S]*?)```/g, (_, _lang, code) => {
    const idx = codeBlocks.length;
    const escaped = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    codeBlocks.push(`<pre class="jarvis-code-block"><code>${escaped}</code></pre>`);
    return `@@CODE_BLOCK_${idx}@@`;
  });

  // Handle unclosed code block during active token streaming
  raw = raw.replace(/```([\w]*)\n?([\s\S]+)$/, (_, _lang, code) => {
    const idx = codeBlocks.length;
    const escaped = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    codeBlocks.push(`<pre class="jarvis-code-block"><code>${escaped}</code></pre>`);
    return `@@CODE_BLOCK_${idx}@@`;
  });

  // 3. Inline code
  raw = raw.replace(/`([^`]+)`/g, (_, code) => {
    const escaped = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<code class="jarvis-inline-code">${escaped}</code>`;
  });

  // 4. Horizontal rules
  raw = raw.replace(/^(?:[-*_━]){3,}$/gm, '<hr class="jarvis-hr" />');

  // 5. Standalone bold lines as headers (e.g. "**What moved forward**" or "**The deciding variable**")
  raw = raw.replace(/^\s*\*\*([^*\n]+)\*\*\s*$/gm, '<h3 class="jarvis-h3">$1</h3>');

  // 6. Markdown Headings
  raw = raw.replace(/^### (.*)$/gm, '<h3 class="jarvis-h3">$1</h3>');
  raw = raw.replace(/^## (.*)$/gm, '<h2 class="jarvis-h2">$1</h2>');
  raw = raw.replace(/^# (.*)$/gm, '<h1 class="jarvis-h1">$1</h1>');

  // 7. Bold & Italic (inline)
  raw = raw.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  raw = raw.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // 8. Process lines into structured blocks (Paragraphs, Headings, Lists, Pre, HR)
  const lines = raw.split('\n');
  const blocks: string[] = [];
  let currentList: { type: 'ul' | 'ol'; items: string[] } | null = null;
  let currentParagraph: string[] = [];

  function flushParagraph() {
    if (currentParagraph.length > 0) {
      const pText = currentParagraph.join('<br />').trim();
      if (pText) {
        blocks.push(`<p class="jarvis-p">${pText}</p>`);
      }
      currentParagraph = [];
    }
  }

  function flushList() {
    if (currentList) {
      const tag = currentList.type;
      const cls = tag === 'ul' ? 'jarvis-ul' : 'jarvis-ol';
      const itemsHtml = currentList.items
        .map(it => `<li class="jarvis-li">${it}</li>`)
        .join('');
      blocks.push(`<${tag} class="${cls}">${itemsHtml}</${tag}>`);
      currentList = null;
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Empty line: boundary between blocks
    if (!trimmed) {
      flushParagraph();
      // Lookahead: if the next non-empty line is another list item of the same type, keep the list open
      let nextIsSameList = false;
      for (let j = i + 1; j < lines.length; j++) {
        const nextTrimmed = lines[j].trim();
        if (!nextTrimmed) continue;
        if (currentList?.type === 'ul' && /^[-•*]\s+/.test(nextTrimmed)) {
          nextIsSameList = true;
        } else if (currentList?.type === 'ol' && /^\d+\.\s+/.test(nextTrimmed)) {
          nextIsSameList = true;
        }
        break;
      }
      if (!nextIsSameList) {
        flushList();
      }
      continue;
    }

    // Code block placeholder
    if (/^@@CODE_BLOCK_\d+@@$/.test(trimmed)) {
      flushParagraph();
      flushList();
      blocks.push(trimmed);
      continue;
    }

    // Heading or HR tags already converted
    if (/^<(h[1-6]|hr)/i.test(trimmed)) {
      flushParagraph();
      flushList();
      blocks.push(trimmed);
      continue;
    }

    // Unordered list item: starts with - , * , • 
    const ulMatch = line.match(/^(\s*)[-•*]\s+(.*)$/);
    if (ulMatch) {
      flushParagraph();
      if (!currentList || currentList.type !== 'ul') {
        flushList();
        currentList = { type: 'ul', items: [] };
      }
      currentList.items.push(ulMatch[2].trim());
      continue;
    }

    // Ordered list item: starts with 1. 2. etc
    const olMatch = line.match(/^(\s*)\d+\.\s+(.*)$/);
    if (olMatch) {
      flushParagraph();
      if (!currentList || currentList.type !== 'ol') {
        flushList();
        currentList = { type: 'ol', items: [] };
      }
      currentList.items.push(olMatch[2].trim());
      continue;
    }

    // If we're inside a list and this line is a continuation of the previous list item
    if (currentList && currentList.items.length > 0) {
      const lastIdx = currentList.items.length - 1;
      currentList.items[lastIdx] += ' ' + trimmed;
      continue;
    }

    // Regular paragraph line
    flushList();
    currentParagraph.push(trimmed);
  }

  flushParagraph();
  flushList();

  // 9. Re-insert code blocks
  let finalHtml = blocks.join('');
  codeBlocks.forEach((codeHtml, idx) => {
    finalHtml = finalHtml.replace(`@@CODE_BLOCK_${idx}@@`, codeHtml);
  });

  return finalHtml;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type RoutingMode =
  | 'auto'
  | 'fde_advisor'
  | 'engineering'
  | 'debugging'
  | 'architecture'
  | 'agent_design'
  | 'product_strategy'
  | 'research'
  | 'explicit_templates';

export interface CanonicalTemplateOption {
  id: string;
  name: string;
  desc: string;
  required?: boolean;
}

export const CANONICAL_TEMPLATES: CanonicalTemplateOption[] = [
  { id: 'core', name: 'CORE IDENTITY', desc: 'Foundational persona & epistemic rigor', required: true },
  { id: 'engineering', name: 'ENGINEERING', desc: 'Code generation & maintainability' },
  { id: 'debugging', name: 'DEBUGGING', desc: 'Defect tracing & verified root cause' },
  { id: 'architecture', name: 'ARCHITECTURE', desc: 'System boundaries, data flow & scale' },
  { id: 'agent_design', name: 'AGENT DESIGN', desc: 'AI agent topologies, tools & RAG workflows' },
  { id: 'fde_advisor', name: 'FDE ADVISOR', desc: 'Operational problem-solving & field delivery' },
  { id: 'product_strategy', name: 'PRODUCT STRATEGY', desc: 'Problem definition & hypothesis validation' },
  { id: 'research', name: 'RESEARCH', desc: 'Evidence synthesis & zero-fabrication inquiry' },
];

export const ROUTING_MODES: { id: RoutingMode; label: string; icon: string; desc: string }[] = [
  { id: 'auto', label: 'Auto (JEV Routing)', icon: '⚡', desc: 'TypeSafe JEV analyzes prompt & selects domain' },
  { id: 'fde_advisor', label: 'FDE Advisor', icon: '🎯', desc: 'Operational problem-solving & field delivery' },
  { id: 'engineering', label: 'Engineering', icon: '💻', desc: 'Implementation, refactoring & conventions' },
  { id: 'debugging', label: 'Debugging', icon: '🐛', desc: 'Defect investigation & minimal verified fixes' },
  { id: 'architecture', label: 'Architecture', icon: '🏛️', desc: 'System boundaries, data flow & scale' },
  { id: 'agent_design', label: 'Agent Design', icon: '🤖', desc: 'AI agent topologies, tools & RAG workflows' },
  { id: 'product_strategy', label: 'Product Strategy', icon: '📈', desc: 'Problem definition & hypothesis validation' },
  { id: 'research', label: 'Research', icon: '🔬', desc: 'Evidence synthesis & zero-fabrication inquiry' },
];

interface UIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isStreaming?: boolean;
  isError?: boolean;
  routing?: {
    source?: string;
    templates?: string[];
    jev_invoked?: boolean;
  };
}

interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: UIMessage[];
  model?: string;
}

// ─── Main Component ───────────────────────────────────────────────────────────

const JarvisAI = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showSessionsDrawer, setShowSessionsDrawer] = useState(false);
  const [showStackDrawer, setShowStackDrawer] = useState(false);

  // Routing Mode & Explicit Template Stack State
  const [routingMode, setRoutingMode] = useState<RoutingMode>(() => {
    return (localStorage.getItem('jarvis-routing-mode') as RoutingMode) || 'auto';
  });
  const [showRoutingMenu, setShowRoutingMenu] = useState(false);
  const [explicitTemplates, setExplicitTemplates] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('jarvis-explicit-templates');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { }
    return ['core', 'engineering'];
  });

  const toggleStackDrawer = useCallback(() => {
    setShowStackDrawer(prev => !prev);
    setShowSessionsDrawer(false);
    setShowRoutingMenu(false);
  }, []);

  const toggleSessionsDrawer = useCallback(() => {
    setShowSessionsDrawer(prev => !prev);
    setShowStackDrawer(false);
    setShowRoutingMenu(false);
  }, []);

  const getThemeBorderClass = useCallback(() => {
    return 'border-neon-cyan/40 shadow-[0_0_10px_rgba(0,243,255,0.15)]';
  }, []);

  useEffect(() => {
    localStorage.setItem('jarvis-routing-mode', routingMode);
  }, [routingMode]);

  useEffect(() => {
    localStorage.setItem('jarvis-explicit-templates', JSON.stringify(explicitTemplates));
  }, [explicitTemplates]);

  // Chat Sessions state
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      const raw = localStorage.getItem('jarvis-chat-sessions-v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { }
    return [
      {
        id: 'session-default',
        title: 'Current Mission',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [],
      },
    ];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    try {
      const lastActive = localStorage.getItem('jarvis-active-session-id');
      if (lastActive) return lastActive;
    } catch { }
    return 'session-default';
  });

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [labContextLoaded, setLabContextLoaded] = useState(false);
  const [backendStatus, setBackendStatus] = useState<BackendHealth | null>(null);

  const labContextRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Active session and its messages
  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];
  const messages = activeSession?.messages || [];

  // Sync sessions & active id to localStorage
  useEffect(() => {
    localStorage.setItem('jarvis-chat-sessions-v1', JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem('jarvis-active-session-id', activeSessionId);
  }, [activeSessionId]);

  const updateActiveMessages = useCallback((updater: (prev: UIMessage[]) => UIMessage[]) => {
    setSessions(prev =>
      prev.map(s => {
        if (s.id === (activeSession?.id || 'session-default')) {
          const nextMsgs = updater(s.messages);
          const firstUserMsg = nextMsgs.find(m => m.role === 'user')?.content;
          const autoTitle =
            s.title === 'New Chat' || s.title === 'Current Mission'
              ? firstUserMsg
                ? firstUserMsg.slice(0, 24) + (firstUserMsg.length > 24 ? '...' : '')
                : s.title
              : s.title;

          return {
            ...s,
            messages: nextMsgs,
            updatedAt: Date.now(),
            title: autoTitle,
          };
        }
        return s;
      })
    );
  }, [activeSession?.id]);

  const pollBackend = useCallback(async () => {
    try {
      const health = await checkBackendHealth();
      setBackendStatus(health);
      return health;
    } catch {
      setBackendStatus({ online: false });
      return { online: false };
    }
  }, []);

  // Probe backend on mount
  useEffect(() => {
    pollBackend();
  }, [pollBackend]);

  // Auto-scroll ONLY when a new user prompt is submitted, letting the user freely scroll while AI responds
  const prevMsgCountRef = useRef(messages.length);
  useEffect(() => {
    const isNewMessage = messages.length > prevMsgCountRef.current;
    const lastMsg = messages[messages.length - 1];
    if (isNewMessage && lastMsg?.role === 'user') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevMsgCountRef.current = messages.length;
  }, [messages]);

  // Load lab context and refresh backend health when panel opens
  useEffect(() => {
    if (isOpen) {
      pollBackend();
      if (!labContextLoaded) {
        loadLabContext();
      }
    }
  }, [isOpen, pollBackend, labContextLoaded]);

  const loadLabContext = async () => {
    try {
      const [projects, captures, experiments, objectives, keyResults] = await Promise.all([
        db.getAll('projects'),
        db.getAll('captures'),
        db.getAll('experiments'),
        db.getAll('objectives'),
        db.getAll('keyResults'),
      ]);
      labContextRef.current = { projects, captures, experiments, objectives, keyResults };
      setLabContextLoaded(true);
    } catch {
      // Fallback: empty context
      labContextRef.current = { projects: [], captures: [], experiments: [], objectives: [], keyResults: [] };
      setLabContextLoaded(true);
    }
  };

  const handleNewChat = () => {
    const newId = `session-${Date.now()}`;
    const newSession: ChatSession = {
      id: newId,
      title: 'New Chat',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newId);
    setShowSessionsDrawer(false);
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessions(prev => {
      const filtered = prev.filter(s => s.id !== id);
      if (filtered.length === 0) {
        const fresh: ChatSession = {
          id: `session-${Date.now()}`,
          title: 'New Chat',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: [],
        };
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (activeSessionId === id) {
        setActiveSessionId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleSend = async (text?: string) => {
    const messageText = (text || input).trim();
    if (!messageText || isLoading) return;

    if (!backendStatus?.online) {
      // Re-check backend before giving up
      const freshHealth = await pollBackend();
      if (!freshHealth.online) return;
    }

    if (!labContextRef.current) {
      await loadLabContext();
    }

    const userMessage: UIMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: messageText,
      timestamp: Date.now(),
    };

    const assistantId = `assistant-${Date.now()}`;
    const thinkingMessage: UIMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      isStreaming: true,
    };

    updateActiveMessages(prev => [...prev, userMessage, thinkingMessage]);
    setInput('');
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let streamAccumulated = '';

    try {
      const chatHistory: ChatMessage[] = messages
        .filter(m => !m.isError && !m.isStreaming)
        .map(m => ({ role: m.role, content: m.content }));
      chatHistory.push({ role: 'user', content: messageText });

      let capturedRouting: any = null;

      const sendOptions: any = {
        model: backendStatus?.model,
        provider: backendStatus?.provider,
        signal: controller.signal,
        onRouting: (routingInfo: any) => {
          capturedRouting = routingInfo;
          updateActiveMessages(prev =>
            prev.map(m =>
              m.id === assistantId
                ? { ...m, routing: routingInfo }
                : m
            )
          );
        },
        onToken: (token: string) => {
          streamAccumulated += token;
          updateActiveMessages(prev =>
            prev.map(m =>
              m.id === assistantId
                ? { ...m, content: streamAccumulated, isStreaming: false, routing: capturedRouting || m.routing }
                : m
            )
          );
        },
      };

      if (routingMode === 'explicit_templates') {
        sendOptions.templates = explicitTemplates;
      } else if (routingMode === 'auto') {
        sendOptions.mode = 'auto'; // Priority 3: Automatic JEV routing
      } else {
        sendOptions.mode = routingMode; // Priority 2: Explicit mode
      }

      const response = await sendChatMessage(chatHistory, labContextRef.current, sendOptions);

      // Ensure final content matches what came back
      updateActiveMessages(prev =>
        prev.map(m =>
          m.id === assistantId
            ? { ...m, content: response.text || streamAccumulated, isStreaming: false, routing: capturedRouting || response.routing || m.routing }
            : m
        )
      );
    } catch (err: any) {
      if (err.name === 'AbortError' || controller.signal.aborted) {
        updateActiveMessages(prev =>
          prev.map(m =>
            m.id === assistantId
              ? { ...m, content: streamAccumulated ? `${streamAccumulated}\n\n*[Response cancelled]*` : '*[Request cancelled]*', isStreaming: false }
              : m
          )
        );
      } else {
        updateActiveMessages(prev =>
          prev.map(m =>
            m.id === assistantId
              ? { ...m, content: `**Error:** ${err.message}`, isStreaming: false, isError: true }
              : m
          )
        );
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Shift + Enter sends the message; normal Enter creates a newline
    if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopy = (id: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearChat = () => {
    updateActiveMessages(() => []);
  };

  const handleOpen = () => {
    setIsOpen(true);
    if (!labContextLoaded) loadLabContext();
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <motion.button
        id="jarvis-ai-trigger"
        onClick={handleOpen}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-2xl bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/40 flex items-center justify-center shadow-[0_0_30px_hsl(185,100%,50%,0.2)] hover:shadow-[0_0_40px_hsl(185,100%,50%,0.35)] transition-all duration-300 group backdrop-blur-xl"
        title="Open Jarvis AI"
      >
        <div className="absolute inset-0 rounded-2xl border border-neon-cyan/20 animate-ping opacity-40" style={{ animationDuration: '2.5s' }} />
        <Sparkles className="w-6 h-6 text-neon-cyan drop-shadow-[0_0_8px_hsl(185,100%,50%)] group-hover:scale-110 transition-transform" />
        <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-neon-purple border border-background flex items-center justify-center">
          <Zap className="w-2.5 h-2.5 text-white" />
        </span>
      </motion.button>

      {/* Main Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] bg-black/20 backdrop-blur-[2px]"
              onClick={() => setIsOpen(false)}
            />

            {/* Panel */}
            <motion.div
              id="jarvis-ai-panel"
              initial={{ opacity: 0, x: 40, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed right-6 bottom-24 z-[70] w-[460px] max-h-[82vh] flex flex-col rounded-2xl overflow-hidden"
              style={{
                background: 'hsl(var(--background) / 0.95)',
                backdropFilter: 'blur(24px)',
                border: '1px solid hsl(185, 100%, 50%, 0.25)',
                boxShadow: '0 0 60px hsl(185, 100%, 50%, 0.1), 0 25px 50px -12px rgba(0,0,0,0.5)',
              }}
            >
              {/* Header */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-neon-cyan/15 flex-shrink-0">
                <div className="relative">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-cyan/25 to-neon-purple/20 border border-neon-cyan/40 flex items-center justify-center shadow-[0_0_12px_rgba(0,243,255,0.25)]">
                    <FuturisticBotIcon className="w-4 h-4 text-neon-cyan" />
                  </div>
                  <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-background ${backendStatus?.online ? 'bg-neon-green shadow-[0_0_6px_rgba(34,197,94,0.6)]' : 'bg-red-500'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-sm font-bold text-foreground font-display tracking-wider">JARVIS</span>
                    {backendStatus?.online ? (
                      <span
                        className="text-[9px] tech-readout text-neon-green bg-neon-green/10 border border-neon-green/30 px-1.5 py-0.5 rounded flex items-center gap-1 flex-shrink-0"
                        title={`Python LangGraph Core Connected (${backendStatus.provider?.toUpperCase()} - ${backendStatus.model})`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse" />
                        LANGGRAPH CORE
                      </span>
                    ) : (
                      <span className="text-[9px] tech-readout text-muted-foreground/60 bg-muted/20 px-1.5 py-0.5 rounded flex-shrink-0">
                        OFFLINE
                      </span>
                    )}
                  </div>

                  {/* Badges in horizontal line: Model Badge + Routing Mode Selector */}
                  <div className="flex items-center gap-1.5 flex-nowrap">
                    {/* Active Model Badge (Iron Man Hot-Rod Red & Gold Armor Spec) */}
                    {backendStatus?.online && backendStatus.model && (
                      <span
                        className="text-[9px] tech-readout text-red-400 bg-red-950/40 border border-red-500/50 shadow-[0_0_8px_rgba(239,68,68,0.25)] px-1.5 py-0.5 rounded flex items-center gap-1 font-mono tracking-wider flex-shrink-0"
                        title="Model configured in backend .env (Iron Man Armor Spec)"
                      >
                        {/* Authentic Iron Man Arc Reactor Heart Icon from Reference */}
                        <svg className="w-2.5 h-2.5 flex-shrink-0 animate-pulse drop-shadow-[0_0_6px_rgba(0,243,255,0.8)]" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          {/* Outer reactor rim / coil ring in cyan */}
                          <circle cx="12" cy="12" r="10" stroke="#00f3ff" strokeOpacity="0.9" />
                          <circle cx="12" cy="12" r="7.5" stroke="#38bdf8" strokeOpacity="0.6" strokeWidth="1" />
                          {/* Radial power channels in deep arc blue */}
                          <path d="M12 2v2.5" stroke="#00f3ff" />
                          <path d="M12 19.5v2.5" stroke="#00f3ff" />
                          <path d="M2 12h2.5" stroke="#00f3ff" />
                          <path d="M19.5 12h2.5" stroke="#00f3ff" />
                          <path d="m4.93 4.93 1.8 1.8" stroke="#00f3ff" />
                          <path d="m17.27 17.27 1.8 1.8" stroke="#00f3ff" />
                          <path d="m4.93 19.07 1.8-1.8" stroke="#00f3ff" />
                          <path d="m17.27 6.73 1.8-1.8" stroke="#00f3ff" />
                          {/* Outer core triangle in glowing electric cyan */}
                          <polygon
                            points="12,18 6.8,8.2 17.2,8.2"
                            stroke="#00f3ff"
                            strokeWidth="1.6"
                            fill="#0891b2"
                            fillOpacity="0.4"
                          />
                          {/* High-intensity pure white energy core */}
                          <polygon
                            points="12,15.5 8.2,8.8 15.8,8.8"
                            stroke="#ffffff"
                            strokeWidth="1.2"
                            fill="#ffffff"
                            fillOpacity="0.95"
                          />
                        </svg>
                        <span className="font-semibold text-red-400">{backendStatus.model.toUpperCase()}</span>
                      </span>
                    )}

                    {/* Routing Mode Selector */}
                    <div className="relative flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setShowRoutingMenu(prev => !prev);
                          setShowStackDrawer(false);
                          setShowSessionsDrawer(false);
                        }}
                        className="text-[9px] tech-readout px-2 py-0.5 rounded flex items-center gap-1 border transition-all cursor-pointer text-neon-cyan bg-neon-cyan/10 border-neon-cyan/30 hover:bg-neon-cyan/20 hover:border-neon-cyan/50 shadow-[0_0_8px_rgba(0,243,255,0.12)] flex-shrink-0"
                        title="Routing Mode: Click to switch between Auto (JEV), Specialized Modes, or Custom Stack"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-pulse" />
                        <span className="font-medium whitespace-nowrap">
                          {routingMode === 'auto'
                            ? '⚡ JEV AUTO'
                            : routingMode === 'explicit_templates'
                              ? `◈ PROTOCOLS (${explicitTemplates.length})`
                              : routingMode.toUpperCase().replace('_', ' ')}
                        </span>
                        <ChevronDown className="w-2.5 h-2.5 opacity-70 text-neon-cyan" />
                      </button>

                      {/* Stark Directives Hologram Menu (Anchored to right of button to avoid clipping) */}
                      <AnimatePresence>
                        {showRoutingMenu && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setShowRoutingMenu(false)}
                            />
                            <motion.div
                              initial={{ opacity: 0, scale: 0.94, y: -6 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.94, y: -6 }}
                              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                              className="absolute left-0 sm:left-auto sm:right-[-80px] top-full mt-1.5 w-[330px] rounded-xl bg-black/95 backdrop-blur-2xl border border-neon-cyan/40 shadow-[0_0_30px_rgba(0,243,255,0.22),0_20px_40px_rgba(0,0,0,0.85)] overflow-hidden text-xs z-50"
                            >
                              {/* Holographic HUD Top Glow */}
                              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-neon-cyan to-transparent opacity-80" />

                              {/* Hologram Header */}
                              <div className="px-3.5 pt-2.5 pb-2 flex items-center justify-between border-b border-neon-cyan/20 bg-neon-cyan/[0.04]">
                                <div className="flex items-center gap-2">
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neon-cyan opacity-75" />
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-neon-cyan" />
                                  </span>
                                  <span className="text-[11px] font-bold tracking-widest text-neon-cyan font-mono flex items-center gap-1.5">
                                    <span>◈ JARVIS DIRECTIVES</span>
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="text-[8.5px] font-mono text-neon-cyan/80 bg-neon-cyan/10 border border-neon-cyan/30 px-1.5 py-0.5 rounded tracking-wider">
                                    {routingMode === 'explicit_templates' ? 'CUSTOM' : routingMode.toUpperCase().replace('_', ' ')}
                                  </span>
                                  <button
                                    onClick={() => setShowRoutingMenu(false)}
                                    className="text-muted-foreground hover:text-neon-cyan p-0.5 transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* 2-Column Hologram Directives Grid */}
                              <div className="p-3 space-y-2">
                                <div className="grid grid-cols-2 gap-1.5">
                                  {ROUTING_MODES.map(m => {
                                    const isSelected = routingMode === m.id;
                                    return (
                                      <button
                                        key={m.id}
                                        type="button"
                                        title={m.desc}
                                        onClick={() => {
                                          setRoutingMode(m.id);
                                          setShowRoutingMenu(false);
                                        }}
                                        className={`px-2.5 py-1.5 rounded-lg text-left transition-all border flex items-center justify-between group cursor-pointer ${isSelected
                                          ? 'bg-neon-cyan/15 border-neon-cyan/60 text-foreground shadow-[0_0_12px_rgba(0,243,255,0.2)] font-semibold'
                                          : 'bg-muted/10 border-glass-border/40 hover:border-neon-cyan/30 text-muted-foreground hover:text-foreground'
                                          }`}
                                      >
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          <span className="text-xs flex-shrink-0">{m.icon}</span>
                                          <span className="font-mono text-[9px] font-semibold tracking-wide truncate">
                                            {m.label.toUpperCase()}
                                          </span>
                                        </div>
                                        <span className={`text-[9px] ${isSelected ? 'text-neon-cyan' : 'text-muted-foreground/30 group-hover:text-muted-foreground'}`}>
                                          {isSelected ? '◈' : '◇'}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Neural Protocol Matrix Link Footer */}
                                <div className="pt-1.5 border-t border-neon-cyan/20">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowRoutingMenu(false);
                                      setShowStackDrawer(true);
                                      setShowSessionsDrawer(false);
                                      setRoutingMode('explicit_templates');
                                    }}
                                    className={`w-full px-2.5 py-1.5 rounded-lg text-left transition-all border flex items-center justify-between cursor-pointer ${routingMode === 'explicit_templates'
                                      ? 'bg-neon-cyan/20 border-neon-cyan/50 text-foreground shadow-[0_0_10px_rgba(0,243,255,0.25)]'
                                      : 'bg-neon-cyan/[0.04] border-neon-cyan/20 hover:border-neon-cyan/40 text-muted-foreground hover:text-foreground'
                                      }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="text-neon-cyan text-xs">◈</span>
                                      <span className="font-mono text-[9.5px] font-semibold tracking-wider text-neon-cyan truncate">
                                        CUSTOM PROTOCOL MATRIX...
                                      </span>
                                    </div>
                                    <ChevronRight className="w-3.5 h-3.5 text-neon-cyan/80 flex-shrink-0" />
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground tech-readout truncate mt-0.5">
                    {labContextLoaded
                      ? `${labContextRef.current?.projects?.length ?? 0} proj • ${labContextRef.current?.captures?.length ?? 0} cap • ${labContextRef.current?.experiments?.length ?? 0} exp loaded`
                      : 'Loading lab context...'}
                  </p>
                </div>

                {/* Header Action Buttons */}
                <div className="flex items-center gap-1">
                  {/* Custom Prompt Stack (Full Control - Priority 1) - Hidden to prevent overlap */}
                  <button
                    onClick={toggleStackDrawer}
                    className={`hidden w-7 h-7 rounded-lg items-center justify-center transition-all cursor-pointer ${routingMode === 'explicit_templates'
                      ? 'text-neon-cyan bg-neon-cyan/20 border border-neon-cyan/40 shadow-[0_0_10px_rgba(0,243,255,0.3)]'
                      : showStackDrawer
                        ? 'text-neon-cyan bg-neon-cyan/15 border border-neon-cyan/30'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
                      }`}
                    title={
                      routingMode === 'explicit_templates'
                        ? `Neural Protocols Active (${explicitTemplates.length}) - Click to configure`
                        : 'JARVIS Neural Protocols'
                    }
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </button>

                  {/* Sessions switcher toggle */}
                  <button
                    onClick={toggleSessionsDrawer}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors cursor-pointer ${showSessionsDrawer ? 'text-neon-cyan bg-neon-cyan/10' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    title="Chat Sessions"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </button>

                  {/* New chat */}
                  <button
                    onClick={handleNewChat}
                    className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Start New Chat Session"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>

                  {messages.length > 0 && (
                    <button
                      onClick={handleClearChat}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors text-muted-foreground hover:text-foreground cursor-pointer"
                      title="Clear current chat"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setIsOpen(false);
                      setShowStackDrawer(false);
                      setShowSessionsDrawer(false);
                      setShowRoutingMenu(false);
                    }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Stark Arc-Reactor Neural Protocols Hologram (Floating Popover) */}
              <AnimatePresence>
                {showStackDrawer && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowStackDrawer(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, scale: 0.94, y: -6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.94, y: -6 }}
                      transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                      className="absolute right-3 top-14 z-50 w-[330px] rounded-xl bg-black/92 backdrop-blur-2xl border border-neon-cyan/40 shadow-[0_0_30px_rgba(0,243,255,0.22),0_20px_40px_rgba(0,0,0,0.85)] overflow-hidden text-xs"
                    >
                      {/* Holographic HUD Top Glow */}
                      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-neon-cyan to-transparent opacity-80" />

                      {/* Hologram Header */}
                      <div className="px-3.5 pt-2.5 pb-2 flex items-center justify-between border-b border-neon-cyan/20 bg-neon-cyan/[0.04]">
                        <div className="flex items-center gap-2">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neon-cyan opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-neon-cyan" />
                          </span>
                          <span className="text-[11px] font-bold tracking-widest text-neon-cyan font-mono flex items-center gap-1.5">
                            <span>◈ NEURAL PROTOCOLS</span>
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {routingMode === 'explicit_templates' ? (
                            <span className="text-[8.5px] font-mono text-neon-cyan bg-neon-cyan/15 border border-neon-cyan/40 px-1.5 py-0.5 rounded tracking-wider shadow-[0_0_8px_rgba(0,243,255,0.3)]">
                              ENGAGED
                            </span>
                          ) : (
                            <span className="text-[8.5px] font-mono text-muted-foreground/60 px-1.5 py-0.5 rounded border border-glass-border">
                              STANDBY
                            </span>
                          )}
                          <button
                            onClick={() => setShowStackDrawer(false)}
                            className="text-muted-foreground hover:text-neon-cyan p-0.5 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Hologram Protocol Tiles */}
                      <div className="p-3 space-y-2.5">
                        <div className="grid grid-cols-2 gap-1.5">
                          {CANONICAL_TEMPLATES.map(tmpl => {
                            const isChecked = explicitTemplates.includes(tmpl.id);
                            const isCore = tmpl.id === 'core';
                            return (
                              <button
                                key={tmpl.id}
                                type="button"
                                disabled={isCore}
                                onClick={() => {
                                  if (isCore) return;
                                  setExplicitTemplates(prev =>
                                    prev.includes(tmpl.id)
                                      ? prev.filter(id => id !== tmpl.id)
                                      : [...prev, tmpl.id]
                                  );
                                }}
                                className={`px-2.5 py-1.5 rounded-lg text-left transition-all border flex items-center justify-between group ${isChecked
                                  ? 'bg-neon-cyan/15 border-neon-cyan/60 text-foreground shadow-[0_0_12px_rgba(0,243,255,0.2)]'
                                  : 'bg-muted/10 border-glass-border/40 hover:border-neon-cyan/30 text-muted-foreground hover:text-foreground'
                                  } ${isCore ? 'opacity-90 cursor-not-allowed' : 'cursor-pointer'}`}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className={`text-[10px] ${isChecked ? 'text-neon-cyan' : 'text-muted-foreground/40 group-hover:text-muted-foreground'}`}>
                                    {isChecked ? '◈' : '◇'}
                                  </span>
                                  <span className="font-mono text-[9px] font-semibold tracking-wide truncate">
                                    {tmpl.name}
                                  </span>
                                </div>
                                {isCore && (
                                  <span className="text-[7.5px] font-mono text-neon-cyan bg-neon-cyan/20 border border-neon-cyan/40 px-1 rounded flex-shrink-0">
                                    LOCK
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* Hologram Arc Sequence Line */}
                        <div className="flex items-center justify-between px-2 py-1 rounded bg-neon-cyan/[0.04] border border-neon-cyan/20 text-[9px] font-mono text-muted-foreground">
                          <span className="text-neon-cyan/80">ACTIVE: [{explicitTemplates.length}]</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setExplicitTemplates(CANONICAL_TEMPLATES.map(t => t.id))}
                              className="hover:text-neon-cyan underline cursor-pointer"
                            >
                              All
                            </button>
                            <span>/</span>
                            <button
                              type="button"
                              onClick={() => setExplicitTemplates(['core'])}
                              className="hover:text-neon-cyan underline cursor-pointer"
                            >
                              Reset
                            </button>
                          </div>
                        </div>

                        {/* Action Row */}
                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setRoutingMode('explicit_templates');
                              setShowStackDrawer(false);
                            }}
                            className="flex-1 py-1.5 rounded-lg bg-gradient-to-r from-neon-cyan via-cyan-400 to-neon-purple text-black font-bold text-[11px] hover:opacity-95 transition-all cursor-pointer shadow-[0_0_15px_rgba(0,243,255,0.4)] flex items-center justify-center gap-1.5 tracking-wider"
                          >
                            <Zap className="w-3 h-3 fill-black" /> ENGAGE PROTOCOLS
                          </button>
                          {routingMode === 'explicit_templates' && (
                            <button
                              type="button"
                              onClick={() => {
                                setRoutingMode('auto');
                                setShowStackDrawer(false);
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-glass-border hover:bg-muted/30 text-muted-foreground hover:text-foreground text-[10px] font-mono transition-colors cursor-pointer"
                              title="Switch back to Autonomous JEV Routing"
                            >
                              STANDBY
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>

              {/* Chat Sessions Drawer */}
              <AnimatePresence>
                {showSessionsDrawer && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-b border-neon-cyan/15 bg-background/80 overflow-hidden flex-shrink-0"
                  >
                    <div className="p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground tech-readout uppercase">
                          CHAT SESSIONS ({sessions.length})
                        </span>
                        <button
                          onClick={handleNewChat}
                          className="text-[10px] text-neon-cyan hover:underline flex items-center gap-1 font-medium"
                        >
                          <Plus className="w-3 h-3" /> New Chat
                        </button>
                      </div>

                      <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                        {sessions.map(s => (
                          <div
                            key={s.id}
                            onClick={() => {
                              setActiveSessionId(s.id);
                              setShowSessionsDrawer(false);
                            }}
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors group ${s.id === activeSessionId
                              ? 'bg-neon-cyan/15 border border-neon-cyan/30 text-neon-cyan font-medium'
                              : 'bg-muted/10 hover:bg-muted/20 text-muted-foreground hover:text-foreground border border-transparent'
                              }`}
                          >
                            <div className="flex items-center gap-2 truncate flex-1 min-w-0">
                              <MessageSquare className="w-3 h-3 flex-shrink-0 opacity-70" />
                              <span className="truncate">{s.title || 'Untitled Chat'}</span>
                              <span className="text-[9px] text-muted-foreground/50 opacity-60">
                                ({s.messages.length})
                              </span>
                            </div>
                            <button
                              onClick={e => handleDeleteSession(s.id, e)}
                              className="opacity-0 group-hover:opacity-100 hover:text-red-400 p-1 transition-opacity"
                              title="Delete Session"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
                {/* Backend offline state */}
                {!backendStatus?.online && (
                  <div className="flex flex-col items-center justify-center h-full gap-3 text-center py-8">
                    <div className="w-12 h-12 rounded-2xl bg-neon-cyan/10 border border-neon-cyan/20 flex items-center justify-center">
                      <Bot className="w-6 h-6 text-neon-cyan" />
                    </div>
                    <p className="text-sm text-muted-foreground">Start the Python backend to connect JARVIS</p>
                    <div className="glass-panel p-3 rounded-lg text-left space-y-1.5 max-w-xs">
                      <p className="text-[10px] text-neon-cyan tech-readout">SETUP INSTRUCTIONS</p>
                      <p className="text-[11px] text-muted-foreground font-mono">
                        1. Add your API key in <span className="text-neon-amber">jarvis-backend/.env</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground font-mono">
                        2. Run <span className="text-neon-green">python run.py</span> in jarvis-backend/
                      </p>
                    </div>
                    <button
                      onClick={() => pollBackend()}
                      className="text-xs text-neon-cyan hover:underline flex items-center gap-1 mt-1"
                    >
                      <Zap className="w-3 h-3" /> Retry Connection
                    </button>
                  </div>
                )}

                {/* Welcome / Suggested prompts */}
                {backendStatus?.online && messages.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    <div className="text-center space-y-1 pb-2">
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neon-cyan/10 border border-neon-cyan/20">
                        <Sparkles className="w-3 h-3 text-neon-cyan" />
                        <span className="text-xs text-neon-cyan font-medium">
                          JARVIS Core Online ({backendStatus.model || 'default'})
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Your lab data is loaded into the agent graph with live streaming enabled.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {SUGGESTED_PROMPTS.slice(0, 4).map((prompt, i) => (
                        <motion.button
                          key={i}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.05 }}
                          onClick={() => handleSend(prompt)}
                          className="text-left px-3 py-2.5 rounded-xl bg-muted/10 hover:bg-neon-cyan/8 border border-muted/20 hover:border-neon-cyan/25 text-xs text-muted-foreground hover:text-foreground transition-all duration-200 group"
                        >
                          <span className="text-neon-cyan/40 group-hover:text-neon-cyan mr-1.5">›</span>
                          {prompt}
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Chat Messages */}
                {messages.map(msg => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex gap-3 group ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-neon-cyan/25 to-neon-purple/20 border border-neon-cyan/40 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-[0_0_10px_rgba(0,243,255,0.2)]">
                        <FuturisticBotIcon className="w-3.5 h-3.5 text-neon-cyan" />
                      </div>
                    )}

                    <div className={`max-w-[85%] ${msg.role === 'user' ? 'order-first' : ''}`}>
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed ${msg.role === 'user'
                          ? `bg-muted/15 border ${getThemeBorderClass()} text-foreground rounded-br-sm`
                          : msg.isError
                            ? 'bg-red-500/10 border border-red-500/30 text-red-300 rounded-bl-sm'
                            : 'bg-muted/15 border border-muted/20 text-foreground/90 rounded-bl-sm'
                          }`}
                      >
                        {msg.isStreaming && !msg.content ? (
                          <div className="flex items-center gap-2 py-1">
                            <span className="w-2 h-2 rounded-full bg-neon-cyan animate-ping" />
                            <span className="text-xs text-muted-foreground tech-readout">STREAMING TOKENS...</span>
                          </div>
                        ) : (
                          <div
                            className="jarvis-markdown"
                            dangerouslySetInnerHTML={{
                              __html: renderMarkdown(msg.content),
                            }}
                          />
                        )}
                      </div>

                      {/* Footer: Minimalistic JEV Route badge & Copy button */}
                      {msg.role === 'assistant' && (
                        <div className="flex items-center gap-2 mt-1 ml-1">
                          {/* Minimalistic Route Indicator without prefix icons */}
                          {msg.routing?.templates && msg.routing.templates.length > 0 && (
                            <span
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[9px] font-mono tracking-wider bg-neon-cyan/8 border border-neon-cyan/25 text-neon-cyan/80 shadow-[0_0_8px_rgba(0,243,255,0.08)]"
                              title={`Routing Source: ${msg.routing.source || 'jev'} | Active Templates: ${msg.routing.templates.join(', ')}`}
                            >
                              <span className="opacity-70 text-[8px] font-sans">
                                {msg.routing.jev_invoked ? 'JEV ROUTE:' : 'PROTOCOL:'}
                              </span>
                              <span className="font-semibold text-foreground/90">
                                {msg.routing.templates.filter(t => t !== 'core').join(' + ').toUpperCase() || 'CORE'}
                              </span>
                            </span>
                          )}

                          {/* Copy button */}
                          {!msg.isStreaming && msg.content && (
                            <button
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground/50 hover:text-muted-foreground flex items-center gap-1 text-[10px] cursor-pointer"
                              title="Copy response"
                            >
                              {copiedId === msg.id ? <Check className="w-3 h-3 text-neon-green" /> : <Copy className="w-3 h-3" />}
                              {copiedId === msg.id ? 'Copied' : 'Copy'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}

                {/* More suggested prompts after first exchange */}
                {backendStatus?.online && messages.length > 0 && messages.length < 4 && !isLoading && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[10px] text-muted-foreground/50 tech-readout px-1">QUICK PROMPTS</p>
                    {SUGGESTED_PROMPTS.slice(4, 6).map((prompt, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(prompt)}
                        className="w-full text-left px-3 py-2 rounded-lg bg-muted/10 hover:bg-neon-cyan/8 border border-muted/20 hover:border-neon-cyan/20 text-xs text-muted-foreground hover:text-foreground transition-all duration-200"
                      >
                        <span className="text-neon-cyan/40 mr-1.5">›</span>
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              {backendStatus?.online && (
                <div className="border-t border-neon-cyan/10 p-3 flex-shrink-0">
                  <div className="flex gap-2 items-end">
                    <div className="flex-1 relative">
                      <textarea
                        ref={inputRef}
                        id="jarvis-ai-input"
                        value={input}
                        onChange={e => {
                          setInput(e.target.value);
                          e.target.style.height = 'auto';
                          e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder={
                          isLoading
                            ? 'JARVIS is thinking & streaming...'
                            : `Message JARVIS (${backendStatus.model || 'default'})...`
                        }
                        disabled={isLoading}
                        rows={1}
                        className="w-full bg-muted/10 border border-muted/25 focus:border-neon-cyan/50 focus:shadow-[0_0_10px_rgba(0,243,255,0.15)] rounded-xl px-3.5 py-2.5 text-[13.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none resize-none transition-all disabled:opacity-50"
                        style={{ minHeight: '40px', maxHeight: '120px' }}
                      />
                    </div>

                    {isLoading ? (
                      <button
                        onClick={handleCancel}
                        className="w-10 h-10 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 flex items-center justify-center transition-all flex-shrink-0 hover:shadow-[0_0_15px_hsl(0,80%,50%,0.2)] cursor-pointer"
                        title="Cancel generation"
                      >
                        <Square className="w-4 h-4 fill-current" />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleSend()}
                        disabled={!input.trim()}
                        className="w-10 h-10 rounded-xl bg-neon-cyan/15 hover:bg-neon-cyan/25 border-neon-cyan/30 text-neon-cyan hover:shadow-[0_0_15px_hsl(185,100%,50%,0.2)] border flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0 cursor-pointer"
                        title="Send Message (Shift+Enter)"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-1.5 px-1">
                    <span className="text-[9px] text-muted-foreground/40 tech-readout">
                      SHIFT+ENTER TO SEND • ENTER FOR NEW LINE
                    </span>
                    <button
                      onClick={() => setShowSessionsDrawer(s => !s)}
                      className="text-[9px] text-neon-cyan/60 hover:text-neon-cyan tech-readout flex items-center gap-1 transition-colors"
                    >
                      <MessageSquare className="w-2.5 h-2.5" />
                      {activeSession?.title || 'Current Mission'}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Global CSS for markdown inside Jarvis chat */}
      <style>{`
        .jarvis-markdown .jarvis-p { margin: 0 0 0.4em 0; line-height: 1.62; }
        .jarvis-markdown .jarvis-p:last-child { margin-bottom: 0; }
        .jarvis-markdown .jarvis-h1 { font-size: 1.1em; font-weight: 700; margin: 0.4em 0 0.12em; color: hsl(var(--foreground)); font-family: monospace; line-height: 1.35; }
        .jarvis-markdown .jarvis-h2 { font-size: 1.02em; font-weight: 700; margin: 0.35em 0 0.12em; color: hsl(185, 100%, 60%); font-family: monospace; line-height: 1.35; }
        .jarvis-markdown .jarvis-h3 { font-size: 0.96em; font-weight: 600; margin: 0.35em 0 0.12em; color: hsl(185, 90%, 70%); line-height: 1.35; }
        .jarvis-markdown .jarvis-ul, .jarvis-markdown .jarvis-ol { margin: 0.2em 0 0.4em 0; padding-left: 1.15em; }
        .jarvis-markdown .jarvis-ul:last-child, .jarvis-markdown .jarvis-ol:last-child { margin-bottom: 0; }
        .jarvis-markdown .jarvis-li { margin-bottom: 0.28em; line-height: 1.62; list-style-type: disc; }
        .jarvis-markdown .jarvis-li:last-child { margin-bottom: 0; }
        .jarvis-markdown .jarvis-ol > .jarvis-li { list-style-type: decimal; }
        .jarvis-markdown .jarvis-code-block { background: hsl(230,20%,8%); border: 1px solid hsl(215,20%,20%); border-radius: 6px; padding: 0.55em 0.8em; font-size: 0.88em; overflow-x: auto; margin: 0.38em 0; white-space: pre-wrap; line-height: 1.5; }
        .jarvis-markdown .jarvis-inline-code { background: hsl(230,20%,12%); border: 1px solid hsl(215,20%,20%); border-radius: 4px; padding: 0.08em 0.35em; font-size: 0.88em; font-family: monospace; }
        .jarvis-markdown .jarvis-hr { border: none; border-top: 1px solid hsl(215,20%,25%); margin: 0.38em 0; }
      `}</style>
    </>
  );
};

export default JarvisAI;
