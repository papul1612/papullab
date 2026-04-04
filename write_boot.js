const fs = require('fs');

const content = `import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type BootPhase = 'singularity' | 'unfurl' | 'identity' | 'greeting' | 'complete';

interface SystemBootProps {
  onComplete: () => void;
}

const pct = (v: number) => v + '%';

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
      vy: (Math.random() - 0.5) * 0.02,
      opacity: Math.random() * 0.5 + 0.2
    }));
    setParticles(newParticles);
  }, []);

  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];
    if (phase === 'singularity') {
      timers.push(setTimeout(() => setPhase('unfurl'), 1500));
    } else if (phase === 'unfurl') {
      timers.push(setTimeout(() => setPhase('identity'), 2000));
    } else if (phase === 'identity') {
      timers.push(setTimeout(() => setPhase('greeting'), 2500));
    } else if (phase === 'greeting') {
      const text = 'Hey Priyaranjan';
      let idx = 0;
      const interval = setInterval(() => {
        if (idx <= text.length) {
          setGreetingText(text.slice(0, idx));
          idx++;
        } else {
          clearInterval(interval);
          timers.push(setTimeout(() => {
            setPhase('complete');
            setProgress(100);
            timers.push(setTimeout(onComplete, 1500));
          }, 1000));
        }
      }, 80);
    } else if (phase === 'complete') {
      const interval = setInterval(() => {
        setProgress(p => p >= 100 ? 100 : p + 1);
      }, 20);
      timers.push(setTimeout(() => setScanlinePos(100), 100));
      return () => clearInterval(interval);
    }
    return () => timers.forEach(clearTimeout);
  }, [phase, onComplete]);

  useEffect(() => {
    if (phase === 'complete') {
      const interval = setInterval(() => {
        setParticles(ps => ps.map(p => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          opacity: p.opacity + (Math.random() - 0.5) * 0.01
        })));
      }, 50);
      return () => clearInterval(interval);
    }
  }, [phase]);

  return (
    <div className="fixed inset-0 z-[9999] bg-[#050505] overflow-hidden">
      <AnimatePresence>
        {phase === 'singularity' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 2 }} className="absolute inset-0 flex items-center justify-center">
            <motion.div animate={{ scale: [1, 1.5, 1], boxShadow: ['0 0 20px #00F2FF', '0 0 60px #00F2FF', '0 0 20px #00F2FF'] }} transition={{ duration: 1.5, repeat: Infinity }} className="w-3 h-3 rounded-full bg-cyan-400" />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {phase === 'unfurl' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex items-center justify-center">
            <motion.div initial={{ scaleX: 0, scaleY: 0.02 }} animate={{ scaleX: [0, 1, 0], scaleY: [0.02, 1, 0.02] }} transition={{ duration: 1.5, times: [0, 0.3, 1] }} className="w-[600px] h-px bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
            <div className="absolute inset-0 opacity-30">
              <svg className="w-full h-full" preserveAspectRatio="none">
                <defs><pattern id="hexgrid" width="40" height="46" patternUnits="userSpaceOnUse"><path d="M20 0 L40 11.5 L40 34.5 L20 46 L0 34.5 L0 11.5 Z" fill="none" stroke="#00F2FF" strokeWidth="0.5" opacity="0.3"/></pattern></defs>
                <motion.rect initial={{ opacity: 0 }} animate={{ opacity: 0.4 }} transition={{ duration: 1 }} fill="url(#hexgrid)" />
              </svg>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {phase === 'identity' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.svg width="200" height="200" viewBox="0 0 200 200" className="mb-8">
              <circle cx="100" cy="100" r="80" fill="none" stroke="#00F2FF" strokeWidth="1" opacity="0.5"/>
              <circle cx="100" cy="100" r="60" fill="none" stroke="#BC13FE" strokeWidth="1" opacity="0.3"/>
              <motion.circle cx="100" cy="100" r="40" fill="none" stroke="#00F2FF" strokeWidth="2" animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: 'linear' }} />
              <line x1="100" y1="20" x2="100" y2="40" stroke="#00F2FF" strokeWidth="2"/>
              <line x1="100" y1="160" x2="100" y2="180" stroke="#00F2FF" strokeWidth="2"/>
              <line x1="20" y1="100" x2="40" y2="100" stroke="#00F2FF" strokeWidth="2"/>
              <line x1="160" y1="100" x2="180" y2="100" stroke="#00F2FF" strokeWidth="2"/>
            </motion.svg>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="text-center">
              <div className="font-mono text-cyan-400 text-lg tracking-widest mb-2">USER_ID: PRIYARANJAN_DASH</div>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0] }} transition={{ duration: 0.5, repeat: 3 }} className="text-green-400 font-mono text-sm">● MATCH_CONFIRMED</motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {phase === 'greeting' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="font-mono text-2xl text-cyan-400 tracking-wider">
                {greetingText}<motion.span animate={{ opacity: [0, 1, 0] }} transition={{ duration: 0.8, repeat: Infinity }} className="ml-1">█</motion.span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {phase === 'complete' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0">
            <div className="absolute top-4 left-4 font-mono text-[10px] text-cyan-400/50 tracking-widest">
              <div>COORD: {Math.random().toFixed(4).slice(2)}, {Math.random().toFixed(4).slice(2)}</div>
              <div>SYS: {Math.floor(Math.random() * 99 + 1)}%</div>
              <div>MEM: {Math.floor(Math.random() * 4096)}MB</div>
            </div>
            <div className="absolute top-4 right-4 font-mono text-[10px] text-purple-400/50 tracking-widest text-right">
              <div>NET: SECURE</div>
              <div>V.2.0.47</div>
              <div>T: {Math.floor(Math.random() * 999)}μs</div>
            </div>
            <div className="absolute bottom-4 left-4 font-mono text-[10px] text-cyan-400/30 tracking-widest">
              <div>STARK INDUSTRIES</div>
              <div>CLASSIFIED</div>
            </div>
            <div className="absolute bottom-4 right-4 font-mono text-[10px] text-purple-400/30 tracking-widest text-right">
              <div>AVG: {Math.random().toFixed(2)}ms</div>
              <div>PING: {Math.floor(Math.random() * 50)}ms</div>
            </div>
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2 w-80">
              <div className="flex justify-between font-mono text-xs text-cyan-400/70 mb-2">
                <span>INITIALIZING</span>
                <span>{progress}%</span>
              </div>
              <d
