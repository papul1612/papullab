import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, Brain, Volume2, VolumeX, X } from 'lucide-react';
import { useAppMode } from '@/hooks/useAppMode';
import { useLocation } from 'react-router-dom';

const AMBIENT_URL = 'https://ashamaluevmusic.com/wp-content/uploads/2020/06/AShamaluevMusic_-_Ambient_01.mp3';

const ModeControls = () => {
  const { mode, setMode, ambientSound, setAmbientSound } = useAppMode();
  const location = useLocation();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isCanvasRoute = location.pathname === '/canvas';

  useEffect(() => {
    if (ambientSound) {
      if (!audioRef.current) {
        const audio = new Audio(AMBIENT_URL);
        audio.loop = true;
        audio.volume = 0.35;
        audioRef.current = audio;
      }
      audioRef.current.play().catch(() => {});
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    }
    return () => {};
  }, [ambientSound]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  return (
    <div className={`fixed z-50 flex items-center gap-1.5 ${isCanvasRoute ? 'top-4 right-44 xl:right-48 2xl:right-52' : 'top-4 right-6'}`}>
      <AnimatePresence>
        {mode !== 'normal' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className={`glass-panel-strong flex items-center gap-1.5 neon-glow ${isCanvasRoute ? 'mr-2 px-2 py-1' : 'mr-1 px-2.5 py-1'}`}
          >
            <span className="text-[10px] text-primary font-medium uppercase tracking-wider">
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
        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
          mode === 'focus' ? 'bg-primary/20 border border-primary/40 neon-glow' : 'glass-panel text-muted-foreground hover:text-foreground'
        }`}
        title="Focus Mode"
      >
        <Eye className="w-3.5 h-3.5" />
      </motion.button>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setMode(mode === 'thinking' ? 'normal' : 'thinking')}
        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
          mode === 'thinking' ? 'bg-neon-purple/20 border border-neon-purple/40 neon-glow-purple' : 'glass-panel text-muted-foreground hover:text-foreground'
        }`}
        title="Thinking Mode"
      >
        <Brain className="w-3.5 h-3.5" />
      </motion.button>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setAmbientSound(!ambientSound)}
        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
          ambientSound ? 'bg-neon-green/20 border border-neon-green/40' : 'glass-panel text-muted-foreground hover:text-foreground'
        }`}
        title="Ambient Sound"
      >
        {ambientSound ? <Volume2 className="w-3.5 h-3.5 text-neon-green" /> : <VolumeX className="w-3.5 h-3.5" />}
      </motion.button>
    </div>
  );
};

export default ModeControls;
