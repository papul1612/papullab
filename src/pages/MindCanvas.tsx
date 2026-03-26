import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2, Plus, Edit3, Trash2, X, StickyNote, ArrowRight, MousePointer, Pin, Type } from 'lucide-react';
import { mockCanvasNodes, type CanvasNode } from '@/lib/mockData';
import ConfirmDialog from '@/components/ConfirmDialog';

const nodeColors: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  idea: { bg: 'rgba(0, 200, 200, 0.08)', border: 'rgba(0, 200, 200, 0.3)', text: 'hsl(185, 80%, 55%)', glow: 'hsla(185, 80%, 55%, 0.3)' },
  problem: { bg: 'rgba(220, 60, 60, 0.08)', border: 'rgba(220, 60, 60, 0.3)', text: 'hsl(0, 70%, 55%)', glow: 'hsla(0, 70%, 55%, 0.3)' },
  insight: { bg: 'rgba(140, 80, 220, 0.08)', border: 'rgba(140, 80, 220, 0.3)', text: 'hsl(270, 60%, 60%)', glow: 'hsla(270, 60%, 60%, 0.3)' },
  thought: { bg: 'rgba(120, 130, 150, 0.08)', border: 'rgba(120, 130, 150, 0.3)', text: 'hsl(215, 20%, 55%)', glow: 'hsla(215, 20%, 55%, 0.2)' },
  sticky: { bg: 'rgba(250, 220, 50, 0.15)', border: 'rgba(250, 220, 50, 0.5)', text: 'hsl(50, 90%, 60%)', glow: 'hsla(50, 90%, 60%, 0.3)' },
};

const stickyColors = [
  'hsla(50, 90%, 60%, 0.2)',
  'hsla(120, 60%, 50%, 0.15)',
  'hsla(200, 80%, 55%, 0.15)',
  'hsla(320, 70%, 55%, 0.15)',
  'hsla(30, 90%, 55%, 0.15)',
];

type Tool = 'select' | 'add' | 'sticky' | 'connect';

const MindCanvas = () => {
  const [nodes, setNodes] = useState<CanvasNode[]>(mockCanvasNodes);
  const [zoom, setZoom] = useState(1);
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
  const lastMousePos = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const nodeStartPos = useRef({ x: 0, y: 0 });

  const screenToCanvas = useCallback((clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  }, [pan, zoom]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    setZoom(z => Math.max(0.15, Math.min(3, z + delta)));
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.canvas-node')) return;

    if (activeTool === 'add') {
      const pos = screenToCanvas(e.clientX, e.clientY);
      const newNode: CanvasNode = {
        id: `n${Date.now()}`,
        x: pos.x - 70,
        y: pos.y - 20,
        content: '',
        type: 'idea',
        connections: [],
      };
      setNodes(prev => [...prev, newNode]);
      setInlineEditId(newNode.id);
      setInlineEditText('');
      return;
    }

    if (activeTool === 'sticky') {
      const pos = screenToCanvas(e.clientX, e.clientY);
      const newNode: CanvasNode = {
        id: `n${Date.now()}`,
        x: pos.x - 80,
        y: pos.y - 60,
        content: '',
        type: 'sticky',
        connections: [],
        color: stickyColors[Math.floor(Math.random() * stickyColors.length)],
        width: 180,
        height: 140,
      };
      setNodes(prev => [...prev, newNode]);
      setInlineEditId(newNode.id);
      setInlineEditText('');
      return;
    }

    if (activeTool === 'connect' && connectingFrom) {
      setConnectingFrom(null);
      return;
    }

    setIsPanning(true);
    setSelectedNode(null);
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  }, [activeTool, screenToCanvas, connectingFrom]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    setMousePos({ x: e.clientX, y: e.clientY });

    if (draggingNode) {
      const dx = (e.clientX - dragStartPos.current.x) / zoom;
      const dy = (e.clientY - dragStartPos.current.y) / zoom;
      setNodes(prev => prev.map(n =>
        n.id === draggingNode
          ? { ...n, x: nodeStartPos.current.x + dx, y: nodeStartPos.current.y + dy }
          : n
      ));
      return;
    }

    if (!isPanning) return;
    const dx = e.clientX - lastMousePos.current.x;
    const dy = e.clientY - lastMousePos.current.y;
    setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  }, [isPanning, draggingNode, zoom]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
    setDraggingNode(null);
  }, []);

  const handleNodeMouseDown = useCallback((e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();

    if (activeTool === 'connect') {
      if (!connectingFrom) {
        setConnectingFrom(nodeId);
      } else if (connectingFrom !== nodeId) {
        setNodes(prev => prev.map(n =>
          n.id === connectingFrom
            ? { ...n, connections: [...new Set([...n.connections, nodeId])] }
            : n
        ));
        setConnectingFrom(null);
      }
      return;
    }

    setDraggingNode(nodeId);
    setSelectedNode(nodeId);
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    const node = nodes.find(n => n.id === nodeId);
    if (node) nodeStartPos.current = { x: node.x, y: node.y };
  }, [activeTool, connectingFrom, nodes]);

  const handleDeleteNode = (id: string) => {
    setNodes(prev => prev.filter(n => n.id !== id).map(n => ({
      ...n, connections: n.connections.filter(c => c !== id)
    })));
    setDeleteTarget(null);
    setSelectedNode(null);
  };

  const handleSaveEdit = () => {
    if (!editingNode) return;
    setNodes(prev => prev.map(n =>
      n.id === editingNode.id ? { ...n, content: editContent, type: editType } : n
    ));
    setEditingNode(null);
  };

  const handleInlineEditSave = (nodeId: string) => {
    if (inlineEditText.trim()) {
      setNodes(prev => prev.map(n =>
        n.id === nodeId ? { ...n, content: inlineEditText } : n
      ));
    } else {
      setNodes(prev => prev.filter(n => n.id !== nodeId));
    }
    setInlineEditId(null);
  };

  const getNodeCenter = (node: CanvasNode) => ({
    x: node.x + (node.width || 140) / 2,
    y: node.y + (node.height || 50) / 2,
  });

  const getArrowPath = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const cx1 = from.x + dx * 0.4;
    const cy1 = from.y;
    const cx2 = from.x + dx * 0.6;
    const cy2 = to.y;
    return `M ${from.x} ${from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${to.x} ${to.y}`;
  };

  // Connecting line preview
  const connectPreview = connectingFrom ? (() => {
    const fromNode = nodes.find(n => n.id === connectingFrom);
    if (!fromNode) return null;
    const from = getNodeCenter(fromNode);
    const to = screenToCanvas(mousePos.x, mousePos.y);
    return { from, to };
  })() : null;

  return (
    <div className="max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Mind <span className="neon-text">Canvas</span></h1>
          <p className="text-muted-foreground mt-1 text-sm">Infinite whiteboard — click anywhere to create</p>
        </div>
        <div className="flex items-center gap-1">
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => setZoom(z => Math.max(0.15, z - 0.15))}
            className="w-8 h-8 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground">
            <ZoomOut className="w-4 h-4" />
          </motion.button>
          <span className="text-xs text-muted-foreground w-12 text-center">{Math.round(zoom * 100)}%</span>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => setZoom(z => Math.min(3, z + 0.15))}
            className="w-8 h-8 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground">
            <ZoomIn className="w-4 h-4" />
          </motion.button>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
            className="w-8 h-8 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground">
            <Maximize2 className="w-4 h-4" />
          </motion.button>
        </div>
      </motion.div>

      {/* Toolbar */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="mb-3 flex items-center gap-2 glass-panel px-3 py-2 w-fit">
        {([
          { tool: 'select' as Tool, icon: MousePointer, label: 'Select & Move' },
          { tool: 'add' as Tool, icon: Type, label: 'Add Node' },
          { tool: 'sticky' as Tool, icon: StickyNote, label: 'Sticky Note' },
          { tool: 'connect' as Tool, icon: ArrowRight, label: 'Connect' },
        ]).map(({ tool, icon: Icon, label }) => (
          <motion.button key={tool} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => { setActiveTool(tool); setConnectingFrom(null); }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTool === tool
                ? 'bg-primary/20 border border-primary/40 text-primary shadow-[0_0_12px_hsla(185,80%,55%,0.2)]'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/20'
            }`}>
            <Icon className="w-3.5 h-3.5" />
            {label}
          </motion.button>
        ))}

        <div className="w-px h-6 bg-muted/30 mx-1" />

        {connectingFrom && (
          <span className="text-xs text-primary animate-pulse">Click target node to connect...</span>
        )}
      </motion.div>

      {/* Canvas */}
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
        className="glass-panel relative overflow-hidden"
        style={{
          height: 'calc(100vh - 220px)',
          cursor: activeTool === 'add' || activeTool === 'sticky' ? 'crosshair'
            : activeTool === 'connect' ? (connectingFrom ? 'cell' : 'crosshair')
            : isPanning ? 'grabbing' : draggingNode ? 'move' : 'grab',
        }}
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}>

        {/* Grid dots */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: 'radial-gradient(circle, hsl(185, 80%, 55%) 1px, transparent 1px)',
          backgroundSize: `${30 * zoom}px ${30 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }} />

        {/* SVG connections with arrows */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}>
          <defs>
            <filter id="connGlow">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <marker id="arrowHead" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto">
              <path d="M 0 0 L 10 4 L 0 8 z" fill="hsla(185, 80%, 55%, 0.5)" />
            </marker>
            <marker id="arrowHeadPreview" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto">
              <path d="M 0 0 L 10 4 L 0 8 z" fill="hsla(185, 80%, 55%, 0.3)" />
            </marker>
          </defs>

          {nodes.map(node =>
            node.connections.map(connId => {
              const target = nodes.find(n => n.id === connId);
              if (!target) return null;
              const from = getNodeCenter(node);
              const to = getNodeCenter(target);
              return (
                <path key={`${node.id}-${connId}`}
                  d={getArrowPath(from, to)}
                  stroke="hsla(185, 80%, 55%, 0.35)"
                  strokeWidth={2}
                  fill="none"
                  markerEnd="url(#arrowHead)"
                  filter="url(#connGlow)"
                />
              );
            })
          )}

          {connectPreview && (
            <path
              d={getArrowPath(connectPreview.from, connectPreview.to)}
              stroke="hsla(185, 80%, 55%, 0.2)"
              strokeWidth={2}
              strokeDasharray="8 4"
              fill="none"
              markerEnd="url(#arrowHeadPreview)"
            />
          )}
        </svg>

        {/* Nodes layer */}
        <div style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}>
          {nodes.map((node, i) => {
            const colors = nodeColors[node.type];
            const isSelected = selectedNode === node.id;
            const isSticky = node.type === 'sticky';
            const isEditing = inlineEditId === node.id;

            return (
              <motion.div key={node.id}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05, type: 'spring', damping: 20 }}
                className={`canvas-node absolute select-none ${isSelected ? 'z-20' : 'z-10'}`}
                style={{
                  left: node.x,
                  top: node.y,
                  width: isSticky ? (node.width || 180) : 'auto',
                  minWidth: isSticky ? undefined : 100,
                  maxWidth: isSticky ? undefined : 240,
                }}
                onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setInlineEditId(node.id);
                  setInlineEditText(node.content);
                }}>

                {isSticky ? (
                  /* Sticky Note */
                  <div className={`relative rounded-sm shadow-lg transition-shadow ${isSelected ? 'shadow-xl' : ''}`}
                    style={{
                      background: node.color || stickyColors[0],
                      border: `1px solid ${colors.border}`,
                      height: node.height || 140,
                      backdropFilter: 'blur(10px)',
                      boxShadow: isSelected ? `0 0 25px ${colors.glow}, 0 4px 20px rgba(0,0,0,0.3)` : '0 4px 15px rgba(0,0,0,0.2)',
                    }}>
                    {/* Pin */}
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-30">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center"
                        style={{
                          background: 'linear-gradient(135deg, hsl(0, 70%, 50%), hsl(0, 70%, 40%))',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                        }}>
                        <Pin className="w-2.5 h-2.5 text-white" />
                      </div>
                    </div>

                    <div className="p-3 pt-4 h-full flex flex-col">
                      {isEditing ? (
                        <textarea
                          autoFocus
                          value={inlineEditText}
                          onChange={(e) => setInlineEditText(e.target.value)}
                          onBlur={() => handleInlineEditSave(node.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleInlineEditSave(node.id);
                            }
                            if (e.key === 'Escape') handleInlineEditSave(node.id);
                          }}
                          className="flex-1 bg-transparent border-none outline-none text-xs resize-none"
                          style={{ color: 'hsl(40, 10%, 15%)' }}
                          placeholder="Write something..."
                        />
                      ) : (
                        <p className="text-xs leading-relaxed flex-1 overflow-hidden"
                          style={{ color: 'hsl(40, 10%, 15%)' }}>
                          {node.content || 'Double-click to edit'}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Regular Node */
                  <div className={`rounded-xl px-4 py-3 backdrop-blur-sm transition-all ${isSelected ? 'ring-1 ring-primary/50' : ''}`}
                    style={{
                      background: colors.bg,
                      border: `1px solid ${colors.border}`,
                      boxShadow: isSelected ? `0 0 25px ${colors.glow}` : undefined,
                      animation: 'breathing 4s ease-in-out infinite',
                      animationDelay: `${i * 0.5}s`,
                    }}>
                    {isEditing ? (
                      <input
                        autoFocus
                        value={inlineEditText}
                        onChange={(e) => setInlineEditText(e.target.value)}
                        onBlur={() => handleInlineEditSave(node.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleInlineEditSave(node.id);
                          if (e.key === 'Escape') handleInlineEditSave(node.id);
                        }}
                        className="bg-transparent border-none outline-none text-xs font-medium w-full"
                        style={{ color: colors.text }}
                        placeholder="Type your idea..."
                      />
                    ) : (
                      <>
                        <p className="text-xs font-medium whitespace-nowrap" style={{ color: colors.text }}>
                          {node.content || 'Double-click to edit'}
                        </p>
                        <p className="text-[10px] mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>{node.type}</p>
                      </>
                    )}
                  </div>
                )}

                {/* Selection toolbar */}
                {isSelected && !isEditing && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
                    className="absolute -top-10 left-1/2 -translate-x-1/2 flex gap-1 z-30">
                    <button onClick={(e) => { e.stopPropagation(); setEditingNode(node); setEditContent(node.content); setEditType(node.type); }}
                      className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-primary transition-colors">
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); setDeleteTarget(node.id); }}
                      className="w-7 h-7 rounded-lg glass-panel flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Minimap */}
        <div className="absolute bottom-3 right-3 w-32 h-24 glass-panel overflow-hidden opacity-60 hover:opacity-100 transition-opacity">
          <svg viewBox="-100 -100 1200 800" className="w-full h-full">
            {nodes.map(node => (
              <rect key={node.id} x={node.x} y={node.y}
                width={node.type === 'sticky' ? 12 : 8} height={node.type === 'sticky' ? 10 : 5}
                fill={nodeColors[node.type]?.text || '#666'} rx={1} opacity={0.8} />
            ))}
            <rect
              x={-pan.x / zoom} y={-pan.y / zoom}
              width={(containerRef.current?.clientWidth || 800) / zoom}
              height={(containerRef.current?.clientHeight || 500) / zoom}
              fill="none" stroke="hsla(185, 80%, 55%, 0.4)" strokeWidth={3} rx={2}
            />
          </svg>
        </div>
      </motion.div>

      {/* Edit modal */}
      <AnimatePresence>
        {editingNode && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm"
            onClick={() => setEditingNode(null)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass-panel-strong p-6 w-96 neon-glow" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-foreground neon-text">Edit Node</h3>
                <button onClick={() => setEditingNode(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input value={editContent} onChange={(e) => setEditContent(e.target.value)}
                className="w-full bg-muted/20 border border-muted/30 rounded-lg p-3 text-sm text-foreground mb-3 focus:outline-none focus:border-primary/50"
                placeholder="Node content" />
              <div className="flex gap-2 mb-4 flex-wrap">
                {(['idea', 'problem', 'insight', 'thought', 'sticky'] as const).map(t => {
                  const c = nodeColors[t];
                  return (
                    <button key={t} onClick={() => setEditType(t)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        editType === t
                          ? 'opacity-100'
                          : 'opacity-50 hover:opacity-75'
                      }`}
                      style={{
                        background: c.bg,
                        borderColor: c.border,
                        color: c.text,
                      }}>
                      {t}
                    </button>
                  );
                })}
              </div>
              <motion.button whileTap={{ scale: 0.95 }} onClick={handleSaveEdit}
                className="w-full py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 transition-colors">
                Save
              </motion.button>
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
