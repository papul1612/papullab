import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppModeProvider } from "@/hooks/useAppMode";
import AppLayout from "./components/AppLayout";
import ControlPanel from "./pages/ControlPanel";
import MindCapture from "./pages/MindCapture";
import MindCanvas from "./pages/MindCanvas";
import Projects from "./pages/Projects";
import Experiments from "./pages/Experiments";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppModeProvider>
          <AppLayout>
            <Routes>
              <Route path="/" element={<ControlPanel />} />
              <Route path="/capture" element={<MindCapture />} />
              <Route path="/canvas" element={<MindCanvas />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/experiments" element={<Experiments />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AppLayout>
        </AppModeProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
