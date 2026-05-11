import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, Brain, Volume2, VolumeX, X, ChevronDown, Check } from 'lucide-react';
import { useAppMode } from '@/hooks/useAppMode';
import { useLocation, useNavigate } from 'react-router-dom';
import { startAmbient, stopAmbient, suspendAudioCtx, AmbientType } from '@/lib/audioGenerator';

const SOUND_OPTIONS: { id: AmbientType; label: string }[] = [
  { id: 'rain', label: 'Rain Rumble' },
  { id: 'starship', label: 'Starship Deck' },
  { id: 'binaural', label: 'Neural Binaural' },
  { id: 'stream', label: 'Cyber Stream' },
  { id: 'void', label: 'Deep Void' },
];

const ModeControls = () => {
  const { mode, setMode, ambientSound, setAmbientSound, ambientType, setAmbientType, playClickSound } = useAppMode();
  const location = useLocation();
  const navigate = useNavigate();
  const isCanvasRoute = location.pathname === '/canvas';
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (ambientSound) {
      startAmbient(ambientType);
    } else {
      stopAmbient();
      suspendAudioCtx();
    }
    
    return () => {
      stopAmbient();
    };
  }, [ambientSound, ambientType]);

  const toggleAudio = () => {
    playClickSound();
    setAmbientSound(!ambientSound);
  };

  return (
    <div className="fixed z-50 flex items-center gap-1.5 top-4 right-6">
      <AnimatePresence>
        {mode !== 'normal' && (
          <motion.div
            key="mode-indicator"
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
        onClick={() => {
          if (mode === 'thinking') {
            setMode('normal');
          } else {
            setMode('thinking');
            navigate('/canvas');
          }
        }}
        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
          mode === 'thinking' ? 'bg-neon-purple/20 border border-neon-purple/40 neon-glow-purple' : 'glass-panel text-muted-foreground hover:text-foreground'
        }`}
        title="Thinking Mode"
      >
        <Brain className="w-3.5 h-3.5" />
      </motion.button>

      <div className="relative flex items-center">
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={toggleAudio}
          className={`w-8 h-8 rounded-l-lg rounded-r-none flex items-center justify-center transition-all ${
            ambientSound ? 'bg-neon-green/20 border border-neon-green/40 border-r-0' : 'glass-panel border-r-0 text-muted-foreground hover:text-foreground'
          }`}
          title="Ambient Sound"
        >
          {ambientSound ? <Volume2 className="w-3.5 h-3.5 text-neon-green" /> : <VolumeX className="w-3.5 h-3.5" />}
        </motion.button>
        <button
          onClick={() => { playClickSound(); setShowDropdown(!showDropdown); }}
          className={`w-4 h-8 rounded-r-lg flex items-center justify-center transition-all border-l ${
            ambientSound ? 'bg-neon-green/20 border border-neon-green/40 border-l-neon-green/20' : 'glass-panel border border-white/5 border-l-white/10 text-muted-foreground hover:text-foreground'
          }`}
        >
          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
        </button>

        <AnimatePresence>
          {showDropdown && (
            <motion.div
              key="sound-dropdown"
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 top-full mt-2 w-40 glass-panel-strong border border-neon-green/30 rounded-lg shadow-xl overflow-hidden z-50 flex flex-col"
            >
              <div className="text-[9px] uppercase tracking-wider text-muted-foreground bg-black/20 px-3 py-1.5 border-b border-white/5">Sound Profile</div>
              {SOUND_OPTIONS.map(opt => (
                <button
                  key={opt.id}
                  onClick={() => {
                    playClickSound();
                    setAmbientType(opt.id);
                    setShowDropdown(false);
                    if (!ambientSound) setAmbientSound(true); // Auto-play if they pick a sound
                  }}
                  className={`flex items-center justify-between px-3 py-2 text-xs transition-colors ${ambientType === opt.id ? 'bg-neon-green/10 text-neon-green' : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'}`}
                >
                  {opt.label}
                  {ambientType === opt.id && <Check className="w-3 h-3" />}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ModeControls;
