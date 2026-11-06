import { useState, useRef, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2, Edit3, Trash2, X, StickyNote, MousePointer, Pin, Type, Link, Unlink, Plus, Image, Eye, Upload, Download, GripVertical, Ban, RotateCw, Palette, Bold, Italic, Underline, List, ChevronDown, AlignLeft, Undo2, Redo2, Maximize, Copy, LayoutGrid } from 'lucide-react';
import { mockCanvasNodes, type CanvasNode } from '@/lib/mockData';
import ConfirmDialog from '@/components/ConfirmDialog';
import { TextReveal } from '@/components/TextReveal';
import { db, generateId, type CanvasBoardDB, type CanvasNodeDB, type CanvasLinkDB } from '@/lib/db';

const DEFAULT_ZOOM = 0.85;
const DEFAULT_PAN = { x: 0, y: 0 };
const NODE_WIDTH = 176;
const NODE_HEIGHT = 72;
const STICKY_WIDTH = 240;
const STICKY_HEIGHT = 176;

interface CanvasBoard {
  id: string;
  title: string;
  order: number;
  nodes: CanvasNode[];
  links: CanvasLinkDB[];
  zoom: number;
  pan: { x: number; y: number };
  createdAt: number;
  updatedAt: number;
}

interface CanvasState {
  boards: CanvasBoard[];
  activeBoardId: string;
}

function createBoard(title: string, options: Partial<CanvasBoard> = {}): CanvasBoard {
  const now = Date.now();
  return {
    id: options.id || generateId('board-'),
    title,
    order: options.order ?? 0,
    nodes: options.nodes || [],
    links: options.links || [],
    zoom: options.zoom ?? DEFAULT_ZOOM,
    pan: options.pan ?? DEFAULT_PAN,
    createdAt: options.createdAt ?? now,
    updatedAt: options.updatedAt ?? now,
  };
}

async function loadState(): Promise<CanvasState> {
  try {
    console.log('[MindCanvas] Loading state from IndexedDB...');
    // Try loading from IndexedDB first
    const { boards: dbBoards, nodes: dbNodes } = await db.loadCanvasData();
    console.log('[MindCanvas] Loaded from DB:', { boardCount: dbBoards.length, nodeCount: dbNodes.length });

    if (dbBoards.length > 0) {
      // Sort boards by order field
      const sortedBoards = [...dbBoards].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

      // Map DB nodes to boards
      const boards = sortedBoards.map(board => {
        const boardNodes = dbNodes
          .filter(n => n.boardId === board.id)
          .map(n => ({
            id: n.id,
            x: n.x,
            y: n.y,
            width: n.width,
            height: n.height,
            content: n.content,
            type: n.type as CanvasNode['type'],
            color: n.color,
            connections: n.connections,
            imageData: n.imageData,
            imageName: n.imageName,
            imageType: n.imageType,
          }));

        return createBoard(board.title, {
          id: board.id,
          order: board.order ?? 0,
          nodes: boardNodes,
          links: board.links || [],
          zoom: board.zoom,
          pan: { x: board.panX, y: board.panY },
          createdAt: board.createdAt,
          updatedAt: board.updatedAt,
        });
      });

      console.log('[MindCanvas] Loaded boards:', boards.length);
      const savedActiveBoardId = localStorage.getItem('mindcanvas_active_board');
      const isValidBoard = savedActiveBoardId && boards.some(b => b.id === savedActiveBoardId);
      const activeBoardId = isValidBoard ? savedActiveBoardId : boards[0].id;
      return { boards, activeBoardId };
    }
    console.log('[MindCanvas] No existing boards, creating default...');
  } catch (e) {
    console.error('[MindCanvas] Failed to load from IndexedDB:', e);
  }

  // Default: create initial board with mock data
  const initialBoard = createBoard('Board 01', {
    nodes: mockCanvasNodes,
    zoom: 0.7,
    pan: { x: 0, y: 0 },
  });

  // Save default to IndexedDB
  await saveToDb([initialBoard], initialBoard.id, initialBoard.nodes);

  return { boards: [initialBoard], activeBoardId: initialBoard.id };
}

// Save boards and nodes to IndexedDB
async function saveToDb(boards: CanvasBoard[], activeBoardId: string, currentNodes: CanvasNode[]) {
  const now = Date.now();
  
  // Save active board session
  if (activeBoardId) {
    localStorage.setItem('mindcanvas_active_board', activeBoardId);
  }

  const boardDBs: CanvasBoardDB[] = boards.map((board, index) => ({
    id: board.id,
    title: board.title,
    order: index,
    zoom: board.zoom,
    panX: board.pan.x,
    panY: board.pan.y,
    links: board.links || [],
    createdAt: board.createdAt,
    updatedAt: now,
  }));

  const nodesDBs: CanvasNodeDB[] = [];
  for (const board of boards) {
    const nodes = board.id === activeBoardId ? currentNodes : board.nodes;
    for (const node of nodes) {
      nodesDBs.push({
        id: node.id,
        boardId: board.id,
        x: node.x,
        y: node.y,
        width: node.width || NODE_WIDTH,
        height: node.height || NODE_HEIGHT,
        content: node.content,
        type: node.type as CanvasNodeDB['type'],
        color: node.color,
        connections: node.connections,
        imageData: node.imageData,
        imageName: node.imageName,
        imageType: node.imageType,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  await db.saveCanvasData(boardDBs, nodesDBs);
}

const nodeColors: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  idea: { bg: 'rgba(0,200,200,0.08)', border: 'rgba(0,200,200,0.3)', text: 'hsl(185,80%,55%)', glow: 'hsla(185,80%,55%,0.3)' },
  problem: { bg: 'rgba(220,60,60,0.08)', border: 'rgba(220,60,60,0.3)', text: 'hsl(0,70%,55%)', glow: 'hsla(0,70%,55%,0.3)' },
  insight: { bg: 'rgba(140,80,220,0.08)', border: 'rgba(140,80,220,0.3)', text: 'hsl(270,60%,60%)', glow: 'hsla(270,60%,60%,0.3)' },
  thought: { bg: 'rgba(120,130,150,0.08)', border: 'rgba(120,130,150,0.3)', text: 'hsl(215,20%,55%)', glow: 'hsla(215,20%,55%,0.2)' },
  sticky: { bg: 'rgba(250,220,50,0.18)', border: 'rgba(250,220,50,0.5)', text: 'hsl(var(--foreground))', glow: 'hsla(50,90%,60%,0.3)' },
  image: { bg: 'rgba(80,140,220,0.08)', border: 'rgba(80,140,220,0.3)', text: 'hsl(215,60%,60%)', glow: 'hsla(215,60%,60%,0.3)' },
  text: { bg: 'transparent', border: 'transparent', text: 'hsl(var(--foreground))', glow: 'transparent' },
};

const stickyBgs = [
  'linear-gradient(180deg, hsl(var(--neon-amber) / 0.38), hsl(var(--neon-amber) / 0.18))',
  'linear-gradient(180deg, hsl(var(--neon-green) / 0.3), hsl(var(--neon-green) / 0.15))',
  'linear-gradient(180deg, hsl(var(--neon-cyan) / 0.3), hsl(var(--neon-cyan) / 0.15))',
  'linear-gradient(180deg, hsl(var(--secondary) / 0.28), hsl(var(--secondary) / 0.14))',
  'linear-gradient(180deg, hsl(var(--destructive) / 0.22), hsl(var(--destructive) / 0.12))',
];

type Tool = 'select' | 'add' | 'sticky' | 'connect' | 'unlink' | 'image' | 'text';

function getEdgePoint(node: CanvasNode, target: { x: number; y: number }) {
  const w = node.type === 'sticky' || node.type === 'image' ? (node.width || (node.type === 'image' ? 300 : STICKY_WIDTH)) : (node.width || NODE_WIDTH);
  const h = node.type === 'sticky' || node.type === 'image' ? (node.height || (node.type === 'image' ? 300 : STICKY_HEIGHT)) : (node.height || NODE_HEIGHT);
  const cx = node.x + w / 2;
  const cy = node.y + h / 2;
  const dx = target.x - cx;
  const dy = target.y - cy;
  if (dx === 0 && dy === 0) return { x: cx + w / 2, y: cy };
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);
  const scaleX = (w / 2 + 14) / (absDx || 1);
  const scaleY = (h / 2 + 14) / (absDy || 1);
  const scale = Math.min(scaleX, scaleY);
  return { x: cx + dx * scale, y: cy + dy * scale };
}

const RichTextEditor = ({ value, onChange, autoFocus, className, style, placeholder, onBlur, onKeyDown, onWheel }: any) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const colorDropdownRef = useRef<HTMLDivElement>(null);
  const [fontDropdownOpen, setFontDropdownOpen] = useState(false);
  const [colorDropdownOpen, setColorDropdownOpen] = useState(false);
  const [selectedFont, setSelectedFont] = useState('Arial');
  
  useEffect(() => {
    const handleClickOutside = (e: any) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setFontDropdownOpen(false);
      }
      if (colorDropdownRef.current && !colorDropdownRef.current.contains(e.target as Node)) {
        setColorDropdownOpen(false);
      }
    };
    if (fontDropdownOpen || colorDropdownOpen) {
      document.addEventListener('pointerdown', handleClickOutside, true);
    }
    return () => document.removeEventListener('pointerdown', handleClickOutside, true);
  }, [fontDropdownOpen, colorDropdownOpen]);
  
  useEffect(() => {
    if (editorRef.current && document.activeElement !== editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  useEffect(() => {
    if (autoFocus && editorRef.current) {
      editorRef.current.focus();
      try {
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(editorRef.current);
        range.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(range);
      } catch (e) {}
    }
  }, [autoFocus]);

  const exec = (command: string, val: string | undefined = undefined) => {
    document.execCommand(command, false, val);
    editorRef.current?.focus();
    onChange(editorRef.current?.innerHTML || '');
  };

  const handleFontSize = (delta: number) => {
    const current = parseInt(document.queryCommandValue('fontSize') || '3', 10);
    let next = current + delta;
    if (next < 1) next = 1;
    if (next > 7) next = 7;
    exec('fontSize', String(next));
  };

  return (
    <div className="flex flex-col h-full w-full relative group">
      {/* Floating Toolbar */}
      <div 
        className="absolute -top-10 left-0 flex items-center gap-1 mb-2 p-1 glass-panel !overflow-visible rounded-lg shrink-0 pointer-events-auto opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity z-50 shadow-xl"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
      >
        <button onPointerDown={(e) => { e.preventDefault(); exec('bold'); }} className="p-1 hover:bg-primary/20 rounded text-foreground hover:text-primary transition-colors"><Bold className="w-3.5 h-3.5"/></button>
        <button onPointerDown={(e) => { e.preventDefault(); exec('italic'); }} className="p-1 hover:bg-primary/20 rounded text-foreground hover:text-primary transition-colors"><Italic className="w-3.5 h-3.5"/></button>
        <button onPointerDown={(e) => { e.preventDefault(); exec('underline'); }} className="p-1 hover:bg-primary/20 rounded text-foreground hover:text-primary transition-colors"><Underline className="w-3.5 h-3.5"/></button>
        <div className="w-px h-3 bg-foreground/20 mx-0.5" />
        <button onPointerDown={(e) => { e.preventDefault(); exec('insertUnorderedList'); }} className="p-1 hover:bg-primary/20 rounded text-foreground hover:text-primary transition-colors"><List className="w-3.5 h-3.5"/></button>
        <div className="w-px h-3 bg-foreground/20 mx-0.5" />
        <button onPointerDown={(e) => { e.preventDefault(); handleFontSize(-1); }} className="p-1 hover:bg-primary/20 rounded text-xs font-bold text-foreground hover:text-primary transition-colors">A-</button>
        <button onPointerDown={(e) => { e.preventDefault(); handleFontSize(1); }} className="p-1 hover:bg-primary/20 rounded text-sm font-bold text-foreground hover:text-primary transition-colors">A+</button>
        <div className="w-px h-3 bg-foreground/20 mx-0.5" />
        
        <div className="relative" ref={colorDropdownRef}>
          <button 
            onPointerDown={(e) => { e.preventDefault(); setColorDropdownOpen(!colorDropdownOpen); setFontDropdownOpen(false); }}
            className="flex items-center justify-center w-6 h-6 hover:bg-primary/20 rounded transition-colors outline-none"
            title="Text Color"
          >
            <Palette className="w-3.5 h-3.5 text-foreground hover:text-primary" />
          </button>
          
          <AnimatePresence>
            {colorDropdownOpen && (
              <motion.div 
                key="color-dropdown"
                initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 5 }}
                className="absolute top-full left-1/2 -translate-x-1/2 mt-1 flex gap-1 p-1 bg-background/95 border border-neon-cyan/30 z-50 shadow-[0_8px_32px_rgba(0,0,0,0.8)] rounded-lg"
              >
                {['#ffffff', '#00f0ff', '#b026ff', '#ffaa00', '#00ff66', '#ff0055', '#a0a0a0'].map(color => (
                  <button 
                    key={color}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      exec('foreColor', color);
                      setColorDropdownOpen(false);
                    }}
                    className="w-5 h-5 rounded-full border border-border/50 hover:scale-110 transition-transform cursor-pointer"
                    style={{ background: color }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="w-px h-3 bg-foreground/20 mx-0.5" />
        <div className="relative" ref={dropdownRef}>
          <button 
            onPointerDown={(e) => { e.preventDefault(); setFontDropdownOpen(!fontDropdownOpen); }}
            className="flex items-center gap-1 px-2 py-1 hover:bg-primary/20 rounded text-[10px] text-foreground hover:text-primary transition-colors min-w-[60px] justify-between outline-none"
          >
            <span>{selectedFont}</span>
            <ChevronDown className="w-3 h-3" />
          </button>
          
          <AnimatePresence>
            {fontDropdownOpen && (
              <motion.div 
                key="font-dropdown"
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="absolute top-full left-0 mt-1 bg-background/95 backdrop-blur-2xl border border-neon-cyan/30 rounded flex flex-col py-1 min-w-[90px] z-[60] overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.8)]"
              >
                {['Arial', 'Courier', 'Serif', 'Impact'].map(font => (
                  <button 
                    key={font}
                    onPointerDown={(e) => { 
                      e.preventDefault(); 
                      const fontVal = font === 'Courier' ? 'Courier New' : font === 'Serif' ? 'Georgia' : font;
                      exec('fontName', fontVal);
                      setSelectedFont(font);
                      setFontDropdownOpen(false);
                    }}
                    className="px-3 py-1.5 text-[10px] text-left hover:bg-primary/20 text-foreground hover:text-primary transition-colors outline-none"
                  >
                    {font}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      
      <div 
        ref={editorRef}
        contentEditable
        className={`flex-1 overflow-y-auto outline-none cursor-text select-text [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_b]:font-bold [&_i]:italic [&_u]:underline ${className}`}
        style={{ ...style, wordWrap: 'break-word', whiteSpace: 'pre-wrap' }}
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        onBlur={(e) => {
          // Prevent closing the editor if we are just clicking the toolbar (like the font dropdown)
          const isToolbarClick = e.relatedTarget && e.currentTarget.parentElement?.contains(e.relatedTarget as Node);
          if (isToolbarClick) return;
          
          onChange(editorRef.current?.innerHTML || '');
          if (onBlur) onBlur(e);
        }}
        onKeyDown={onKeyDown}
        onWheel={onWheel}
        data-placeholder={placeholder}
      />
    </div>
  );
};

function getCenter(n: CanvasNode) {
  const w = n.type === 'sticky' || n.type === 'image' ? (n.width || (n.type === 'image' ? 300 : STICKY_WIDTH)) : (n.width || NODE_WIDTH);
  const h = n.type === 'sticky' || n.type === 'image' ? (n.height || (n.type === 'image' ? 300 : STICKY_HEIGHT)) : (n.height || NODE_HEIGHT);
  return { x: n.x + w / 2, y: n.y + h / 2 };
}

// Inner component that renders after data is loaded - hooks always run unconditionally
const CanvasContent = ({ initialData }: { initialData: CanvasState }) => {
  // Find active board once to avoid repeated lookups
  const activeBoard = initialData.boards.find(b => b.id === initialData.activeBoardId) || initialData.boards[0];

  const [boards, setBoards] = useState<CanvasBoard[]>(initialData.boards);
  const [activeBoardId, setActiveBoardId] = useState(initialData.activeBoardId);
  const [nodes, setNodes] = useState<CanvasNode[]>(activeBoard.nodes);
  const [zoom, setZoom] = useState(activeBoard.zoom);
  const [pan, setPan] = useState(activeBoard.pan);
  const [isPanning, setIsPanning] = useState(false);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [editingNode, setEditingNode] = useState<CanvasNode | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editType, setEditType] = useState<CanvasNode['type']>('idea');
  const [activeTool, setActiveTool] = useState<Tool>('select');
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null);
  const [draggingNode, setDraggingNode] = useState<string | null>(null);
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlineEditText, setInlineEditText] = useState('');
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const lastPos = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const tabContainerRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const nodeStart = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (tabContainerRef.current) {
      const activeTab = tabContainerRef.current.querySelector(`[data-board-id="${activeBoardId}"]`);
      if (activeTab) {
        activeTab.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [activeBoardId, boards]);

  const activeBoardTitle = boards.find(board => board.id === activeBoardId)?.title || 'Board 01';
  const [viewImage, setViewImage] = useState<{ content: string; name: string; color?: string; nodeId?: string; isBlob?: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [resizing, setResizing] = useState<string | null>(null);
  const resizeStart = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const [editingBoardId, setEditingBoardId] = useState<string | null>(null);
  const [editingBoardTitle, setEditingBoardTitle] = useState('');
  const [showBoardsModal, setShowBoardsModal] = useState(false);
  const [draggingBoardId, setDraggingBoardId] = useState<string | null>(null);
  const [hoveredBoardId, setHoveredBoardId] = useState<string | null>(null);
  const [deleteBoardTarget, setDeleteBoardTarget] = useState<string | null>(null);
  const [clearBoardTarget, setClearBoardTarget] = useState<string | null>(null);
  const [colorPickerTarget, setColorPickerTarget] = useState<string | null>(null);
  const [textColorPickerTarget, setTextColorPickerTarget] = useState<string | null>(null);

  // Link label state
  const [linkLabels, setLinkLabels] = useState<CanvasLinkDB[]>(activeBoard.links || []);
  const [selectedLinkLabel, setSelectedLinkLabel] = useState<string | null>(null);
  const [editingLinkLabel, setEditingLinkLabel] = useState<string | null>(null);
  const [linkLabelText, setLinkLabelText] = useState('');
  const [draggingLabel, setDraggingLabel] = useState<string | null>(null);
  const [rotatingLabel, setRotatingLabel] = useState<string | null>(null);
  const [hoveredArrow, setHoveredArrow] = useState<string | null>(null);
  const labelDragStart = useRef({ x: 0, y: 0, labelX: 0, labelY: 0, rotation: 0 });
  const rotateStart = useRef({ x: 0, y: 0, rotation: 0 });

  // ── Undo / Redo history ──────────────────────────────────────────────
  const MAX_HISTORY = 30;
  const undoStack = useRef<CanvasNode[][]>([]);
  const redoStack = useRef<CanvasNode[][]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  // Mirror nodes into a ref so callbacks can read the latest value without stale closures
  const nodesRef = useRef<CanvasNode[]>(nodes);
  useEffect(() => { nodesRef.current = nodes; }, [nodes]);

  const screenToCanvas = useCallback((cx: number, cy: number) => {
    const r = containerRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: (cx - r.left - pan.x) / zoom, y: (cy - r.top - pan.y) / zoom };
  }, [pan, zoom]);

  // Push current nodes onto the undo stack before a mutation
  const pushHistory = useCallback(() => {
    const snapshot = nodesRef.current;
    undoStack.current = [...undoStack.current.slice(-(MAX_HISTORY - 1)), snapshot];
    redoStack.current = [];
    setCanUndo(true);
    setCanRedo(false);
  }, []);

  const handleUndo = useCallback(() => {
    if (undoStack.current.length === 0) return;
    const prev = undoStack.current[undoStack.current.length - 1];
    undoStack.current = undoStack.current.slice(0, -1);
    redoStack.current = [...redoStack.current, nodesRef.current];
    setNodes(prev);
    setCanUndo(undoStack.current.length > 0);
    setCanRedo(true);
  }, []);

  const handleRedo = useCallback(() => {
    if (redoStack.current.length === 0) return;
    const next = redoStack.current[redoStack.current.length - 1];
    redoStack.current = redoStack.current.slice(0, -1);
    undoStack.current = [...undoStack.current, nodesRef.current];
    setNodes(next);
    setCanUndo(true);
    setCanRedo(redoStack.current.length > 0);
  }, []);

  // Fit all nodes into the viewport
  const handleFitToScreen = useCallback(() => {
    if (nodes.length === 0) { setPan(DEFAULT_PAN); setZoom(DEFAULT_ZOOM); return; }
    const el = containerRef.current;
    if (!el) return;
    const { clientWidth: W, clientHeight: H } = el;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nodes.forEach(n => {
      const w = n.width || (n.type === 'sticky' ? STICKY_WIDTH : n.type === 'image' ? 300 : NODE_WIDTH);
      const h = n.height || (n.type === 'sticky' ? STICKY_HEIGHT : n.type === 'image' ? 300 : NODE_HEIGHT);
      minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + w); maxY = Math.max(maxY, n.y + h);
    });
    const pad = 60;
    const worldW = maxX - minX + pad * 2;
    const worldH = maxY - minY + pad * 2;
    const newZoom = Math.min(Math.max(0.05, Math.min(W / worldW, H / worldH)), 5);
    setZoom(newZoom);
    setPan({ x: (W - worldW * newZoom) / 2 - (minX - pad) * newZoom, y: (H - worldH * newZoom) / 2 - (minY - pad) * newZoom });
  }, [nodes]);

  // Duplicate selected node
  const handleDuplicate = useCallback(() => {
    const node = nodesRef.current.find(n => n.id === selectedNode);
    if (!node) return;
    pushHistory();
    const newNode: CanvasNode = {
      ...node,
      id: `n${Date.now()}`,
      x: node.x + 28,
      y: node.y + 28,
      imageData: undefined,
      connections: [],
    };
    setNodes(prev => [...prev, newNode]);
    setSelectedNode(newNode.id);
  }, [selectedNode, pushHistory]);

  // Persist to IndexedDB on changes
  useEffect(() => {
    const updatedBoards = boards.map(board =>
      board.id === activeBoardId ? { ...board, nodes, links: linkLabels, zoom, pan, updatedAt: Date.now() } : board
    );
    saveToDb(updatedBoards, activeBoardId, nodes).catch(console.error);
  }, [boards, activeBoardId, nodes, zoom, pan, linkLabels]);

  const persistActiveBoard = useCallback(() => (
    boards.map(board => board.id === activeBoardId ? { ...board, nodes, zoom, pan } : board)
  ), [activeBoardId, boards, nodes, pan, zoom]);

  const resetTransientState = useCallback(() => {
    setIsPanning(false);
    setDraggingNode(null);
    setSelectedNode(null);
    setSelectedLinkLabel(null);
    setEditingLinkLabel(null);
    setConnectingFrom(null);
    setInlineEditId(null);
    setResizing(null);
    setHoveredArrow(null);
  }, []);

  // Image handling functions - compress and store as Blob
  const handleImageUpload = useCallback(async (file: File, position?: { x: number; y: number }) => {
    if (!file.type.startsWith('image/')) return;

    try {
      // Compress image and get Blob
      const { imageData, imageName, imageType, width, height } = await db.compressAndStoreImage(file);

      const pos = position || screenToCanvas(window.innerWidth / 2, window.innerHeight / 2);

      const n: CanvasNode = {
        id: `n${Date.now()}`,
        x: pos.x - 150,
        y: pos.y - 150,
        content: file.name,
        type: 'image',
        connections: [],
        imageData,      // Blob instead of base64 string
        imageName,
        imageType,
        width: Math.min(width, 400),
        height: Math.min(height, 400),
      };
      setNodes(prev => [...prev, n]);
      setSelectedNode(n.id);
    } catch (err) {
      console.error('Failed to compress image:', err);
    }
  }, [screenToCanvas]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
    e.target.value = '';
  }, [handleImageUpload]);

  // Ctrl+V paste handler
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            handleImageUpload(file);
          }
          break;
        }
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [handleImageUpload]);

  // Resize handlers
  const handleResizeStart = useCallback((e: React.PointerEvent, nodeId: string) => {
    e.stopPropagation();
    e.preventDefault();
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    setResizing(nodeId);
    resizeStart.current = { x: e.clientX, y: e.clientY, width: node.width || 300, height: node.height || 300 };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }, [nodes]);

  const handleSwitchBoard = useCallback((boardId: string) => {
    if (boardId === activeBoardId) return;

    const nextBoards = persistActiveBoard();
    const targetBoard = nextBoards.find(board => board.id === boardId);
    if (!targetBoard) return;

    setBoards(nextBoards);
    setActiveBoardId(targetBoard.id);
    setNodes(targetBoard.nodes);
    setZoom(targetBoard.zoom);
    setPan(targetBoard.pan);
    resetTransientState();
  }, [activeBoardId, persistActiveBoard, resetTransientState]);

  const handleCreateBoard = useCallback(() => {
    const nextBoards = persistActiveBoard();
    const newBoard = createBoard(`Board ${String(nextBoards.length + 1).padStart(2, '0')}`);

    setBoards([newBoard, ...nextBoards]);
    setActiveBoardId(newBoard.id);
    setNodes(newBoard.nodes);
    setZoom(newBoard.zoom);
    setPan(newBoard.pan);
    resetTransientState();
  }, [persistActiveBoard, resetTransientState]);

  // Board name editing handlers
  const handleStartEditBoard = useCallback((boardId: string, currentTitle: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingBoardId(boardId);
    setEditingBoardTitle(currentTitle);
  }, []);

  const handleSaveBoardTitle = useCallback(() => {
    if (editingBoardId && editingBoardTitle.trim()) {
      setBoards(prev => prev.map(b => b.id === editingBoardId ? { ...b, title: editingBoardTitle.trim() } : b));
    }
    setEditingBoardId(null);
    setEditingBoardTitle('');
  }, [editingBoardId, editingBoardTitle]);

  const handleBoardTitleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveBoardTitle();
    } else if (e.key === 'Escape') {
      setEditingBoardId(null);
      setEditingBoardTitle('');
    }
  }, [handleSaveBoardTitle]);

  // Board deletion handler
  const handleDeleteBoard = useCallback((boardId: string) => {
    const board = boards.find(b => b.id === boardId);
    if (!board) return;

    // Clean up blob URLs for all nodes being deleted
    board.nodes.forEach(node => {
      if (node.imageData) {
        const url = db.getImageURL(node.imageData);
        if (url?.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      }
    });

    const remainingBoards = boards.filter(b => b.id !== boardId);

    if (remainingBoards.length === 0) {
      // Create a new empty board if deleting the last one
      const newBoard = createBoard('Board 01');
      setBoards([newBoard]);
      setActiveBoardId(newBoard.id);
      setNodes([]);
      setZoom(newBoard.zoom);
      setPan(newBoard.pan);
    } else if (boardId === activeBoardId) {
      // Switch to another board if deleting active one
      setBoards(remainingBoards);
      setActiveBoardId(remainingBoards[0].id);
      setNodes(remainingBoards[0].nodes);
      setZoom(remainingBoards[0].zoom);
      setPan(remainingBoards[0].pan);
    } else {
      setBoards(remainingBoards);
    }
    resetTransientState();
    setDeleteBoardTarget(null);
  }, [boards, activeBoardId, resetTransientState]);

  // Clear board handler - remove all nodes but keep the board
  const handleClearBoard = useCallback((boardId: string) => {
    const board = boards.find(b => b.id === boardId);
    if (board) {
      // Clean up blob URLs
      board.nodes.forEach(node => {
        if (node.imageData) {
          const url = db.getImageURL(node.imageData);
          if (url?.startsWith('blob:')) {
            URL.revokeObjectURL(url);
          }
        }
      });
    }

    // Update boards state - the useEffect will handle persistence
    setBoards(prev => prev.map(b =>
      b.id === boardId ? { ...b, nodes: [], updatedAt: Date.now() } : b
    ));
    if (boardId === activeBoardId) {
      setNodes([]);
    }
    setClearBoardTarget(null);
  }, [activeBoardId, boards]);

  // Board drag and drop reordering
  const handleDragStart = useCallback((boardId: string, e: React.DragEvent) => {
    setDraggingBoardId(boardId);
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    // Smooth auto-scroll logic
    const container = (e.currentTarget as HTMLElement).closest('.overflow-y-auto') || (e.currentTarget as HTMLElement).closest('.overflow-x-auto');
    if (container) {
      const scrollSpeed = 5;
      const threshold = 60;
      const rect = container.getBoundingClientRect();
      
      // Vertical scroll
      if (container.scrollHeight > container.clientHeight) {
        const y = e.clientY - rect.top;
        if (y < threshold) container.scrollTop -= scrollSpeed;
        else if (container.clientHeight - y < threshold) container.scrollTop += scrollSpeed;
      }
      
      // Horizontal scroll
      if (container.scrollWidth > container.clientWidth) {
        const x = e.clientX - rect.left;
        if (x < threshold) container.scrollLeft -= scrollSpeed;
        else if (container.clientWidth - x < threshold) container.scrollLeft += scrollSpeed;
      }
    }
  }, []);

  const handleDrop = useCallback((targetBoardId: string, e: React.DragEvent) => {
    e.preventDefault();
    if (!draggingBoardId || draggingBoardId === targetBoardId) {
      setDraggingBoardId(null);
      return;
    }

    const dragIndex = boards.findIndex(b => b.id === draggingBoardId);
    const dropIndex = boards.findIndex(b => b.id === targetBoardId);

    if (dragIndex === -1 || dropIndex === -1) {
      setDraggingBoardId(null);
      return;
    }

    const newBoards = [...boards];
    const [removed] = newBoards.splice(dragIndex, 1);
    newBoards.splice(dropIndex, 0, removed);
    setBoards(newBoards);
    setDraggingBoardId(null);
  }, [draggingBoardId, boards]);

  const handleExport = useCallback(async () => {
    try {
      const activeBoardObj = boards.find(b => b.id === activeBoardId);
      if (!activeBoardObj) return;
      
      const exportNodes = await Promise.all(nodes.map(async node => {
        let base64Image = undefined;
        if (node.imageData) {
          base64Image = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(node.imageData as Blob);
          });
        }
        return {
          ...node,
          imageData: undefined
        };
      }));

      const exportData = {
        board: { ...activeBoardObj, nodes: exportNodes, links: linkLabels }
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `${activeBoardObj.title || 'MindCanvas'}_export.json`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
    } catch (e) {
      console.error('Export failed', e);
    }
  }, [boards, activeBoardId, nodes, linkLabels]);

  const handleImport = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const result = JSON.parse(ev.target?.result as string);
        if (result.board && Array.isArray(result.board.nodes)) {
          const importedNodes = await Promise.all(result.board.nodes.map(async (n: any) => {
            if (n.image && n.image.startsWith('data:')) {
              try {
                const res = await fetch(n.image);
                const blob = await res.blob();
                return { ...n, imageData: blob, image: undefined };
              } catch (err) {
                return n;
              }
            }
            return n;
          }));

          const newBoardId = generateId();
          const importedLinks = result.board.links || [];
          const importedZoom = result.board.zoom || 0.85;
          const importedPan = { x: result.board.panX || 0, y: result.board.panY || 0 };

          setBoards(prev => [...prev, {
            id: newBoardId,
            title: `${result.board.title} (Imported)`,
            order: prev.length,
            nodes: importedNodes,
            links: importedLinks,
            zoom: importedZoom,
            pan: importedPan,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          }]);
          setActiveBoardId(newBoardId);
          setNodes(importedNodes);
          setPan(importedPan);
          setZoom(importedZoom);
          setLinkLabels(importedLinks);
        }
      } catch (err) {
        console.error('Import failed', err);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }, []);

  const handleDragEnd = useCallback(() => {
    setDraggingBoardId(null);
  }, []);

  // Native wheel event listener for zoom to prevent trackpad pinch-to-zoom
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      // Trackpad pinches are identified by the ctrlKey
      const isPinch = e.ctrlKey;

      // Check if mouse is directly over an input/textarea/contenteditable
      const isInputHovered = e.target instanceof HTMLElement && 
        (e.target.tagName.toLowerCase() === 'textarea' || e.target.tagName.toLowerCase() === 'input' || e.target.isContentEditable);
      
      // Check if an input/textarea currently has focus (user is editing)
      const isEditing = document.activeElement instanceof HTMLElement && 
        (document.activeElement.tagName.toLowerCase() === 'textarea' || document.activeElement.tagName.toLowerCase() === 'input' || document.activeElement.isContentEditable);

      // ALWAYS prevent native page scaling on pinch.
      // For regular scrolling, allow it ONLY if hovering an input.
      if (isPinch || !isInputHovered) {
        e.preventDefault();
      }

      // Stop custom canvas zoom if we are editing or hovering an input
      if (isInputHovered || isEditing) {
        return;
      }
      const rect = container.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      // Trackpads fire many small deltas (e.g. 1 to 15).
      // Mouse wheels fire few very large deltas (e.g. 100 or 120 per notch).
      // Clamping to 24 ensures the trackpad feel is completely unchanged, 
      // while taming the aggressive jumps of a standard mouse wheel.
      const normalizedDelta = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 24);

      setZoom(prevZoom => {
        // Use exponential zooming for a smooth, natural feel based on actual scroll distance
        const zoomSensitivity = 0.007;
        const zoomMultiplier = Math.exp(-normalizedDelta * zoomSensitivity);

        // Expanded limits: zoom out to 5% (0.05) and zoom in to 500% (5)
        const newZoom = Math.max(0.05, Math.min(5, prevZoom * zoomMultiplier));
        const scale = newZoom / prevZoom;

        setPan(prevPan => ({
          x: mx - scale * (mx - prevPan.x),
          y: my - scale * (my - prevPan.y)
        }));

        return newZoom;
      });
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, []);

  const getXY = (e: React.PointerEvent) => ({ x: e.clientX, y: e.clientY });

  const handleCanvasDoubleClick = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-node-id]') || (e.target as HTMLElement).closest('[data-link-label]')) {
      return;
    }

    const pos = screenToCanvas(e.clientX, e.clientY);

    if (activeTool === 'select') {
      pushHistory();
      const n: CanvasNode = {
        id: `n${Date.now()}`,
        x: pos.x - NODE_WIDTH / 2,
        y: pos.y - NODE_HEIGHT / 2,
        content: 'New Node',
        type: 'idea',
        connections: [],
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
      };
      setNodes(prev => [...prev, n]);
      setSelectedNode(n.id);
      setInlineEditId(n.id);
      setInlineEditText('New Node');
      setActiveTool('select');
    }
  }, [activeTool, screenToCanvas]);

  // Canvas background pointer down
  const handleCanvasPointerDown = useCallback((e: React.PointerEvent) => {
    // Only handle primary button
    if (e.button !== 0) return;
    const { x, y } = getXY(e);
    const target = e.target as HTMLElement;

    // Force blur any active inputs to trigger their save handlers (auto-save)
    // if we click outside of them, since we might call e.preventDefault() later.
    if (document.activeElement instanceof HTMLElement &&
      (document.activeElement.tagName.toLowerCase() === 'input' || 
       document.activeElement.tagName.toLowerCase() === 'textarea' || 
       document.activeElement.isContentEditable)) {
      if (document.activeElement !== target && !document.activeElement.contains(target)) {
        document.activeElement.blur();
      }
    }

    // Check if we clicked on a node element
    const nodeEl = target.closest('[data-node-id]');
    if (nodeEl) {
      const nodeId = nodeEl.getAttribute('data-node-id')!;

      // Allow native text selection and cursor placement inside inputs and rich text editors
      const isInput = target.tagName.toLowerCase() === 'input' || 
                      target.tagName.toLowerCase() === 'textarea' || 
                      target.isContentEditable || 
                      target.closest('[contenteditable]');
      if (isInput) {
        e.stopPropagation();
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      if (activeTool === 'connect') {
        if (!connectingFrom) {
          setConnectingFrom(nodeId);
        } else if (connectingFrom !== nodeId) {
          setNodes(prev => prev.map(n => n.id === connectingFrom ? { ...n, connections: [...new Set([...n.connections, nodeId])] } : n));
          setConnectingFrom(null);
        }
        return;
      }

      if (activeTool === 'unlink') {
        // Remove all connections from/to this node
        setNodes(prev => prev.map(n => {
          if (n.id === nodeId) return { ...n, connections: [] };
          return { ...n, connections: n.connections.filter(c => c !== nodeId) };
        }));
        return;
      }

      // Select/drag
      setDraggingNode(nodeId);
      setSelectedNode(nodeId);
      setSelectedLinkLabel(null); // Clear link label selection when selecting a node
      setEditingLinkLabel(null);
      dragStart.current = { x, y };
      const node = nodes.find(n => n.id === nodeId);
      if (node) nodeStart.current = { x: node.x, y: node.y };
      return;
    }

    // Clicked on canvas background
    if (activeTool === 'add') {
      e.preventDefault();
      const pos = screenToCanvas(x, y);
      pushHistory();
      const n: CanvasNode = {
        id: `n${Date.now()}`,
        x: pos.x - NODE_WIDTH / 2,
        y: pos.y - NODE_HEIGHT / 2,
        content: 'New Node',
        type: 'idea',
        connections: [],
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
      };
      setNodes(prev => [...prev, n]);
      setSelectedNode(n.id);
      setInlineEditId(n.id);
      setInlineEditText('New Node');
      setActiveTool('select');
      return;
    }
    if (activeTool === 'sticky') {
      e.preventDefault();
      const pos = screenToCanvas(x, y);
      pushHistory();
      const n: CanvasNode = {
        id: `n${Date.now()}`,
        x: pos.x - STICKY_WIDTH / 2,
        y: pos.y - STICKY_HEIGHT / 2,
        content: 'New Sticky',
        type: 'sticky',
        connections: [],
        color: stickyBgs[Math.floor(Math.random() * stickyBgs.length)],
        width: STICKY_WIDTH,
        height: STICKY_HEIGHT,
      };
      setNodes(prev => [...prev, n]);
      setSelectedNode(n.id);
      setInlineEditId(n.id);
      setInlineEditText('New Sticky');
      setActiveTool('select');
      return;
    }
    if (activeTool === 'text') {
      e.preventDefault();
      const pos = screenToCanvas(x, y);
      pushHistory();
      const n: CanvasNode = {
        id: `n${Date.now()}`,
        x: pos.x - NODE_WIDTH / 2,
        y: pos.y - NODE_HEIGHT / 2,
        content: 'New Text',
        type: 'text',
        connections: [],
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
        color: 'hsl(var(--foreground))',
      };
      setNodes(prev => [...prev, n]);
      setSelectedNode(n.id);
      setInlineEditId(n.id);
      setInlineEditText('New Text');
      setActiveTool('select');
      return;
    }
    if (activeTool === 'image') {
      fileInputRef.current?.click();
      setActiveTool('select');
      return;
    }
    if (activeTool === 'connect') {
      setConnectingFrom(null);
      return;
    }

    // Always pan on single click

    // Select tool: pan
    setIsPanning(true);
    setSelectedNode(null);
    setSelectedLinkLabel(null); // Clear link label selection when panning
    setEditingLinkLabel(null);
    lastPos.current = { x, y };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }, [activeTool, screenToCanvas, connectingFrom, nodes]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    const { x, y } = getXY(e);
    setMousePos({ x, y });

    if (draggingNode) {
      const dx = (x - dragStart.current.x) / zoom;
      const dy = (y - dragStart.current.y) / zoom;
      setNodes(prev => prev.map(n => n.id === draggingNode ? { ...n, x: nodeStart.current.x + dx, y: nodeStart.current.y + dy } : n));
      return;
    }

    // Handle resizing
    if (resizing) {
      const dx = (x - resizeStart.current.x) / zoom;
      const dy = (y - resizeStart.current.y) / zoom;
      const newWidth = Math.max(80, resizeStart.current.width + dx);
      const newHeight = Math.max(80, resizeStart.current.height + dy);
      setNodes(prev => prev.map(n => n.id === resizing ? { ...n, width: newWidth, height: newHeight } : n));
      return;
    }

    // Handle label dragging
    if (draggingLabel) {
      const dx = (x - labelDragStart.current.x) / zoom;
      const dy = (y - labelDragStart.current.y) / zoom;
      setLinkLabels(prev => prev.map(l => l.id === draggingLabel ? { ...l, labelX: labelDragStart.current.labelX + dx, labelY: labelDragStart.current.labelY + dy } : l));
      return;
    }

    // Handle label rotating - simple horizontal drag to rotate
    if (rotatingLabel) {
      const dx = (x - rotateStart.current.x) / zoom;
      const newRotation = ((rotateStart.current.rotation + dx * 0.5) % 360 + 360) % 360;
      setLinkLabels(prev => prev.map(l => l.id === rotatingLabel ? { ...l, rotation: newRotation } : l));
      return;
    }

    if (!isPanning) return;
    const dx = x - lastPos.current.x;
    const dy = y - lastPos.current.y;
    setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
    lastPos.current = { x, y };
  }, [isPanning, draggingNode, zoom, resizing, draggingLabel, rotatingLabel, linkLabels, pan]);

  const handlePointerUp = useCallback(() => {
    // Commit drag/resize: push a history snapshot before the position is finalised
    if (draggingNode || resizing) pushHistory();
    setIsPanning(false);
    setDraggingNode(null);
    setResizing(null);
    setDraggingLabel(null);
    setRotatingLabel(null);
  }, [draggingNode, resizing, pushHistory]);

  const handleNodeDoubleClick = useCallback((e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    e.preventDefault();
    const node = nodes.find(n => n.id === nodeId);
    if (node) {
      setInlineEditId(nodeId);
      setInlineEditText(node.content);
    }
  }, [nodes]);

  const handleDeleteNode = (id: string) => {
    pushHistory();
    // Use functional updates to avoid stale closure issues
    setNodes(currentNodes => {
      const node = currentNodes.find(n => n.id === id);
      if (node?.imageData) {
        const url = db.getImageURL(node.imageData);
        if (url?.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      }

      const filteredNodes = currentNodes
        .filter(n => n.id !== id)
        .map(n => ({ ...n, connections: n.connections.filter(c => c !== id) }));

      // Update boards state to reflect the deletion
      setBoards(prev => prev.map(board =>
        board.id === activeBoardId
          ? { ...board, nodes: filteredNodes, updatedAt: Date.now() }
          : board
      ));

      return filteredNodes;
    });

    // Also remove orphaned link labels that reference this node
    setLinkLabels(prev => prev.filter(l => l.fromNode !== id && l.toNode !== id));

    setDeleteTarget(null);
    setSelectedNode(null);
    setSelectedLinkLabel(null);
  };

  const handleSaveEdit = () => {
    if (!editingNode) return;
    setNodes(prev => prev.map(n => n.id === editingNode.id ? { ...n, content: editContent, type: editType } : n));
    setEditingNode(null);
  };

  const handleInlineEditSave = (nodeId: string) => {
    if (inlineEditText.trim()) {
      // Update both states for persistence
      setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, content: inlineEditText } : n));
      setBoards(prev => prev.map(board =>
        board.id === activeBoardId
          ? { ...board, nodes: board.nodes.map(n => n.id === nodeId ? { ...n, content: inlineEditText } : n), updatedAt: Date.now() }
          : board
      ));
    } else {
      // Deletion when node content is cleared - use functional update to avoid stale closure
      setNodes(currentNodes => {
        const filteredNodes = currentNodes.filter(n => n.id !== nodeId);
        setBoards(prev => prev.map(board =>
          board.id === activeBoardId
            ? { ...board, nodes: filteredNodes, updatedAt: Date.now() }
            : board
        ));
        return filteredNodes;
      });
    }
    setInlineEditId(null);
  };

  const handleUnlinkEdge = (fromId: string, toId: string) => {
    setNodes(prev => prev.map(n => n.id === fromId ? { ...n, connections: n.connections.filter(c => c !== toId) } : n));
    // Also remove orphaned labels for this connection
    setLinkLabels(prev => prev.filter(l => !((l.fromNode === fromId && l.toNode === toId) || (l.fromNode === toId && l.toNode === fromId))));
  };

  // Link label handlers
  const addLinkLabel = (fromId: string, toId: string, midX: number, midY: number) => {
    const newLabel: CanvasLinkDB = {
      id: generateId('label-'),
      fromNode: fromId,
      toNode: toId,
      label: 'Label',
      labelX: midX,
      labelY: midY,
      rotation: 0,
      fontSize: 14,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setLinkLabels(prev => [...prev, newLabel]);
    setSelectedLinkLabel(newLabel.id);
    setEditingLinkLabel(newLabel.id);
    setLinkLabelText('Label');
  };

  const updateLinkLabel = (labelId: string, updates: Partial<CanvasLinkDB>) => {
    setLinkLabels(prev => prev.map(l => l.id === labelId ? { ...l, ...updates, updatedAt: Date.now() } : l));
  };

  const deleteLinkLabel = (labelId: string) => {
    setLinkLabels(prev => prev.filter(l => l.id !== labelId));
    setSelectedLinkLabel(null);
  };

  const handleLabelPointerDown = (e: React.PointerEvent, labelId: string) => {
    e.stopPropagation();
    const label = linkLabels.find(l => l.id === labelId);
    if (!label) return;

    setDraggingLabel(labelId);
    setSelectedLinkLabel(labelId);
    setSelectedNode(null); // Deselect node when selecting label
    labelDragStart.current = { x: e.clientX, y: e.clientY, labelX: label.labelX, labelY: label.labelY, rotation: label.rotation ?? 0 };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  // Global keyboard: Ctrl+Z undo, Ctrl+Y/Ctrl+Shift+Z redo, Ctrl+D duplicate
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      const isEditing = document.activeElement instanceof HTMLElement &&
        (document.activeElement.tagName.toLowerCase() === 'input' ||
         document.activeElement.tagName.toLowerCase() === 'textarea' ||
         document.activeElement.isContentEditable);
      if (isEditing) return;

      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' && !e.shiftKey) { e.preventDefault(); handleUndo(); }
        else if (e.key === 'y' || (e.key === 'z' && e.shiftKey)) { e.preventDefault(); handleRedo(); }
        else if (e.key === 'd') { e.preventDefault(); handleDuplicate(); }
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [handleUndo, handleRedo, handleDuplicate]);

  // Handle rotating via keyboard when label is selected
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedLinkLabel) return;

      // Ignore if typing in input
      if (editingLinkLabel) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setLinkLabels(prev => prev.map(l => l.id === selectedLinkLabel ? { ...l, rotation: (l.rotation - 15 + 360) % 360 } : l));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setLinkLabels(prev => prev.map(l => l.id === selectedLinkLabel ? { ...l, rotation: (l.rotation + 15) % 360 } : l));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedLinkLabel, editingLinkLabel]);

  const handleRotatePointerDown = (e: React.PointerEvent, labelId: string) => {
    e.stopPropagation();
    const label = linkLabels.find(l => l.id === labelId);
    if (!label) return;

    setRotatingLabel(labelId);
    setSelectedLinkLabel(labelId);
    rotateStart.current = { x: e.clientX, y: e.clientY, rotation: label.rotation };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const curvePath = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const curve = Math.min(dist * 0.3, 80);
    return `M ${a.x} ${a.y} C ${a.x + curve} ${a.y - curve}, ${b.x - curve} ${b.y + curve}, ${b.x} ${b.y}`;
  };

  const connectPreview = connectingFrom ? (() => {
    const from = nodes.find(n => n.id === connectingFrom);
    if (!from) return null;
    const canvasMouse = screenToCanvas(mousePos.x, mousePos.y);
    const edgeFrom = getEdgePoint(from, canvasMouse);
    return { from: edgeFrom, to: canvasMouse };
  })() : null;

  const tools: { tool: Tool; icon: typeof MousePointer; label: string }[] = [
    { tool: 'select', icon: MousePointer, label: 'Move' },
    { tool: 'add', icon: Type, label: 'Node' },
    { tool: 'sticky', icon: StickyNote, label: 'Sticky' },
    { tool: 'text', icon: AlignLeft, label: 'Text' },
    { tool: 'image', icon: Image, label: 'Image' },
    { tool: 'connect', icon: Link, label: 'Arrow' },
    { tool: 'unlink', icon: Unlink, label: 'Unlink' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="flex h-[calc(100vh-2rem)] min-h-[720px] w-full flex-col"
    >
      {/* Header */}
      <div className="mb-3 flex items-start justify-between gap-3 px-1 flex-shrink-0">
        <div>
          <h1 className="text-xl sm:text-3xl font-bold text-foreground">Mind <span className="neon-text">Canvas</span></h1>
          <p className="text-muted-foreground text-[10px] sm:text-sm">{activeBoardTitle} • click to create • drag to move • double-click to edit</p>
        </div>

      </div>

      <div 
        className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 flex-shrink-0 scrollbar-hide w-full max-w-[calc(100vw-120px)]"
      >
        <button
          onClick={() => setShowBoardsModal(true)}
          className="flex-shrink-0 glass-panel flex items-center gap-1.5 whitespace-nowrap border-primary/30 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          All Boards
        </button>
        <button
          onClick={handleCreateBoard}
          className="flex-shrink-0 glass-panel flex items-center gap-1.5 whitespace-nowrap border-dashed border-primary/30 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10 mr-2"
        >
          <Plus className="h-3.5 w-3.5" />
          New board
        </button>
        {boards.map(board => (
          <div
            key={board.id}
            data-board-id={board.id}
            className={`relative flex-shrink-0 ${draggingBoardId === board.id ? 'opacity-50' : ''}`}
            draggable
            onDragStart={(e) => handleDragStart(board.id, e)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(board.id, e)}
            onDragEnd={handleDragEnd}

          >
            <div className="flex items-center gap-1">
              <GripVertical className="w-3 h-3 text-muted-foreground/50 cursor-grab" />
              {editingBoardId === board.id ? (
                <input
                  autoFocus
                  type="text"
                  value={editingBoardTitle}
                  onChange={(e) => setEditingBoardTitle(e.target.value)}
                  onBlur={handleSaveBoardTitle}
                  onKeyDown={handleBoardTitleKeyDown}
                  className="glass-panel whitespace-nowrap px-3 py-2 text-xs font-medium bg-background/80 border border-primary/50 text-primary min-w-[100px] outline-none"
                />
              ) : (
                <button
                  onClick={() => handleSwitchBoard(board.id)}
                  onDoubleClick={(e) => handleStartEditBoard(board.id, board.title, e)}
                  className={`glass-panel whitespace-nowrap px-3 py-2 text-xs font-medium transition-all ${board.id === activeBoardId ? 'border-primary/50 text-primary neon-glow' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {board.title}
                  {board.nodes.length > 0 && (
                    <span className="ml-1.5 text-[10px] opacity-60">({board.nodes.length})</span>
                  )}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="mb-3 flex items-center gap-1 glass-panel px-2 py-1.5 w-fit flex-wrap flex-shrink-0">
        {tools.map(({ tool, icon: Icon, label }) => (
          <button key={tool}
            onClick={() => { setActiveTool(tool); setConnectingFrom(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all ${activeTool === tool
              ? 'bg-primary/20 border border-primary/40 text-primary shadow-[0_0_10px_hsla(185,80%,55%,0.2)]'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/20 border border-transparent'
              }`}>
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
        {/* Undo / Redo / Fit / Duplicate buttons */}
        <div className="flex items-center gap-0.5 ml-1 pl-2 border-l border-glass-border">
          <button
            onClick={handleUndo} disabled={!canUndo} title="Undo (Ctrl+Z)"
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed text-muted-foreground hover:text-foreground hover:bg-muted/20 border border-transparent"
          ><Undo2 className="w-3.5 h-3.5" /></button>
          <button
            onClick={handleRedo} disabled={!canRedo} title="Redo (Ctrl+Y)"
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed text-muted-foreground hover:text-foreground hover:bg-muted/20 border border-transparent"
          ><Redo2 className="w-3.5 h-3.5" /></button>
          <button
            onClick={handleFitToScreen} title="Fit to screen"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-neon-cyan hover:bg-neon-cyan/10 border border-transparent hover:border-neon-cyan/20 transition-all"
          ><Maximize className="w-3.5 h-3.5" /></button>
          <button
            onClick={handleDuplicate} disabled={!selectedNode} title="Duplicate node (Ctrl+D)"
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed text-muted-foreground hover:text-neon-purple hover:bg-neon-purple/10 border border-transparent hover:border-neon-purple/20"
          ><Copy className="w-3.5 h-3.5" /></button>
        </div>
        {/* Clear and Delete board buttons in toolbar */}
        <button
          onClick={() => activeBoardId && setClearBoardTarget(activeBoardId)}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-neon-amber hover:bg-neon-amber/10 border border-transparent hover:border-neon-amber/30 transition-all"
          title="Clear board"
        >
          <Ban className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => activeBoardId && setDeleteBoardTarget(activeBoardId)}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-transparent hover:border-destructive/30 transition-all"
          title="Delete board"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
        {connectingFrom && (
          <span className="text-[10px] text-primary animate-pulse ml-1">Click target node...</span>
        )}
      </div>

      {/* Canvas */}
      <div
        ref={containerRef}
        className="glass-panel relative flex-1 min-h-0 overflow-hidden"
        style={{
          touchAction: 'none',
          cursor: activeTool === 'add' || activeTool === 'sticky' ? 'crosshair'
            : activeTool === 'connect' ? (connectingFrom ? 'cell' : 'crosshair')
              : activeTool === 'unlink' ? 'pointer'
                : isPanning ? 'grabbing' : draggingNode ? 'move' : 'grab',
        }}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onDoubleClick={handleCanvasDoubleClick}
      >
        {/* Infinite grid */}
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: 'radial-gradient(circle, hsl(185,80%,55%) 1px, transparent 1px)',
          backgroundSize: `${30 * zoom}px ${30 * zoom}px`,
          backgroundPosition: `${pan.x % (30 * zoom)}px ${pan.y % (30 * zoom)}px`,
          opacity: 0.04,
        }} />

        {/* SVG connections with marching ants animation */}
        <svg className="absolute inset-0 w-full h-full" style={{ overflow: 'visible', pointerEvents: activeTool === 'unlink' ? 'auto' : 'none' }}>
          <defs>
            {/* Glowing filter for connections */}
            <filter id="cGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Purple glow filter */}
            <filter id="cGlowPurple" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feFlood floodColor="hsl(290,100%,56%)" floodOpacity="0.5" result="color" />
              <feComposite in="color" in2="b" operator="in" result="glow" />
              <feMerge>
                <feMergeNode in="glow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Animated dash pattern for marching ants */}
            <linearGradient id="dataFlowGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="hsl(185,100%,50%)" stopOpacity="0.2" />
              <stop offset="50%" stopColor="hsl(185,100%,50%)" stopOpacity="1" />
              <stop offset="100%" stopColor="hsl(185,100%,50%)" stopOpacity="0.2" />
            </linearGradient>

            <marker id="ah" markerWidth="12" markerHeight="10" refX="10" refY="5" orient="auto">
              <path d="M 0 0 L 12 5 L 0 10 z" fill="hsl(185,100%,50%)" />
            </marker>
            <marker id="ahP" markerWidth="12" markerHeight="10" refX="10" refY="5" orient="auto">
              <path d="M 0 0 L 12 5 L 0 10 z" fill="hsl(185,100%,50%,0.4)" />
            </marker>
          </defs>
          <g style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}>
            {/* Connection lines with marching ants animation */}
            {nodes.map(node =>
              node.connections.map(cid => {
                const t = nodes.find(n => n.id === cid);
                if (!t) return null;
                const fromCenter = getCenter(node);
                const toCenter = getCenter(t);
                const from = getEdgePoint(node, toCenter);
                const to = getEdgePoint(t, fromCenter);
                return (
                  <g key={`${node.id}-${cid}`}>
                    {/* Outer glow */}
                    <path d={curvePath(from, to)}
                      stroke="hsl(185,100%,50%,0.15)" strokeWidth={8} fill="none"
                      style={{ filter: 'blur(4px)' }}
                    />
                    {/* Main animated line - marching ants */}
                    <path
                      d={curvePath(from, to)}
                      stroke="hsl(185,100%,50%,0.6)"
                      strokeWidth={2}
                      fill="none"
                      markerEnd="url(#ah)"
                      filter="url(#cGlow)"
                      strokeDasharray="8 4"
                      className="data-flow-line"
                    />
                    {/* Traveling pulse effect */}
                    <path
                      d={curvePath(from, to)}
                      stroke="hsl(185,100%,80%,0.8)"
                      strokeWidth={1.5}
                      fill="none"
                      strokeDasharray="2 10"
                      className="data-flow-pulse"
                    />

                    {/* Clickable hit area for unlinking */}
                    <path d={curvePath(from, to)}
                      stroke="transparent" strokeWidth={14} fill="none"
                      style={{ pointerEvents: activeTool === 'unlink' ? 'stroke' : 'none', cursor: 'pointer' }}
                      onClick={(e) => { e.stopPropagation(); handleUnlinkEdge(node.id, cid); }}
                    />

                    {/* Clickable area for adding label - double click to add label */}
                    <path
                      d={curvePath(from, to)}
                      stroke={hoveredArrow === `${node.id}-${cid}` ? 'hsl(185,100%,50%,0.25)' : 'hsl(185,100%,50%,0.06)'}
                      strokeWidth={24}
                      fill="none"
                      style={{
                        cursor: 'pointer',
                        pointerEvents: activeTool === 'select' ? 'stroke' : 'none',
                        transition: 'stroke 0.15s',
                      }}
                      onMouseEnter={() => setHoveredArrow(`${node.id}-${cid}`)}
                      onMouseLeave={() => setHoveredArrow(null)}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        addLinkLabel(node.id, cid, (from.x + to.x) / 2, (from.y + to.y) / 2);
                      }}
                    />

                    {/* Unlink indicator on hover */}
                    {activeTool === 'unlink' && (
                      <circle cx={(from.x + to.x) / 2} cy={(from.y + to.y) / 2} r={8}
                        fill="hsla(0,80%,50%,0.15)" stroke="hsla(0,80%,50%,0.4)" strokeWidth={1}
                        style={{ pointerEvents: 'none' }} />
                    )}
                  </g>
                );
              })
            )}
            {/* Connection preview with animated dash */}
            {connectPreview && (
              <path d={curvePath(connectPreview.from, connectPreview.to)}
                stroke="hsl(185,100%,50%,0.3)"
                strokeWidth={2}
                strokeDasharray="6 3"
                fill="none"
                markerEnd="url(#ahP)"
                className="data-flow-line"
                style={{ animationDirection: 'reverse' }}
              />
            )}
          </g>
        </svg>

        {/* Link Labels */}
        <div style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: '0 0', position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
          {linkLabels.map(label => {
            const isSelected = selectedLinkLabel === label.id;
            const isEditing = editingLinkLabel === label.id;
            const fromNode = nodes.find(n => n.id === label.fromNode);
            const toNode = nodes.find(n => n.id === label.toNode);
            if (!fromNode || !toNode) return null;

            const fromCenter = getCenter(fromNode);
            const toCenter = getCenter(toNode);
            const from = getEdgePoint(fromNode, toCenter);
            const to = getEdgePoint(toNode, fromCenter);

            // Update label position to stay on the curve if nodes move
            const midX = (from.x + to.x) / 2;
            const midY = (from.y + to.y) / 2;

            return (
              <div
                key={label.id}
                className={`absolute select-none ${isSelected ? 'z-30' : 'z-10'}`}
                style={{
                  left: label.labelX,
                  top: label.labelY,
                  transform: `translate(-50%, -50%) rotate(${label.rotation}deg)`,
                  pointerEvents: 'auto',
                  cursor: draggingLabel === label.id ? 'grabbing' : 'grab',
                }}
                onPointerDown={(e) => handleLabelPointerDown(e, label.id)}
              >
                {/* Label background */}
                <div
                  className={`px-2.5 py-1 rounded-md backdrop-blur-md shadow-md transition-all ${isSelected ? 'shadow-lg ring-1 ring-cyan-400' : ''}`}
                  style={{
                    background: 'rgba(7, 13, 22, 0.90)',
                    border: isSelected ? '1px solid hsl(185,100%,50%,0.8)' : '1px solid hsl(185,100%,50%,0.28)',
                    fontSize: Math.max(label.fontSize || 11, 11),
                    color: 'hsl(185,100%,88%)',
                    whiteSpace: 'nowrap',
                    fontWeight: 500,
                    letterSpacing: '0.01em',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
                  }}
                >
                  {isEditing ? (
                    <input
                      autoFocus
                      value={linkLabelText}
                      onChange={(e) => setLinkLabelText(e.target.value)}
                      onBlur={() => {
                        updateLinkLabel(label.id, { label: linkLabelText });
                        setEditingLinkLabel(null);
                      }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { updateLinkLabel(label.id, { label: linkLabelText }); setEditingLinkLabel(null); } if (e.key === 'Escape') setEditingLinkLabel(null); }}
                      className="bg-transparent border-none outline-none text-center w-20"
                      style={{ fontSize: label.fontSize }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span
                      onDoubleClick={(e) => { e.stopPropagation(); setEditingLinkLabel(label.id); setLinkLabelText(label.label); }}
                    >
                      {label.label}
                    </span>
                  )}
                </div>

                {/* Controls when selected */}
                {isSelected && (
                  <>
                    {/* Rotate handle - drag horizontally to rotate */}
                    <div
                      className="absolute -top-8 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing hover:bg-primary/40"
                      style={{ background: 'rgba(0,0,0,0.7)', border: '2px solid hsl(185,100%,50%,0.6)' }}
                      onPointerDown={(e) => handleRotatePointerDown(e, label.id)}
                      title="Drag left/right to rotate or use ← → keys"
                    >
                      <RotateCw className="w-4 h-4 text-neon-cyan" />
                    </div>

                    {/* Font size controls */}
                    <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 flex gap-1">
                      <button
                        className="w-5 h-5 rounded flex items-center justify-center hover:bg-primary/30"
                        style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid hsl(185,100%,50%,0.3)' }}
                        onPointerDown={(e) => { e.stopPropagation(); updateLinkLabel(label.id, { fontSize: Math.max(8, label.fontSize - 2) }); }}
                      >
                        <span className="text-[10px] text-neon-cyan">A-</span>
                      </button>
                      <button
                        className="w-5 h-5 rounded flex items-center justify-center hover:bg-primary/30"
                        style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid hsl(185,100%,50%,0.3)' }}
                        onPointerDown={(e) => { e.stopPropagation(); updateLinkLabel(label.id, { fontSize: Math.min(36, label.fontSize + 2) }); }}
                      >
                        <span className="text-[10px] text-neon-cyan">A+</span>
                      </button>
                      <button
                        className="w-5 h-5 rounded flex items-center justify-center hover:bg-destructive/30"
                        style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid hsl(0,80%,50%,0.3)' }}
                        onPointerDown={(e) => { e.stopPropagation(); deleteLinkLabel(label.id); }}
                      >
                        <Trash2 className="w-3 h-3 text-destructive" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Nodes */}
        <div style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: '0 0', position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', overflow: 'visible' }}>
          {nodes.map(node => {
            const c = nodeColors[node.type];
            const sel = selectedNode === node.id;
            const sticky = node.type === 'sticky';
            const isImage = node.type === 'image';
            const editing = inlineEditId === node.id;

            return (
              <div key={node.id}
                data-node-id={node.id}
                className={`absolute select-none ${sel ? 'z-20' : 'z-10'}`}
                style={{
                  left: node.x, top: node.y,
                  width: (sticky || isImage) ? (node.width || (isImage ? 300 : STICKY_WIDTH)) : (node.width || NODE_WIDTH),
                  transition: draggingNode === node.id ? 'none' : 'box-shadow 0.2s',
                }}
                onDoubleClick={(e) => handleNodeDoubleClick(e, node.id)}
              >
                {isImage ? (
                  <div className={`relative shadow-lg overflow-hidden ${sel ? 'ring-2 ring-primary/50' : ''}`}
                    style={{
                      background: c.bg,
                      border: `2px solid ${c.border}`,
                      height: node.height || 300,
                      boxShadow: sel ? `0 0 30px ${c.glow}` : '0 8px 24px rgba(0,0,0,0.3)',
                    }}
                  >
                    {node.imageData && (
                      <img
                        src={db.getImageURL(node.imageData) || ''}
                        alt={node.imageName || 'Image'}
                        className="w-full h-full"
                        style={{ pointerEvents: 'none', objectFit: 'fill' }}
                      />
                    )}
                    {/* Resize handle */}
                    {sel && (
                      <div
                        className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
                        style={{
                          background: 'linear-gradient(135deg, transparent 50%, hsl(var(--primary) / 0.6) 50%)',
                        }}
                        onPointerDown={(e) => handleResizeStart(e, node.id)}
                      />
                    )}
                  </div>
                ) : sticky ? (
                  <div className={`relative rounded-[1.1rem] shadow-lg ${sel ? 'shadow-xl' : ''}`}
                    style={{
                      background: node.color || stickyBgs[0],
                      border: `1px solid hsl(var(--border) / 0.9)`,
                      height: node.height || STICKY_HEIGHT,
                      backdropFilter: 'blur(18px)',
                      boxShadow: sel
                        ? `0 0 30px hsl(var(--primary) / 0.25), 0 16px 36px hsl(var(--background) / 0.45)`
                        : '0 14px 34px hsl(var(--background) / 0.35)',
                    }}>
                    {/* Resize handle for sticky */}
                    {sel && (
                      <div
                        className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
                        style={{
                          background: 'linear-gradient(135deg, transparent 50%, hsl(0,70%,50%) 50%)',
                        }}
                        onPointerDown={(e) => handleResizeStart(e, node.id)}
                      />
                    )}
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-9 rounded-t-[1.1rem]" style={{ background: 'linear-gradient(180deg, hsl(var(--foreground) / 0.12), transparent)' }} />
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-30">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center"
                        style={{ background: 'linear-gradient(135deg, hsl(0,70%,50%), hsl(0,70%,40%))', boxShadow: '0 2px 6px rgba(0,0,0,0.4)' }}>
                        <Pin className="w-2.5 h-2.5 text-white" />
                      </div>
                    </div>
                    <div className="flex h-full flex-col p-4 pt-6">
                      {editing ? (
                        <RichTextEditor
                          autoFocus 
                          value={inlineEditText}
                          onChange={(val: string) => setInlineEditText(val)}
                          onBlur={() => handleInlineEditSave(node.id)}
                          onKeyDown={(e: any) => { if (e.key === 'Escape') handleInlineEditSave(node.id); }}
                          onWheel={(e: any) => e.stopPropagation()}
                          className="flex-1 resize-none bg-transparent border-none text-sm font-medium leading-relaxed outline-none placeholder:text-foreground/45"
                          style={{ color: c.text }} placeholder="Write something..." />
                      ) : (
                        <>
                          <div 
                            className="flex-1 overflow-hidden whitespace-pre-wrap break-words text-sm font-medium leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_b]:font-bold [&_i]:italic [&_u]:underline" 
                            style={{ color: c.text }}
                            dangerouslySetInnerHTML={{ __html: node.content || 'Double-click to edit' }}
                          />
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className={`rounded-xl px-4 py-3 backdrop-blur-sm ${sel && node.type !== 'text' ? 'ring-1 ring-primary/50' : ''}`}
                    style={{
                      background: node.type === 'text' ? 'transparent' : c.bg, 
                      border: node.type === 'text' ? 'none' : `1px solid ${c.border}`,
                      minHeight: node.height || NODE_HEIGHT,
                      boxShadow: sel && node.type !== 'text' ? `0 0 25px ${c.glow}` : undefined,
                    }}>

                    {/* Resize handle for regular nodes */}
                    {sel && (
                      <div
                        className="absolute bottom-0 right-0 w-3 h-3 cursor-se-resize"
                        style={{
                          background: `linear-gradient(135deg, transparent 50%, ${node.color || c.text} 50%)`,
                          opacity: 0.5,
                        }}
                        onPointerDown={(e) => handleResizeStart(e, node.id)}
                      />
                    )}
                    {editing ? (
                      <RichTextEditor
                        autoFocus
                        value={inlineEditText}
                        onChange={(val: string) => setInlineEditText(val)}
                        onBlur={() => handleInlineEditSave(node.id)}
                        onKeyDown={(e: any) => { if (e.key === 'Escape') handleInlineEditSave(node.id); }}
                        onWheel={(e: any) => e.stopPropagation()}
                        className="w-full bg-transparent border-none text-sm font-medium leading-relaxed outline-none placeholder:text-foreground/45"
                        style={{ color: node.color || c.text }} placeholder="Type your idea..."
                      />
                    ) : (
                      <>
                        <div 
                          className="w-full h-full overflow-hidden whitespace-pre-wrap break-words text-sm font-medium leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_b]:font-bold [&_i]:italic [&_u]:underline" 
                          style={{ color: node.color || c.text }}
                          dangerouslySetInnerHTML={{ __html: node.content || 'Double-click to edit' }}
                        />
                        {node.type !== 'text' && <p className="text-[10px] mt-1 opacity-60" style={{ color: node.color || c.text }}>{node.type}</p>}
                      </>
                    )}
                  </div>
                )}

                {/* Action buttons */}
                {sel && !editing && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
                    className="absolute -top-10 left-1/2 -translate-x-1/2 flex gap-1 z-30">
                    {sticky && (
                      <>
                        <button onPointerDown={(e) => { e.stopPropagation(); setColorPickerTarget(node.id); }}
                          className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-primary"
                          title="Change color"
                        >
                          <Palette className="w-3 h-3" />
                        </button>
                        <button onPointerDown={(e) => { e.stopPropagation(); setViewImage({ content: node.content, name: node.content || 'Sticky Note', color: node.color, nodeId: node.id }); }}
                          className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-primary"
                          title="View"
                        >
                          <Eye className="w-3 h-3" />
                        </button>
                      </>
                    )}
                    {node.type === 'text' && (
                      <div className="relative">
                        <button onPointerDown={(e) => { e.stopPropagation(); setTextColorPickerTarget(textColorPickerTarget === node.id ? null : node.id); }} className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-primary" title="Change color">
                          <Palette className="w-3 h-3" />
                        </button>
                        <AnimatePresence>
                          {textColorPickerTarget === node.id && (
                            <motion.div 
                              initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 5 }}
                              className="absolute top-full left-1/2 -translate-x-1/2 mt-1 flex gap-1 p-1 bg-background/95 border border-neon-cyan/30 z-50 shadow-[0_8px_32px_rgba(0,0,0,0.8)] rounded-lg"
                            >
                              {['hsl(var(--foreground))', 'hsl(var(--neon-cyan))', 'hsl(var(--neon-purple))', 'hsl(var(--neon-amber))', 'hsl(var(--neon-green))'].map(color => (
                                <button 
                                  key={color}
                                  onPointerDown={(e) => {
                                    e.stopPropagation();
                                    setNodes(prev => prev.map(n => n.id === node.id ? { ...n, color } : n));
                                    setTextColorPickerTarget(null);
                                  }}
                                  className="w-5 h-5 rounded-full border border-border/50 hover:scale-110 transition-transform cursor-pointer"
                                  style={{ background: color }}
                                />
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                    {(isImage && node.imageData) && (
                      <button onPointerDown={(e) => { e.stopPropagation(); setViewImage({ content: db.getImageURL(node.imageData) || '', name: node.imageName || 'Image', isBlob: !!node.imageData }); }}
                        className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-primary"><Eye className="w-3 h-3" /></button>
                    )}
                    {!isImage && !sticky && node.type !== 'text' && (
                      <button onPointerDown={(e) => { e.stopPropagation(); setEditingNode(node); setEditContent(node.content); setEditType(node.type); }}
                        className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-primary"><Edit3 className="w-3 h-3" /></button>
                    )}
                    <button onPointerDown={(e) => { e.stopPropagation(); setDeleteTarget(node.id); }}
                      className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-destructive"><Trash2 className="w-3 h-3" /></button>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>

        {/* Interactive Minimap */}
        {(() => {
          const MMAP_W = 148;
          const MMAP_H = 100;
          const containerW = containerRef.current?.clientWidth || 800;
          const containerH = containerRef.current?.clientHeight || 500;

          // Compute bounding box of all nodes + viewport
          const vpLeft = -pan.x / zoom;
          const vpTop = -pan.y / zoom;
          const vpRight = vpLeft + containerW / zoom;
          const vpBottom = vpTop + containerH / zoom;

          let minX = vpLeft, maxX = vpRight, minY = vpTop, maxY = vpBottom;
          nodes.forEach(n => {
            const w = n.type === 'sticky' || n.type === 'image' ? (n.width || (n.type === 'image' ? 300 : STICKY_WIDTH)) : (n.width || NODE_WIDTH);
            const h = n.type === 'sticky' || n.type === 'image' ? (n.height || (n.type === 'image' ? 300 : STICKY_HEIGHT)) : (n.height || NODE_HEIGHT);
            if (n.x < minX) minX = n.x;
            if (n.y < minY) minY = n.y;
            if (n.x + w > maxX) maxX = n.x + w;
            if (n.y + h > maxY) maxY = n.y + h;
          });

          const padding = 60;
          minX -= padding; minY -= padding; maxX += padding; maxY += padding;
          const worldW = maxX - minX || 1;
          const worldH = maxY - minY || 1;

          // Scale factors canvas-world -> minimap pixels
          const scaleX = MMAP_W / worldW;
          const scaleY = MMAP_H / worldH;

          // Convert canvas-world coords to minimap pixel coords
          const toMM = (cx: number, cy: number) => ({
            x: (cx - minX) * scaleX,
            y: (cy - minY) * scaleY,
          });

          const vpMM = toMM(vpLeft, vpTop);
          const vpMMW = (containerW / zoom) * scaleX;
          const vpMMH = (containerH / zoom) * scaleY;

          // Click/drag on minimap: jump canvas to that world position
          const mmPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
            e.stopPropagation();
            e.preventDefault();
            (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);

            const rect = e.currentTarget.getBoundingClientRect();
            const px = e.clientX - rect.left;
            const py = e.clientY - rect.top;
            // Convert minimap pixel -> world canvas coords
            const worldX = px / scaleX + minX;
            const worldY = py / scaleY + minY;
            // Center viewport on that world point
            setPan({
              x: -(worldX - containerW / zoom / 2) * zoom,
              y: -(worldY - containerH / zoom / 2) * zoom,
            });
          };

          const mmPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
            if (e.buttons !== 1) return;
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            const px = e.clientX - rect.left;
            const py = e.clientY - rect.top;
            const worldX = px / scaleX + minX;
            const worldY = py / scaleY + minY;
            setPan({
              x: -(worldX - containerW / zoom / 2) * zoom,
              y: -(worldY - containerH / zoom / 2) * zoom,
            });
          };

          return (
            <div
              className="absolute bottom-3 right-3 hidden sm:block"
              style={{ width: MMAP_W, height: MMAP_H, zIndex: 20 }}
            >
              {/* Glass panel bg */}
              <div
                className="absolute inset-0 rounded-lg"
                style={{
                  background: 'rgba(0,0,0,0.55)',
                  border: '1px solid hsla(185,80%,55%,0.25)',
                  backdropFilter: 'blur(8px)',
                  boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
                }}
              />
              {/* Label */}
              <div
                className="absolute top-1 left-2 text-[8px] font-mono pointer-events-none"
                style={{ color: 'hsla(185,80%,55%,0.5)', letterSpacing: '0.05em', zIndex: 2 }}
              >
                MINIMAP
              </div>
              <svg
                width={MMAP_W}
                height={MMAP_H}
                style={{ display: 'block', borderRadius: 8, cursor: 'crosshair', position: 'relative', zIndex: 1 }}
                onPointerDown={mmPointerDown}
                onPointerMove={mmPointerMove}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Node dots */}
                {nodes.map(n => {
                  const nw = n.type === 'sticky' || n.type === 'image' ? (n.width || (n.type === 'image' ? 300 : STICKY_WIDTH)) : (n.width || NODE_WIDTH);
                  const nh = n.type === 'sticky' || n.type === 'image' ? (n.height || (n.type === 'image' ? 300 : STICKY_HEIGHT)) : (n.height || NODE_HEIGHT);
                  const mm = toMM(n.x, n.y);
                  return (
                    <rect
                      key={n.id}
                      x={mm.x}
                      y={mm.y}
                      width={Math.max(2, nw * scaleX)}
                      height={Math.max(1.5, nh * scaleY)}
                      fill={nodeColors[n.type]?.text || '#666'}
                      rx={1}
                      opacity={selectedNode === n.id ? 1 : 0.75}
                      style={{ filter: selectedNode === n.id ? 'drop-shadow(0 0 3px currentColor)' : 'none' }}
                    />
                  );
                })}

                {/* Viewport rectangle */}
                <rect
                  x={Math.max(0, vpMM.x)}
                  y={Math.max(0, vpMM.y)}
                  width={Math.min(vpMMW, MMAP_W - Math.max(0, vpMM.x))}
                  height={Math.min(vpMMH, MMAP_H - Math.max(0, vpMM.y))}
                  fill="hsla(185,80%,55%,0.07)"
                  stroke="hsla(185,80%,55%,0.7)"
                  strokeWidth={1}
                  rx={2}
                  style={{ pointerEvents: 'none' }}
                />
                {/* Corner accents */}
                <line x1={Math.max(0, vpMM.x)} y1={Math.max(0, vpMM.y)} x2={Math.max(0, vpMM.x) + 5} y2={Math.max(0, vpMM.y)} stroke="hsl(185,100%,55%)" strokeWidth={1.5} />
                <line x1={Math.max(0, vpMM.x)} y1={Math.max(0, vpMM.y)} x2={Math.max(0, vpMM.x)} y2={Math.max(0, vpMM.y) + 5} stroke="hsl(185,100%,55%)" strokeWidth={1.5} />
              </svg>
            </div>
          );
        })()}


        {/* Help hint */}
        <div className="absolute top-2 left-2 text-[10px] text-muted-foreground/50 pointer-events-none">
          {activeTool === 'select' && 'Drag background to pan • Drag nodes to move • Double-click to edit • Double-click arrow to add label • Ctrl+V to paste image'}
          {activeTool === 'add' && '✦ Click anywhere to place a node'}
          {activeTool === 'sticky' && '✦ Click anywhere to place a sticky note'}
          {activeTool === 'image' && '✦ Click to upload image or use Ctrl+V to paste'}
          {activeTool === 'connect' && (connectingFrom ? '✦ Now click the target node' : '✦ Click source node first')}
          {activeTool === 'unlink' && '✦ Click on an arrow to remove it'}
        </div>
      </div>

      {/* Edit modal */}
      <AnimatePresence>
        {editingNode && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm p-4"
            onClick={() => setEditingNode(null)}
            onWheel={(e) => e.stopPropagation()}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass-panel-strong p-5 w-full max-w-sm neon-glow" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground neon-text">Edit Node</h3>
                <button onClick={() => setEditingNode(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
              </div>
              <input value={editContent} onChange={(e) => setEditContent(e.target.value)}
                className="w-full bg-muted/20 border border-muted/30 rounded-lg p-3 text-sm text-foreground mb-3 focus:outline-none focus:border-primary/50"
                placeholder="Node content" />
              <div className="flex gap-1.5 mb-4 flex-wrap">
                {(['idea', 'problem', 'insight', 'thought', 'sticky'] as const).map(t => (
                  <button key={t} onClick={() => setEditType(t)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all ${editType === t ? 'opacity-100 scale-105' : 'opacity-40 hover:opacity-70'}`}
                    style={{ background: nodeColors[t].bg, borderColor: nodeColors[t].border, color: nodeColors[t].text }}>
                    {t}
                  </button>
                ))}
              </div>
              <button onClick={handleSaveEdit}
                className="w-full py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 transition-colors">
                Save
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}
        title="Delete Node?" description="This node and its connections will be permanently removed."
        onConfirm={() => deleteTarget && handleDeleteNode(deleteTarget)} />

      {/* Delete Board Confirmation */}
      <ConfirmDialog open={!!deleteBoardTarget} onOpenChange={() => setDeleteBoardTarget(null)}
        title="Delete Board?" description="This board and all its nodes will be permanently removed. This action cannot be undone."
        onConfirm={() => deleteBoardTarget && handleDeleteBoard(deleteBoardTarget)} />

      {/* Clear Board Confirmation */}
      <ConfirmDialog open={!!clearBoardTarget} onOpenChange={() => setClearBoardTarget(null)}
        title="Clear Board?" description="All nodes on this board will be permanently removed. The board will remain empty."
        confirmLabel="Clear"
        onConfirm={() => clearBoardTarget && handleClearBoard(clearBoardTarget)} />

      {/* Sticky Note Color Picker */}
      <AnimatePresence>
        {colorPickerTarget && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm p-4"
            onClick={() => setColorPickerTarget(null)}
            onWheel={(e) => e.stopPropagation()}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass-panel-strong p-5 w-full max-w-sm neon-glow" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-foreground neon-text">Choose Color</h3>
                <button onClick={() => setColorPickerTarget(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
              </div>

              {/* Color Chart Grid */}
              <div className="grid grid-cols-5 gap-2 mb-4">
                {/* Row 1 - Warm colors */}
                {['rgba(255, 80, 80, 0.4)', 'rgba(255, 120, 80, 0.4)', 'rgba(255, 180, 80, 0.4)', 'rgba(255, 220, 80, 0.4)', 'rgba(255, 255, 100, 0.4)'].map((color) => (
                  <button
                    key={color}
                    onClick={() => {
                      const [r, g, b] = color.match(/\d+/g) || [255, 255, 255];
                      setNodes(prev => prev.map(n => n.id === colorPickerTarget ? { ...n, color: `linear-gradient(180deg, rgba(${r},${g},${b},0.45), rgba(${r},${g},${b},0.2))` } : n));
                      setColorPickerTarget(null);
                    }}
                    className="w-10 h-10 rounded-lg border-2 border-transparent hover:border-primary/70 hover:scale-110 transition-all shadow-md"
                    style={{ background: color }}
                  />
                ))}
                {/* Row 2 - Yellows & Greens */}
                {['rgba(255, 240, 100, 0.4)', 'rgba(220, 255, 100, 0.4)', 'rgba(150, 255, 100, 0.4)', 'rgba(80, 220, 120, 0.4)', 'rgba(50, 200, 150, 0.4)'].map((color) => (
                  <button
                    key={color}
                    onClick={() => {
                      const [r, g, b] = color.match(/\d+/g) || [255, 255, 255];
                      setNodes(prev => prev.map(n => n.id === colorPickerTarget ? { ...n, color: `linear-gradient(180deg, rgba(${r},${g},${b},0.45), rgba(${r},${g},${b},0.2))` } : n));
                      setColorPickerTarget(null);
                    }}
                    className="w-10 h-10 rounded-lg border-2 border-transparent hover:border-primary/70 hover:scale-110 transition-all shadow-md"
                    style={{ background: color }}
                  />
                ))}
                {/* Row 3 - Greens & Cyans */}
                {['rgba(80, 220, 180, 0.4)', 'rgba(80, 200, 220, 0.4)', 'rgba(80, 180, 255, 0.4)', 'rgba(100, 150, 255, 0.4)', 'rgba(140, 120, 255, 0.4)'].map((color) => (
                  <button
                    key={color}
                    onClick={() => {
                      const [r, g, b] = color.match(/\d+/g) || [255, 255, 255];
                      setNodes(prev => prev.map(n => n.id === colorPickerTarget ? { ...n, color: `linear-gradient(180deg, rgba(${r},${g},${b},0.45), rgba(${r},${g},${b},0.2))` } : n));
                      setColorPickerTarget(null);
                    }}
                    className="w-10 h-10 rounded-lg border-2 border-transparent hover:border-primary/70 hover:scale-110 transition-all shadow-md"
                    style={{ background: color }}
                  />
                ))}
                {/* Row 4 - Purples & Pinks */}
                {['rgba(160, 100, 255, 0.4)', 'rgba(200, 100, 255, 0.4)', 'rgba(255, 100, 220, 0.4)', 'rgba(255, 100, 180, 0.4)', 'rgba(255, 100, 140, 0.4)'].map((color) => (
                  <button
                    key={color}
                    onClick={() => {
                      const [r, g, b] = color.match(/\d+/g) || [255, 255, 255];
                      setNodes(prev => prev.map(n => n.id === colorPickerTarget ? { ...n, color: `linear-gradient(180deg, rgba(${r},${g},${b},0.45), rgba(${r},${g},${b},0.2))` } : n));
                      setColorPickerTarget(null);
                    }}
                    className="w-10 h-10 rounded-lg border-2 border-transparent hover:border-primary/70 hover:scale-110 transition-all shadow-md"
                    style={{ background: color }}
                  />
                ))}
                {/* Row 5 - Neutrals */}
                {['rgba(200, 200, 200, 0.4)', 'rgba(180, 180, 180, 0.4)', 'rgba(150, 150, 150, 0.4)', 'rgba(100, 100, 100, 0.4)', 'rgba(60, 60, 60, 0.4)'].map((color) => (
                  <button
                    key={color}
                    onClick={() => {
                      const [r, g, b] = color.match(/\d+/g) || [255, 255, 255];
                      setNodes(prev => prev.map(n => n.id === colorPickerTarget ? { ...n, color: `linear-gradient(180deg, rgba(${r},${g},${b},0.45), rgba(${r},${g},${b},0.2))` } : n));
                      setColorPickerTarget(null);
                    }}
                    className="w-10 h-10 rounded-lg border-2 border-transparent hover:border-primary/70 hover:scale-110 transition-all shadow-md"
                    style={{ background: color }}
                  />
                ))}
              </div>

              <p className="text-[10px] text-muted-foreground text-center">Click a color to apply</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full view modal for images and sticky notes */}
      <AnimatePresence>
        {viewImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4"
            onClick={() => {
              // Revoke blob URL to prevent memory leak
              if (viewImage.isBlob && viewImage.content.startsWith('blob:')) {
                URL.revokeObjectURL(viewImage.content);
              }
              // Auto-save on click outside
              if (viewImage.nodeId) {
                setNodes(prev => prev.map(n => n.id === viewImage.nodeId ? { ...n, content: viewImage.content } : n));
              }
              setViewImage(null);
            }}
            onWheel={(e) => e.stopPropagation()}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className={`relative max-w-[90vw] ${viewImage.color ? 'flex items-center justify-center' : ''}`}
              onClick={(e) => e.stopPropagation()}
            >
              {viewImage.color ? (
                <div className="relative p-6 rounded-2xl w-[800px] h-[600px] max-w-[90vw] max-h-[85vh] shadow-2xl flex flex-col"
                  style={{
                    background: viewImage.color || 'linear-gradient(180deg, hsl(45, 90%, 60% / 0.35), hsl(45, 90%, 60% / 0.18))',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid hsl(45, 90%, 60% / 0.4)',
                  }}>
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center"
                      style={{ background: 'linear-gradient(135deg, hsl(0,70%,50%), hsl(0,70%,40%))', boxShadow: '0 2px 6px rgba(0,0,0,0.4)' }}>
                      <Pin className="w-3 h-3 text-white" />
                    </div>
                  </div>
                  <div className="flex-1 mt-2 min-h-0 relative">
                    <RichTextEditor
                      autoFocus
                      value={viewImage.content}
                      onChange={(newContent: string) => {
                        setViewImage({ ...viewImage, content: newContent });
                        if (viewImage.nodeId) {
                          setNodes(prev => prev.map(n => n.id === viewImage.nodeId ? { ...n, content: newContent } : n));
                        }
                      }}
                      className="w-full h-full bg-transparent border-none text-lg font-medium text-foreground resize-none outline-none placeholder:text-foreground/45"
                      placeholder="Write something..."
                      style={{ wordWrap: 'break-word', whiteSpace: 'pre-wrap' }}
                    />
                  </div>
                  <div className="flex justify-end mt-4 pt-4 border-t border-foreground/10">
                    <button
                      onClick={() => {
                        if (viewImage.nodeId) {
                          setNodes(prev => prev.map(n => n.id === viewImage.nodeId ? { ...n, content: viewImage.content } : n));
                        }
                        setViewImage(null);
                      }}
                      className="px-6 py-2 bg-primary/20 border border-primary/40 rounded-lg text-primary text-sm font-medium hover:bg-primary/30"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <img
                  src={viewImage.content}
                  alt={viewImage.name}
                  className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
                />
              )}
              <button
                onClick={() => setViewImage(null)}
                className="absolute top-2 right-2 w-8 h-8 rounded-full glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Boards Manager Modal */}
      <AnimatePresence>
        {showBoardsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
            onClick={() => setShowBoardsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              onClick={e => e.stopPropagation()}
              className="glass-panel-strong w-full max-w-5xl border border-primary/20 shadow-2xl p-6 flex flex-col max-h-[90vh] rounded-xl"
            >
              <div className="flex items-center justify-between mb-6 pb-3 border-b border-primary/10">
                <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                  <List className="w-5 h-5 text-primary" />
                  All Boards
                </h2>
                <button
                  onClick={() => setShowBoardsModal(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div 
                className="overflow-y-auto flex-1 pr-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-4 scrollbar-thin scrollbar-thumb-primary/20 hover:scrollbar-thumb-primary/40 content-start"
                onDragOver={handleDragOver}
              >
                {boards.map(board => (
                  <div
                    key={board.id}
                    className={`glass-panel overflow-visible p-4 flex items-center justify-between group transition-all cursor-pointer rounded-xl border-2 ${
                      hoveredBoardId === board.id ? 'z-[80]' : 'z-10'
                    } ${
                      board.id === activeBoardId ? 'border-primary/60 bg-primary/10 shadow-[0_0_15px_hsla(185,100%,50%,0.15)]' : 'border-transparent hover:border-white/10 hover:bg-white/5'
                    } ${draggingBoardId === board.id ? 'opacity-50' : ''}`}
                    draggable
                    onDragStart={(e) => handleDragStart(board.id, e)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(board.id, e)}
                    onDragEnd={handleDragEnd}
                    onClick={() => {
                      handleSwitchBoard(board.id);
                      setShowBoardsModal(false);
                    }}
                    onMouseEnter={() => setHoveredBoardId(board.id)}
                    onMouseLeave={() => setHoveredBoardId(null)}
                  >
                    <div className="flex items-center gap-3 flex-1 overflow-hidden min-w-0">
                      <div className="cursor-grab p-1 hover:bg-white/10 rounded flex-shrink-0" onClick={e => e.stopPropagation()}>
                        <GripVertical className="w-4 h-4 text-muted-foreground/50" />
                      </div>
                      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
                        <span className={`text-sm font-medium truncate ${board.id === activeBoardId ? 'text-primary' : 'text-foreground'}`}>
                          {board.title}
                        </span>
                        <span className="text-[10px] text-muted-foreground truncate">
                          {board.nodes.length} node{board.nodes.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>

                    {/* Jarvis-style Custom Tooltip (Centered with typing effect) */}
                    {hoveredBoardId === board.id && (
                      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[70]">
                        <div className="bg-black/95 backdrop-blur-md border border-primary/50 px-5 py-3 rounded-lg shadow-[0_0_30px_hsla(185,100%,50%,0.3)] relative min-w-[180px] pointer-events-none">
                          {/* Animated corner borders - sci-fi effect */}
                          <div className="absolute top-0 left-0 w-2 h-2 border-l-2 border-t-2 border-primary" />
                          <div className="absolute top-0 right-0 w-2 h-2 border-r-2 border-t-2 border-primary" />
                          <div className="absolute bottom-0 left-0 w-2 h-2 border-l-2 border-b-2 border-primary" />
                          <div className="absolute bottom-0 right-0 w-2 h-2 border-r-2 border-b-2 border-primary" />
                          
                          {/* Top scan line */}
                          <div className="absolute top-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-primary to-transparent opacity-50 animate-pulse" />
                          
                          <div className="text-xs font-light text-foreground whitespace-nowrap overflow-hidden">
                            <TextReveal text={board.title} maxLines={1} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-primary/10 flex justify-end">
                <button
                  onClick={() => setShowBoardsModal(false)}
                  className="px-4 py-2 glass-panel hover:bg-white/5 text-sm font-medium transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden file input for image upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelect}
      />
    </motion.div>
  );
};


const MindCanvas = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [canvasState, setCanvasState] = useState<CanvasState | null>(null);
  const loaded = useRef(false);
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;

    loadState().then(state => {
      // If a ?board=<id> query param is present, switch to that board
      const targetBoardId = searchParams.get('board');
      if (targetBoardId) {
        const targetBoard = state.boards.find(b => b.id === targetBoardId);
        if (targetBoard) {
          state = { ...state, activeBoardId: targetBoard.id };
        }
      }
      setCanvasState(state);
      setIsLoading(false);
    }).catch(err => {
      console.error('[MindCanvas] Failed to load:', err);
      setIsLoading(false);
    });
  }, [searchParams]);

  if (isLoading || !canvasState) {
    return (
      <div className="flex h-[calc(100vh-2rem)] min-h-[720px] w-full items-center justify-center">
        <div className="text-muted-foreground animate-pulse">Loading canvas...</div>
      </div>
    );
  }

  return <CanvasContent initialData={canvasState} />;
};

export default MindCanvas;
