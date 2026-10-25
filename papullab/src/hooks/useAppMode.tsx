import { createContext, useContext, useState, ReactNode, useRef, useCallback } from 'react';
import { AmbientType } from '@/lib/audioGenerator';

type AppMode = 'normal' | 'focus' | 'thinking';

interface AppModeContextType {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  focusProjectId: string | null;
  setFocusProjectId: (id: string | null) => void;
  ambientSound: boolean;
  setAmbientSound: (on: boolean) => void;
  ambientType: AmbientType;
  setAmbientType: (type: AmbientType) => void;
  playClickSound: () => void;
}

const AppModeContext = createContext<AppModeContextType>({
  mode: 'normal',
  setMode: () => {},
  focusProjectId: null,
  setFocusProjectId: () => {},
  ambientSound: false,
  setAmbientSound: () => {},
  ambientType: 'rain',
  setAmbientType: () => {},
  playClickSound: () => {},
});

export const AppModeProvider = ({ children }: { children: ReactNode }) => {
  const [mode, setMode] = useState<AppMode>('normal');
  const [focusProjectId, setFocusProjectId] = useState<string | null>(null);
  const [ambientSound, setAmbientSound] = useState(false);
  const [ambientType, setAmbientType] = useState<AmbientType>('rain');

  // Lazy initialize AudioContext for UI sounds
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playClickSound = useCallback(() => {
    if (!ambientSound) return;
    
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      }
      
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      // Futuristic UI blip
      osc.type = 'sine';
      osc.frequency.setValueAtTime(900, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.05);
      
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch (e) {
      console.error('Failed to play click sound', e);
    }
  }, [ambientSound]);

  return (
    <AppModeContext.Provider value={{ mode, setMode, focusProjectId, setFocusProjectId, ambientSound, setAmbientSound, ambientType, setAmbientType, playClickSound }}>
      {children}
    </AppModeContext.Provider>
  );
};

export const useAppMode = () => useContext(AppModeContext);
