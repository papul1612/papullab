content = '''import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type BootPhase = 'singularity' | 'unfurl' | 'identity' | 'greeting' | 'complete';

interface SystemBootProps {
  onComplete: () => void;
}

export default function SystemBoot({ onComplete }: SystemBootProps) {
  const [phase, setPhase] = useState<BootPhase>('singularity');
  const [progress, setProgress] = useState(0);
  const [greetingText, setGreetingText] = useState('');
  const [scanlinePos, setScanlinePos] = useState(0);
  const [particles, setParticles] = useState<{ x: number; y: number; vx: number; vy: number; opacity: number }[]>([]);

  useEffect(() => {
    const newParticles = Array.from({ length: 30 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      vx: (Math.random() - 0.5) * 0.02,
      vy: (Math.random() - 0.5) * 0.01,
      opacity: Math.random() * 0.5 + 0.1,
    }));
    setParticles(newParticles);
  }, []);

  useEffect(() => {
    if (phase !== 'complete') return;
    const interval = setInterval(() => {
      setParticles(prev => prev.map(p => ({
        ...p,
        x: (p.x + p.vx + 100) % 100,
        y: (p.y + p.vy + 100) % 100,
      })));
    }, 50);
    return () => clearInterval(interval);
  }, [phase]);

  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];

    if (phase === 'singularity') {
      timers.push(setTimeout(() => setPhase('unfurl'), 2000));
    }
    if (phase === 'unfurl') {
      timers.push(setTimeout(() => setPhase('identity'), 2500));
    }
    if (phase === 'identity') {
      timers.push(setTimeout(() => setPhase('greeting'), 2500));
    }
    if (phase === 'greeting') {
      const greeting = 'Hey Priyaranjan';
      let charIndex = 0;
      const typeInterval = setInterval(() => {
        if (charIndex <= greeting.length) {
          setGreetingText(greeting.slice(0, charIndex));
          charIndex++;
        } else {
          clearInterval(typeInterval);
          let p = 0;
          const progressInterval = setInterval(() => {
            p += 2;
            setProgress(p);
            setScanlinePos(p);
            if (p >= 100) {
              clearInterval(progressInterval);
              setTimeout(() => setPhase('complete'), 800);
            }
          }, 30);
        }
      }, 80);
    }
    if (phase === 'complete') {
      timers.push(setTimeout(onComplete, 2000));
    }

    return () => timers.forEach(clearTimeout);
  }, [phase, onComplete]);

  const hexRows = Array.from({ length: 8 }, (_, i) => i);

  return (
    <div className="fixed inset-0 z-[9999] overflow-hidden" style={{ background: '#050505' }}>
      <AnimatePresence>
        {phase === 'singularity' && (
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.5 }}
          >
            <motion.div
              className="w-3 h-3 rounded-full"
              style={{
                background: '#00F2FF',
                boxShadow: '0 0 20px #00F2FF, 0 0 40px #00F2FF, 0 0 60px #00F2FF',
              }}
              animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {(phase === 'singularity' || phase === 'unfurl') && phase !== 'complete' && (
        <motion.div
          className="absolute top-1/2 left-0 right-0 h-[2px]"
          style={{
            background: 'linear-gradient(90deg, transparent, #00F2FF, transparent)',
            boxShadow: '0 0 20px #00F2FF, 0 0 40px #00F2FF',
          }}
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: '100%', opacity: 1 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      )}

      <AnimatePresence>
        {(phase === 'unfurl' || phase === 'identity' || phase === 'greeting' || phase === 'complete') && (
          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div style={{ transform: phase === 'complete' ? 'translateZ(0)' : 'translateZ(-500px)', transition: 'transform 1s ease-out' }}>
              {hexRows.map((row, i) => (
                <motion.div
                  key={row}
                  className="flex justify-center gap-4 mb-4"
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 0.15, y: 0 }}
                  transition={{ delay: i * 0.1, duration: 0.5 }}
                >
                  {Array.from({ length: 6 + (i % 2) }, (_, j) => (
                    <motion.div
                      key={j}
                      className="w-8 h-8"
                      style={{
                        clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
                        background: 'rgba(0, 242, 255, 0.05)',
                        border: '1px solid rgba(0, 242, 255, 0.3)',
                      }}
                      animate={{
                        borderColor: ['rgba(0, 242, 255, 0.3)', 'rgba(188, 19, 254, 0.3)', 'rgba(0, 242, 255, 0.3)'],
                      }}
                      transition={{ duration: 3, repeat: Infinity }}
                    />
                  ))}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {phase === 'identity' && (
          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.svg
              width="200"
              height="200"
              viewBox="0 0 200 200"
              className="absolute"
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: 1, ease: 'easeOut' }}
            >
              <circle cx="100" cy="100" r="80" fill="none" stroke="#00F2FF" strokeWidth="1" strokeDasharray="10 5" opacity="0.5" />
              <circle cx="100" cy="100" r="60" fill="none" stroke="#00F2FF" strokeWidth="2" />
              <circle cx="100" cy="100" r="4" fill="#00F2FF" />
              <line x1="100" y1="20" x2="100" y2="40" stroke="#00F2FF" strokeWidth="1" opacity="0.7" />
              <line x1="100" y1="160" x2="100" y2="180" stroke="#00F2FF" strokeWidth="1" opacity="0.7" />
              <line x1="20" y1="100" x2="40" y2="100" stroke="#00F2FF" strokeWidth="1" opacity="0.7" />
              <line x1="160" y1="100" x2="180" y2="100" stroke="#00F2FF" strokeWidth="1" opacity="0.7" />
            </motion.svg>

            <motion.div className="mt-8 text-center" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
              <div className="font-mono text-sm tracking-[0.3em] text-cyan-400 mb-2">USER_ID: PRIYARANJAN_DASH</div>
              <motion.div className="font-mono text-xs tracking-[0.2em]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
                <span className="text-green-400">MATCH_CONFIRMED</span>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(phase === 'greeting' || phase === 'complete') && (
          <motion.div className="absolute inset-0 flex items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="text-center">
              <div className="font-mono text-4xl tracking-[0.15em]" style={{ color: '#00F2FF' }}>
                {greetingText}
                <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ duration: 0.8, repeat: Infinity }} className="ml-1">
                  _
