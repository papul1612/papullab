import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type BootPhase = 'singularity' | 'unfurl' | 'identity' | 'greeting' | 'complete';

interface SystemBootProps {
  onComplete: () => void;
}

export default function SystemBoot({ onComplete }: SystemBootProps) {
  const [phase, setPhase] = useState<BootPhase>('singularity');
  const [greetingText, setGreetingText] = useState('');
  const [flickerNum, setFlickerNum] = useState('000.00');

  // Random micro-readout flickering logic
  useEffect(() => {
    const interval = setInterval(() => {
      setFlickerNum((Math.random() * 999).toFixed(2));
    }, 50);
    return () => clearInterval(interval);
  }, []);  // JARVIS-TYPE SOUND EFFECTS using Web Audio API
  const playJarvisSound = (type: 'boot' | 'scan' | 'access' | 'complete') => {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'boot') {
      // Classic Jarvis boot beep - rising tone
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(2400, now + 0.15);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'scan') {
      // Scanning chirp
      osc.type = 'square';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.setValueAtTime(1400, now + 0.05);
      osc.frequency.setValueAtTime(1200, now + 0.1);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'access') {
      // Access granted - two-tone chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
      
      // Second tone
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1320, now + 0.2);
      gain2.gain.setValueAtTime(0.12, now + 0.2);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      osc2.start(now + 0.2);
      osc2.stop(now + 0.5);
    } else if (type === 'complete') {
      // System online - satisfying power-up chord
      const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5 chord
      frequencies.forEach((freq, i) => {
        const oscN = ctx.createOscillator();
        const gainN = ctx.createGain();
        oscN.connect(gainN);
        gainN.connect(ctx.destination);
        oscN.type = 'sine';
        oscN.frequency.setValueAtTime(freq, now);
        gainN.gain.setValueAtTime(0.08, now + i * 0.1);
        gainN.gain.exponentialRampToValueAtTime(0.01, now + 0.8 + i * 0.1);
        oscN.start(now + i * 0.1);
        oscN.stop(now + 1);
      });
    }
  };

  // Get time-based greeting for Indian timezone (IST = UTC+5:30)
  const getTimeGreeting = () => {
    const now = new Date();
    // Create a date in IST by adding 5:30 hours to UTC
    const istTime = new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
    const hours = istTime.getUTCHours();
    
    if (hours >= 5 && hours < 12) return 'Good morning';
    if (hours >= 12 && hours < 17) return 'Good afternoon';
    if (hours >= 17 && hours < 21) return 'Good evening';
    return 'Back in action'; // For late night workers
  };



  // Preload voices when component mounts (Chrome workaround)
  const [voicesLoaded, setVoicesLoaded] = useState<SpeechSynthesisVoice[]>([]);
  const [audioEnabled, setAudioEnabled] = useState(false);
  
  // Handle user interaction to enable audio (required for Chrome autoplay policy)
  useEffect(() => {
    const enableAudio = () => {
      if (!audioEnabled) {
        setAudioEnabled(true);
        // Preload voices after user interaction
        const loadVoices = () => {
          const voices = window.speechSynthesis.getVoices();
          if (voices.length > 0) {
            setVoicesLoaded(voices);
          }
        };
        loadVoices();
        window.speechSynthesis.getVoices(); // Trigger Chrome voice loading
        setTimeout(loadVoices, 500); // Ensure voices are loaded
      }
    };
    
    // Listen for any user interaction
    window.addEventListener('click', enableAudio, { once: true });
    window.addEventListener('keydown', enableAudio, { once: true });
    
    // Also pre-load on mount (may work if not first load)
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setVoicesLoaded(voices);
        setAudioEnabled(true);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    
    return () => {
      window.removeEventListener('voiceschanged', loadVoices);
    };
  }, [audioEnabled]);

  const speakGreeting = () => {
    if (!('speechSynthesis' in window)) return;
    
    window.speechSynthesis.cancel();
    
    const timeGreeting = getTimeGreeting();
    const text = `${timeGreeting}, sir. Systems online.`;
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.85;
    utterance.pitch = 0.9;
    utterance.volume = 1.0;
    
    // Try to find a good voice from preloaded voices
    const voices = voicesLoaded.length > 0 
      ? voicesLoaded 
      : window.speechSynthesis.getVoices();
    
    // Priority order for Jarvis-like male voice
    const preferredNames = [
      'Google UK English Male',
      'Google UK English',
      'Daniel',
      'Microsoft David',
      'David',
      'Microsoft Zira Desktop',
      'Samantha',
      'English United Kingdom',
    ];
    
    let selectedVoice = null;
    
    // Try preferred voices
    for (const name of preferredNames) {
      const found = voices.find(v => v.name.includes(name));
      if (found) {
        selectedVoice = found;
        break;
      }
    }
    
    // Fallback: any English male voice
    if (!selectedVoice) {
      selectedVoice = voices.find(v => 
        v.lang.startsWith('en') && v.name.toLowerCase().includes('male')
      );
    }
    
    // Fallback: any English voice
    if (!selectedVoice) {
      selectedVoice = voices.find(v => v.lang.startsWith('en'));
    }
    
    // Final fallback: any available voice
    if (!selectedVoice && voices.length > 0) {
      selectedVoice = voices[0];
    }
    
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    
    // Handle errors and autoplay policy
    try {
      // Check if we need user interaction for audio
      const playSpeech = () => {
        window.speechSynthesis.speak(utterance);
      };
      
      // In Chrome, we might need to resume AudioContext or handle autoplay
      // Try playing immediately first
      playSpeech();
      
      // If it didn't work (Chrome autoplay blocked), try again after short delay
      if (!window.speechSynthesis.speaking) {
        setTimeout(playSpeech, 100);
      }
    } catch (e) {
      // Fallback: try again with a fresh utterance
      setTimeout(() => {
        const retryUtterance = new SpeechSynthesisUtterance(text);
        retryUtterance.rate = 0.85;
        retryUtterance.pitch = 0.9;
        if (selectedVoice) retryUtterance.voice = selectedVoice;
        window.speechSynthesis.speak(retryUtterance);
      }, 500);
    }
  };
  // Control the flow of the entire Stark Boot Protocol
  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];
    
    if (phase === 'singularity') {
      playJarvisSound('boot');
      timers.push(setTimeout(() => setPhase('unfurl'), 1200));
    }
    if (phase === 'unfurl') {
      playJarvisSound('scan');
      timers.push(setTimeout(() => setPhase('identity'), 1500));
    }
    if (phase === 'identity') {
      playJarvisSound('access');
      timers.push(setTimeout(() => setPhase('greeting'), 2800));
    }
    if (phase === 'greeting') {
      playJarvisSound('complete');
      speakGreeting();
      const greeting = 'Hey Priyaranjan';
      let i = 0;
      const interval = setInterval(() => {
        setGreetingText(greeting.slice(0, i));
        i++;
        if (i > greeting.length) {
          clearInterval(interval);
          setTimeout(() => setPhase('complete'), 1000);
        }
      }, 70);
      return () => clearInterval(interval);
    }
    if (phase === 'complete') {
      timers.push(setTimeout(onComplete, 800));
    }
    
    return () => timers.forEach(clearTimeout);
  }, [phase, onComplete]);

  return (
    <div className="fixed inset-0 z-[9999] overflow-hidden flex items-center justify-center bg-[#050505] font-mono">
      
      {/* GLOBAL HUD SCANLINE OVERLAY */}
      <div className="absolute inset-0 pointer-events-none opacity-20 z-50" 
           style={{ 
             background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 242, 255, 0.1) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.03), rgba(0, 255, 0, 0.01), rgba(0, 0, 255, 0.03))', 
             backgroundSize: '100% 4px, 3px 100%' 
           }} 
      />

      <AnimatePresence mode="wait">
        
        {/* PHASE 1: THE SINGULARITY (The initial Cyan Spark) */}
        {phase === 'singularity' && (
          <motion.div 
            key="singularity"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.5, 1], opacity: 1 }}
            exit={{ width: "100vw", height: "1px", opacity: 0.5, transition: { duration: 0.3 } }}
            className="w-3 h-3 bg-cyan-400 rounded-full shadow-[0_0_30px_#00F2FF]"
          />
        )}

        {/* PHASE 2: THE UNFURL (Horizontal Line expands into Grid) */}
        {phase === 'unfurl' && (
          <motion.div 
            key="unfurl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center"
          >
            {/* The Hex Grid Background Ghosting */}
            <div className="absolute inset-0 grid grid-cols-8 gap-4 opacity-5 pointer-events-none">
              {Array.from({ length: 64 }).map((_, i) => (
                <div key={i} className="border border-cyan-500/20 aspect-square rounded-sm" />
              ))}
            </div>
            <motion.div 
              initial={{ height: 1, width: "100%" }}
              animate={{ height: "60vh", opacity: [0, 1, 0.5] }}
              className="border-y border-cyan-500/30 w-full bg-cyan-500/5"
            />
          </motion.div>
        )}

        {/* PHASE 3: IDENTITY (The Fixed-Alignment Scanner) */}
        {phase === 'identity' && (
          <motion.div 
            key="identity"
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, scale: 1.1, filter: "blur(15px)" }}
            className="flex flex-col items-center"
          >
            {/* The Scanner Unit */}
            <div className="relative w-40 h-40 flex items-center justify-center">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 border border-cyan-500/20 rounded-full border-dashed"
              />
              <div className="w-32 h-32 rounded-full border-2 border-cyan-400/40 shadow-[0_0_25px_rgba(0,242,255,0.2)] flex flex-col items-center justify-center relative bg-cyan-500/5">
                <span className="absolute top-6 text-[9px] text-cyan-300/60 tabular-nums">SCAN_OP_{flickerNum}</span>
                <motion.div 
                  animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-2 h-2 bg-cyan-400 rounded-full shadow-[0_0_15px_#00F2FF]"
                />
              </div>
            </div>

            {/* Tactical Bridge */}
            <div className="h-14 flex flex-col items-center justify-center opacity-30">
              <div className="w-[1px] h-5 bg-cyan-500" />
              <div className="text-[10px] text-cyan-400 my-1">+</div>
              <div className="w-[1px] h-5 bg-cyan-500" />
            </div>

            {/* Anchored Left-Aligned Text Block */}
            <div className="min-w-[220px]">
              <div className="text-cyan-400 tracking-[0.25em] text-sm font-bold">
                ID_IDENTIFIED: <span className="text-white">P_DASH</span>
              </div>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0.7, 1] }}
                transition={{ delay: 0.8, duration: 0.4 }}
                className="text-green-400 text-xs tracking-[0.15em] mt-1"
              >
                ACCESS_GRANTED_
              </motion.div>
            </div>
          </motion.div>
        )}

      {/* PHASE 4: GREETING (The Personal Touch) */}
{(phase === 'greeting' || phase === 'complete') && (
  <motion.div 
    key="greeting"
    initial={{ opacity: 0, filter: "blur(10px)" }}
    animate={{ opacity: 1, filter: "blur(0px)" }}
    exit={{ opacity: 0, scale: 1.05, filter: "brightness(2)" }}
    className="text-center relative"
  >
    {/* Subtle Glow Ring behind the name */}
    <div className="absolute inset-0 bg-cyan-500/5 blur-[100px] rounded-full" />
    
    <div className="flex items-center justify-center gap-6">
      <h1 className="text-5xl md:text-7xl font-mono text-cyan-400 tracking-[-0.05em] drop-shadow-[0_0_30px_rgba(0,242,255,0.6)]">
        {greetingText}
        <motion.span 
          animate={{ opacity: [1, 0, 1] }} 
          transition={{ duration: 0.8, repeat: Infinity }}
          className="ml-2 inline-block w-8 h-1 bg-cyan-400 align-middle"
        />
      </h1>

      {/* --- JARVIS VOICE WAVEFORM --- */}
      <div className="flex items-end gap-0.5 h-10">
  {[...Array(8)].map((_, i) => (
    <motion.div
      key={i}
      className="w-[3px] bg-cyan-400 shadow-[0_0_8px_#00F2FF]"
      animate={{ 
        height: [2, 28, 6, 36, 2],
        opacity: [0.4, 1, 0.4] 
      }}
      transition={{ 
        duration: 0.4, // Faster for higher frequency
        repeat: Infinity, 
        delay: i * 0.04,
        ease: "easeInOut" 
      }}
    />
  ))}
</div>
</div>
    
    {/* Bottom Status Line */}
    <motion.div 
      initial={{ width: 0 }}
      animate={{ width: "200px" }}
      transition={{ delay: 0.5, duration: 1 }}
      className="h-[1px] bg-gradient-to-r from-transparent via-cyan-500 to-transparent mx-auto mt-4 opacity-50"
    />
  </motion.div>
)}
      </AnimatePresence>
    </div>
  );
}