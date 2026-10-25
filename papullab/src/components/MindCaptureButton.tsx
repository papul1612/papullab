import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Send, Sparkles } from 'lucide-react';
import { categorizeThought } from '@/lib/mockData';

const categoryColors: Record<string, string> = {
  idea: 'text-neon-cyan',
  thought: 'text-muted-foreground',
  observation: 'text-neon-amber',
  insight: 'text-neon-purple',
  problem: 'text-neon-red',
};

const MindCaptureButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [captured, setCaptured] = useState<{ text: string; category: string } | null>(null);

  const handleCapture = () => {
    if (!input.trim()) return;
    const category = categorizeThought(input);
    setCaptured({ text: input, category });
    setInput('');
    setTimeout(() => setCaptured(null), 3000);
  };

  return (
    <>
      <AnimatePresence>
        {captured && (
          <motion.div
            key="capture-feedback"
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed bottom-28 right-8 z-50 glass-panel p-4 neon-glow max-w-sm"
          >
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-3 h-3 text-primary" />
              <span className="text-xs text-muted-foreground">Captured & categorized as</span>
              <span className={`text-xs font-semibold ${categoryColors[captured.category]}`}>
                {captured.category}
              </span>
            </div>
            <p className="text-sm text-foreground">{captured.text}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="capture-input"
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-28 right-8 z-50 glass-panel-strong p-5 w-96 neon-glow"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Mind Capture
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="What's on your mind? Ideas, observations, problems..."
              className="w-full bg-muted/30 border border-glass-border rounded-lg p-3 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:border-primary/50 transition-colors"
              rows={3}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleCapture();
                }
              }}
            />
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-muted-foreground">
                {input && `Auto-detect: ${categorizeThought(input)}`}
              </span>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleCapture}
                className="flex items-center gap-2 px-4 py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 transition-colors"
              >
                <Send className="w-3 h-3" />
                Capture
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-8 right-8 z-50 w-14 h-14 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center neon-glow hover:bg-primary/25 transition-all"
      >
        <motion.div animate={{ rotate: isOpen ? 45 : 0 }} transition={{ duration: 0.2 }}>
          {isOpen ? <X className="w-6 h-6 text-primary" /> : <Plus className="w-6 h-6 text-primary" />}
        </motion.div>
      </motion.button>
    </>
  );
};

export default MindCaptureButton;
