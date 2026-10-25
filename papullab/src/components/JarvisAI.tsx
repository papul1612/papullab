import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  X,
  Send,
  Sparkles,
  Settings2,
  ChevronDown,
  Trash2,
  Copy,
  Check,
  KeyRound,
  Eye,
  EyeOff,
  RotateCcw,
  Zap,
  Plus,
  MessageSquare,
  Cpu,
  Layers,
} from 'lucide-react';
import { db } from '@/lib/db';
import {
  sendChatMessage,
  loadAIConfig,
  saveAIConfig,
  clearAIConfig,
  checkBackendHealth,
  SUGGESTED_PROMPTS,
  POPULAR_MODELS,
  PROVIDER_DEFAULTS,
  type AIConfig,
  type ChatMessage,
  type AIProvider,
  type BackendHealth,
} from '@/lib/ai';

// ─── Simple Markdown Renderer ──────────────────────────────────────────────────

function renderMarkdown(text: string): string {
  return text
    // Code blocks
    .replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre class="jarvis-code-block"><code>$1</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code class="jarvis-inline-code">$1</code>')
    // Bold
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    // Headers
    .replace(/^### (.+)$/gm, '<h3 class="jarvis-h3">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="jarvis-h2">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="jarvis-h1">$1</h1>')
    // Unordered list items
    .replace(/^[-•] (.+)$/gm, '<li class="jarvis-li">$1</li>')
    // Numbered list items
    .replace(/^\d+\. (.+)$/gm, '<li class="jarvis-li jarvis-li-num">$1</li>')
    // Horizontal rules
    .replace(/^━+$/gm, '<hr class="jarvis-hr" />')
    // Double newlines → paragraph breaks
    .replace(/\n\n/g, '</p><p class="jarvis-p">')
    // Single newlines
    .replace(/\n/g, '<br />');
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface UIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isStreaming?: boolean;
  isError?: boolean;
}

interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: UIMessage[];
  model?: string;
}

const PROVIDERS: { id: AIProvider; label: string; placeholder: string; hint: string }[] = [
  {
    id: 'openrouter',
    label: 'OpenRouter',
    placeholder: 'sk-or-v1-...',
    hint: 'Get key at openrouter.ai (supports auto-beta, claude, llama, etc.)',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    placeholder: 'AIzaSy...',
    hint: 'Get free key at aistudio.google.com',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    placeholder: 'sk-...',
    hint: 'Get key at platform.openai.com',
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    placeholder: 'sk-ant-...',
    hint: 'Get key at console.anthropic.com',
  },
];

// ─── Main Component ───────────────────────────────────────────────────────────

const JarvisAI = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showSessionsDrawer, setShowSessionsDrawer] = useState(false);

  // Chat Sessions state
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      const raw = localStorage.getItem('jarvis-chat-sessions-v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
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
    } catch {}
    return 'session-default';
  });

  // Dynamic model choice
  const [selectedModel, setSelectedModel] = useState<string>(() => {
    return localStorage.getItem('jarvis-selected-model') || 'gemini-3.8-flash';
  });

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [config, setConfig] = useState<AIConfig | null>(null);
  const [configForm, setConfigForm] = useState<{ provider: AIProvider; apiKey: string; model: string }>({
    provider: 'gemini',
    apiKey: '',
    model: '',
  });

  const [showApiKey, setShowApiKey] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [labContextLoaded, setLabContextLoaded] = useState(false);
  const [backendStatus, setBackendStatus] = useState<BackendHealth | null>(null);

  const labContextRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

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

  useEffect(() => {
    localStorage.setItem('jarvis-selected-model', selectedModel);
  }, [selectedModel]);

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
      const savedModel = localStorage.getItem('jarvis-selected-model');
      if (health.online && health.model && !savedModel) {
        setSelectedModel(health.model);
      }
      return health;
    } catch {
      setBackendStatus({ online: false });
      return { online: false };
    }
  }, []);

  // Probe backend and load saved config on mount
  useEffect(() => {
    const saved = loadAIConfig();
    if (saved) {
      setConfig(saved);
      setConfigForm({ provider: saved.provider, apiKey: saved.apiKey, model: saved.model || '' });
    }

    pollBackend().then(health => {
      if (!saved && !health.online) {
        setShowSettings(true);
      }
    });
  }, [pollBackend]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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
      model: selectedModel,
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

  const handleSaveConfig = () => {
    if (!configForm.apiKey.trim()) return;
    const newConfig: AIConfig = {
      provider: configForm.provider,
      apiKey: configForm.apiKey.trim(),
      model: configForm.model.trim() || undefined,
    };
    saveAIConfig(newConfig);
    setConfig(newConfig);
    setShowSettings(false);
  };

  const handleClearConfig = () => {
    clearAIConfig();
    setConfig(null);
    setConfigForm({ provider: 'gemini', apiKey: '', model: '' });
    setShowSettings(true);
  };

  const handleSend = async (text?: string) => {
    const messageText = (text || input).trim();
    if (!messageText || isLoading) return;

    if (!config && !backendStatus?.online) {
      setShowSettings(true);
      return;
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

    try {
      const chatHistory: ChatMessage[] = messages
        .filter(m => !m.isError && !m.isStreaming)
        .map(m => ({ role: m.role, content: m.content }));
      chatHistory.push({ role: 'user', content: messageText });

      const activeProvider = configForm.provider || backendStatus?.provider || config?.provider || 'openrouter';
      const activeModel = selectedModel || backendStatus?.model || PROVIDER_DEFAULTS[activeProvider] || 'openrouter/auto-beta';

      const response = await sendChatMessage(config, chatHistory, labContextRef.current, {
        model: activeModel,
        provider: activeProvider,
        onToken: (token: string) => {
          streamAccumulated += token;
          updateActiveMessages(prev =>
            prev.map(m =>
              m.id === assistantId
                ? { ...m, content: streamAccumulated, isStreaming: false }
                : m
            )
          );
        },
      });

      // Ensure final content matches what came back
      updateActiveMessages(prev =>
        prev.map(m =>
          m.id === assistantId
            ? { ...m, content: response.text || streamAccumulated, isStreaming: false }
            : m
        )
      );
    } catch (err: any) {
      updateActiveMessages(prev =>
        prev.map(m =>
          m.id === assistantId
            ? { ...m, content: `**Error:** ${err.message}`, isStreaming: false, isError: true }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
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

  const activeProvider = backendStatus?.online
    ? backendStatus.provider || config?.provider || 'gemini'
    : config?.provider || 'gemini';
  const popularList = activeProvider === 'openrouter'
    ? backendStatus?.model
      ? [{ id: backendStatus.model, label: 'Configured OpenRouter model', badge: 'Backend' }]
      : []
    : POPULAR_MODELS[activeProvider] || POPULAR_MODELS.gemini;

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
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/30 flex items-center justify-center">
                    <Bot className="w-4 h-4 text-neon-cyan" />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-neon-green border border-background" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-foreground font-display tracking-wider">JARVIS</span>
                    {backendStatus?.online ? (
                      <span
                        className="text-[9px] tech-readout text-neon-green bg-neon-green/10 border border-neon-green/30 px-1.5 py-0.5 rounded flex items-center gap-1"
                        title={`Python LangGraph Core Connected (${backendStatus.provider?.toUpperCase()} - ${backendStatus.model})`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse" />
                        LANGGRAPH CORE
                      </span>
                    ) : config ? (
                      <span className="text-[9px] tech-readout text-neon-cyan/70 bg-neon-cyan/10 px-1.5 py-0.5 rounded">
                        BROWSER: {config.provider.toUpperCase()}
                      </span>
                    ) : (
                      <span className="text-[9px] tech-readout text-muted-foreground/60 bg-muted/20 px-1.5 py-0.5 rounded">
                        OFFLINE
                      </span>
                    )}

                    {/* Active Model Badge */}
                    <button
                      onClick={() => setShowSettings(s => !s)}
                      className="text-[9px] tech-readout text-neon-purple bg-neon-purple/10 hover:bg-neon-purple/20 border border-neon-purple/30 px-1.5 py-0.5 rounded flex items-center gap-0.5 transition-colors"
                      title="Click to customize AI model"
                    >
                      <Cpu className="w-2.5 h-2.5" />
                      {selectedModel}
                    </button>
                  </div>
                  <p className="text-[10px] text-muted-foreground tech-readout truncate mt-0.5">
                    {labContextLoaded
                      ? `${labContextRef.current?.projects?.length ?? 0} proj • ${labContextRef.current?.captures?.length ?? 0} cap • ${labContextRef.current?.experiments?.length ?? 0} exp loaded`
                      : 'Loading lab context...'}
                  </p>
                </div>

                {/* Header Action Buttons */}
                <div className="flex items-center gap-1">
                  {/* Sessions switcher toggle */}
                  <button
                    onClick={() => setShowSessionsDrawer(s => !s)}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors ${
                      showSessionsDrawer ? 'text-neon-cyan bg-neon-cyan/10' : 'text-muted-foreground hover:text-foreground'
                    }`}
                    title="Chat Sessions"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </button>

                  {/* New chat */}
                  <button
                    onClick={handleNewChat}
                    className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors text-muted-foreground hover:text-foreground"
                    title="Start New Chat Session"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>

                  {messages.length > 0 && (
                    <button
                      onClick={handleClearChat}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors text-muted-foreground hover:text-foreground"
                      title="Clear current chat"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors ${
                      showSettings ? 'text-neon-cyan bg-neon-cyan/10' : 'text-muted-foreground hover:text-foreground'
                    }`}
                    title="AI Settings & Models"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setIsOpen(false)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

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

                      <div className="max-h-40 overflow-y-auto space-y-1 pr-1" style={{ scrollbarWidth: 'thin' }}>
                        {sessions.map(s => (
                          <div
                            key={s.id}
                            onClick={() => {
                              setActiveSessionId(s.id);
                              setShowSessionsDrawer(false);
                            }}
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors group ${
                              s.id === activeSessionId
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

              {/* Settings & Model Customization Drawer */}
              <AnimatePresence>
                {showSettings && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-b border-neon-cyan/10 overflow-hidden flex-shrink-0 max-h-[50vh] overflow-y-auto"
                    style={{ scrollbarWidth: 'thin' }}
                  >
                    <div className="p-4 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Cpu className="w-3.5 h-3.5 text-neon-purple" />
                          <span className="text-xs font-semibold text-foreground tech-readout">MODEL & ENGINE CONFIG</span>
                        </div>
                        {backendStatus?.online && (
                          <span className="text-[9px] text-neon-green tech-readout">⚡ BACKEND ACTIVE</span>
                        )}
                      </div>

                      {/* Model Selector Section */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-[10px] text-muted-foreground tech-readout">ACTIVE MODEL</label>
                          <span className="text-[9px] text-neon-cyan/80 font-mono">{selectedModel}</span>
                        </div>

                        {/* Popular Model Quick Picks */}
                        <div className="grid grid-cols-2 gap-1.5 mb-2">
                          {popularList.map(m => (
                            <button
                              key={m.id}
                              onClick={() => {
                                setSelectedModel(m.id);
                                setConfigForm(f => ({ ...f, model: m.id }));
                              }}
                              className={`p-2 rounded-lg text-left text-[10px] font-medium transition-all border flex flex-col justify-between ${
                                selectedModel === m.id
                                  ? 'bg-neon-purple/20 border-neon-purple/50 text-foreground shadow-[0_0_12px_hsl(270,100%,60%,0.2)]'
                                  : 'bg-muted/10 border-muted/20 text-muted-foreground hover:border-neon-purple/30 hover:text-foreground'
                              }`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className="font-mono truncate">{m.id}</span>
                                {m.badge && (
                                  <span className="text-[8px] px-1 rounded bg-neon-cyan/15 text-neon-cyan">
                                    {m.badge}
                                  </span>
                                )}
                              </div>
                              <span className="text-[9px] text-muted-foreground/60 truncate mt-0.5">{m.label}</span>
                            </button>
                          ))}
                        </div>

                        {/* Custom Model Input */}
                        <div>
                          <label className="text-[9px] text-muted-foreground/60 mb-1 block">
                            Or type ANY custom model name for this provider:
                          </label>
                          <input
                            type="text"
                            value={selectedModel}
                            onChange={e => {
                              setSelectedModel(e.target.value);
                              setConfigForm(f => ({ ...f, model: e.target.value }));
                            }}
                            placeholder="e.g. gemini-flash-latest, gpt-4o, claude-3-5-sonnet..."
                            className="w-full bg-muted/10 border border-muted/30 rounded-lg px-3 py-1.5 text-xs text-foreground font-mono placeholder:text-muted-foreground/50 focus:outline-none focus:border-neon-purple/40"
                          />
                        </div>
                      </div>

                      {/* Provider Select */}
                      <div>
                        <label className="text-[10px] text-muted-foreground tech-readout mb-1 block">PROVIDER</label>
                        <div className="flex gap-1.5">
                          {PROVIDERS.map(p => (
                            <button
                              key={p.id}
                              onClick={() => {
                                setConfigForm(f => ({
                                  ...f,
                                  provider: p.id,
                                  model: PROVIDER_DEFAULTS[p.id],
                                }));
                                setSelectedModel(PROVIDER_DEFAULTS[p.id]);
                              }}
                              className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-medium transition-all border ${
                                configForm.provider === p.id
                                  ? 'bg-neon-cyan/15 border-neon-cyan/40 text-neon-cyan'
                                  : 'bg-muted/10 border-muted/20 text-muted-foreground hover:border-neon-cyan/20'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Client-Side API Key (Fallback) */}
                      <div>
                        <label className="text-[10px] text-muted-foreground tech-readout mb-1 block">
                          STANDALONE API KEY <span className="text-muted-foreground/40">(Fallback if Python offline)</span>
                        </label>
                        <div className="relative">
                          <input
                            type={showApiKey ? 'text' : 'password'}
                            value={configForm.apiKey}
                            onChange={e => setConfigForm(f => ({ ...f, apiKey: e.target.value }))}
                            placeholder={PROVIDERS.find(p => p.id === configForm.provider)?.placeholder}
                            className="w-full bg-muted/10 border border-muted/30 rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-neon-cyan/40 pr-8"
                          />
                          <button
                            onClick={() => setShowApiKey(v => !v)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        <p className="text-[10px] text-muted-foreground/60 mt-1">
                          {PROVIDERS.find(p => p.id === configForm.provider)?.hint}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={handleSaveConfig}
                          disabled={!configForm.apiKey.trim()}
                          className="flex-1 py-2 px-4 bg-neon-cyan/15 hover:bg-neon-cyan/25 border border-neon-cyan/30 rounded-lg text-neon-cyan text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Save Standalone Key
                        </button>
                        {config && (
                          <button
                            onClick={handleClearConfig}
                            className="py-2 px-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-lg text-red-400 text-xs transition-all"
                            title="Disconnect Local Key"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0" style={{ scrollbarWidth: 'thin' }}>
                {/* No config and no backend state */}
                {!config && !backendStatus?.online && !showSettings && (
                  <div className="flex flex-col items-center justify-center h-full gap-3 text-center py-8">
                    <div className="w-12 h-12 rounded-2xl bg-neon-cyan/10 border border-neon-cyan/20 flex items-center justify-center">
                      <Bot className="w-6 h-6 text-neon-cyan" />
                    </div>
                    <p className="text-sm text-muted-foreground">Start the Python backend or connect an API key</p>
                    <button
                      onClick={() => setShowSettings(true)}
                      className="text-xs text-neon-cyan hover:underline"
                    >
                      Open Settings
                    </button>
                  </div>
                )}

                {/* Welcome / Suggested prompts */}
                {(config || backendStatus?.online) && messages.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    <div className="text-center space-y-1 pb-2">
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neon-cyan/10 border border-neon-cyan/20">
                        <Sparkles className="w-3 h-3 text-neon-cyan" />
                        <span className="text-xs text-neon-cyan font-medium">
                          {backendStatus?.online
                            ? `JARVIS Core Online (${selectedModel})`
                            : 'JARVIS Online (Standalone)'}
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
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Bot className="w-3.5 h-3.5 text-neon-cyan" />
                      </div>
                    )}

                    <div className={`max-w-[85%] ${msg.role === 'user' ? 'order-first' : ''}`}>
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-neon-purple/20 border border-neon-purple/30 text-foreground rounded-br-sm'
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
                              __html: `<p class="jarvis-p">${renderMarkdown(msg.content)}</p>`,
                            }}
                          />
                        )}
                      </div>

                      {/* Copy button for assistant messages */}
                      {msg.role === 'assistant' && !msg.isStreaming && msg.content && (
                        <button
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity mt-1 ml-1 text-muted-foreground/50 hover:text-muted-foreground flex items-center gap-1 text-[10px]"
                        >
                          {copiedId === msg.id ? <Check className="w-3 h-3 text-neon-green" /> : <Copy className="w-3 h-3" />}
                          {copiedId === msg.id ? 'Copied' : 'Copy'}
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}

                {/* More suggested prompts after first exchange */}
                {(config || backendStatus?.online) && messages.length > 0 && messages.length < 4 && !isLoading && (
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
              {(config || backendStatus?.online) && (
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
                            : `Message JARVIS (${selectedModel})...`
                        }
                        disabled={isLoading}
                        rows={1}
                        className="w-full bg-muted/10 border border-muted/25 rounded-xl px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-neon-cyan/40 resize-none transition-colors disabled:opacity-50"
                        style={{ minHeight: '40px', maxHeight: '120px' }}
                      />
                    </div>

                    <button
                      onClick={() => handleSend()}
                      disabled={!input.trim() || isLoading}
                      className="w-10 h-10 rounded-xl bg-neon-cyan/15 hover:bg-neon-cyan/25 border border-neon-cyan/30 text-neon-cyan flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0 hover:shadow-[0_0_15px_hsl(185,100%,50%,0.2)]"
                      title="Send Message"
                    >
                      {isLoading ? <Zap className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-1.5 px-1">
                    <span className="text-[9px] text-muted-foreground/40 tech-readout">
                      ENTER TO SEND • SHIFT+ENTER FOR NEW LINE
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
        .jarvis-markdown .jarvis-p { margin: 0 0 0.5em 0; }
        .jarvis-markdown .jarvis-p:last-child { margin-bottom: 0; }
        .jarvis-markdown .jarvis-h1 { font-size: 1.1em; font-weight: 700; margin: 0.6em 0 0.3em; color: hsl(var(--foreground)); font-family: monospace; }
        .jarvis-markdown .jarvis-h2 { font-size: 1em; font-weight: 700; margin: 0.5em 0 0.25em; color: hsl(185, 100%, 60%); font-family: monospace; }
        .jarvis-markdown .jarvis-h3 { font-size: 0.95em; font-weight: 600; margin: 0.4em 0 0.2em; color: hsl(270, 100%, 75%); }
        .jarvis-markdown .jarvis-li { margin-left: 1.2em; list-style-type: disc; margin-bottom: 0.25em; }
        .jarvis-markdown .jarvis-li-num { list-style-type: decimal; }
        .jarvis-markdown .jarvis-code-block { background: hsl(230,20%,8%); border: 1px solid hsl(215,20%,20%); border-radius: 8px; padding: 0.75em 1em; font-size: 0.85em; overflow-x: auto; margin: 0.5em 0; white-space: pre-wrap; }
        .jarvis-markdown .jarvis-inline-code { background: hsl(230,20%,12%); border: 1px solid hsl(215,20%,20%); border-radius: 4px; padding: 0.1em 0.4em; font-size: 0.85em; font-family: monospace; }
        .jarvis-markdown .jarvis-hr { border: none; border-top: 1px solid hsl(215,20%,25%); margin: 0.5em 0; }
      `}</style>
    </>
  );
};

export default JarvisAI;
