import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2, Plus, Edit3, Trash2, X } from 'lucide-react';
import { mockCanvasNodes, type CanvasNode } from '@/lib/mockData';
import ConfirmDialog from '@/components/ConfirmDialog';

const nodeColors: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  idea: { bg: 'bg-neon-cyan/10', border: 'border-neon-cyan/30', text: 'text-neon-cyan', glow: 'hsla(185, 80%, 55%, 0.3)' },
  problem: { bg: 'bg-neon-red/10', border: 'border-neon-red/30', text: 'text-neon-red', glow: 'hsla(0, 70%, 55%, 0.3)' },
  insight: { bg: 'bg-neon-purple/10', border: 'border-neon-purple/30', text: 'text-neon-purple', glow: 'hsla(270, 60%, 60%, 0.3)' },
  thought: { bg: 'bg-muted/30', border: 'border-muted/50', text: 'text-muted-foreground', glow: 'hsla(215, 20%, 55%, 0.2)' },
};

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
  const lastMousePos = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.canvas-node')) return;
    setIsPanning(true);
    setSelectedNode(null);
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isPanning) return;
    const dx = e.clientX - lastMousePos.current.x;
    const dy = e.clientY - lastMousePos.current.y;
    setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  }, [isPanning]);

  const handleMouseUp = useCallback(() => setIsPanning(false), []);

  const getNodeCenter = (node: CanvasNode) => ({ x: node.x + 70, y: node.y + 25 });

  const handleAddNode = () => {
    const newNode: CanvasNode = {
      id: `n${Date.now()}`,
      x: 300 - pan.x / zoom + Math.random() * 200,
      y: 200 - pan.y / zoom + Math.random() * 200,
      content: 'New idea',
      type: 'idea',
      connections: [],
    };
    setNodes([...nodes, newNode]);
    setEditingNode(newNode);
    setEditContent(newNode.content);
    setEditType(newNode.type);
  };

  const handleDeleteNode = (id: string) => {
    setNodes(nodes.filter((n) => n.id !== id).map((n) => ({ ...n, connections: n.connections.filter((c) => c !== id) })));
    setDeleteTarget(null);
    setSelectedNode(null);
  };

  const handleSaveEdit = () => {
    if (!editingNode) return;
    setNodes(nodes.map((n) => n.id === editingNode.id ? { ...n, content: editContent, type: editType } : n));
    setEditingNode(null);
  };

  return (
    <div className="max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Mind <span className="neon-text">Canvas</span></h1>
          <p className="text-muted-foreground mt-1">Your infinite thinking space</p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleAddNode}
            className="flex items-center gap-2 px-3 py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 transition-colors">
            <Plus className="w-4 h-4" /> Add Node
          </motion.button>
          <div className="flex items-center gap-1 ml-2">
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => setZoom((z) => Math.max(0.3, z - 0.1))} className="w-8 h-8 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground">
              <ZoomOut className="w-4 h-4" />
            </motion.button>
            <span className="text-xs text-muted-foreground w-12 text-center">{Math.round(zoom * 100)}%</span>
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => setZoom((z) => Math.min(2, z + 0.1))} className="w-8 h-8 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground">
              <ZoomIn className="w-4 h-4" />
            </motion.button>
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="w-8 h-8 glass-panel flex items-center justify-center text-muted-foreground hover:text-foreground">
              <Maximize2 className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="glass-panel relative overflow-hidden"
        style={{ height: 'calc(100vh - 180px)', cursor: isPanning ? 'grabbing' : 'grab' }}
        ref={containerRef} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>

        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'radial-gradient(circle, hsl(185, 80%, 55%) 1px, transparent 1px)',
          backgroundSize: `${30 * zoom}px ${30 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }} />

        <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}>
          <defs>
            <filter id="glow"><feGaussianBlur stdDeviation="3" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          {nodes.map((node) =>
            node.connections.map((connId) => {
              const target = nodes.find((n) => n.id === connId);
              if (!target) return null;
              const from = getNodeCenter(node);
              const to = getNodeCenter(target);
              return (
                <line key={`${node.id}-${connId}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                  stroke="hsla(185, 80%, 55%, 0.25)" strokeWidth={1.5} strokeDasharray="6 4" filter="url(#glow)" />
              );
            })
          )}
        </svg>

        <div style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}>
          {nodes.map((node, i) => {
            const colors = nodeColors[node.type];
            const isSelected = selectedNode === node.id;
            return (
              <motion.div key={node.id}
                initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1, type: 'spring' }}
                className={`canvas-node absolute px-4 py-3 rounded-xl ${colors.bg} border ${colors.border} backdrop-blur-sm cursor-pointer select-none breathing ${isSelected ? 'ring-1 ring-primary/50' : ''}`}
                style={{ left: node.x, top: node.y, animationDelay: `${i * 0.5}s`, boxShadow: isSelected ? `0 0 25px ${colors.glow}` : undefined }}
                onClick={() => setSelectedNode(isSelected ? null : node.id)}
                whileHover={{ scale: 1.1, boxShadow: `0 0 20px ${colors.glow}` }}>
                <p className={`text-xs font-medium ${colors.text} whitespace-nowrap`}>{node.content}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{node.type}</p>
                {isSelected && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
                    className="absolute -top-9 left-1/2 -translate-x-1/2 flex gap-1">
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
      </motion.div>

      {/* Inline edit popover */}
      <AnimatePresence>
        {editingNode && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm"
            onClick={() => setEditingNode(null)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass-panel-strong p-6 w-96 neon-glow" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-foreground neon-text">Edit Node</h3>
                <button onClick={() => setEditingNode(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
              </div>
              <input value={editContent} onChange={(e) => setEditContent(e.target.value)}
                className="w-full bg-muted/20 border border-glass-border rounded-lg p-3 text-sm text-foreground mb-3 focus:outline-none focus:border-primary/50" placeholder="Node content" />
              <div className="flex gap-2 mb-4">
                {(['idea', 'problem', 'insight', 'thought'] as const).map((t) => (
                  <button key={t} onClick={() => setEditType(t)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${editType === t ? `${nodeColors[t].bg} ${nodeColors[t].text} ${nodeColors[t].border}` : 'bg-muted/20 text-muted-foreground border-glass-border'}`}>
                    {t}
                  </button>
                ))}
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
        title="Delete Node?" description="This node and its connections will be permanently removed from the canvas."
        onConfirm={() => deleteTarget && handleDeleteNode(deleteTarget)} />
    </div>
  );
};

export default MindCanvas;
