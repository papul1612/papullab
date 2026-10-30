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
  Pin,
  PinOff,
  Maximize2,
  Minimize2,
  Minus,
  SquarePen,
  GripHorizontal,
  Globe,
  Eye,
  EyeOff,
  ExternalLink,
} from 'lucide-react';
import { db } from '@/lib/db';
import {
  sendChatMessage,
  checkBackendHealth,
  SUGGESTED_PROMPTS,
  type ChatMessage,
  type BackendHealth,
} from '@/lib/ai';
import mermaid from 'mermaid';

mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  themeVariables: {
    darkMode: true,
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: '11px',
    textColor: '#ffffff',

    // Main nodes
    primaryColor: '#0a192f',
    primaryTextColor: '#ffffff',
    primaryBorderColor: '#00f3ff',

    // Lines & Arrows
    lineColor: '#00f3ff',
    edgeLabelBackground: '#040d1a',

    // Subgraphs / Clusters
    clusterBkg: '#061120',
    clusterBorder: '#00f3ff',
    titleColor: '#00f3ff',

    // Alt nodes
    secondaryColor: '#101d36',
    secondaryTextColor: '#ffffff',
    secondaryBorderColor: '#38bdf8',

    tertiaryColor: '#171126',
    tertiaryTextColor: '#ffffff',
    tertiaryBorderColor: '#a855f7',

    nodeTextColor: '#ffffff',
  },
  flowchart: {
    htmlLabels: true,
    curve: 'basis',
    useMaxWidth: true,
    padding: 8,
    nodeSpacing: 25,
    rankSpacing: 25,
  },
  securityLevel: 'loose',
});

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

interface ExtractedSource {
  title: string;
  url: string;
  hostname: string;
}

function extractSourcesFromMessage(content: string): ExtractedSource[] {
  if (!content) return [];
  const list: ExtractedSource[] = [];
  const regex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    const title = match[1].trim();
    const url = match[2].trim();
    if (!list.some(item => item.url === url)) {
      let hostname = '';
      try {
        hostname = new URL(url).hostname.replace(/^www\./, '');
      } catch {
        hostname = url;
      }
      list.push({ title, url, hostname });
    }
  }
  return list;
}

// ─── Simple Markdown Renderer ──────────────────────────────────────────────────

function renderMarkdown(text: string): string {
  if (!text) return '';

  // 1. Normalize line endings and strip raw tool status tokens
  let raw = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  raw = raw
    .replace(/(?:\\n|\n)*(?:\[|\*)?(?:JARVIS searching live web via\s*)?tavily_web_search[^\n\]]*\]?(?:\*|\n|\\n)*/gi, '')
    .replace(/\\n\\n\[JARVIS searching live web[^\]]*\]\\n\\n/gi, '')
    .replace(/\\n\[JARVIS searching live web[^\]]*\]\\n/gi, '')
    .replace(/\*\[JARVIS searching live web[^\]]*\]\*/gi, '')
    .replace(/\[JARVIS searching live web[^\]]*\]/gi, '')
    .replace(/^(?:\\n|\s)*tavily_web_search\.\.\.\]?(?:\\n|\s)*/gi, '')
    .trim();

  // 2. Extract closed code blocks first to protect them from downstream regexes
  const codeBlocks: string[] = [];
  raw = raw.replace(/```([\w]*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    const cleanLang = (lang || '').trim().toLowerCase();
    if (cleanLang === 'mermaid') {
      const encoded = encodeURIComponent(code.trim());
      codeBlocks.push(
        `<div class="jarvis-mermaid-container"><div class="jarvis-mermaid-header"><div class="jarvis-mermaid-header-title"><span class="jarvis-mermaid-pulse-dot"></span><span>◈ NEURAL FLOW TOPOLOGY</span></div><button type="button" class="jarvis-mermaid-expand-btn" data-mermaid-code="${encoded}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg><span>EXPAND FULL VIEW</span></button></div><div class="jarvis-mermaid-block" data-mermaid="${encoded}"><div class="jarvis-mermaid-loading">Rendering flow diagram...</div></div></div>`
      );
      return `@@CODE_BLOCK_${idx}@@`;
    }
    const escaped = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    codeBlocks.push(`<pre class="jarvis-code-block"><code>${escaped}</code></pre>`);
    return `@@CODE_BLOCK_${idx}@@`;
  });

  // Handle unclosed code block during active token streaming
  raw = raw.replace(/```([\w]*)\n?([\s\S]+)$/, (_, lang, code) => {
    const idx = codeBlocks.length;
    const cleanLang = (lang || '').trim().toLowerCase();
    if (cleanLang === 'mermaid') {
      codeBlocks.push(
        `<div class="jarvis-mermaid-container"><div class="jarvis-mermaid-header animate-pulse">◈ GENERATING FLOW DIAGRAM...</div><pre class="jarvis-code-block"><code>${code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre></div>`
      );
      return `@@CODE_BLOCK_${idx}@@`;
    }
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

  // 8. Markdown Links: [Text](https://...) -> Clickable anchors
  raw = raw.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer" class="jarvis-markdown-link inline-flex items-center gap-0.5">$1<svg class="w-2.5 h-2.5 opacity-60 ml-0.5 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg></a>'
  );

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

  function isTableSeparator(lineText: string): boolean {
    if (!lineText) return false;
    const t = lineText.trim();
    return /^\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)+\|?$/.test(t);
  }

  function isPotentialTableRow(lineText: string): boolean {
    if (!lineText) return false;
    const t = lineText.trim();
    if (t.includes('|')) return true;
    if (/^I\s+.*\s+I$/.test(t) && t.includes(' I ')) return true;
    return false;
  }

  function parseRowCells(rowText: string): string[] {
    let cleaned = rowText.trim();
    if (cleaned.includes('|')) {
      if (cleaned.startsWith('|')) cleaned = cleaned.slice(1);
      if (cleaned.endsWith('|')) cleaned = cleaned.slice(0, -1);
      return cleaned.split('|').map(c => c.trim());
    }
    if (/^I\s+.*\s+I$/.test(cleaned) || (cleaned.startsWith('I ') && cleaned.endsWith(' I'))) {
      cleaned = cleaned.replace(/^I\s+/, '').replace(/\s+I$/, '');
      return cleaned.split(/\s+I\s+/).map(c => c.trim());
    }
    return [cleaned];
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Table block detection (header row immediately followed by delimiter row)
    if (i + 1 < lines.length && isPotentialTableRow(trimmed) && isTableSeparator(lines[i + 1])) {
      flushParagraph();
      flushList();

      const headerCells = parseRowCells(lines[i]);
      const separatorCells = parseRowCells(lines[i + 1]);
      const alignments = separatorCells.map(c => {
        const s = c.trim();
        if (s.startsWith(':') && s.endsWith(':')) return 'center';
        if (s.endsWith(':')) return 'right';
        return 'left';
      });

      const bodyRows: string[][] = [];
      let j = i + 2;
      while (j < lines.length) {
        const rowLine = lines[j].trim();
        if (!rowLine) break; // empty line terminates table
        if (!isPotentialTableRow(rowLine)) break;
        if (isTableSeparator(rowLine)) break;
        bodyRows.push(parseRowCells(rowLine));
        j++;
      }

      i = j - 1;

      const thHtml = headerCells
        .map((cell, idx) => `<th style="text-align: ${alignments[idx] || 'left'}">${cell}</th>`)
        .join('');

      const trHtml = bodyRows
        .map(row => {
          const tdHtml = row
            .map((cell, idx) => `<td style="text-align: ${alignments[idx] || 'left'}">${cell}</td>`)
            .join('');
          return `<tr>${tdHtml}</tr>`;
        })
        .join('');

      const tableHtml = `<div class="jarvis-table-wrapper"><table class="jarvis-table"><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table></div>`;
      blocks.push(tableHtml);
      continue;
    }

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

// ─── Fullscreen Mermaid Flow Diagram Canvas Modal ─────────────────────────────

function MermaidFullscreenModal({
  code,
  onClose,
}: {
  code: string;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(0.55); // Default 55% zoom
  const [svgHtml, setSvgHtml] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPanning, setIsPanning] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const startPanRef = useRef({ startX: 0, startY: 0, initialX: 0, initialY: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    const renderSvg = async () => {
      try {
        setIsLoading(true);
        const id = `mermaid-modal-${Date.now()}`;
        const { svg } = await mermaid.render(id, code);
        if (isMounted) {
          setSvgHtml(svg);
          setIsLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setIsLoading(false);
          setSvgHtml(`<div class="text-red-400 p-4 font-mono text-xs">Error rendering diagram: ${String(err)}</div>`);
        }
      }
    };
    renderSvg();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      isMounted = false;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [code, onClose]);

  // Smooth Mouse Wheel Zoom In / Zoom Out
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY < 0 ? 0.05 : -0.05;
      setZoom(z => Math.max(0.15, Math.min(3.5, Number((z + delta).toFixed(2)))));
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', onWheel);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsPanning(true);
    startPanRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialX: pan.x,
      initialY: pan.y,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isPanning) return;
    const dx = e.clientX - startPanRef.current.startX;
    const dy = e.clientY - startPanRef.current.startY;
    setPan({
      x: startPanRef.current.initialX + dx,
      y: startPanRef.current.initialY + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsPanning(false);
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full h-full max-w-7xl max-h-[92vh] rounded-2xl bg-black/95 border border-neon-cyan/40 shadow-[0_0_50px_rgba(0,243,255,0.25)] flex flex-col overflow-hidden">
        {/* Holographic Header Bar */}
        <div className="px-4 py-3 border-b border-neon-cyan/20 bg-neon-cyan/[0.04] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neon-cyan opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-neon-cyan" />
            </span>
            <span className="text-xs font-mono font-bold tracking-widest text-neon-cyan truncate">
              ◈ NEURAL FLOW TOPOLOGY — FULL CANVAS VIEW
            </span>
          </div>

          {/* Canvas Controls: Zoom & Close Button Only */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="flex items-center bg-muted/20 border border-neon-cyan/30 rounded-lg p-0.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => setZoom(z => Math.max(0.15, Number((z - 0.1).toFixed(2))))}
                className="px-2 py-1 hover:text-neon-cyan transition-colors cursor-pointer"
                title="Zoom Out"
              >
                －
              </button>
              <button
                type="button"
                onClick={() => { setZoom(0.55); setPan({ x: 0, y: 0 }); }}
                className="px-2 py-1 text-neon-cyan hover:underline cursor-pointer min-w-[50px] text-center"
                title="Reset to 55% Default Scale & Center"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom(z => Math.min(3.5, Number((z + 0.1).toFixed(2))))}
                className="px-2 py-1 hover:text-neon-cyan transition-colors cursor-pointer"
                title="Zoom In"
              >
                ＋
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg border border-glass-border hover:border-red-400 hover:text-red-400 text-muted-foreground transition-all cursor-pointer"
              title="Close Diagram View (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Drag-to-Pan & Mouse-Wheel Zoom Canvas */}
        <div
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className={`flex-1 overflow-hidden relative select-none flex items-center justify-center p-6 ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            backgroundImage: 'radial-gradient(rgba(0, 243, 255, 0.12) 1.2px, transparent 1.2px)',
            backgroundSize: '24px 24px',
          }}
        >
          {isLoading ? (
            <div className="flex items-center gap-2 text-neon-cyan font-mono text-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-neon-cyan animate-ping" />
              <span>SYNTHESIZING FLOW TOPOLOGY...</span>
            </div>
          ) : (
            <div
              className="transition-transform duration-75 ease-out jarvis-modal-svg-wrap"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
              dangerouslySetInnerHTML={{ __html: svgHtml }}
            />
          )}

          {/* Floating hint bottom */}
          <div className="absolute bottom-3 left-4 px-2.5 py-1 rounded-md bg-black/75 border border-neon-cyan/20 text-[10px] font-mono text-muted-foreground/75 pointer-events-none flex items-center gap-2">
            <span>🖱️ MOUSE SCROLL TO ZOOM</span>
            <span>•</span>
            <span>DRAG TO PAN</span>
            <span>•</span>
            <span>ESC TO CLOSE</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

const JarvisAI = () => {
  const [isOpen, setIsOpen] = useState(() => {
    return localStorage.getItem('jarvis-is-open') === 'true';
  });
  const [isPinned, setIsPinned] = useState(() => {
    const saved = localStorage.getItem('jarvis-is-pinned');
    return saved !== null ? saved === 'true' : true; // Default to true: stays open across navigation
  });
  const [showSessionsDrawer, setShowSessionsDrawer] = useState(false);
  const [showStackDrawer, setShowStackDrawer] = useState(false);
  const [expandedSearchesMsgId, setExpandedSearchesMsgId] = useState<string | null>(null);

  // Resize Dimensions & Persistent Sizing State
  const MIN_PANEL_WIDTH = 360;
  const MIN_PANEL_HEIGHT = 420;
  const DEFAULT_PANEL_WIDTH = 480;
  const DEFAULT_PANEL_HEIGHT = 680;

  const [panelSize, setPanelSize] = useState<{ width: number; height: number }>(() => {
    try {
      const raw = localStorage.getItem('jarvis-panel-size');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.width === 'number' && typeof parsed.height === 'number') {
          return {
            width: Math.max(MIN_PANEL_WIDTH, Math.min(parsed.width, window.innerWidth - 32)),
            height: Math.max(MIN_PANEL_HEIGHT, Math.min(parsed.height, window.innerHeight - 60)),
          };
        }
      }
    } catch { }
    return { width: DEFAULT_PANEL_WIDTH, height: DEFAULT_PANEL_HEIGHT };
  });

  const [isMaximized, setIsMaximized] = useState(false);
  const [restoreSize, setRestoreSize] = useState<{ width: number; height: number } | null>(null);
  const [isResizing, setIsResizing] = useState(false);

  // Position State: Drag to Anywhere
  const [position, setPosition] = useState<{ x: number; y: number }>(() => {
    try {
      const raw = localStorage.getItem('jarvis-panel-position');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          const maxX = Math.max(8, window.innerWidth - 360 - 8);
          const maxY = Math.max(8, window.innerHeight - 420 - 8);
          return {
            x: Math.max(8, Math.min(parsed.x, maxX)),
            y: Math.max(8, Math.min(parsed.y, maxY)),
          };
        }
      }
    } catch { }
    const defaultX = Math.max(8, window.innerWidth - DEFAULT_PANEL_WIDTH - 24);
    const defaultY = Math.max(8, window.innerHeight - DEFAULT_PANEL_HEIGHT - 96);
    return { x: defaultX, y: defaultY };
  });
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    localStorage.setItem('jarvis-is-open', String(isOpen));
  }, [isOpen]);

  useEffect(() => {
    localStorage.setItem('jarvis-is-pinned', String(isPinned));
  }, [isPinned]);

  useEffect(() => {
    if (!isMaximized) {
      localStorage.setItem('jarvis-panel-size', JSON.stringify(panelSize));
    }
  }, [panelSize, isMaximized]);

  useEffect(() => {
    if (!isMaximized && !isDragging) {
      localStorage.setItem('jarvis-panel-position', JSON.stringify(position));
    }
  }, [position, isMaximized, isDragging]);

  // Keep panel within screen bounds on window resize
  useEffect(() => {
    const handleWindowResize = () => {
      setPosition(prev => {
        const maxX = Math.max(8, window.innerWidth - panelSize.width - 8);
        const maxY = Math.max(8, window.innerHeight - panelSize.height - 8);
        return {
          x: Math.max(8, Math.min(prev.x, maxX)),
          y: Math.max(8, Math.min(prev.y, maxY)),
        };
      });
    };
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, [panelSize.width, panelSize.height]);

  const activeWidth = isMaximized
    ? Math.min(1080, window.innerWidth - 32)
    : Math.min(panelSize.width, window.innerWidth - 32);

  const activeHeight = isMaximized
    ? Math.min(window.innerHeight - 60, 920)
    : Math.min(panelSize.height, window.innerHeight - 60);

  // Drag to Anywhere Handler (Grab by header)
  const handleHeaderDragStart = (e: React.PointerEvent) => {
    // Avoid initiating drag when clicking interactive elements
    if ((e.target as HTMLElement).closest('button, input, select, textarea, [data-no-drag]')) {
      return;
    }
    if (isMaximized) return;

    e.preventDefault();
    setIsDragging(true);
    const startX = e.clientX;
    const startY = e.clientY;
    const startPosX = position.x;
    const startPosY = position.y;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      const maxX = Math.max(8, window.innerWidth - activeWidth - 8);
      const maxY = Math.max(8, window.innerHeight - activeHeight - 8);

      const newX = Math.max(8, Math.min(startPosX + deltaX, maxX));
      const newY = Math.max(8, Math.min(startPosY + deltaY, maxY));

      setPosition({ x: Math.round(newX), y: Math.round(newY) });
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };

    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'grabbing';
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  // Universal Resize Handler (All corners & edges)
  const handleResizeStart = (
    direction: 'nw' | 'se' | 'ne' | 'sw' | 'n' | 's' | 'e' | 'w',
    e: React.PointerEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (isMaximized) return;

    setIsResizing(true);
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = panelSize.width;
    const startHeight = panelSize.height;
    const startPosX = position.x;
    const startPosY = position.y;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      let newWidth = startWidth;
      let newHeight = startHeight;
      let newPosX = startPosX;
      let newPosY = startPosY;

      // Horizontal adjustments
      if (direction === 'e' || direction === 'se' || direction === 'ne') {
        const maxWidth = Math.max(MIN_PANEL_WIDTH, window.innerWidth - startPosX - 8);
        newWidth = Math.max(MIN_PANEL_WIDTH, Math.min(startWidth + deltaX, maxWidth));
      } else if (direction === 'w' || direction === 'sw' || direction === 'nw') {
        const potentialWidth = startWidth - deltaX;
        const boundedWidth = Math.max(MIN_PANEL_WIDTH, Math.min(potentialWidth, startPosX + startWidth - 8));
        newWidth = boundedWidth;
        newPosX = startPosX + (startWidth - boundedWidth);
      }

      // Vertical adjustments
      if (direction === 's' || direction === 'se' || direction === 'sw') {
        const maxHeight = Math.max(MIN_PANEL_HEIGHT, window.innerHeight - startPosY - 8);
        newHeight = Math.max(MIN_PANEL_HEIGHT, Math.min(startHeight + deltaY, maxHeight));
      } else if (direction === 'n' || direction === 'ne' || direction === 'nw') {
        const potentialHeight = startHeight - deltaY;
        const boundedHeight = Math.max(MIN_PANEL_HEIGHT, Math.min(potentialHeight, startPosY + startHeight - 8));
        newHeight = boundedHeight;
        newPosY = startPosY + (startHeight - boundedHeight);
      }

      setPanelSize({ width: Math.round(newWidth), height: Math.round(newHeight) });
      setPosition({ x: Math.round(newPosX), y: Math.round(newPosY) });
    };

    const handlePointerUp = () => {
      setIsResizing(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };

    document.body.style.userSelect = 'none';
    if (direction === 'nw' || direction === 'se') document.body.style.cursor = 'nwse-resize';
    else if (direction === 'ne' || direction === 'sw') document.body.style.cursor = 'nesw-resize';
    else if (direction === 'n' || direction === 's') document.body.style.cursor = 'ns-resize';
    else if (direction === 'e' || direction === 'w') document.body.style.cursor = 'ew-resize';

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handleIncreaseSize = () => {
    if (isMaximized) return;
    const maxWidth = Math.max(MIN_PANEL_WIDTH, window.innerWidth - 32);
    const maxHeight = Math.max(MIN_PANEL_HEIGHT, window.innerHeight - 60);
    setPanelSize(prev => ({
      width: Math.min(prev.width + 60, maxWidth),
      height: Math.min(prev.height + 60, maxHeight),
    }));
  };

  const handleDecreaseSize = () => {
    if (isMaximized) {
      setIsMaximized(false);
      return;
    }
    setPanelSize(prev => ({
      width: Math.max(prev.width - 60, MIN_PANEL_WIDTH),
      height: Math.max(prev.height - 60, MIN_PANEL_HEIGHT),
    }));
  };

  const handleToggleMaximize = () => {
    if (isMaximized) {
      setIsMaximized(false);
      if (restoreSize) {
        setPanelSize(restoreSize);
      }
    } else {
      setRestoreSize(panelSize);
      setIsMaximized(true);
    }
  };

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
  const [expandedMermaidCode, setExpandedMermaidCode] = useState<string | null>(null);

  const handleChatAreaClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const btn = target.closest<HTMLElement>('.jarvis-mermaid-expand-btn, .jarvis-mermaid-overlay-btn');
    if (btn) {
      e.preventDefault();
      e.stopPropagation();
      const code = decodeURIComponent(btn.getAttribute('data-mermaid-code') || '');
      if (code) {
        setExpandedMermaidCode(code);
      }
    }
  }, []);

  const labContextRef = useRef<any>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const el = messagesContainerRef.current;
    if (el) {
      if (behavior === 'smooth') {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      } else {
        el.scrollTop = el.scrollHeight;
      }
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior });
    }
  }, []);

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

  // When chat window is opened or active session changes, show from bottom
  useEffect(() => {
    if (isOpen) {
      scrollToBottom('auto');
      const t1 = setTimeout(() => scrollToBottom('auto'), 40);
      const t2 = setTimeout(() => scrollToBottom('auto'), 120);
      const t3 = setTimeout(() => scrollToBottom('auto'), 260);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
      };
    }
  }, [isOpen, activeSessionId, scrollToBottom]);

  // Auto-scroll smoothly when a new user prompt is submitted
  const prevMsgCountRef = useRef(messages.length);
  useEffect(() => {
    const newMessages = messages.slice(prevMsgCountRef.current);
    const hasNewUserMsg = newMessages.some(m => m.role === 'user');
    if (hasNewUserMsg) {
      scrollToBottom('smooth');
      const timer1 = setTimeout(() => scrollToBottom('smooth'), 50);
      const timer2 = setTimeout(() => scrollToBottom('smooth'), 160);
      prevMsgCountRef.current = messages.length;
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    }
    prevMsgCountRef.current = messages.length;
  }, [messages, scrollToBottom]);

  // Dynamically render Mermaid diagrams whenever messages update
  useEffect(() => {
    const containers = document.querySelectorAll<HTMLElement>(
      '.jarvis-mermaid-block[data-mermaid]:not([data-processed="true"])'
    );
    if (containers.length === 0) return;

    containers.forEach(async (el, idx) => {
      const code = decodeURIComponent(el.getAttribute('data-mermaid') || '');
      if (!code) return;
      el.setAttribute('data-processed', 'true');
      try {
        const id = `mermaid-svg-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 5)}`;
        const { svg } = await mermaid.render(id, code);
        el.innerHTML = svg;
      } catch (err) {
        console.warn('Mermaid render error:', err);
        el.innerHTML = `<pre class="jarvis-code-block"><code class="text-xs text-neon-cyan/70">${code.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</code></pre>`;
      }
    });
  }, [messages, scrollToBottom]);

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
    // Smoothly scroll down immediately when the user sends a message
    scrollToBottom('smooth');
    setTimeout(() => scrollToBottom('smooth'), 50);
    setTimeout(() => scrollToBottom('smooth'), 150);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let streamAccumulated = '';

    try {
      const chatHistory: ChatMessage[] = messages
        .filter(m => !m.isError && !m.isStreaming)
        .map(m => ({ role: m.role, content: m.content }));
      chatHistory.push({ role: 'user', content: messageText });

      let capturedRouting: any = null;
      let capturedToolEvent: any = null;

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
        onTool: (toolInfo: any) => {
          capturedToolEvent = toolInfo;
          updateActiveMessages(prev =>
            prev.map(m =>
              m.id === assistantId
                ? { ...m, toolEvent: toolInfo }
                : m
            )
          );
        },
        onToken: (token: string) => {
          streamAccumulated += token;
          updateActiveMessages(prev =>
            prev.map(m =>
              m.id === assistantId
                ? {
                    ...m,
                    content: streamAccumulated,
                    isStreaming: false,
                    routing: capturedRouting || m.routing,
                    toolEvent: capturedToolEvent || m.toolEvent,
                  }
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
            ? {
                ...m,
                content: response.text || streamAccumulated,
                isStreaming: false,
                routing: capturedRouting || response.routing || m.routing,
                toolEvent: capturedToolEvent || m.toolEvent,
              }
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
    scrollToBottom('auto');
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <motion.button
        id="jarvis-ai-trigger"
        onClick={() => {
          if (isOpen) {
            setIsOpen(false);
          } else {
            handleOpen();
          }
        }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-2xl bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/40 flex items-center justify-center shadow-[0_0_30px_hsl(185,100%,50%,0.2)] hover:shadow-[0_0_40px_hsl(185,100%,50%,0.35)] transition-all duration-300 group backdrop-blur-xl"
        title={isOpen ? "Minimize / Close Jarvis AI" : "Open Jarvis AI"}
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
            {/* Backdrop: Only shown if UNPINNED (modal mode). When PINNED, backdrop is disabled so user can interact with the app and navigate freely */}
            {!isPinned && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[60] bg-black/20 backdrop-blur-[2px]"
                onClick={() => setIsOpen(false)}
              />
            )}

            {/* Panel */}
            <motion.div
              id="jarvis-ai-panel"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed z-[70] flex flex-col rounded-2xl shadow-2xl"
              style={{
                left: isMaximized ? '16px' : `${position.x}px`,
                top: isMaximized ? '16px' : `${position.y}px`,
                width: `${activeWidth}px`,
                height: `${activeHeight}px`,
                maxWidth: isMaximized ? 'calc(100vw - 32px)' : 'calc(100vw - 16px)',
                maxHeight: isMaximized ? 'calc(100vh - 32px)' : 'calc(100vh - 16px)',
                background: 'hsl(var(--background) / 0.95)',
                backdropFilter: 'blur(24px)',
                border: '1px solid hsl(185, 100%, 50%, 0.25)',
                boxShadow: '0 0 60px hsl(185, 100%, 50%, 0.1), 0 25px 50px -12px rgba(0,0,0,0.5)',
                transition: isResizing || isDragging ? 'none' : 'width 0.2s cubic-bezier(0.16, 1, 0.3, 1), height 0.2s cubic-bezier(0.16, 1, 0.3, 1), left 0.2s ease, top 0.2s ease',
              }}
            >
              {/* Drag to Resize Handles on Outer Perimeter - Placed outside so they NEVER collide with inner scrollbar */}
              {!isMaximized && (
                <>
                  {/* Top-Left Corner (NW) */}
                  <div
                    onPointerDown={e => handleResizeStart('nw', e)}
                    className="absolute -top-1.5 -left-1.5 w-5 h-5 z-40 cursor-nwse-resize group flex items-center justify-center select-none"
                    title={`Drag to resize (${activeWidth} × ${activeHeight})`}
                  >
                    <div className="w-3 h-3 border-t-2 border-l-2 border-neon-cyan/40 group-hover:border-neon-cyan group-hover:shadow-[0_0_8px_rgba(0,243,255,0.8)] rounded-tl-sm transition-all" />
                  </div>

                  {/* Top-Right Corner (NE) */}
                  <div
                    onPointerDown={e => handleResizeStart('ne', e)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 z-40 cursor-nesw-resize group flex items-center justify-center select-none"
                    title={`Drag to resize (${activeWidth} × ${activeHeight})`}
                  >
                    <div className="w-3 h-3 border-t-2 border-r-2 border-neon-cyan/40 group-hover:border-neon-cyan group-hover:shadow-[0_0_8px_rgba(0,243,255,0.8)] rounded-tr-sm transition-all" />
                  </div>

                  {/* Bottom-Right Corner (SE) */}
                  <div
                    onPointerDown={e => handleResizeStart('se', e)}
                    className="absolute -bottom-1.5 -right-1.5 w-5 h-5 z-40 cursor-nwse-resize group flex items-center justify-center select-none"
                    title={`Drag to resize (${activeWidth} × ${activeHeight})`}
                  >
                    <div className="w-3 h-3 border-b-2 border-r-2 border-neon-cyan/40 group-hover:border-neon-cyan group-hover:shadow-[0_0_8px_rgba(0,243,255,0.8)] rounded-br-sm transition-all" />
                  </div>

                  {/* Bottom-Left Corner (SW) */}
                  <div
                    onPointerDown={e => handleResizeStart('sw', e)}
                    className="absolute -bottom-1.5 -left-1.5 w-5 h-5 z-40 cursor-nesw-resize group flex items-center justify-center select-none"
                    title={`Drag to resize (${activeWidth} × ${activeHeight})`}
                  >
                    <div className="w-3 h-3 border-b-2 border-l-2 border-neon-cyan/40 group-hover:border-neon-cyan group-hover:shadow-[0_0_8px_rgba(0,243,255,0.8)] rounded-bl-sm transition-all" />
                  </div>

                  {/* Edge Handles - Outer Straddle so they NEVER collide with inner scrollbar */}
                  <div onPointerDown={e => handleResizeStart('n', e)} className="absolute -top-1.5 left-6 right-6 h-3 z-30 cursor-ns-resize group select-none"><div className="w-full h-0.5 group-hover:bg-neon-cyan/50 transition-colors" /></div>
                  <div onPointerDown={e => handleResizeStart('s', e)} className="absolute -bottom-1.5 left-6 right-6 h-3 z-30 cursor-ns-resize group select-none"><div className="w-full h-0.5 mt-auto group-hover:bg-neon-cyan/50 transition-colors" /></div>
                  <div onPointerDown={e => handleResizeStart('w', e)} className="absolute top-6 -left-1.5 bottom-6 w-3 z-30 cursor-ew-resize group select-none"><div className="w-0.5 h-full group-hover:bg-neon-cyan/50 transition-colors" /></div>
                  <div onPointerDown={e => handleResizeStart('e', e)} className="absolute top-6 -right-1.5 bottom-6 w-3 z-30 cursor-ew-resize group select-none"><div className="w-0.5 h-full ml-auto group-hover:bg-neon-cyan/50 transition-colors" /></div>
                </>
              )}

              {/* Holographic Size HUD Pill while resizing */}
              {isResizing && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-50 px-2.5 py-0.5 rounded-full bg-black/90 border border-neon-cyan/60 text-[10px] font-mono text-neon-cyan shadow-[0_0_15px_rgba(0,243,255,0.5)] pointer-events-none animate-pulse">
                  {activeWidth} × {activeHeight} PX
                </div>
              )}

              {/* Inner Clip Container: Clips header, messages & input to the rounded corners */}
              <div className="relative w-full h-full flex flex-col rounded-2xl overflow-hidden">
                {/* Header: Draggable zone with 2 cleanly auto-aligned rows */}
              <div
                onPointerDown={handleHeaderDragStart}
                className={`px-3.5 pt-2.5 pb-2 border-b border-neon-cyan/15 flex-shrink-0 select-none transition-colors ${isDragging ? 'cursor-grabbing bg-neon-cyan/[0.08]' : 'cursor-grab bg-muted/[0.08]'
                  }`}
                title="Click and drag to move JARVIS anywhere on the screen"
              >
                {/* Row 1: Brand Title (Left) & Action Buttons (Right) - Never Collides */}
                <div className="flex items-center justify-between gap-2">
                  {/* Left: Futuristic Bot Icon + Title + Drag Grip Indicator */}
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="relative flex-shrink-0">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-neon-cyan/25 to-neon-purple/20 border border-neon-cyan/40 flex items-center justify-center shadow-[0_0_10px_rgba(0,243,255,0.25)]">
                        <FuturisticBotIcon className="w-3.5 h-3.5 text-neon-cyan" />
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-background ${backendStatus?.online ? 'bg-neon-green shadow-[0_0_6px_rgba(34,197,94,0.6)]' : 'bg-red-500'}`} />
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-bold text-foreground font-display tracking-wider">JARVIS</span>
                      <div className="flex items-center text-muted-foreground/35 hover:text-neon-cyan transition-colors" title="Drag to move JARVIS">
                        <GripHorizontal className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>

                  {/* Right: Header Action Buttons (Pinned, Size, Sessions, New, Clear, Close) */}
                  <div className="flex items-center gap-1 flex-shrink-0" data-no-drag>
                    {/* Pin / Stay Open across all navigation in Papul Lab */}
                    <button
                      onClick={() => setIsPinned(p => !p)}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${isPinned
                        ? 'text-neon-cyan bg-neon-cyan/20 border border-neon-cyan/40 shadow-[0_0_10px_rgba(0,243,255,0.3)]'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
                        }`}
                      title={
                        isPinned
                          ? 'HUD Pinned: Stays open constantly across all Papul Lab navigation (Click to unpin)'
                          : 'Unpinned: Click to keep Jarvis constantly open across navigation'
                      }
                    >
                      {isPinned ? <Pin className="w-3.5 h-3.5 text-neon-cyan rotate-45" /> : <PinOff className="w-3.5 h-3.5" />}
                    </button>

                    {/* Decrease Size */}
                    <button
                      onClick={handleDecreaseSize}
                      disabled={isMaximized || (panelSize.width <= MIN_PANEL_WIDTH && panelSize.height <= MIN_PANEL_HEIGHT)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      title={`Decrease Size (${activeWidth} × ${activeHeight})`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>

                    {/* Increase Size */}
                    <button
                      onClick={handleIncreaseSize}
                      disabled={isMaximized}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      title={`Increase Size (${activeWidth} × ${activeHeight})`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>

                    {/* Maximize / Restore Toggle */}
                    <button
                      onClick={handleToggleMaximize}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${isMaximized
                        ? 'text-neon-cyan bg-neon-cyan/20 border border-neon-cyan/40 shadow-[0_0_8px_rgba(0,243,255,0.25)]'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
                        }`}
                      title={isMaximized ? 'Restore Previous Size' : 'Maximize Jarvis Window'}
                    >
                      {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                    </button>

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
                      <SquarePen className="w-3.5 h-3.5" />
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
                      title="Close Jarvis"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Row 2: Status Badges, Model & Protocol Selectors - Wraps Cleanly at Small Sizes */}
                <div className="flex items-center justify-between gap-1.5 mt-2 flex-wrap" data-no-drag>
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    {/* LangGraph Core Badge */}
                    {backendStatus?.online ? (
                      <span
                        className="text-[8.5px] tech-readout text-neon-green bg-neon-green/10 border border-neon-green/30 px-1.5 py-0.5 rounded flex items-center gap-1 flex-shrink-0"
                        title={`Python LangGraph Core Connected (${backendStatus.provider?.toUpperCase()} - ${backendStatus.model})`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse" />
                        LANGGRAPH
                      </span>
                    ) : (
                      <span className="text-[8.5px] tech-readout text-muted-foreground/60 bg-muted/20 px-1.5 py-0.5 rounded flex-shrink-0">
                        OFFLINE
                      </span>
                    )}

                    {/* Active Model Badge */}
                    {backendStatus?.online && backendStatus.model && (
                      <span
                        className="text-[8.5px] tech-readout text-red-400 bg-red-950/40 border border-red-500/50 shadow-[0_0_8px_rgba(239,68,68,0.25)] px-1.5 py-0.5 rounded flex items-center gap-1 font-mono tracking-wider flex-shrink-0"
                        title="Model configured in backend .env (Iron Man Armor Spec)"
                      >
                        <svg className="w-2.5 h-2.5 flex-shrink-0 animate-pulse drop-shadow-[0_0_6px_rgba(0,243,255,0.8)]" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" stroke="#00f3ff" strokeOpacity="0.9" />
                          <circle cx="12" cy="12" r="7.5" stroke="#38bdf8" strokeOpacity="0.6" strokeWidth="1" />
                          <path d="M12 2v2.5" stroke="#00f3ff" />
                          <path d="M12 19.5v2.5" stroke="#00f3ff" />
                          <path d="M2 12h2.5" stroke="#00f3ff" />
                          <path d="M19.5 12h2.5" stroke="#00f3ff" />
                          <polygon points="12,18 6.8,8.2 17.2,8.2" stroke="#00f3ff" strokeWidth="1.6" fill="#0891b2" fillOpacity="0.4" />
                          <polygon points="12,15.5 8.2,8.8 15.8,8.8" stroke="#ffffff" strokeWidth="1.2" fill="#ffffff" fillOpacity="0.95" />
                        </svg>
                        <span className="font-semibold text-red-400 truncate max-w-[120px]">{backendStatus.model.toUpperCase()}</span>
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
                        className="text-[8.5px] tech-readout px-2 py-0.5 rounded flex items-center gap-1 border transition-all cursor-pointer text-neon-cyan bg-neon-cyan/10 border-neon-cyan/30 hover:bg-neon-cyan/20 hover:border-neon-cyan/50 shadow-[0_0_8px_rgba(0,243,255,0.12)] flex-shrink-0"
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

                      {/* Stark Directives Hologram Menu */}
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
                              className="absolute left-0 sm:left-auto sm:right-[-40px] top-full mt-1.5 w-[330px] rounded-xl bg-black/95 backdrop-blur-2xl border border-neon-cyan/40 shadow-[0_0_30px_rgba(0,243,255,0.22),0_20px_40px_rgba(0,0,0,0.85)] overflow-hidden text-xs z-50"
                            >
                              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-neon-cyan to-transparent opacity-80" />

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

                  {/* Lab context telemetry readout */}
                  <p className="text-[9.5px] text-muted-foreground/60 tech-readout truncate ml-auto">
                    {labContextLoaded
                      ? `${labContextRef.current?.projects?.length ?? 0} proj • ${labContextRef.current?.captures?.length ?? 0} cap`
                      : 'Loading lab...'}
                  </p>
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
              <div
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto pl-4 pr-3 py-3 space-y-4 min-h-0 mr-1"
                onClick={handleChatAreaClick}
              >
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
                        {/* High-Tech Searching SVG (Only visible during active searching) */}
                        {msg.toolEvent?.status === 'searching' && (
                          <div className="flex items-center gap-2.5 py-1.5 px-3 rounded-lg bg-neon-cyan/5 border border-neon-cyan/25 mb-2.5">
                            {/* Animated Cyber Radar SVG */}
                            <svg className="w-4 h-4 text-neon-cyan animate-spin flex-shrink-0" viewBox="0 0 24 24" fill="none" style={{ animationDuration: '3s' }}>
                              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" className="opacity-40" />
                              <circle cx="12" cy="12" r="6" stroke="currentColor" strokeWidth="1.5" className="opacity-70" />
                              <circle cx="12" cy="12" r="2" fill="currentColor" />
                              <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            </svg>
                            <div className="flex items-center gap-1.5 text-[11px] font-mono text-neon-cyan tracking-wide">
                              <span>SEARCHING THE WEB</span>
                              <span className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-ping" />
                            </div>
                            {msg.toolEvent.query && (
                              <span className="text-[10px] font-mono text-muted-foreground/75 truncate max-w-[200px] sm:max-w-[320px]">
                                • "{msg.toolEvent.query}"
                              </span>
                            )}
                          </div>
                        )}

                        {/* Animated Synthesis Status (After search completes while LLM prepares response) */}
                        {!msg.content && msg.toolEvent?.status === 'completed' && msg.isStreaming && (
                          <div className="flex items-center gap-2.5 py-1 px-1">
                            <div className="relative flex items-center justify-center w-3.5 h-3.5 flex-shrink-0">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neon-cyan opacity-75" />
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-neon-cyan shadow-[0_0_8px_#00f3ff]" />
                            </div>
                            <div className="flex items-center gap-2 text-xs font-mono text-neon-cyan tracking-wide">
                              <span className="font-semibold animate-pulse">SYNTHESIZING SEARCH DATA...</span>
                              <span className="text-[10px] text-muted-foreground/60 hidden sm:inline">
                                GROUNDING RESPONSE
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Initial Token Streaming Status (Before any tools or tokens) */}
                        {!msg.content && !msg.toolEvent && msg.isStreaming && (
                          <div className="flex items-center gap-2 py-1">
                            <span className="w-2 h-2 rounded-full bg-neon-cyan animate-ping" />
                            <span className="text-xs text-muted-foreground tech-readout">STREAMING TOKENS...</span>
                          </div>
                        )}

                        {/* Markdown Content */}
                        {msg.content ? (
                          <div
                            className="jarvis-markdown"
                            dangerouslySetInnerHTML={{
                              __html: renderMarkdown(msg.content),
                            }}
                          />
                        ) : null}
                      </div>

                      {/* Footer: Minimalistic JEV Route badge, Eye Search Sources button & Copy button */}
                      {msg.role === 'assistant' && (
                        <div className="flex flex-col gap-1.5 mt-1 ml-1">
                          <div className="flex items-center gap-2">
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

                            {/* Designed Eye Icon: Inspect what the LLM searched & cited sources */}
                            {(() => {
                              const sources = extractSourcesFromMessage(msg.content);
                              const hasSearchInfo = Boolean(msg.toolEvent?.query || sources.length > 0);
                              if (!hasSearchInfo) return null;
                              const isExpanded = expandedSearchesMsgId === msg.id;
                              return (
                                <button
                                  type="button"
                                  onClick={() => setExpandedSearchesMsgId(prev => prev === msg.id ? null : msg.id)}
                                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[9px] font-mono tracking-wider transition-all cursor-pointer ${
                                    isExpanded
                                      ? 'bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/40 shadow-[0_0_8px_rgba(0,243,255,0.2)]'
                                      : 'bg-muted/15 hover:bg-neon-cyan/10 text-muted-foreground/70 hover:text-neon-cyan border border-muted/25 hover:border-neon-cyan/30'
                                  }`}
                                  title={isExpanded ? 'Hide Web Searches & Sources' : 'Inspect Web Searches & Sources'}
                                >
                                  {isExpanded ? (
                                    <EyeOff className="w-3 h-3 text-neon-cyan" />
                                  ) : (
                                    <Eye className="w-3 h-3" />
                                  )}
                                  <span>
                                    {sources.length > 0 ? `${sources.length} SOURCES` : 'SEARCHES'}
                                  </span>
                                </button>
                              );
                            })()}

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

                          {/* Expanded Searches Drawer */}
                          {expandedSearchesMsgId === msg.id && (() => {
                            const sources = extractSourcesFromMessage(msg.content);
                            return (
                              <div className="p-2.5 rounded-xl border border-neon-cyan/25 bg-background/95 backdrop-blur-md shadow-[0_0_15px_rgba(0,243,255,0.08)] text-xs animate-in fade-in slide-in-from-top-1 duration-200">
                                <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-neon-cyan/15">
                                  <div className="flex items-center gap-1.5 text-neon-cyan font-mono text-[10px] tracking-wider uppercase font-semibold">
                                    <Globe className="w-3 h-3 text-neon-cyan" />
                                    <span>LIVE WEB SEARCH &amp; RETRIEVAL</span>
                                  </div>
                                  <span className="text-[9px] font-mono text-muted-foreground/60">TAVILY GROUNDING</span>
                                </div>

                                {msg.toolEvent?.query && (
                                  <div className="mb-2 p-1.5 rounded bg-muted/20 border border-muted/25 font-mono text-[10.5px]">
                                    <span className="text-neon-cyan/80 mr-1.5">QUERY:</span>
                                    <span className="text-foreground/90 font-medium">"{msg.toolEvent.query}"</span>
                                  </div>
                                )}

                                {sources.length > 0 ? (
                                  <div className="space-y-1.5">
                                    <div className="text-[9.5px] font-mono text-muted-foreground/70 uppercase tracking-wider mb-1">
                                      CITED SOURCES ({sources.length}):
                                    </div>
                                    <div className="grid gap-1.5">
                                      {sources.map((source, sIdx) => (
                                        <a
                                          key={sIdx}
                                          href={source.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-muted/15 hover:bg-neon-cyan/10 border border-muted/20 hover:border-neon-cyan/30 text-foreground/85 hover:text-neon-cyan transition-all group/link"
                                        >
                                          <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-4 h-4 rounded bg-neon-cyan/10 flex items-center justify-center flex-shrink-0 text-neon-cyan">
                                              <ExternalLink className="w-2.5 h-2.5" />
                                            </div>
                                            <span className="font-medium text-[11px] truncate">{source.title || source.hostname}</span>
                                            <span className="text-[9.5px] font-mono text-muted-foreground/50 truncate hidden sm:inline">
                                              {source.hostname}
                                            </span>
                                          </div>
                                          <span className="text-[9px] font-mono text-neon-cyan/70 opacity-0 group-hover/link:opacity-100 transition-opacity flex-shrink-0 flex items-center gap-0.5">
                                            OPEN <ExternalLink className="w-2.5 h-2.5" />
                                          </span>
                                        </a>
                                      ))}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="text-[10px] font-mono text-muted-foreground/70 py-1">
                                    Searched live web sources via Tavily engine.
                                  </div>
                                )}
                              </div>
                            );
                          })()}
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

                  <div className="flex items-center justify-between mt-1.5 px-1 flex-wrap gap-1">
                    <span className="text-[9px] text-muted-foreground/40 tech-readout truncate max-w-[200px]">
                      SHIFT+ENTER TO SEND • ENTER FOR NEW LINE
                    </span>
                    <button
                      onClick={() => setShowSessionsDrawer(s => !s)}
                      className="text-[9px] text-neon-cyan/60 hover:text-neon-cyan tech-readout flex items-center gap-1 transition-colors truncate max-w-[150px]"
                    >
                      <MessageSquare className="w-2.5 h-2.5 flex-shrink-0" />
                      <span className="truncate">{activeSession?.title || 'Current Mission'}</span>
                    </button>
                  </div>
                </div>
              )}
              </div>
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
        .jarvis-markdown a.jarvis-markdown-link,
        .jarvis-markdown a { color: #00f3ff; text-decoration: underline; text-underline-offset: 3px; text-decoration-color: rgba(0, 243, 255, 0.45); font-weight: 500; transition: all 0.2s ease; word-break: break-word; cursor: pointer; }
        .jarvis-markdown a.jarvis-markdown-link:hover,
        .jarvis-markdown a:hover { color: #38bdf8; text-decoration-color: #00f3ff; text-shadow: 0 0 8px rgba(0, 243, 255, 0.45); }
        .jarvis-markdown .jarvis-table-wrapper { overflow-x: auto; margin: 0.65em 0; border-radius: 8px; border: 1px solid rgba(0, 243, 255, 0.25); background: rgba(10, 16, 26, 0.7); box-shadow: 0 0 16px rgba(0, 243, 255, 0.08); }
        .jarvis-markdown .jarvis-table { width: 100%; border-collapse: collapse; font-size: 0.88em; text-align: left; }
        .jarvis-markdown .jarvis-table th { background: rgba(0, 243, 255, 0.12); color: #00f3ff; font-family: monospace; font-weight: 700; font-size: 0.84em; letter-spacing: 0.05em; text-transform: uppercase; padding: 8px 12px; border-bottom: 1px solid rgba(0, 243, 255, 0.35); white-space: nowrap; }
        .jarvis-markdown .jarvis-table td { padding: 7px 12px; border-bottom: 1px solid rgba(255, 255, 255, 0.06); color: hsl(var(--foreground) / 0.9); line-height: 1.45; }
        .jarvis-markdown .jarvis-table tr:last-child td { border-bottom: none; }
        .jarvis-markdown .jarvis-table tbody tr:hover td { background: rgba(0, 243, 255, 0.04); }
        .jarvis-markdown .jarvis-mermaid-container { margin: 0.85em 0; border-radius: 10px; border: 1px solid rgba(0, 243, 255, 0.35); background: rgba(5, 11, 20, 0.88); backdrop-filter: blur(12px); overflow: hidden; position: relative; box-shadow: 0 0 25px rgba(0, 243, 255, 0.08); }
        .jarvis-markdown .jarvis-mermaid-header { display: flex; align-items: center; justify-content: space-between; padding: 6px 12px; background: rgba(0, 243, 255, 0.08); border-bottom: 1px solid rgba(0, 243, 255, 0.2); }
        .jarvis-markdown .jarvis-mermaid-header-title { display: flex; align-items: center; gap: 6px; font-size: 9.5px; font-family: monospace; font-weight: 700; letter-spacing: 0.08em; color: #00f3ff; text-transform: uppercase; }
        .jarvis-markdown .jarvis-mermaid-pulse-dot { width: 6px; height: 6px; border-radius: 9999px; background-color: #00f3ff; box-shadow: 0 0 8px #00f3ff; }
        .jarvis-markdown .jarvis-mermaid-expand-btn { display: flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 6px; background: rgba(0, 243, 255, 0.12); border: 1px solid rgba(0, 243, 255, 0.35); color: #00f3ff; font-size: 9px; font-family: monospace; font-weight: 700; letter-spacing: 0.06em; cursor: pointer; transition: all 0.2s ease; }
        .jarvis-markdown .jarvis-mermaid-expand-btn:hover { background: rgba(0, 243, 255, 0.25); border-color: #00f3ff; box-shadow: 0 0 10px rgba(0, 243, 255, 0.4); }
        .jarvis-markdown .jarvis-mermaid-block { padding: 12px; overflow-x: auto; overflow-y: hidden; display: flex; justify-content: center; min-height: 60px; max-height: 400px; }
        .jarvis-markdown .jarvis-mermaid-block svg { max-width: 100% !important; height: auto !important; margin: 0 auto; display: block; }
        .jarvis-markdown .jarvis-mermaid-block .node text,
        .jarvis-markdown .jarvis-mermaid-block .node tspan,
        .jarvis-markdown .jarvis-mermaid-block .label text,
        .jarvis-markdown .jarvis-mermaid-block .label tspan,
        .jarvis-markdown .jarvis-mermaid-block .label span { fill: #ffffff !important; color: #ffffff !important; font-size: 11px !important; font-weight: 500 !important; font-family: Inter, system-ui, sans-serif !important; line-height: 1.35 !important; }
        .jarvis-markdown .jarvis-mermaid-block .node rect,
        .jarvis-markdown .jarvis-mermaid-block .node circle,
        .jarvis-markdown .jarvis-mermaid-block .node ellipse,
        .jarvis-markdown .jarvis-mermaid-block .node polygon,
        .jarvis-markdown .jarvis-mermaid-block .node path { fill: #0a192f !important; stroke: #00f3ff !important; stroke-width: 1.3px !important; filter: drop-shadow(0 0 4px rgba(0, 243, 255, 0.25)); }
        .jarvis-markdown .jarvis-mermaid-block .cluster rect { fill: rgba(8, 17, 30, 0.8) !important; stroke: rgba(0, 243, 255, 0.35) !important; stroke-width: 1.2px !important; stroke-dasharray: 4 4 !important; rx: 6px !important; ry: 6px !important; }
        .jarvis-markdown .jarvis-mermaid-block .cluster text,
        .jarvis-markdown .jarvis-mermaid-block .cluster-label text,
        .jarvis-markdown .jarvis-mermaid-block .cluster-label span { fill: #00f3ff !important; color: #00f3ff !important; font-size: 10px !important; font-weight: 700 !important; font-family: monospace !important; letter-spacing: 0.05em !important; text-transform: uppercase !important; }
        .jarvis-markdown .jarvis-mermaid-block .edgePath path,
        .jarvis-markdown .jarvis-mermaid-block .flowchart-link { stroke: #00f3ff !important; stroke-width: 1.4px !important; filter: drop-shadow(0 0 3px rgba(0, 243, 255, 0.35)); }
        .jarvis-markdown .jarvis-mermaid-block .marker,
        .jarvis-markdown .jarvis-mermaid-block marker path { fill: #00f3ff !important; stroke: #00f3ff !important; }
        .jarvis-markdown .jarvis-mermaid-block .edgeLabel { background-color: #050c18 !important; }
        .jarvis-markdown .jarvis-mermaid-block .edgeLabel rect { fill: #050c18 !important; opacity: 0.95 !important; }
        .jarvis-markdown .jarvis-mermaid-block .edgeLabel text,
        .jarvis-markdown .jarvis-mermaid-block .edgeLabel tspan,
        .jarvis-markdown .jarvis-mermaid-block .edgeLabel span { fill: #38bdf8 !important; color: #38bdf8 !important; font-size: 9.5px !important; font-weight: 500 !important; font-family: monospace !important; }
        .jarvis-markdown .jarvis-mermaid-loading { font-size: 11px; color: rgba(0, 243, 255, 0.6); font-family: monospace; }
        .jarvis-modal-svg-wrap svg { max-width: none !important; height: auto; }
      `}</style>
      {/* Fullscreen Interactive Flow Diagram Canvas Modal */}
      {expandedMermaidCode && (
        <MermaidFullscreenModal
          code={expandedMermaidCode}
          onClose={() => setExpandedMermaidCode(null)}
        />
      )}
    </>
  );
};

export default JarvisAI;
