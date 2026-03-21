import { motion, AnimatePresence } from 'framer-motion';
import { Eye, Brain, Volume2, VolumeX, X } from 'lucide-react';
import { useAppMode } from '@/hooks/useAppMode';

const ModeControls = () => {
  const { mode, setMode, ambientSound, setAmbientSound } = useAppMode();

  return (
    <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
      <AnimatePresence>
        {mode !== 'normal' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="glass-panel-strong px-3 py-1.5 flex items-center gap-2 neon-glow"
          >
            <span className="text-xs text-primary font-medium uppercase tracking-wider">
              {mode === 'focus' ? '◎ Focus' : '◉ Thinking'}
            </span>
            <button onClick={() => setMode('normal')} className="text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setMode(mode === 'focus' ? 'normal' : 'focus')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          mode === 'focus' ? 'bg-primary/20 border border-primary/40 neon-glow' : 'glass-panel text-muted-foreground hover:text-foreground'
        }`}
        title="Focus Mode"
      >
        <Eye className="w-4 h-4" />
      </motion.button>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setMode(mode === 'thinking' ? 'normal' : 'thinking')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          mode === 'thinking' ? 'bg-neon-purple/20 border border-neon-purple/40 neon-glow-purple' : 'glass-panel text-muted-foreground hover:text-foreground'
        }`}
        title="Thinking Mode"
      >
        <Brain className="w-4 h-4" />
      </motion.button>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setAmbientSound(!ambientSound)}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          ambientSound ? 'bg-neon-green/20 border border-neon-green/40' : 'glass-panel text-muted-foreground hover:text-foreground'
        }`}
        title="Ambient Sound"
      >
        {ambientSound ? <Volume2 className="w-4 h-4 text-neon-green" /> : <VolumeX className="w-4 h-4" />}
      </motion.button>
    </div>
  );
};

export default ModeControls;
