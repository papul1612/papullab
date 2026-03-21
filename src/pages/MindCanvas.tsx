import { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { mockCanvasNodes, type CanvasNode } from '@/lib/mockData';

const nodeColors: Record<string, { bg: string; border: string; text: string }> = {
  idea: { bg: 'bg-neon-cyan/10', border: 'border-neon-cyan/30', text: 'text-neon-cyan' },
  problem: { bg: 'bg-neon-red/10', border: 'border-neon-red/30', text: 'text-neon-red' },
  insight: { bg: 'bg-neon-purple/10', border: 'border-neon-purple/30', text: 'text-neon-purple' },
  thought: { bg: 'bg-muted/30', border: 'border-muted/50', text: 'text-muted-foreground' },
};

const MindCanvas = () => {
  const [nodes] = useState<CanvasNode[]>(mockCanvasNodes);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.canvas-node')) return;
    setIsPanning(true);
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

  // Draw connections
  const getNodeCenter = (node: CanvasNode) => ({
    x: node.x + 70,
    y: node.y + 25,
  });

  return (
    <div className="max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Mind <span className="neon-text">Canvas</span>
          </h1>
          <p className="text-muted-foreground mt-1">Your infinite thinking space</p>
        </div>
        <div className="flex items-center gap-2">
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
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-panel relative overflow-hidden"
        style={{ height: 'calc(100vh - 180px)', cursor: isPanning ? 'grabbing' : 'grab' }}
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'radial-gradient(circle, hsl(185, 80%, 55%) 1px, transparent 1px)',
          backgroundSize: `${30 * zoom}px ${30 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }} />

        <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}>
          {nodes.map((node) =>
            node.connections.map((connId) => {
              const target = nodes.find((n) => n.id === connId);
              if (!target) return null;
              const from = getNodeCenter(node);
              const to = getNodeCenter(target);
              return (
                <line
                  key={`${node.id}-${connId}`}
                  x1={from.x} y1={from.y}
                  x2={to.x} y2={to.y}
                  stroke="hsla(185, 80%, 55%, 0.2)"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                />
              );
            })
          )}
        </svg>

        <div style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}>
          {nodes.map((node, i) => {
            const colors = nodeColors[node.type];
            return (
              <motion.div
                key={node.id}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1, type: 'spring' }}
                className={`canvas-node absolute px-4 py-3 rounded-xl ${colors.bg} border ${colors.border} backdrop-blur-sm cursor-pointer select-none breathing`}
                style={{ left: node.x, top: node.y, animationDelay: `${i * 0.5}s` }}
                whileHover={{ scale: 1.1, boxShadow: '0 0 20px hsla(185, 80%, 55%, 0.2)' }}
              >
                <p className={`text-xs font-medium ${colors.text} whitespace-nowrap`}>{node.content}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{node.type}</p>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};

export default MindCanvas;
