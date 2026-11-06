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
  CopyPlus,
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
  Download,
  PanelLeft,
  Folder,
  Edit2,
  Image as ImageIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/db';
import {
  compressImage,
  extractImagesFromClipboard,
  formatBytes,
} from '@/lib/imageCompressor';
import {
  sendChatMessage,
  checkBackendHealth,
  SUGGESTED_PROMPTS,
  type ChatMessage,
  type BackendHealth,
} from '@/lib/ai';
import {
  chatStorage,
  type ChatFolder,
  type ChatSession,
  type UIMessage,
} from '@/lib/chatStorage';
import JarvisChatSidebar from './JarvisChatSidebar';
import {
  JarvisModelSelectorModal,
  type JarvisModel,
  getStoredJarvisModels,
  getStoredActiveModelId,
  setStoredActiveModelId,
} from './JarvisModelSelectorModal';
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
        `<div class="jarvis-mermaid-container"><div class="jarvis-mermaid-header"><div class="jarvis-mermaid-header-title"><span class="jarvis-mermaid-pulse-dot"></span><span>◈ NEURAL FLOW TOPOLOGY</span></div><button type="button" class="jarvis-mermaid-expand-btn" data-mermaid-code="${encoded}" title="Zoom, pan, and expand diagram"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg><span>EXPAND FULL VIEW</span></button></div><div class="jarvis-mermaid-block" data-mermaid="${encoded}"><div class="jarvis-mermaid-loading">Rendering flow diagram...</div></div></div>`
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

// ─── Fullscreen Mermaid Flow Diagram Canvas Modal ─────────────────────────────

function MermaidFullscreenModal({
  code,
  onClose,
}: {
  code: string;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(1.0);
  const [fitZoom, setFitZoom] = useState(1.0);
  const [svgHtml, setSvgHtml] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPanning, setIsPanning] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [copySuccess, setCopySuccess] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const startPanRef = useRef({ startX: 0, startY: 0, initialX: 0, initialY: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);

  // Auto-fit calculation helper based on diagram natural viewBox vs modal canvas
  const calculateFitScale = (svgText: string): number => {
    try {
      const canvas = canvasRef.current;
      const canvasW = (canvas?.clientWidth || window.innerWidth * 0.85) - 96;
      const canvasH = (canvas?.clientHeight || window.innerHeight * 0.75) - 96;

      // Extract viewBox from SVG text
      const vbMatch = svgText.match(/viewBox=["']([0-9.\s,-]+)["']/i);
      let diagW = 1200;
      let diagH = 600;

      if (vbMatch && vbMatch[1]) {
        const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          diagW = parts[2];
          diagH = parts[3];
        }
      } else {
        // Fallback: search for style="max-width: Xpx;" or width="X"
        const maxWMatch = svgText.match(/max-width:\s*([0-9.]+)px/i);
        if (maxWMatch && Number(maxWMatch[1]) > 0) {
          diagW = Number(maxWMatch[1]);
        }
      }

      const scaleX = canvasW / diagW;
      const scaleY = canvasH / diagH;
      let fit = Math.min(scaleX, scaleY);

      // Bound fit: don't over-inflate small diagrams, but ensure legible size
      fit = Math.min(fit, 1.4);
      fit = Math.max(fit, 0.25);
      return Number(fit.toFixed(2));
    } catch {
      return 0.85;
    }
  };

  useEffect(() => {
    let isMounted = true;
    const renderSvg = async () => {
      try {
        setIsLoading(true);
        const id = `mermaid-modal-${Date.now()}`;
        const { svg } = await mermaid.render(id, code);
        if (isMounted) {
          // Ensure SVG has explicit natural dimensions from viewBox for 1:1 true scale
          const vbMatch = svg.match(/viewBox=["']([0-9.\s,-]+)["']/i);
          let preparedSvg = svg;
          if (vbMatch && vbMatch[1]) {
            const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
            if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
              const naturalW = parts[2];
              const naturalH = parts[3];
              preparedSvg = preparedSvg.replace(/<svg\s([^>]*)width=["'][^"']*["']/i, `<svg $1width="${naturalW}"`);
              if (!preparedSvg.includes(`height="`)) {
                preparedSvg = preparedSvg.replace(/<svg\s/i, `<svg height="${naturalH}" `);
              }
            }
          }
          setSvgHtml(preparedSvg);
          const computedFit = calculateFitScale(preparedSvg);
          setFitZoom(computedFit);
          setZoom(computedFit);
          setPan({ x: 0, y: 0 });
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

  // Smooth Mouse Wheel Zoom In / Zoom Out (Support up to 500% / 5.0)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      setZoom(z => Math.max(0.1, Math.min(5.0, Number((z + delta).toFixed(2)))));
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
    } catch { }
  };

  // High-Resolution Snapshot Export (Copy to Clipboard or Save PNG to folder)
  const exportDiagramSnapshot = async (action: 'copy' | 'download') => {
    try {
      setIsExporting(true);
      const svgEl = canvasRef.current?.querySelector('svg');
      if (!svgEl) {
        toast.error('Diagram SVG element not found');
        setIsExporting(false);
        return;
      }

      // 1. Clone the SVG and sanitize all foreignObject elements to avoid canvas tainting
      const clonedSvg = svgEl.cloneNode(true) as SVGSVGElement;
      clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

      // 2. Measure true bounding box of the diagram content with generous margin so nothing is cropped
      let minX = 0;
      let minY = 0;
      let width = 1400;
      let height = 800;

      try {
        const bbox = svgEl.getBBox();
        if (bbox.width > 0 && bbox.height > 0) {
          const margin = 40;
          minX = Math.floor(bbox.x - margin);
          minY = Math.floor(bbox.y - margin);
          width = Math.ceil(bbox.width + margin * 2);
          height = Math.ceil(bbox.height + margin * 2);
        }
      } catch {
        const vb = svgEl.getAttribute('viewBox');
        if (vb) {
          const parts = vb.split(/[\s,]+/).map(Number);
          if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
            const margin = 40;
            minX = Math.floor(parts[0] - margin);
            minY = Math.floor(parts[1] - margin);
            width = Math.ceil(parts[2] + margin * 2);
            height = Math.ceil(parts[3] + margin * 2);
          }
        }
      }

      // Ultra-HD crisp scaling: guarantees minimum 3600px canvas dimension for razor-sharp vector density
      const targetScale = Math.max(3.5, Math.min(8.0, Math.ceil(3600 / Math.max(width, 350))));
      const exportWidth = Math.round(width * targetScale);
      const exportHeight = Math.round(height * targetScale);

      clonedSvg.setAttribute('viewBox', `${minX} ${minY} ${width} ${height}`);
      clonedSvg.setAttribute('width', `${exportWidth}`);
      clonedSvg.setAttribute('height', `${exportHeight}`);

      // 3. Inline computed styles from live DOM into cloned elements so theme colors & borders are exact
      const origElements = Array.from(svgEl.querySelectorAll('*'));
      const cloneElements = Array.from(clonedSvg.querySelectorAll('*'));
      for (let i = 0; i < origElements.length && i < cloneElements.length; i++) {
        const orig = origElements[i] as HTMLElement | SVGElement;
        const clone = cloneElements[i] as HTMLElement | SVGElement;
        try {
          const comp = window.getComputedStyle(orig);
          if (comp.fill && comp.fill !== 'none') clone.style.fill = comp.fill;
          if (comp.stroke && comp.stroke !== 'none') clone.style.stroke = comp.stroke;
          if (comp.strokeWidth) clone.style.strokeWidth = comp.strokeWidth;
          if (comp.color) clone.style.color = comp.color;
          if (comp.fontFamily) clone.style.fontFamily = comp.fontFamily;
          if (comp.fontSize) clone.style.fontSize = comp.fontSize;
          if (comp.fontWeight) clone.style.fontWeight = comp.fontWeight;
        } catch { }
      }

      // 4. Transform foreignObject nodes into clean SVG <text> with <tspan> lines
      const clonedForeignObjects = Array.from(clonedSvg.querySelectorAll('foreignObject'));
      const origForeignObjects = Array.from(svgEl.querySelectorAll('foreignObject'));

      clonedForeignObjects.forEach((fo, foIndex) => {
        const foX = parseFloat(fo.getAttribute('x') || '0');
        const foY = parseFloat(fo.getAttribute('y') || '0');
        const foW = parseFloat(fo.getAttribute('width') || '100');
        const foH = parseFloat(fo.getAttribute('height') || '40');

        const parentNode = fo.closest('.node');
        const isDiamond =
          parentNode?.querySelector('polygon') !== null ||
          parentNode?.classList.contains('decision') ||
          parentNode?.classList.contains('diamond');

        // 1. First, check if the live DOM has visual line breaks via innerText
        const origFo = origForeignObjects[foIndex];
        let lines: string[] = [];

        if (origFo) {
          const liveText = (origFo as unknown as HTMLElement).innerText || '';
          if (liveText.includes('\n')) {
            lines = liveText.split('\n').map((s) => s.trim()).filter(Boolean);
          }
        }

        // 2. If no innerText lines, extract from HTML structure (<br>, div, p)
        if (lines.length === 0) {
          const temp = fo.cloneNode(true) as HTMLElement;
          temp.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
          temp.querySelectorAll('div, p, li').forEach((el) => {
            el.prepend('\n');
            el.append('\n');
          });
          lines = (temp.textContent || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
        }

        if (lines.length === 0) lines = [''];

        // 3. Smart Word-Wrapping
        const charWidthEst = isDiamond ? 5.8 : 6.4;
        const paddingOffset = isDiamond ? 28 : 16;
        const maxChars = Math.max(10, Math.floor((foW - paddingOffset) / charWidthEst));

        const wrappedLines: string[] = [];
        for (const line of lines) {
          if (line.length <= maxChars) {
            wrappedLines.push(line);
          } else {
            const words = line.split(/(\s+|\/)/).filter(Boolean);
            let cur = '';
            for (const word of words) {
              if (!cur) {
                cur = word.trim();
              } else if ((cur + ' ' + word).trim().length <= maxChars) {
                cur = (cur + (word === '/' ? '' : ' ') + word).trim();
              } else {
                if (cur) wrappedLines.push(cur);
                cur = word.trim();
              }
            }
            if (cur) wrappedLines.push(cur);
          }
        }

        const finalLines = wrappedLines.length > 0 ? wrappedLines : lines;
        // Large, crisp, bold typography: 14px for regular nodes, 12.5px for diamonds
        const fontSize = isDiamond ? (finalLines.length > 2 ? 11.5 : 12.5) : 14;
        const lineHeight = isDiamond ? 15 : 17;
        const totalHeight = finalLines.length * lineHeight;
        const startY = Math.round(foY + (foH - totalHeight) / 2 + lineHeight * 0.72);

        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', `${foX + foW / 2}`);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('fill', '#ffffff');
        text.setAttribute('font-family', 'Inter, system-ui, -apple-system, sans-serif');
        text.setAttribute('font-size', `${fontSize}px`);
        text.setAttribute('font-weight', '700');
        text.setAttribute('letter-spacing', '0.015em');

        finalLines.forEach((lineText, idx) => {
          const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
          tspan.setAttribute('x', `${foX + foW / 2}`);
          tspan.setAttribute('y', `${startY + idx * lineHeight}`);
          tspan.textContent = lineText;
          text.appendChild(tspan);
        });

        g.appendChild(text);
        fo.parentNode?.replaceChild(g, fo);
      });

      const svgData = new XMLSerializer().serializeToString(clonedSvg);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const blobURL = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.crossOrigin = 'anonymous';

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to rasterize diagram SVG'));
        img.src = blobURL;
      });

      // 5. Draw to high-resolution canvas at native vector scale (crystal clear 4K quality)
      const canvas = document.createElement('canvas');
      canvas.width = exportWidth;
      canvas.height = exportHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context not available');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Theme background
      ctx.fillStyle = '#050c18';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle cyan grid lines scaled to high resolution
      ctx.strokeStyle = 'rgba(0, 243, 255, 0.05)';
      ctx.lineWidth = Math.max(1, Math.round(targetScale * 0.4));
      const gridSpacing = 40 * targetScale;
      for (let x = 0; x < canvas.width; x += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Draw diagram filling the entire canvas exactly at 1:1 crispness
      ctx.drawImage(img, 0, 0, exportWidth, exportHeight);
      URL.revokeObjectURL(blobURL);

      // Convert canvas to image/png Blob
      const blob: Blob | null = await new Promise((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/png', 1.0);
      });

      if (!blob) {
        throw new Error('Canvas export produced null image blob');
      }

      if (action === 'copy') {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob })
          ]);
          setCopySuccess(true);
          toast.success('Snapshot copied! Press Ctrl+V to paste the image.');
          setTimeout(() => setCopySuccess(false), 2400);
        } catch (clipErr) {
          console.error('Clipboard image write error, falling back:', clipErr);
          await navigator.clipboard.writeText(svgData);
          setCopySuccess(true);
          toast.success('SVG copied to clipboard! (Clipboard image permission restricted)');
          setTimeout(() => setCopySuccess(false), 2400);
        }
      } else {
        const fileName = `jarvis-flow-diagram-${Date.now()}.png`;

        // 1. Native Save-As File Picker (opens folder browser dialog in Chrome/Edge)
        if ('showSaveFilePicker' in window) {
          try {
            const handle = await (window as any).showSaveFilePicker({
              suggestedName: fileName,
              types: [
                {
                  description: 'PNG Image (*.png)',
                  accept: { 'image/png': ['.png'] },
                },
              ],
            });
            const writable = await handle.createWritable();
            await writable.write(blob);
            await writable.close();
            toast.success('Diagram snapshot saved to folder!');
            return;
          } catch (pickerErr: any) {
            if (pickerErr.name === 'AbortError') {
              return;
            }
            console.warn('File picker error, falling back to download:', pickerErr);
          }
        }

        // 2. Standard browser download anchor fallback
        const a = document.createElement('a');
        a.download = fileName;
        const dlUrl = URL.createObjectURL(blob);
        a.href = dlUrl;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(dlUrl), 5000);
        toast.success('Diagram download started!');
      }
    } catch (err: any) {
      console.error('Failed to export diagram snapshot:', err);
      toast.error(`Snapshot export failed: ${err.message || String(err)}`);
    } finally {
      setIsExporting(false);
    }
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

          {/* Canvas Controls: Snapshot, Zoom (up to 500%), & Close */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Snapshot Actions */}
            <div className="flex items-center bg-muted/20 border border-neon-cyan/30 rounded-lg p-0.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => exportDiagramSnapshot('copy')}
                disabled={isExporting}
                className="px-2.5 py-1 flex items-center gap-1.5 hover:text-neon-cyan transition-colors cursor-pointer text-muted-foreground disabled:opacity-50"
                title="Copy diagram image to clipboard (press Ctrl+V anywhere to paste)"
              >
                {copySuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-neon-cyan animate-in zoom-in-50" />
                    <span className="text-neon-cyan font-bold">COPIED!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{isExporting ? 'PROCESSING...' : 'COPY IMAGE'}</span>
                  </>
                )}
              </button>

              <div className="w-[1px] h-3.5 bg-neon-cyan/20 my-auto" />

              <button
                type="button"
                onClick={() => exportDiagramSnapshot('download')}
                disabled={isExporting}
                className="px-2.5 py-1 flex items-center gap-1.5 hover:text-neon-cyan transition-colors cursor-pointer text-muted-foreground disabled:opacity-50"
                title="Save diagram image (opens folder picker to save PNG)"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isExporting ? 'SAVING...' : 'SAVE PNG'}</span>
              </button>
            </div>

            {/* Zoom Controls: Up to 500% & Auto-Fit */}
            <div className="flex items-center bg-muted/20 border border-neon-cyan/30 rounded-lg p-0.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => setZoom(z => Math.max(0.1, Number((z - 0.1).toFixed(2))))}
                className="px-2 py-1 hover:text-neon-cyan transition-colors cursor-pointer"
                title="Zoom Out"
              >
                －
              </button>
              <button
                type="button"
                onClick={() => { setZoom(fitZoom); setPan({ x: 0, y: 0 }); }}
                className="px-2 py-1 text-neon-cyan hover:underline cursor-pointer min-w-[54px] text-center"
                title={`Click to Reset to Diagram Auto-Fit (${Math.round(fitZoom * 100)}%)`}
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom(z => Math.min(5.0, Number((z + 0.1).toFixed(2))))}
                className="px-2 py-1 hover:text-neon-cyan transition-colors cursor-pointer"
                title="Zoom In (Up to 500%)"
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
          className={`flex-1 overflow-hidden relative select-none flex items-center justify-center p-6 ${isPanning ? 'cursor-grabbing' : 'cursor-grab'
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
            <span>🖱️ SCROLL TO ZOOM (10%–500%)</span>
            <span>•</span>
            <span>DRAG TO PAN</span>
            <span>•</span>
            <span>SNAPSHOT & SAVE ABOVE</span>
            <span>•</span>
            <span>ESC TO CLOSE</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export interface WindowInstance {
  id: string;
  initialX: number;
  initialY: number;
  initialWidth: number;
  initialHeight: number;
  initialSessionId?: string;
  initialModelId?: string;
  zIndex: number;
}

const MIN_PANEL_WIDTH = 120;
const MIN_PANEL_HEIGHT = 44;
const STORAGE_WINDOWS_KEY = 'jarvis-windows-instances-v1';

export const getSafeInitialDimensions = () => {
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const width = Math.min(540, Math.max(MIN_PANEL_WIDTH, vw - 48));
  // Keep ample breathing room so input and send button are completely visible
  const height = Math.min(600, Math.max(MIN_PANEL_HEIGHT, vh - 100));
  return { width, height };
};

export const getSafeInitialPosition = (width: number, height: number, cascadeIndex = 0) => {
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  let y = vh - height - 32 - (cascadeIndex * 36);
  let x = vw - width - 24 - (cascadeIndex * 36);
  if (y < 16) y = 16;
  if (x < 16) x = 16;
  return { x, y };
};

export const loadStoredWindows = (): WindowInstance[] => {
  try {
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const raw = localStorage.getItem(STORAGE_WINDOWS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item, idx) => {
          // Keep user's exact chosen width and height (never shrink or reset)
          const width = Math.max(MIN_PANEL_WIDTH, Number(item.initialWidth) || DEFAULT_PANEL_WIDTH);
          const height = Math.max(MIN_PANEL_HEIGHT, Number(item.initialHeight) || DEFAULT_PANEL_HEIGHT);

          // Allow positioning at extreme corners & partially offscreen just like native Windows desktop apps
          const minX = -width + 80;
          const maxX = vw - 80;
          const minY = 0;
          const maxY = vh - 44;

          let x = typeof item.initialX === 'number' ? item.initialX : vw - width - 24;
          let y = typeof item.initialY === 'number' ? item.initialY : vh - height - 32;

          x = Math.max(minX, Math.min(x, maxX));
          y = Math.max(minY, Math.min(y, maxY));

          return {
            id: item.id || `window-${idx + 1}`,
            initialX: x,
            initialY: y,
            initialWidth: width,
            initialHeight: height,
            initialSessionId: item.initialSessionId,
            zIndex: 70 + idx,
          };
        });
      }
    }

    // Fallback to legacy single-window stored size & pos
    const legacySizeRaw = localStorage.getItem('jarvis-panel-size');
    const legacyPosRaw = localStorage.getItem('jarvis-panel-position');
    let width = DEFAULT_PANEL_WIDTH;
    let height = DEFAULT_PANEL_HEIGHT;

    if (legacySizeRaw) {
      try {
        const sz = JSON.parse(legacySizeRaw);
        if (sz.width && sz.height) {
          width = Math.max(MIN_PANEL_WIDTH, Number(sz.width));
          height = Math.max(MIN_PANEL_HEIGHT, Number(sz.height));
        }
      } catch { }
    }

    let x = Math.max(16, vw - width - 24);
    let y = Math.max(16, vh - height - 32);

    if (legacyPosRaw) {
      try {
        const ps = JSON.parse(legacyPosRaw);
        if (typeof ps.x === 'number' && typeof ps.y === 'number') {
          const minX = -width + 80;
          const maxX = vw - 80;
          x = Math.max(minX, Math.min(ps.x, maxX));
          y = Math.max(0, Math.min(ps.y, vh - 44));
        }
      } catch { }
    }

    return [
      {
        id: 'window-1',
        initialX: x,
        initialY: y,
        initialWidth: width,
        initialHeight: height,
        zIndex: 70,
      }
    ];
  } catch {
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
    return [
      {
        id: 'window-1',
        initialX: Math.max(16, vw - DEFAULT_PANEL_WIDTH - 24),
        initialY: Math.max(16, vh - DEFAULT_PANEL_HEIGHT - 32),
        initialWidth: DEFAULT_PANEL_WIDTH,
        initialHeight: DEFAULT_PANEL_HEIGHT,
        zIndex: 70,
      }
    ];
  }
};

const DEFAULT_PANEL_WIDTH = 540;
const DEFAULT_PANEL_HEIGHT = 600;

interface JarvisWindowPanelProps {
  instance: WindowInstance;
  windowIndex: number;
  totalWindows: number;
  isPinned: boolean;
  onTogglePin: () => void;
  onClone: (sourceGeo: { x: number; y: number; width: number; height: number; sessionId: string; modelId?: string }) => void;
  onClose: (windowId: string) => void;
  onFocus: (windowId: string) => void;
  onUpdateGeometry?: (windowId: string, geo: { x: number; y: number; width: number; height: number; sessionId?: string; modelId?: string }) => void;
  folders: ChatFolder[];
  sessions: ChatSession[];
  setFolders: React.Dispatch<React.SetStateAction<ChatFolder[]>>;
  setSessions: React.Dispatch<React.SetStateAction<ChatSession[]>>;
  selectedModel: JarvisModel;
  onOpenModelSelector: () => void;
  backendStatus: BackendHealth | null;
  pollBackend: () => Promise<BackendHealth>;
  labContextLoaded: boolean;
  labContextRef: React.MutableRefObject<any>;
  loadLabContext: () => Promise<void>;
  onOpenMermaid: (code: string) => void;
}

const JarvisWindowPanel: React.FC<JarvisWindowPanelProps> = ({
  instance,
  windowIndex,
  totalWindows,
  isPinned,
  onTogglePin,
  onClone,
  onClose,
  onFocus,
  onUpdateGeometry,
  folders,
  sessions,
  setFolders,
  setSessions,
  selectedModel,
  onOpenModelSelector,
  backendStatus,
  pollBackend,
  labContextLoaded,
  labContextRef,
  loadLabContext,
  onOpenMermaid,
}) => {
  const [showSidebar, setShowSidebar] = useState(() => {
    if (totalWindows > 1) return false;
    const saved = localStorage.getItem('jarvis-show-sidebar');
    return saved !== null ? saved === 'true' : true;
  });
  const [showStackDrawer, setShowStackDrawer] = useState(false);
  const [expandedSearchesMsgId, setExpandedSearchesMsgId] = useState<string | null>(null);

  useEffect(() => {
    if (totalWindows <= 1) {
      localStorage.setItem('jarvis-show-sidebar', String(showSidebar));
    }
  }, [showSidebar, totalWindows]);

  const [panelSize, setPanelSize] = useState<{ width: number; height: number }>({
    width: instance.initialWidth || DEFAULT_PANEL_WIDTH,
    height: instance.initialHeight || DEFAULT_PANEL_HEIGHT,
  });

  const [isMaximized, setIsMaximized] = useState(false);
  const [restoreSize, setRestoreSize] = useState<{ width: number; height: number } | null>(null);
  const [isResizing, setIsResizing] = useState(false);

  // Position State: Drag to Anywhere (allows dragging beyond edges like desktop OS windows)
  const [position, setPosition] = useState<{ x: number; y: number }>({
    x: instance.initialX,
    y: instance.initialY,
  });
  const [isDragging, setIsDragging] = useState(false);

  // Keep latest refs for saving on drag / resize end
  const latestPositionRef = useRef(position);
  latestPositionRef.current = position;
  const latestPanelSizeRef = useRef(panelSize);
  latestPanelSizeRef.current = panelSize;

  useEffect(() => {
    if (!isMaximized) {
      if (totalWindows <= 1) {
        localStorage.setItem('jarvis-panel-size', JSON.stringify(panelSize));
      }
      onUpdateGeometry?.(instance.id, {
        x: position.x,
        y: position.y,
        width: panelSize.width,
        height: panelSize.height,
      });
    }
  }, [panelSize.width, panelSize.height, isMaximized]);

  useEffect(() => {
    if (!isMaximized && !isDragging) {
      if (totalWindows <= 1) {
        localStorage.setItem('jarvis-panel-position', JSON.stringify(position));
      }
      onUpdateGeometry?.(instance.id, {
        x: position.x,
        y: position.y,
        width: panelSize.width,
        height: panelSize.height,
      });
    }
  }, [position.x, position.y, isMaximized, isDragging]);

  // Keep panel within reachable bounds on window resize
  useEffect(() => {
    const handleWindowResize = () => {
      setPosition(prev => {
        const minX = -panelSize.width + 100;
        const maxX = window.innerWidth - 100;
        const minY = 0;
        const maxY = window.innerHeight - 44;
        return {
          x: Math.max(minX, Math.min(prev.x, maxX)),
          y: Math.max(minY, Math.min(prev.y, maxY)),
        };
      });
    };
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, [panelSize.width, panelSize.height]);

  const activeWidth = isMaximized
    ? Math.min(1400, window.innerWidth - 32)
    : panelSize.width;

  const activeHeight = isMaximized
    ? Math.min(window.innerHeight - 40, 1000)
    : panelSize.height;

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

      // Allow dragging off-screen beyond viewport edges like a native desktop window application,
      // keeping at least 100px horizontally and top titlebar (44px) accessible so it is always grabbable
      const minX = -activeWidth + 100;
      const maxX = window.innerWidth - 100;
      const minY = 0;
      const maxY = window.innerHeight - 44;

      const newX = Math.max(minX, Math.min(startPosX + deltaX, maxX));
      const newY = Math.max(minY, Math.min(startPosY + deltaY, maxY));

      setPosition({ x: Math.round(newX), y: Math.round(newY) });
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      onUpdateGeometry?.(instance.id, {
        x: latestPositionRef.current.x,
        y: latestPositionRef.current.y,
        width: latestPanelSizeRef.current.width,
        height: latestPanelSizeRef.current.height,
        sessionId: activeSessionIdRef.current,
      });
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

      const MAX_PANEL_WIDTH = 2000;
      const MAX_PANEL_HEIGHT = 1600;

      // Horizontal adjustments
      if (direction === 'e' || direction === 'se' || direction === 'ne') {
        newWidth = Math.max(MIN_PANEL_WIDTH, Math.min(startWidth + deltaX, MAX_PANEL_WIDTH));
      } else if (direction === 'w' || direction === 'sw' || direction === 'nw') {
        const potentialWidth = startWidth - deltaX;
        const boundedWidth = Math.max(MIN_PANEL_WIDTH, Math.min(potentialWidth, MAX_PANEL_WIDTH));
        newWidth = boundedWidth;
        newPosX = startPosX + (startWidth - boundedWidth);
      }

      // Vertical adjustments
      if (direction === 's' || direction === 'se' || direction === 'sw') {
        newHeight = Math.max(MIN_PANEL_HEIGHT, Math.min(startHeight + deltaY, MAX_PANEL_HEIGHT));
      } else if (direction === 'n' || direction === 'ne' || direction === 'nw') {
        const potentialHeight = startHeight - deltaY;
        const boundedHeight = Math.max(MIN_PANEL_HEIGHT, Math.min(potentialHeight, MAX_PANEL_HEIGHT));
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
      onUpdateGeometry?.(instance.id, {
        x: latestPositionRef.current.x,
        y: latestPositionRef.current.y,
        width: latestPanelSizeRef.current.width,
        height: latestPanelSizeRef.current.height,
        sessionId: activeSessionIdRef.current,
      });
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
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const newWidth = Math.min(panelSize.width + 60, Math.min(vw - 32, 2000));
    const newHeight = Math.min(panelSize.height + 60, Math.min(vh - 32, 1600));
    setPanelSize({ width: newWidth, height: newHeight });
    setPosition(prev => {
      let newY = prev.y;
      if (newY + newHeight > vh - 16) {
        newY = Math.max(16, vh - newHeight - 32);
      }
      return { x: prev.x, y: newY };
    });
  };

  const handleDecreaseSize = () => {
    if (isMaximized) {
      setIsMaximized(false);
      return;
    }
    const newWidth = Math.max(panelSize.width - 60, MIN_PANEL_WIDTH);
    const newHeight = Math.max(panelSize.height - 60, MIN_PANEL_HEIGHT);
    setPanelSize({ width: newWidth, height: newHeight });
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
    setShowRoutingMenu(false);
  }, []);

  const toggleSessionsDrawer = useCallback(() => {
    setShowSidebar(prev => !prev);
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

  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    if (instance.initialSessionId) return instance.initialSessionId;
    try {
      const lastActive = localStorage.getItem('jarvis-active-session-id');
      if (lastActive) return lastActive;
    } catch { }
    return sessions[0]?.id || 'session-default';
  });

  const activeSessionIdRef = useRef(activeSessionId);
  activeSessionIdRef.current = activeSessionId;

  useEffect(() => {
    if (activeSessionId) {
      if (totalWindows <= 1) {
        localStorage.setItem('jarvis-active-session-id', activeSessionId);
      }
      onUpdateGeometry?.(instance.id, {
        x: position.x,
        y: position.y,
        width: panelSize.width,
        height: panelSize.height,
        sessionId: activeSessionId,
      });
    }
  }, [activeSessionId]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Multimodal Vision State
  interface AttachedImage {
    id: string;
    dataUrl: string;
    name: string;
    size: string;
  }
  const [attachedImages, setAttachedImages] = useState<AttachedImage[]>([]);
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [selectedEnlargeImage, setSelectedEnlargeImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processImageFiles = async (files: File[]) => {
    if (!files || files.length === 0) return;
    setIsCompressingImage(true);
    try {
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          toast.error(`"${file.name}" is not an image file.`);
          continue;
        }
        const compressed = await compressImage(file);
        const newImg: AttachedImage = {
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          dataUrl: compressed.dataUrl,
          name: compressed.fileName,
          size: formatBytes(compressed.compressedSize),
        };
        setAttachedImages(prev => [...prev, newImg]);
      }
    } catch (err: any) {
      toast.error(`Failed to process image: ${err.message || 'Unknown error'}`);
    } finally {
      setIsCompressingImage(false);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const imageFiles = extractImagesFromClipboard(e);
    if (imageFiles.length > 0) {
      e.preventDefault();
      await processImageFiles(imageFiles);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      processImageFiles(files);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveAttachedImage = (id: string) => {
    setAttachedImages(prev => prev.filter(img => img.id !== id));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
      if (files.length > 0) {
        await processImageFiles(files);
      }
    }
  };

  const handleChatAreaClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;

    // Check for "Expand Full View" button
    const btn = target.closest<HTMLElement>('.jarvis-mermaid-expand-btn, .jarvis-mermaid-overlay-btn');
    if (btn) {
      e.preventDefault();
      e.stopPropagation();
      const code = decodeURIComponent(btn.getAttribute('data-mermaid-code') || '');
      if (code) {
        onOpenMermaid(code);
      }
    }
  }, [onOpenMermaid]);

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

  // Active session and its folder
  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];
  const activeFolder = folders.find(f => f.id === activeSession?.folderId);
  const messages = activeSession?.messages || [];

  // Sync active id to localStorage if primary window
  useEffect(() => {
    if (totalWindows <= 1) {
      localStorage.setItem('jarvis-active-session-id', activeSessionId);
    }
  }, [activeSessionId, totalWindows]);

  const updateActiveMessages = useCallback((updater: (prev: UIMessage[]) => UIMessage[]) => {
    setSessions(prev => {
      const targetId = activeSession?.id || 'session-default';
      const updated = prev.map(s => {
        if (s.id === targetId) {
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
      });
      chatStorage.saveSessions(updated);
      return updated;
    });
  }, [activeSession?.id, setSessions]);

  // When active session changes or window mounts, scroll to bottom
  useEffect(() => {
    scrollToBottom('auto');
    const t1 = setTimeout(() => scrollToBottom('auto'), 40);
    const t2 = setTimeout(() => scrollToBottom('auto'), 120);
    const t3 = setTimeout(() => scrollToBottom('auto'), 260);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [activeSessionId, scrollToBottom]);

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

  const handleNewChat = (folderId: string | null = null) => {
    const newSession = chatStorage.createSession('New Chat', folderId);
    setSessions(chatStorage.getSessions());
    setActiveSessionId(newSession.id);
    if (activeWidth < 680) {
      setShowSidebar(false);
    }
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const handleDeleteSession = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    chatStorage.deleteSession(id);
    const remaining = chatStorage.getSessions();
    setSessions(remaining);
    if (activeSessionId === id) {
      setActiveSessionId(remaining[0]?.id || 'session-default');
    }
  };

  const handleRenameSession = (id: string, newTitle: string) => {
    chatStorage.updateSession(id, { title: newTitle });
    setSessions(chatStorage.getSessions());
  };

  const handleMoveSession = (sessionId: string, targetFolderId: string | null) => {
    chatStorage.moveSession(sessionId, targetFolderId);
    setSessions(chatStorage.getSessions());
    toast.success(targetFolderId ? 'Moved to folder' : 'Moved to unfiled chats');
  };

  const handleTogglePinSession = (sessionId: string) => {
    const s = sessions.find(item => item.id === sessionId);
    if (s) {
      chatStorage.updateSession(sessionId, { isPinned: !s.isPinned });
      setSessions(chatStorage.getSessions());
    }
  };

  const handleCreateFolder = (name: string, icon?: string) => {
    chatStorage.createFolder(name, icon);
    setFolders(chatStorage.getFolders());
    toast.success(`Folder "${name}" created`);
  };

  const handleRenameFolder = (folderId: string, newName: string) => {
    chatStorage.updateFolder(folderId, { name: newName });
    setFolders(chatStorage.getFolders());
    toast.success('Folder renamed');
  };

  const handleDeleteFolder = (folderId: string, deleteChats: boolean) => {
    chatStorage.deleteFolder(folderId, deleteChats);
    setFolders(chatStorage.getFolders());
    setSessions(chatStorage.getSessions());
    toast.success('Folder removed');
  };

  // Header chat title rename state
  const [isEditingHeaderTitle, setIsEditingHeaderTitle] = useState(false);
  const [headerTitleInput, setHeaderTitleInput] = useState('');

  const handleStartHeaderRename = () => {
    setIsEditingHeaderTitle(true);
    setHeaderTitleInput(activeSession?.title || 'Current Mission');
  };

  const handleCommitHeaderRename = () => {
    if (headerTitleInput.trim() && activeSession) {
      handleRenameSession(activeSession.id, headerTitleInput.trim());
    }
    setIsEditingHeaderTitle(false);
  };

  const handleSend = async (text?: string) => {
    const rawText = (text || input).trim();
    const hasImages = attachedImages.length > 0;
    if ((!rawText && !hasImages) || isLoading) return;

    const messageText = rawText || 'Analyze this image and explain the architecture and key components.';
    const messageImages = attachedImages.map(img => img.dataUrl);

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
      images: messageImages.length > 0 ? messageImages : undefined,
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
    setAttachedImages([]);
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
        .map(m => ({ role: m.role, content: m.content, images: m.images }));
      chatHistory.push({
        role: 'user',
        content: messageText,
        images: messageImages.length > 0 ? messageImages : undefined,
      });

      let capturedRouting: any = null;
      let capturedToolEvent: any = null;

      const sendOptions: any = {
        model: selectedModel.id || backendStatus?.model,
        provider: backendStatus?.provider,
        images: messageImages.length > 0 ? messageImages : undefined,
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

  return (
    <motion.div
      id={`jarvis-ai-panel-${instance.id}`}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      onPointerDownCapture={() => onFocus(instance.id)}
      className="fixed flex flex-col rounded-2xl shadow-2xl"
      style={{
        zIndex: instance.zIndex,
        left: isMaximized ? '16px' : `${position.x}px`,
        top: isMaximized ? '16px' : `${position.y}px`,
        width: `${activeWidth}px`,
        height: `${activeHeight}px`,
        maxWidth: isMaximized ? 'calc(100vw - 32px)' : 'none',
        maxHeight: isMaximized ? 'calc(100vh - 32px)' : 'none',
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
                {totalWindows > 1 && (
                  <span
                    className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-neon-cyan/15 text-neon-cyan border border-neon-cyan/30 flex items-center gap-0.5"
                    title={`Window ${windowIndex} of ${totalWindows}`}
                  >
                    <span>#{windowIndex}</span>
                  </span>
                )}
                <div className="flex items-center text-muted-foreground/35 hover:text-neon-cyan transition-colors" title="Drag to move JARVIS">
                  <GripHorizontal className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Right: Header Action Buttons (Clone, Pin, Size, Sessions, New, Clear, Close) */}
            <div className="flex items-center gap-1 flex-shrink-0" data-no-drag>
              {/* Clone Window (Multi-Instance) */}
              <button
                onClick={() =>
                  onClone({
                    x: position.x,
                    y: position.y,
                    width: activeWidth,
                    height: activeHeight,
                    sessionId: activeSessionId,
                    modelId: selectedModel.id,
                  })
                }
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-neon-cyan/20 text-muted-foreground hover:text-neon-cyan transition-colors cursor-pointer"
                title="Clone Window: Open another independent JARVIS window"
              >
                <CopyPlus className="w-3.5 h-3.5" />
              </button>

              {/* Pin / Stay Open across all navigation in Papul Lab */}
              <button
                onClick={onTogglePin}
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

              {/* Sessions & Folders Sidebar toggle */}
              <button
                onClick={toggleSessionsDrawer}
                className={`w-7 h-7 rounded-lg flex items-center justify-center hover:bg-muted/30 transition-colors cursor-pointer ${showSidebar ? 'text-neon-cyan bg-neon-cyan/15 border border-neon-cyan/30 shadow-[0_0_8px_rgba(0,243,255,0.2)]' : 'text-muted-foreground hover:text-foreground'
                  }`}
                title={showSidebar ? 'Hide Sessions & Folders' : 'Show Sessions & Folders'}
              >
                <PanelLeft className="w-3.5 h-3.5" />
              </button>

              {/* New chat */}
              <button
                onClick={() => handleNewChat(null)}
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

              {/* Close Button: Closes this specific window */}
              <button
                onClick={() => {
                  setShowStackDrawer(false);
                  setShowRoutingMenu(false);
                  onClose(instance.id);
                }}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-500/20 text-muted-foreground hover:text-red-400 transition-colors cursor-pointer"
                title={totalWindows > 1 ? `Close Window #${windowIndex}` : "Close JARVIS"}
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

              {/* Active Model Selector Button */}
              <button
                type="button"
                onClick={onOpenModelSelector}
                className="text-[8.5px] tech-readout text-red-400 bg-red-950/40 hover:bg-red-950/70 border border-red-500/50 hover:border-red-400 shadow-[0_0_10px_rgba(239,68,68,0.25)] px-2 py-0.5 rounded flex items-center gap-1.5 font-mono tracking-wider flex-shrink-0 cursor-pointer transition-all group active:scale-[0.98]"
                title="Click to select or configure AI Models (OpenRouter)"
              >
                <svg className="w-2.5 h-2.5 flex-shrink-0 group-hover:scale-110 transition-transform drop-shadow-[0_0_6px_rgba(0,243,255,0.8)]" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" stroke="#00f3ff" strokeOpacity="0.9" />
                  <circle cx="12" cy="12" r="7.5" stroke="#38bdf8" strokeOpacity="0.6" strokeWidth="1" />
                  <path d="M12 2v2.5" stroke="#00f3ff" />
                  <path d="M12 19.5v2.5" stroke="#00f3ff" />
                  <path d="M2 12h2.5" stroke="#00f3ff" />
                  <path d="M19.5 12h2.5" stroke="#00f3ff" />
                  <polygon points="12,18 6.8,8.2 17.2,8.2" stroke="#00f3ff" strokeWidth="1.6" fill="#0891b2" fillOpacity="0.4" />
                  <polygon points="12,15.5 8.2,8.8 15.8,8.8" stroke="#ffffff" strokeWidth="1.2" fill="#ffffff" fillOpacity="0.95" />
                </svg>
                <span className="font-semibold text-red-400 truncate max-w-[130px]">
                  {selectedModel.name.toUpperCase()}
                </span>
                <ChevronDown className="w-2.5 h-2.5 text-red-400 opacity-70 group-hover:opacity-100 transition-opacity" />
              </button>

              {/* Routing Mode Selector */}
              <div className="relative flex-shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowRoutingMenu(prev => !prev);
                    setShowStackDrawer(false);
                    setShowSidebar(false);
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
                                setShowSidebar(false);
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

        {/* Main Body: 2-Pane Split (Wide >= 680px) or Single Pane with Slide-Over (Compact < 680px) */}
        <div className="flex-1 flex overflow-hidden min-h-0 relative">
          {/* Side-by-side Left Sidebar (Docked when wide & showSidebar) */}
          {showSidebar && activeWidth >= 680 && (
            <div className="w-64 border-r border-neon-cyan/15 flex-shrink-0 flex flex-col h-full bg-background/95 z-10 animate-in fade-in slide-in-from-left-2 duration-150">
              <JarvisChatSidebar
                folders={folders}
                sessions={sessions}
                activeSessionId={activeSessionId}
                onSelectSession={setActiveSessionId}
                onNewChat={handleNewChat}
                onCreateFolder={handleCreateFolder}
                onRenameFolder={handleRenameFolder}
                onDeleteFolder={handleDeleteFolder}
                onDeleteSession={handleDeleteSession}
                onRenameSession={handleRenameSession}
                onMoveSession={handleMoveSession}
                onTogglePinSession={handleTogglePinSession}
                isCompactMode={false}
              />
            </div>
          )}

          {/* Compact Slide-over Overlay Sidebar (When activeWidth < 680 & showSidebar) */}
          <AnimatePresence>
            {showSidebar && activeWidth < 680 && (
              <>
                <motion.div
                  key="sidebar-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => setShowSidebar(false)}
                  className="absolute inset-0 bg-black/60 backdrop-blur-xs z-30 cursor-pointer"
                />
                <motion.div
                  key="sidebar-drawer"
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ type: 'spring', damping: 26, stiffness: 320 }}
                  className="absolute top-0 bottom-0 left-0 w-72 max-w-[85%] z-40 shadow-2xl flex flex-col h-full border-r border-neon-cyan/30"
                >
                  <JarvisChatSidebar
                    folders={folders}
                    sessions={sessions}
                    activeSessionId={activeSessionId}
                    onSelectSession={setActiveSessionId}
                    onNewChat={handleNewChat}
                    onCreateFolder={handleCreateFolder}
                    onRenameFolder={handleRenameFolder}
                    onDeleteFolder={handleDeleteFolder}
                    onDeleteSession={handleDeleteSession}
                    onRenameSession={handleRenameSession}
                    onMoveSession={handleMoveSession}
                    onTogglePinSession={handleTogglePinSession}
                    onClose={() => setShowSidebar(false)}
                    isCompactMode={true}
                  />
                </motion.div>
              </>
            )}
          </AnimatePresence>

          {/* Right Pane: Chat Subheader Breadcrumb + Message Stream + Input */}
          <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-background/50">
            {/* Chat Session Sub-Header Breadcrumb */}
            <div className="px-3 py-1.5 border-b border-neon-cyan/10 bg-muted/10 flex items-center justify-between text-xs flex-shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={() => setShowSidebar(s => !s)}
                  className={`p-1 rounded-md transition-all cursor-pointer ${showSidebar ? 'text-neon-cyan bg-neon-cyan/15 border border-neon-cyan/30' : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
                    }`}
                  title={showSidebar ? 'Hide Sessions Sidebar' : 'Show Sessions & Folders'}
                >
                  <PanelLeft className="w-3.5 h-3.5" />
                </button>

                <div className="flex items-center gap-1.5 text-[11px] truncate">
                  {activeFolder ? (
                    <>
                      <span className="text-neon-cyan/80 font-medium flex items-center gap-1 truncate">
                        <Folder className="w-3 h-3 text-neon-cyan" />
                        {activeFolder.name}
                      </span>
                      <span className="text-muted-foreground/40 font-mono">/</span>
                    </>
                  ) : (
                    <>
                      <span className="text-muted-foreground/70 font-mono">CHATS</span>
                      <span className="text-muted-foreground/40 font-mono">/</span>
                    </>
                  )}
                  {isEditingHeaderTitle ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={headerTitleInput}
                        autoFocus
                        onChange={e => setHeaderTitleInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') handleCommitHeaderRename();
                          if (e.key === 'Escape') setIsEditingHeaderTitle(false);
                        }}
                        onBlur={handleCommitHeaderRename}
                        className="bg-muted/40 text-foreground px-1.5 py-0.5 rounded border border-neon-cyan/50 text-[11px] focus:outline-none min-w-[140px]"
                      />
                      <button
                        onClick={handleCommitHeaderRename}
                        className="text-neon-cyan hover:text-neon-cyan/80 p-0.5 cursor-pointer"
                        title="Save Title"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={handleStartHeaderRename}
                      className="group/title flex items-center gap-1 cursor-pointer hover:text-neon-cyan transition-colors"
                      title="Click to rename chat title"
                    >
                      <span className="text-foreground group-hover/title:text-neon-cyan font-medium truncate max-w-[200px]">
                        {activeSession?.title || 'Current Mission'}
                      </span>
                      <Edit2 className="w-2.5 h-2.5 opacity-0 group-hover/title:opacity-80 text-neon-cyan transition-opacity flex-shrink-0" />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <span className="text-[10px] font-mono text-muted-foreground/50">
                  {messages.length} msgs
                </span>
                <button
                  onClick={() => handleNewChat(activeFolder?.id || null)}
                  className="text-neon-cyan hover:underline text-[10px] font-medium flex items-center gap-1 cursor-pointer pl-1"
                  title="New Chat in this section"
                >
                  <Plus className="w-3 h-3" /> New
                </button>
              </div>
            </div>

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
                      {/* Attached Multimodal Images in Chat History */}
                      {msg.images && msg.images.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2.5">
                          {msg.images.map((imgUrl, imgIdx) => (
                            <div
                              key={imgIdx}
                              onClick={() => setSelectedEnlargeImage(imgUrl)}
                              className="relative group rounded-xl overflow-hidden border border-neon-cyan/35 bg-black/60 shadow-[0_0_12px_rgba(0,243,255,0.15)] cursor-pointer"
                              title="Click to view full size"
                            >
                              <img
                                src={imgUrl}
                                alt="Visual context"
                                className="max-h-56 max-w-full rounded-lg object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                              />
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-[10px] font-mono text-neon-cyan tracking-wider">
                                CLICK TO ENLARGE
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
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
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[9px] font-mono tracking-wider transition-all cursor-pointer ${isExpanded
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
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-t border-neon-cyan/10 p-3 flex-shrink-0 transition-colors ${isDraggingOver ? 'bg-neon-cyan/8 border-neon-cyan/40' : ''
                  }`}
              >
                {/* Hidden File Picker Input */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileInputChange}
                  accept="image/*"
                  multiple
                  className="hidden"
                />

                {/* Attached Images HUD Tray */}
                {attachedImages.length > 0 && (
                  <div className="flex items-center gap-2 p-1.5 pb-2.5 flex-wrap">
                    {attachedImages.map(img => (
                      <div
                        key={img.id}
                        className="relative group flex items-center gap-2 px-2 py-1.5 rounded-lg bg-black/60 border border-neon-cyan/40 shadow-[0_0_10px_rgba(0,243,255,0.15)]"
                      >
                        <img
                          src={img.dataUrl}
                          alt={img.name}
                          className="w-8 h-8 rounded object-cover border border-neon-cyan/30 cursor-pointer hover:opacity-90 transition-opacity"
                          onClick={() => setSelectedEnlargeImage(img.dataUrl)}
                          title="Click to preview full size"
                        />
                        <div className="flex flex-col max-w-[120px]">
                          <span className="text-[10px] font-mono text-foreground font-medium truncate">{img.name}</span>
                          <span className="text-[8px] font-mono text-neon-cyan/70">{img.size}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachedImage(img.id)}
                          className="w-4 h-4 rounded-full bg-red-500/20 hover:bg-red-500/40 border border-red-500/40 text-red-300 flex items-center justify-center transition-all cursor-pointer ml-1"
                          title="Remove image"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                    {isCompressingImage && (
                      <div className="flex items-center gap-1.5 text-[9px] font-mono text-neon-cyan animate-pulse px-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-ping" />
                        <span>PROCESSING IMAGE...</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-2 items-end">
                  {/* Attachment Button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading || isCompressingImage}
                    className="w-10 h-10 rounded-xl bg-muted/15 hover:bg-neon-cyan/15 border border-muted/30 hover:border-neon-cyan/40 text-muted-foreground hover:text-neon-cyan flex items-center justify-center transition-all flex-shrink-0 cursor-pointer disabled:opacity-40"
                    title="Attach technical image, architecture sketch, or chart (or paste with Ctrl+V)"
                  >
                    <ImageIcon className="w-4 h-4" />
                  </button>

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
                      onPaste={handlePaste}
                      onKeyDown={handleKeyDown}
                      placeholder={
                        isLoading
                          ? 'JARVIS is thinking & streaming...'
                            : `Message JARVIS (${backendStatus?.model || 'default'})...`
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
                      disabled={!input.trim() && attachedImages.length === 0}
                      className="w-10 h-10 rounded-xl bg-neon-cyan/15 hover:bg-neon-cyan/25 border-neon-cyan/30 text-neon-cyan hover:shadow-[0_0_15px_hsl(185,100%,50%,0.2)] border flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0 cursor-pointer"
                      title="Send Message (Enter)"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between mt-1.5 px-1 flex-wrap gap-1">
                  <span className="text-[9px] text-muted-foreground/40 tech-readout truncate max-w-[260px]">
                    PASTE (CTRL+V) IMAGE • ENTER TO SEND
                  </span>
                  <button
                    onClick={() => setShowSidebar(s => !s)}
                    className="text-[9px] text-neon-cyan/60 hover:text-neon-cyan tech-readout flex items-center gap-1 transition-colors truncate max-w-[150px] cursor-pointer"
                    title={showSidebar ? 'Hide Sessions Sidebar' : 'Show Sessions & Folders Sidebar'}
                  >
                    <MessageSquare className="w-2.5 h-2.5 flex-shrink-0" />
                    <span className="truncate">{activeSession?.title || 'Current Mission'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {selectedEnlargeImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => setSelectedEnlargeImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] rounded-2xl overflow-hidden border border-neon-cyan/40 bg-card/90 shadow-[0_0_30px_rgba(0,243,255,0.2)] p-2"
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedEnlargeImage(null)}
              className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-black/70 hover:bg-black border border-neon-cyan/40 text-foreground flex items-center justify-center transition-all cursor-pointer"
              title="Close image preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={selectedEnlargeImage}
              alt="Enlarged visual context"
              className="max-h-[82vh] w-auto rounded-xl object-contain mx-auto"
            />
          </div>
        </div>
      )}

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
        .jarvis-modal-svg-wrap { display: flex; align-items: center; justify-content: center; }
        .jarvis-modal-svg-wrap svg { max-width: none !important; height: auto !important; display: block; }
      `}</style>
    </motion.div>
  );
};

export const JarvisAI: React.FC = () => {
  const [isOpen, setIsOpen] = useState(() => {
    return localStorage.getItem('jarvis-is-open') === 'true';
  });
  const [isPinned, setIsPinned] = useState(() => {
    const saved = localStorage.getItem('jarvis-is-pinned');
    return saved !== null ? saved === 'true' : true;
  });

  const [topZIndex, setTopZIndex] = useState(70);

  const [windows, setWindows] = useState<WindowInstance[]>(() => {
    return loadStoredWindows();
  });

  const handleUpdateGeometry = useCallback((
    windowId: string,
    geo: { x: number; y: number; width: number; height: number; sessionId?: string; modelId?: string }
  ) => {
    setWindows(prev => {
      let changed = false;
      const updated = prev.map(w => {
        if (w.id === windowId) {
          if (
            w.initialX !== geo.x ||
            w.initialY !== geo.y ||
            w.initialWidth !== geo.width ||
            w.initialHeight !== geo.height ||
            (geo.sessionId && w.initialSessionId !== geo.sessionId) ||
            (geo.modelId && w.initialModelId !== geo.modelId)
          ) {
            changed = true;
            return {
              ...w,
              initialX: geo.x,
              initialY: geo.y,
              initialWidth: geo.width,
              initialHeight: geo.height,
              initialSessionId: geo.sessionId || w.initialSessionId,
              initialModelId: geo.modelId || w.initialModelId,
            };
          }
        }
        return w;
      });

      if (!changed) return prev;

      try {
        localStorage.setItem(STORAGE_WINDOWS_KEY, JSON.stringify(updated));
        if (updated.length > 0) {
          const primary = updated[0];
          localStorage.setItem('jarvis-panel-size', JSON.stringify({ width: primary.initialWidth, height: primary.initialHeight }));
          localStorage.setItem('jarvis-panel-position', JSON.stringify({ x: primary.initialX, y: primary.initialY }));
        }
      } catch (err) {
        console.warn('Failed to save windows layout', err);
      }
      return updated;
    });
  }, []);

  useEffect(() => {
    localStorage.setItem('jarvis-is-open', String(isOpen));
  }, [isOpen]);

  useEffect(() => {
    localStorage.setItem('jarvis-is-pinned', String(isPinned));
  }, [isPinned]);

  // Global shared folders & sessions
  const [folders, setFolders] = useState<ChatFolder[]>(() => chatStorage.getFolders());
  const [sessions, setSessions] = useState<ChatSession[]>(() => chatStorage.getSessions());

  // Neural Engine Model Selector State
  const [showModelSelectorModal, setShowModelSelectorModal] = useState(false);
  const [modelSelectorTargetWindowId, setModelSelectorTargetWindowId] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<JarvisModel>(() => {
    const models = getStoredJarvisModels();
    const activeId = getStoredActiveModelId();
    return models.find(m => m.id === activeId) || models[0];
  });

  const [backendStatus, setBackendStatus] = useState<BackendHealth | null>(null);
  const [labContextLoaded, setLabContextLoaded] = useState(false);
  const [expandedMermaidCode, setExpandedMermaidCode] = useState<string | null>(null);
  const labContextRef = useRef<any>(null);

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

  const loadLabContext = useCallback(async () => {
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
      labContextRef.current = { projects: [], captures: [], experiments: [], objectives: [], keyResults: [] };
      setLabContextLoaded(true);
    }
  }, []);

  useEffect(() => {
    pollBackend();
    loadLabContext();
  }, [pollBackend, loadLabContext]);

  const handleCloneWindow = (sourceGeo: { x: number; y: number; width: number; height: number; sessionId: string; modelId?: string }) => {
    const nextZ = topZIndex + 1;
    setTopZIndex(nextZ);

    let nextX = sourceGeo.x + 36;
    let nextY = sourceGeo.y + 36;
    if (nextX > window.innerWidth - 200) nextX = 50;
    if (nextY > window.innerHeight - 200) nextY = 50;

    // Create a new session for cloned window so user can chat right away
    const newSession = chatStorage.createSession('New Chat');
    setSessions(chatStorage.getSessions());

    const newWindowId = `window-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newWindow: WindowInstance = {
      id: newWindowId,
      initialX: nextX,
      initialY: nextY,
      initialWidth: sourceGeo.width,
      initialHeight: sourceGeo.height,
      initialSessionId: newSession.id,
      initialModelId: sourceGeo.modelId || selectedModel.id,
      zIndex: nextZ,
    };

    setWindows(prev => {
      const nextList = [...prev, newWindow];
      try {
        localStorage.setItem(STORAGE_WINDOWS_KEY, JSON.stringify(nextList));
      } catch { }
      return nextList;
    });

    setIsOpen(true);
    toast.success(`JARVIS Window #${windows.length + 1} Cloned`, {
      description: 'You can drag, resize, and use multiple chat windows simultaneously.',
    });
  };

  const handleCloseWindow = (windowId: string) => {
    setWindows(prev => {
      const remaining = prev.filter(w => w.id !== windowId);
      if (remaining.length === 0) {
        setIsOpen(false);
        const lastWin = prev.find(w => w.id === windowId);
        const { width: defW, height: defH } = getSafeInitialDimensions();
        const width = lastWin?.initialWidth ?? defW;
        const height = lastWin?.initialHeight ?? defH;
        const { x, y } = getSafeInitialPosition(width, height);
        const fallbackList: WindowInstance[] = [
          {
            id: `window-${Date.now()}`,
            initialX: lastWin?.initialX ?? x,
            initialY: lastWin?.initialY ?? y,
            initialWidth: width,
            initialHeight: height,
            zIndex: 70,
          }
        ];
        try {
          localStorage.setItem(STORAGE_WINDOWS_KEY, JSON.stringify(fallbackList));
        } catch { }
        return fallbackList;
      }
      try {
        localStorage.setItem(STORAGE_WINDOWS_KEY, JSON.stringify(remaining));
      } catch { }
      return remaining;
    });
  };

  const handleFocusWindow = (windowId: string) => {
    const nextZ = topZIndex + 1;
    setTopZIndex(nextZ);
    setWindows(prev =>
      prev.map(w => (w.id === windowId ? { ...w, zIndex: nextZ } : w))
    );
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
        title={isOpen ? `Minimize JARVIS (${windows.length} window${windows.length > 1 ? 's' : ''})` : "Open JARVIS AI"}
      >
        <div className="absolute inset-0 rounded-2xl border border-neon-cyan/20 animate-ping opacity-40" style={{ animationDuration: '2.5s' }} />
        <Sparkles className="w-6 h-6 text-neon-cyan drop-shadow-[0_0_8px_hsl(185,100%,50%)] group-hover:scale-110 transition-transform" />
        <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-neon-purple border border-background flex items-center justify-center">
          <Zap className="w-2.5 h-2.5 text-white" />
        </span>
        {isOpen && windows.length > 1 && (
          <span className="absolute -top-1.5 -left-1.5 min-w-[20px] h-5 px-1 rounded-full bg-neon-cyan text-black font-mono font-bold text-[10px] flex items-center justify-center shadow-[0_0_10px_rgba(0,243,255,0.7)] border border-background">
            {windows.length}
          </span>
        )}
      </motion.button>

      {/* Main Panel Windows */}
      <AnimatePresence>
        {isOpen && (
          <>
            {!isPinned && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[60] bg-black/20 backdrop-blur-[2px]"
                onClick={() => setIsOpen(false)}
              />
            )}

            {windows.map((win, idx) => {
              const allModels = getStoredJarvisModels();
              const winModel = (win.initialModelId && allModels.find(m => m.id === win.initialModelId)) || selectedModel;
              return (
                <JarvisWindowPanel
                  key={win.id}
                  instance={win}
                  windowIndex={idx + 1}
                  totalWindows={windows.length}
                  isPinned={isPinned}
                  onTogglePin={() => setIsPinned(p => !p)}
                  onClone={handleCloneWindow}
                  onClose={handleCloseWindow}
                  onFocus={handleFocusWindow}
                  onUpdateGeometry={handleUpdateGeometry}
                  folders={folders}
                  sessions={sessions}
                  setFolders={setFolders}
                  setSessions={setSessions}
                  selectedModel={winModel}
                  onOpenModelSelector={() => {
                    setModelSelectorTargetWindowId(win.id);
                    setShowModelSelectorModal(true);
                  }}
                  backendStatus={backendStatus}
                  pollBackend={pollBackend}
                  labContextLoaded={labContextLoaded}
                  labContextRef={labContextRef}
                  loadLabContext={loadLabContext}
                  onOpenMermaid={code => setExpandedMermaidCode(code)}
                />
              );
            })}
          </>
        )}
      </AnimatePresence>

      {/* Fullscreen Interactive Flow Diagram Canvas Modal */}
      {expandedMermaidCode && (
        <MermaidFullscreenModal
          code={expandedMermaidCode}
          onClose={() => setExpandedMermaidCode(null)}
        />
      )}

      {/* Neural Model Selector Modal (Isolated to the targeted window) */}
      {(() => {
        const allModels = getStoredJarvisModels();
        const targetWin = windows.find(w => w.id === modelSelectorTargetWindowId);
        const targetModelId = targetWin?.initialModelId || selectedModel.id;

        return (
          <JarvisModelSelectorModal
            isOpen={showModelSelectorModal}
            onClose={() => {
              setShowModelSelectorModal(false);
              setModelSelectorTargetWindowId(null);
            }}
            activeModelId={targetModelId}
            provider={backendStatus?.provider}
            onSelectModel={(model) => {
              if (modelSelectorTargetWindowId) {
                setWindows(prev => {
                  const updated = prev.map(w =>
                    w.id === modelSelectorTargetWindowId
                      ? { ...w, initialModelId: model.id }
                      : w
                  );
                  try {
                    localStorage.setItem(STORAGE_WINDOWS_KEY, JSON.stringify(updated));
                  } catch { }
                  return updated;
                });
                if (windows[0]?.id === modelSelectorTargetWindowId) {
                  setSelectedModel(model);
                  setStoredActiveModelId(model.id);
                }
              } else {
                setSelectedModel(model);
                setStoredActiveModelId(model.id);
              }
              setShowModelSelectorModal(false);
              setModelSelectorTargetWindowId(null);
            }}
          />
        );
      })()}
    </>
  );
};

export default JarvisAI;
