import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2, Edit3, Trash2, X, StickyNote, MousePointer, Pin, Type, Link, Unlink, Plus } from 'lucide-react';
import { mockCanvasNodes, type CanvasNode } from '@/lib/mockData';
import ConfirmDialog from '@/components/ConfirmDialog';

const STORAGE_KEY = 'mindcanvas:v2';
const LEGACY_STORAGE_KEY = 'mindcanvas:v1';
const DEFAULT_ZOOM = 0.85;
const DEFAULT_PAN = { x: 0, y: 0 };
const NODE_WIDTH = 176;
const NODE_HEIGHT = 72;
const STICKY_WIDTH = 240;
const STICKY_HEIGHT = 176;

interface CanvasBoard {
  id: string;
  title: string;
  nodes: CanvasNode[];
  zoom: number;
  pan: { x: number; y: number };
}

interface CanvasState {
  boards: CanvasBoard[];
  activeBoardId: string;
}

function createBoard(title: string, options: Partial<CanvasBoard> = {}): CanvasBoard {
  return {
    id: options.id || `board-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    nodes: options.nodes || [],
    zoom: options.zoom ?? DEFAULT_ZOOM,
    pan: options.pan ?? DEFAULT_PAN,
  };
}

function loadState(): CanvasState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);

      if (Array.isArray(parsed?.boards) && parsed.boards.length) {
        const boards = parsed.boards.map((board: Partial<CanvasBoard>, index: number) => createBoard(
          board.title || `Board ${String(index + 1).padStart(2, '0')}`,
          {
            id: board.id,
            nodes: Array.isArray(board.nodes) ? board.nodes : [],
            zoom: typeof board.zoom === 'number' ? board.zoom : DEFAULT_ZOOM,
            pan: board.pan && typeof board.pan.x === 'number' && typeof board.pan.y === 'number'
              ? board.pan
              : DEFAULT_PAN,
          }
        ));

        const activeBoardId = boards.some(board => board.id === parsed.activeBoardId)
          ? parsed.activeBoardId
          : boards[0].id;

        return { boards, activeBoardId };
      }

      if (Array.isArray(parsed?.nodes)) {
        const migratedBoard = createBoard('Board 01', {
          nodes: parsed.nodes,
          zoom: typeof parsed.zoom === 'number' ? parsed.zoom : DEFAULT_ZOOM,
          pan: parsed.pan && typeof parsed.pan.x === 'number' && typeof parsed.pan.y === 'number'
            ? parsed.pan
            : DEFAULT_PAN,
        });

        return { boards: [migratedBoard], activeBoardId: migratedBoard.id };
      }
    }
  } catch {}

  const initialBoard = createBoard('Board 01', {
    nodes: mockCanvasNodes,
    zoom: 0.7,
    pan: { x: 0, y: 0 },
  });

  return { boards: [initialBoard], activeBoardId: initialBoard.id };
}

const nodeColors: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  idea: { bg: 'rgba(0,200,200,0.08)', border: 'rgba(0,200,200,0.3)', text: 'hsl(185,80%,55%)', glow: 'hsla(185,80%,55%,0.3)' },
  problem: { bg: 'rgba(220,60,60,0.08)', border: 'rgba(220,60,60,0.3)', text: 'hsl(0,70%,55%)', glow: 'hsla(0,70%,55%,0.3)' },
  insight: { bg: 'rgba(140,80,220,0.08)', border: 'rgba(140,80,220,0.3)', text: 'hsl(270,60%,60%)', glow: 'hsla(270,60%,60%,0.3)' },
  thought: { bg: 'rgba(120,130,150,0.08)', border: 'rgba(120,130,150,0.3)', text: 'hsl(215,20%,55%)', glow: 'hsla(215,20%,55%,0.2)' },
  sticky: { bg: 'rgba(250,220,50,0.18)', border: 'rgba(250,220,50,0.5)', text: 'hsl(var(--foreground))', glow: 'hsla(50,90%,60%,0.3)' },
};

const stickyBgs = [
  'linear-gradient(180deg, hsl(var(--neon-amber) / 0.38), hsl(var(--neon-amber) / 0.18))',
  'linear-gradient(180deg, hsl(var(--neon-green) / 0.3), hsl(var(--neon-green) / 0.15))',
  'linear-gradient(180deg, hsl(var(--neon-cyan) / 0.3), hsl(var(--neon-cyan) / 0.15))',
  'linear-gradient(180deg, hsl(var(--secondary) / 0.28), hsl(var(--secondary) / 0.14))',
  'linear-gradient(180deg, hsl(var(--destructive) / 0.22), hsl(var(--destructive) / 0.12))',
];

type Tool = 'select' | 'add' | 'sticky' | 'connect' | 'unlink';

function getEdgePoint(node: CanvasNode, target: { x: number; y: number }) {
  const w = node.type === 'sticky' ? (node.width || STICKY_WIDTH) : (node.width || NODE_WIDTH);
  const h = node.type === 'sticky' ? (node.height || STICKY_HEIGHT) : (node.height || NODE_HEIGHT);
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

function getCenter(n: CanvasNode) {
  const w = n.type === 'sticky' ? (n.width || STICKY_WIDTH) : (n.width || NODE_WIDTH);
  const h = n.type === 'sticky' ? (n.height || STICKY_HEIGHT) : (n.height || NODE_HEIGHT);
  return { x: n.x + w / 2, y: n.y + h / 2 };
}

const MindCanvas = () => {
  const saved = useRef(loadState());
  const initialBoard = saved.current.boards.find(board => board.id === saved.current.activeBoardId) || saved.current.boards[0];
  const [boards, setBoards] = useState<CanvasBoard[]>(saved.current.boards);
  const [activeBoardId, setActiveBoardId] = useState(initialBoard.id);
  const [nodes, setNodes] = useState<CanvasNode[]>(initialBoard.nodes);
  const [zoom, setZoom] = useState(initialBoard.zoom);
  const [pan, setPan] = useState(initialBoard.pan);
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
  const dragStart = useRef({ x: 0, y: 0 });
  const nodeStart = useRef({ x: 0, y: 0 });

  const activeBoardTitle = boards.find(board => board.id === activeBoardId)?.title || 'Board 01';

  useEffect(() => {
    setBoards(prev => prev.map(board => board.id === activeBoardId ? { ...board, nodes, zoom, pan } : board));
  }, [activeBoardId, nodes, zoom, pan]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ boards, activeBoardId }));
  }, [boards, activeBoardId]);

  const persistActiveBoard = useCallback(() => (
    boards.map(board => board.id === activeBoardId ? { ...board, nodes, zoom, pan } : board)
  ), [activeBoardId, boards, nodes, pan, zoom]);

  const resetTransientState = useCallback(() => {
    setIsPanning(false);
    setDraggingNode(null);
    setSelectedNode(null);
    setConnectingFrom(null);
    setInlineEditId(null);
  }, []);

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

    setBoards([...nextBoards, newBoard]);
    setActiveBoardId(newBoard.id);
    setNodes(newBoard.nodes);
    setZoom(newBoard.zoom);
    setPan(newBoard.pan);
    resetTransientState();
  }, [persistActiveBoard, resetTransientState]);

  const screenToCanvas = useCallback((cx: number, cy: number) => {
    const r = containerRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: (cx - r.left - pan.x) / zoom, y: (cy - r.top - pan.y) / zoom };
  }, [pan, zoom]);

  const getXY = (e: React.PointerEvent) => ({ x: e.clientX, y: e.clientY });

  // Canvas background pointer down
  const handleCanvasPointerDown = useCallback((e: React.PointerEvent) => {
    // Only handle primary button
    if (e.button !== 0) return;
    const { x, y } = getXY(e);
    const target = e.target as HTMLElement;

    // Check if we clicked on a node element
    const nodeEl = target.closest('[data-node-id]');
    if (nodeEl) {
      const nodeId = nodeEl.getAttribute('data-node-id')!;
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
      dragStart.current = { x, y };
      const node = nodes.find(n => n.id === nodeId);
      if (node) nodeStart.current = { x: node.x, y: node.y };
      return;
    }

    // Clicked on canvas background
    if (activeTool === 'add') {
      e.preventDefault();
      const pos = screenToCanvas(x, y);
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
      return;
    }
    if (activeTool === 'sticky') {
      e.preventDefault();
      const pos = screenToCanvas(x, y);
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
      return;
    }
    if (activeTool === 'connect') {
      setConnectingFrom(null);
      return;
    }

    // Select tool: pan
    setIsPanning(true);
    setSelectedNode(null);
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
    if (!isPanning) return;
    const dx = x - lastPos.current.x;
    const dy = y - lastPos.current.y;
    setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
    lastPos.current = { x, y };
  }, [isPanning, draggingNode, zoom]);

  const handlePointerUp = useCallback(() => {
    setIsPanning(false);
    setDraggingNode(null);
  }, []);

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
    setNodes(prev => prev.filter(n => n.id !== id).map(n => ({ ...n, connections: n.connections.filter(c => c !== id) })));
    setDeleteTarget(null);
    setSelectedNode(null);
  };

  const handleSaveEdit = () => {
    if (!editingNode) return;
    setNodes(prev => prev.map(n => n.id === editingNode.id ? { ...n, content: editContent, type: editType } : n));
    setEditingNode(null);
  };

  const handleInlineEditSave = (nodeId: string) => {
    if (inlineEditText.trim()) {
      setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, content: inlineEditText } : n));
    } else {
      setNodes(prev => prev.filter(n => n.id !== nodeId));
    }
    setInlineEditId(null);
  };

  const handleUnlinkEdge = (fromId: string, toId: string) => {
    setNodes(prev => prev.map(n => n.id === fromId ? { ...n, connections: n.connections.filter(c => c !== toId) } : n));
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
    { tool: 'connect', icon: Link, label: 'Arrow' },
    { tool: 'unlink', icon: Unlink, label: 'Unlink' },
  ];

  return (
    <div className="flex h-[calc(100vh-2rem)] min-h-[720px] w-full flex-col">
      {/* Header */}
      <div className="mb-3 flex items-start justify-between gap-3 px-1 flex-shrink-0">
        <div>
          <h1 className="text-xl sm:text-3xl font-bold text-foreground">Mind <span className="neon-text">Canvas</span></h1>
          <p className="text-muted-foreground text-[10px] sm:text-sm">{activeBoardTitle} • click to create • drag to move • double-click to edit</p>
        </div>
        <div className="flex items-center gap-1 self-start">
          <button onClick={() => setZoom(z => Math.max(0.15, z - 0.15))} className="w-7 h-7 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground"><ZoomOut className="w-3.5 h-3.5" /></button>
          <span className="text-[10px] text-muted-foreground w-9 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(z => Math.min(3, z + 0.15))} className="w-7 h-7 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground"><ZoomIn className="w-3.5 h-3.5" /></button>
          <button onClick={() => { setZoom(DEFAULT_ZOOM); setPan(DEFAULT_PAN); }} className="w-7 h-7 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground"><Maximize2 className="w-3.5 h-3.5" /></button>
        </div>
      </div>

      <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 flex-shrink-0">
        {boards.map(board => (
          <button
            key={board.id}
            onClick={() => handleSwitchBoard(board.id)}
            className={`glass-panel whitespace-nowrap px-3 py-2 text-xs font-medium transition-all ${board.id === activeBoardId ? 'border-primary/50 text-primary neon-glow' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {board.title}
          </button>
        ))}
        <button
          onClick={handleCreateBoard}
          className="glass-panel flex items-center gap-1.5 whitespace-nowrap border-dashed border-primary/30 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10"
        >
          <Plus className="h-3.5 w-3.5" />
          New board
        </button>
      </div>

      {/* Toolbar */}
      <div className="mb-3 flex items-center gap-1 glass-panel px-2 py-1.5 w-fit flex-wrap flex-shrink-0">
        {tools.map(({ tool, icon: Icon, label }) => (
          <button key={tool}
            onClick={() => { setActiveTool(tool); setConnectingFrom(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
              activeTool === tool
                ? 'bg-primary/20 border border-primary/40 text-primary shadow-[0_0_10px_hsla(185,80%,55%,0.2)]'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/20 border border-transparent'
            }`}>
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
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
        onWheel={(e) => {
          e.preventDefault();
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect) return;
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;
          const newZoom = Math.max(0.15, Math.min(3, zoom + (e.deltaY > 0 ? -0.08 : 0.08)));
          const scale = newZoom / zoom;
          setPan(p => ({ x: mx - scale * (mx - p.x), y: my - scale * (my - p.y) }));
          setZoom(newZoom);
        }}
      >
        {/* Infinite grid */}
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: 'radial-gradient(circle, hsl(185,80%,55%) 1px, transparent 1px)',
          backgroundSize: `${30 * zoom}px ${30 * zoom}px`,
          backgroundPosition: `${pan.x % (30 * zoom)}px ${pan.y % (30 * zoom)}px`,
          opacity: 0.04,
        }} />

        {/* SVG connections */}
        <svg className="absolute inset-0 w-full h-full" style={{ overflow: 'visible', pointerEvents: 'none' }}>
        <svg className="absolute inset-0 w-full h-full" style={{ overflow: 'visible', pointerEvents: activeTool === 'unlink' ? 'auto' : 'none' }}>
          <defs>
            <filter id="cGlow"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            <marker id="ah" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto">
              <path d="M 0 0 L 10 4 L 0 8 z" fill="hsla(185,80%,55%,0.7)" />
            </marker>
            <marker id="ahP" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto">
              <path d="M 0 0 L 10 4 L 0 8 z" fill="hsla(185,80%,55%,0.3)" />
            </marker>
          </defs>
          <g style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}>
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
                    <path d={curvePath(from, to)}
                      stroke="hsla(185,80%,55%,0.4)" strokeWidth={2} fill="none" markerEnd="url(#ah)" filter="url(#cGlow)" />
                    {/* Clickable hit area for unlinking */}
                    <path d={curvePath(from, to)}
                      stroke="transparent" strokeWidth={14} fill="none"
                      style={{ pointerEvents: activeTool === 'unlink' ? 'stroke' : 'none', cursor: 'pointer' }}
                      onClick={(e) => { e.stopPropagation(); handleUnlinkEdge(node.id, cid); }}
                    />
                    {/* Unlink indicator on hover */}
                    {activeTool === 'unlink' && (
                      <circle cx={(from.x + to.x) / 2} cy={(from.y + to.y) / 2} r={8}
                        fill="hsla(0,70%,50%,0.15)" stroke="hsla(0,70%,50%,0.4)" strokeWidth={1}
                        style={{ pointerEvents: 'none' }} />
                    )}
                  </g>
                );
              })
            )}
            {connectPreview && (
              <path d={curvePath(connectPreview.from, connectPreview.to)}
                stroke="hsla(185,80%,55%,0.25)" strokeWidth={2} strokeDasharray="8 4" fill="none" markerEnd="url(#ahP)" />
            )}
          </g>
        </svg>

        {/* Nodes */}
        <div style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: '0 0', position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', overflow: 'visible' }}>
          {nodes.map(node => {
            const c = nodeColors[node.type];
            const sel = selectedNode === node.id;
            const sticky = node.type === 'sticky';
            const editing = inlineEditId === node.id;

            return (
              <div key={node.id}
                data-node-id={node.id}
                className={`absolute select-none ${sel ? 'z-20' : 'z-10'}`}
                style={{
                  left: node.x, top: node.y,
                  width: sticky ? (node.width || STICKY_WIDTH) : (node.width || NODE_WIDTH),
                  transition: draggingNode === node.id ? 'none' : 'box-shadow 0.2s',
                }}
                onDoubleClick={(e) => handleNodeDoubleClick(e, node.id)}
              >
                {sticky ? (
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
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-9 rounded-t-[1.1rem]" style={{ background: 'linear-gradient(180deg, hsl(var(--foreground) / 0.12), transparent)' }} />
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-30">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center"
                        style={{ background: 'linear-gradient(135deg, hsl(0,70%,50%), hsl(0,70%,40%))', boxShadow: '0 2px 6px rgba(0,0,0,0.4)' }}>
                        <Pin className="w-2.5 h-2.5 text-white" />
                      </div>
                    </div>
                    <div className="flex h-full flex-col p-4 pt-6">
                      {editing ? (
                        <textarea autoFocus value={inlineEditText}
                          onChange={(e) => setInlineEditText(e.target.value)}
                          onBlur={() => handleInlineEditSave(node.id)}
                          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleInlineEditSave(node.id); } if (e.key === 'Escape') handleInlineEditSave(node.id); }}
                          className="flex-1 resize-none bg-transparent border-none text-sm font-medium leading-relaxed outline-none placeholder:text-foreground/45"
                          style={{ color: c.text }} placeholder="Write something..." />
                      ) : (
                        <>
                          <p className="flex-1 overflow-hidden whitespace-pre-wrap break-words text-sm font-medium leading-relaxed" style={{ color: c.text }}>
                            {node.content || 'Double-click to edit'}
                          </p>
                          <p className="mt-3 text-[10px] uppercase tracking-[0.22em] text-foreground/55">Sticky note</p>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className={`rounded-xl px-4 py-3 backdrop-blur-sm ${sel ? 'ring-1 ring-primary/50' : ''}`}
                    style={{
                      background: c.bg, border: `1px solid ${c.border}`,
                      minHeight: node.height || NODE_HEIGHT,
                      boxShadow: sel ? `0 0 25px ${c.glow}` : undefined,
                    }}>
                    {editing ? (
                      <input autoFocus value={inlineEditText}
                        onChange={(e) => setInlineEditText(e.target.value)}
                        onBlur={() => handleInlineEditSave(node.id)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleInlineEditSave(node.id); if (e.key === 'Escape') handleInlineEditSave(node.id); }}
                        className="w-full bg-transparent border-none text-sm font-medium outline-none"
                        style={{ color: c.text }} placeholder="Type your idea..." />
                    ) : (
                      <>
                        <p className="text-sm font-medium whitespace-pre-wrap break-words" style={{ color: c.text }}>
                          {node.content || 'Double-click to edit'}
                        </p>
                        <p className="text-[10px] mt-1 opacity-60" style={{ color: c.text }}>{node.type}</p>
                      </>
                    )}
                  </div>
                )}

                {/* Action buttons */}
                {sel && !editing && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
                    className="absolute -top-10 left-1/2 -translate-x-1/2 flex gap-1 z-30">
                    <button onPointerDown={(e) => { e.stopPropagation(); setEditingNode(node); setEditContent(node.content); setEditType(node.type); }}
                      className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-primary"><Edit3 className="w-3 h-3" /></button>
                    <button onPointerDown={(e) => { e.stopPropagation(); setDeleteTarget(node.id); }}
                      className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-destructive"><Trash2 className="w-3 h-3" /></button>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>

        {/* Minimap */}
        <div className="absolute bottom-2 right-2 w-28 h-20 glass-panel overflow-hidden opacity-50 hover:opacity-100 transition-opacity hidden sm:block pointer-events-none">
          <svg viewBox="-100 -100 1200 800" className="w-full h-full">
            {nodes.map(node => (
              <rect key={node.id} x={node.x} y={node.y}
                width={node.type === 'sticky' ? 12 : 8} height={node.type === 'sticky' ? 10 : 5}
                fill={nodeColors[node.type]?.text || '#666'} rx={1} opacity={0.8} />
            ))}
            <rect x={-pan.x / zoom} y={-pan.y / zoom}
              width={(containerRef.current?.clientWidth || 800) / zoom}
              height={(containerRef.current?.clientHeight || 500) / zoom}
              fill="none" stroke="hsla(185,80%,55%,0.4)" strokeWidth={3} rx={2} />
          </svg>
        </div>

        {/* Help hint */}
        <div className="absolute top-2 left-2 text-[10px] text-muted-foreground/50 pointer-events-none">
          {activeTool === 'select' && 'Drag background to pan • Drag nodes to move • Double-click to edit'}
          {activeTool === 'add' && '✦ Click anywhere to place a node'}
          {activeTool === 'sticky' && '✦ Click anywhere to place a sticky note'}
          {activeTool === 'connect' && (connectingFrom ? '✦ Now click the target node' : '✦ Click source node first')}
          {activeTool === 'unlink' && '✦ Click on an arrow to remove it'}
        </div>
      </div>

      {/* Edit modal */}
      <AnimatePresence>
        {editingNode && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm p-4"
            onClick={() => setEditingNode(null)}>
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
    </div>
  );
};

export default MindCanvas;
