import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, Brain, Volume2, VolumeX, X } from 'lucide-react';
import { useAppMode } from '@/hooks/useAppMode';
import { useLocation, useNavigate } from 'react-router-dom';

const ModeControls = () => {
  const { mode, setMode, ambientSound, setAmbientSound } = useAppMode();
  const location = useLocation();
  const navigate = useNavigate();
  const isCanvasRoute = location.pathname === '/canvas';

  // Use Web Audio API for a reliable, offline ambient noise generator
  const audioRef = useRef<{
    ctx: AudioContext;
    source: AudioBufferSourceNode;
    gain: GainNode;
  } | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.ctx.close().catch(() => {});
      }
    };
  }, []);

  const toggleAudio = () => {
    const willPlay = !ambientSound;
    
    if (willPlay) {
      try {
        if (!audioRef.current) {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          const ctx = new AudioContextClass();
          
          // Generate 2 seconds of Brown Noise
          const bufferSize = ctx.sampleRate * 2;
          const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const output = noiseBuffer.getChannelData(0);
          
          let lastOut = 0;
          for (let i = 0; i < bufferSize; i++) {
              const white = Math.random() * 2 - 1;
              output[i] = (lastOut + (0.02 * white)) / 1.02;
              lastOut = output[i];
              output[i] *= 3.5; // Compensate for gain loss
          }

          const source = ctx.createBufferSource();
          source.buffer = noiseBuffer;
          source.loop = true;

          // Lowpass filter makes it sound like gentle rain/wind
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 400;

          const gain = ctx.createGain();
          gain.gain.value = 0.8;

          source.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          
          source.start(0);
          
          audioRef.current = { ctx, source, gain };
        }
        
        if (audioRef.current.ctx.state === 'suspended') {
          audioRef.current.ctx.resume();
        }
        setAmbientSound(true);
      } catch (err) {
        console.error('Audio playback failed:', err);
        setAmbientSound(false);
      }
    } else {
      if (audioRef.current && audioRef.current.ctx.state === 'running') {
        audioRef.current.ctx.suspend();
      }
      setAmbientSound(false);
    }
  };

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

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={toggleAudio}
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
