import { ReactNode, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import ParticleBackground from './ParticleBackground';
import MindCaptureButton from './MindCaptureButton';
import ModeControls from './ModeControls';
import JarvisAI from './JarvisAI';
import { useAppMode } from '@/hooks/useAppMode';

const thinkingRoutes = ['/canvas', '/capture'];

const AppLayout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const { mode } = useAppMode();

  useEffect(() => {
    const root = document.getElementById('root');
    if (root) {
      root.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [location.pathname]);

  const isThinkingVisible = mode !== 'thinking' || thinkingRoutes.includes(location.pathname);
  const isCanvasRoute = location.pathname === '/canvas';

  return (
    <div className="min-h-screen bg-background relative overflow-x-hidden">
      <ParticleBackground />
      {mode !== 'thinking' && <Sidebar />}
      <ModeControls />
      <main className={`${mode !== 'thinking' ? 'ml-20' : ''} min-h-screen relative z-10`}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: isThinkingVisible ? 1 : 0.1, filter: isThinkingVisible ? 'blur(0px)' : 'blur(8px)' }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className={isCanvasRoute ? 'p-3 sm:p-4 h-screen' : 'p-8'}
        >
          {children}
        </motion.div>
      </main>
      {!isCanvasRoute && <MindCaptureButton />}
      <JarvisAI />
    </div>
  );
};

export default AppLayout;
