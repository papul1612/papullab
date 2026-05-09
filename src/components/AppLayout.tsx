import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import ParticleBackground from './ParticleBackground';
import MindCaptureButton from './MindCaptureButton';
import ModeControls from './ModeControls';
import { useAppMode } from '@/hooks/useAppMode';

const thinkingRoutes = ['/canvas', '/capture'];

const AppLayout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const { mode } = useAppMode();

  const isThinkingVisible = mode !== 'thinking' || thinkingRoutes.includes(location.pathname);
  const isCanvasRoute = location.pathname === '/canvas';

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <ParticleBackground />
      {mode !== 'thinking' && <Sidebar />}
      <ModeControls />
      <main className={`${mode !== 'thinking' ? 'ml-20' : ''} min-h-screen relative z-10`}>
        <AnimatePresence>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: isThinkingVisible ? 1 : 0.1, y: 0, filter: isThinkingVisible ? 'blur(0px)' : 'blur(8px)' }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className={isCanvasRoute ? 'p-3 sm:p-4 h-screen' : 'p-8'}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
      {!isCanvasRoute && <MindCaptureButton />}
    </div>
  );
};

export default AppLayout;
