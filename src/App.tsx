import { useState, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppModeProvider } from "@/hooks/useAppMode";
import AppLayout from "./components/AppLayout";
import SystemBoot from "./components/SystemBoot";
import ControlPanel from "./pages/ControlPanel";
import MindCapture from "./pages/MindCapture";
import MindCanvas from "./pages/MindCanvas";
import Projects from "./pages/Projects";
import Experiments from "./pages/Experiments";
import OKRs from "./pages/OKRs";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => {
  const [bootComplete, setBootComplete] = useState(() => {
    return !!sessionStorage.getItem('systemBootComplete');
  });

  // Apply theme on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme-mode') || 'neon-holographic';
    if (savedTheme && savedTheme !== 'neon-holographic') {
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  }, []);

  const handleBootComplete = () => {
    setBootComplete(true);
    sessionStorage.setItem('systemBootComplete', 'true');
  };

  return (
    <>
      {!bootComplete && <SystemBoot onComplete={handleBootComplete} />}
      <div className={bootComplete ? '' : 'blur-md scale-[1.02] transition-all duration-500'}>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <AppModeProvider>
                <AppLayout>
                  <Routes>
                    <Route path="/" element={<ControlPanel />} />
                    <Route path="/capture" element={<MindCapture />} />
                    <Route path="/canvas" element={<MindCanvas />} />
                    <Route path="/projects" element={<Projects />} />
                    <Route path="/experiments" element={<Experiments />} />
                    <Route path="/okrs" element={<OKRs />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </AppLayout>
              </AppModeProvider>
            </BrowserRouter>
          </TooltipProvider>
        </QueryClientProvider>
      </div>
    </>
  );
}

export default App;
