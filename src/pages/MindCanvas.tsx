import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2, Edit3, Trash2, X, StickyNote, ArrowRight, MousePointer, Pin, Type, Link } from 'lucide-react';
import { mockCanvasNodes, type CanvasNode } from '@/lib/mockData';
import ConfirmDialog from '@/components/ConfirmDialog';

const nodeColors: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  idea: { bg: 'rgba(0,200,200,0.08)', border: 'rgba(0,200,200,0.3)', text: 'hsl(185,80%,55%)', glow: 'hsla(185,80%,55%,0.3)' },
  problem: { bg: 'rgba(220,60,60,0.08)', border: 'rgba(220,60,60,0.3)', text: 'hsl(0,70%,55%)', glow: 'hsla(0,70%,55%,0.3)' },
  insight: { bg: 'rgba(140,80,220,0.08)', border: 'rgba(140,80,220,0.3)', text: 'hsl(270,60%,60%)', glow: 'hsla(270,60%,60%,0.3)' },
  thought: { bg: 'rgba(120,130,150,0.08)', border: 'rgba(120,130,150,0.3)', text: 'hsl(215,20%,55%)', glow: 'hsla(215,20%,55%,0.2)' },
  sticky: { bg: 'rgba(250,220,50,0.15)', border: 'rgba(250,220,50,0.5)', text: 'hsl(50,90%,60%)', glow: 'hsla(50,90%,60%,0.3)' },
};

const stickyBgs = [
  'hsla(50,90%,60%,0.2)', 'hsla(120,60%,50%,0.15)', 'hsla(200,80%,55%,0.15)',
  'hsla(320,70%,55%,0.15)', 'hsla(30,90%,55%,0.15)',
];

type Tool = 'select' | 'add' | 'sticky' | 'connect';

const MindCanvas = () => {
  const [nodes, setNodes] = useState<CanvasNode[]>(mockCanvasNodes);
  const [zoom, setZoom] = useState(0.7);
  const [pan, setPan] = useState({ x: 0, y: 0 });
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

  const screenToCanvas = useCallback((cx: number, cy: number) => {
    const r = containerRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: (cx - r.left - pan.x) / zoom, y: (cy - r.top - pan.y) / zoom };
  }, [pan, zoom]);

  const getXY = (e: React.MouseEvent | React.TouchEvent) => {
    if ('touches' in e) {
      const t = e.touches[0] || (e as any).changedTouches?.[0];
      return { x: t?.clientX ?? 0, y: t?.clientY ?? 0 };
    }
    return { x: (e as React.MouseEvent).clientX, y: (e as React.MouseEvent).clientY };
  };

  const handlePointerDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const { x, y } = getXY(e);
    if ((e.target as HTMLElement).closest('.canvas-node')) return;

    if (activeTool === 'add') {
      const pos = screenToCanvas(x, y);
      const n: CanvasNode = { id: `n${Date.now()}`, x: pos.x - 70, y: pos.y - 20, content: '', type: 'idea', connections: [] };
      setNodes(prev => [...prev, n]);
      setInlineEditId(n.id);
      setInlineEditText('');
      return;
    }
    if (activeTool === 'sticky') {
      const pos = screenToCanvas(x, y);
      const n: CanvasNode = { id: `n${Date.now()}`, x: pos.x - 80, y: pos.y - 60, content: '', type: 'sticky', connections: [], color: stickyBgs[Math.floor(Math.random() * stickyBgs.length)], width: 180, height: 140 };
      setNodes(prev => [...prev, n]);
      setInlineEditId(n.id);
      setInlineEditText('');
      return;
    }
    if (activeTool === 'connect' && connectingFrom) { setConnectingFrom(null); return; }

    setIsPanning(true);
    setSelectedNode(null);
    lastPos.current = { x, y };
  }, [activeTool, screenToCanvas, connectingFrom]);

  const handlePointerMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const { x, y } = getXY(e);
    setMousePos({ x, y });

    if (draggingNode) {
      const dx = (x - dragStart.current.x) / zoom;
      const dy = (y - dragStart.current.y) / zoom;
      setNodes(prev => prev.map(n => n.id === draggingNode ? { ...n, x: nodeStart.current.x + dx, y: nodeStart.current.y + dy } : n));
      return;
    }
    if (!isPanning) return;
    setPan(prev => ({ x: prev.x + x - lastPos.current.x, y: prev.y + y - lastPos.current.y }));
    lastPos.current = { x, y };
  }, [isPanning, draggingNode, zoom]);

  const handlePointerUp = useCallback(() => { setIsPanning(false); setDraggingNode(null); }, []);

  const handleNodeDown = useCallback((e: React.MouseEvent | React.TouchEvent, nodeId: string) => {
    e.stopPropagation();
    if ('preventDefault' in e) e.preventDefault();
    const { x, y } = getXY(e);

    if (activeTool === 'connect') {
      if (!connectingFrom) { setConnectingFrom(nodeId); }
      else if (connectingFrom !== nodeId) {
        setNodes(prev => prev.map(n => n.id === connectingFrom ? { ...n, connections: [...new Set([...n.connections, nodeId])] } : n));
        setConnectingFrom(null);
      }
      return;
    }

    setDraggingNode(nodeId);
    setSelectedNode(nodeId);
    dragStart.current = { x, y };
    const node = nodes.find(n => n.id === nodeId);
    if (node) nodeStart.current = { x: node.x, y: node.y };
  }, [activeTool, connectingFrom, nodes]);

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

  const getCenter = (n: CanvasNode) => ({ x: n.x + (n.width || 140) / 2, y: n.y + (n.height || 50) / 2 });

  const curvePath = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    return `M ${a.x} ${a.y} C ${a.x + dx * 0.4} ${a.y}, ${a.x + dx * 0.6} ${b.y}, ${b.x} ${b.y}`;
  };

  const connectPreview = connectingFrom ? (() => {
    const from = nodes.find(n => n.id === connectingFrom);
    if (!from) return null;
    return { from: getCenter(from), to: screenToCanvas(mousePos.x, mousePos.y) };
  })() : null;

  const tools: { tool: Tool; icon: typeof MousePointer; label: string; shortLabel: string }[] = [
    { tool: 'select', icon: MousePointer, label: 'Select & Move', shortLabel: 'Move' },
    { tool: 'add', icon: Type, label: 'Add Node', shortLabel: 'Node' },
    { tool: 'sticky', icon: StickyNote, label: 'Sticky Note', shortLabel: 'Sticky' },
    { tool: 'connect', icon: Link, label: 'Connect Arrow', shortLabel: 'Arrow' },
  ];

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-2 flex items-center justify-between px-1">
        <div>
          <h1 className="text-xl sm:text-3xl font-bold text-foreground">Mind <span className="neon-text">Canvas</span></h1>
          <p className="text-muted-foreground text-[10px] sm:text-sm">Tap canvas to create • drag to move • double-tap to edit</p>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setZoom(z => Math.max(0.15, z - 0.15))} className="w-7 h-7 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground"><ZoomOut className="w-3.5 h-3.5" /></button>
          <span className="text-[10px] text-muted-foreground w-9 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(z => Math.min(3, z + 0.15))} className="w-7 h-7 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground"><ZoomIn className="w-3.5 h-3.5" /></button>
          <button onClick={() => { setZoom(0.7); setPan({ x: 0, y: 0 }); }} className="w-7 h-7 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground"><Maximize2 className="w-3.5 h-3.5" /></button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="mb-2 flex items-center gap-1 glass-panel px-2 py-1.5 w-fit flex-wrap">
        {tools.map(({ tool, icon: Icon, shortLabel }) => (
          <button key={tool}
            onClick={() => { setActiveTool(tool); setConnectingFrom(null); }}
            className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
              activeTool === tool
                ? 'bg-primary/20 border border-primary/40 text-primary shadow-[0_0_10px_hsla(185,80%,55%,0.2)]'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/20 border border-transparent'
            }`}>
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{shortLabel}</span>
          </button>
        ))}
        {connectingFrom && (
          <span className="text-[10px] text-primary animate-pulse ml-1">Tap target node...</span>
        )}
      </div>

      {/* Canvas area */}
      <div
        ref={containerRef}
        className="glass-panel relative overflow-hidden touch-none"
        style={{
          height: 'calc(100vh - 200px)',
          minHeight: 300,
          cursor: activeTool === 'add' || activeTool === 'sticky' ? 'crosshair'
            : activeTool === 'connect' ? (connectingFrom ? 'cell' : 'crosshair')
            : isPanning ? 'grabbing' : draggingNode ? 'move' : 'grab',
        }}
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
        onWheel={(e) => { e.preventDefault(); setZoom(z => Math.max(0.15, Math.min(3, z + (e.deltaY > 0 ? -0.08 : 0.08)))); }}
      >
        {/* Grid */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: 'radial-gradient(circle, hsl(185,80%,55%) 1px, transparent 1px)',
          backgroundSize: `${30 * zoom}px ${30 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }} />

        {/* Connection lines SVG */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}>
          <defs>
            <filter id="cGlow"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            <marker id="ah" markerWidth="12" markerHeight="10" refX="10" refY="5" orient="auto">
              <path d="M 0 0 L 12 5 L 0 10 z" fill="hsla(185,80%,55%,0.6)" />
            </marker>
            <marker id="ahP" markerWidth="12" markerHeight="10" refX="10" refY="5" orient="auto">
              <path d="M 0 0 L 12 5 L 0 10 z" fill="hsla(185,80%,55%,0.3)" />
            </marker>
          </defs>

          {nodes.map(node =>
            node.connections.map(cid => {
              const t = nodes.find(n => n.id === cid);
              if (!t) return null;
              return (
                <path key={`${node.id}-${cid}`} d={curvePath(getCenter(node), getCenter(t))}
                  stroke="hsla(185,80%,55%,0.4)" strokeWidth={2.5} fill="none" markerEnd="url(#ah)" filter="url(#cGlow)" />
              );
            })
          )}
          {connectPreview && (
            <path d={curvePath(connectPreview.from, connectPreview.to)}
              stroke="hsla(185,80%,55%,0.25)" strokeWidth={2} strokeDasharray="8 4" fill="none" markerEnd="url(#ahP)" />
          )}
        </svg>

        {/* Nodes */}
        <div style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}>
          {nodes.map((node, i) => {
            const c = nodeColors[node.type];
            const sel = selectedNode === node.id;
            const sticky = node.type === 'sticky';
            const editing = inlineEditId === node.id;

            return (
              <div key={node.id}
                className={`canvas-node absolute select-none ${sel ? 'z-20' : 'z-10'}`}
                style={{
                  left: node.x, top: node.y,
                  width: sticky ? (node.width || 180) : 'auto',
                  minWidth: sticky ? undefined : 100,
                  maxWidth: sticky ? undefined : 240,
                  transition: draggingNode === node.id ? 'none' : 'box-shadow 0.2s',
                }}
                onMouseDown={(e) => handleNodeDown(e, node.id)}
                onTouchStart={(e) => handleNodeDown(e, node.id)}
                onDoubleClick={(e) => { e.stopPropagation(); setInlineEditId(node.id); setInlineEditText(node.content); }}
              >
                {sticky ? (
                  <div className={`relative rounded-sm shadow-lg ${sel ? 'shadow-xl' : ''}`}
                    style={{
                      background: node.color || stickyBgs[0],
                      border: `1px solid ${c.border}`,
                      height: node.height || 140,
                      backdropFilter: 'blur(10px)',
                      boxShadow: sel ? `0 0 25px ${c.glow}, 0 4px 20px rgba(0,0,0,0.3)` : '0 4px 15px rgba(0,0,0,0.2)',
                    }}>
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-30">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center"
                        style={{ background: 'linear-gradient(135deg, hsl(0,70%,50%), hsl(0,70%,40%))', boxShadow: '0 2px 6px rgba(0,0,0,0.4)' }}>
                        <Pin className="w-2.5 h-2.5 text-white" />
                      </div>
                    </div>
                    <div className="p-3 pt-5 h-full flex flex-col">
                      {editing ? (
                        <textarea autoFocus value={inlineEditText}
                          onChange={(e) => setInlineEditText(e.target.value)}
                          onBlur={() => handleInlineEditSave(node.id)}
                          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleInlineEditSave(node.id); } if (e.key === 'Escape') handleInlineEditSave(node.id); }}
                          className="flex-1 bg-transparent border-none outline-none text-xs resize-none"
                          style={{ color: 'hsl(40,10%,15%)' }} placeholder="Write something..." />
                      ) : (
                        <p className="text-xs leading-relaxed flex-1 overflow-hidden" style={{ color: 'hsl(40,10%,15%)' }}>
                          {node.content || 'Double-tap to edit'}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className={`rounded-xl px-4 py-3 backdrop-blur-sm ${sel ? 'ring-1 ring-primary/50' : ''}`}
                    style={{
                      background: c.bg, border: `1px solid ${c.border}`,
                      boxShadow: sel ? `0 0 25px ${c.glow}` : undefined,
                    }}>
                    {editing ? (
                      <input autoFocus value={inlineEditText}
                        onChange={(e) => setInlineEditText(e.target.value)}
                        onBlur={() => handleInlineEditSave(node.id)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleInlineEditSave(node.id); if (e.key === 'Escape') handleInlineEditSave(node.id); }}
                        className="bg-transparent border-none outline-none text-xs font-medium w-full"
                        style={{ color: c.text }} placeholder="Type your idea..." />
                    ) : (
                      <>
                        <p className="text-xs font-medium whitespace-nowrap" style={{ color: c.text }}>
                          {node.content || 'Double-tap to edit'}
                        </p>
                        <p className="text-[10px] mt-1 opacity-60" style={{ color: c.text }}>{node.type}</p>
                      </>
                    )}
                  </div>
                )}

                {/* Action buttons on selection */}
                {sel && !editing && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
                    className="absolute -top-10 left-1/2 -translate-x-1/2 flex gap-1 z-30">
                    <button onClick={(e) => { e.stopPropagation(); setEditingNode(node); setEditContent(node.content); setEditType(node.type); }}
                      className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-primary"><Edit3 className="w-3 h-3" /></button>
                    <button onClick={(e) => { e.stopPropagation(); setDeleteTarget(node.id); }}
                      className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-destructive"><Trash2 className="w-3 h-3" /></button>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>

        {/* Minimap */}
        <div className="absolute bottom-2 right-2 w-28 h-20 glass-panel overflow-hidden opacity-50 hover:opacity-100 transition-opacity hidden sm:block">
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
        <div className="absolute top-2 left-2 text-[10px] text-muted-foreground/50">
          {activeTool === 'select' && 'Drag nodes to move • Double-tap to edit'}
          {activeTool === 'add' && '✦ Tap anywhere to place a node'}
          {activeTool === 'sticky' && '✦ Tap anywhere to place a sticky note'}
          {activeTool === 'connect' && (connectingFrom ? '✦ Now tap the target node' : '✦ Tap source node first')}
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
