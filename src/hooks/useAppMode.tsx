import { createContext, useContext, useState, ReactNode } from 'react';

type AppMode = 'normal' | 'focus' | 'thinking';

interface AppModeContextType {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  focusProjectId: string | null;
  setFocusProjectId: (id: string | null) => void;
  ambientSound: boolean;
  setAmbientSound: (on: boolean) => void;
}

const AppModeContext = createContext<AppModeContextType>({
  mode: 'normal',
  setMode: () => {},
  focusProjectId: null,
  setFocusProjectId: () => {},
  ambientSound: false,
  setAmbientSound: () => {},
});

export const AppModeProvider = ({ children }: { children: ReactNode }) => {
  const [mode, setMode] = useState<AppMode>('normal');
  const [focusProjectId, setFocusProjectId] = useState<string | null>(null);
  const [ambientSound, setAmbientSound] = useState(false);

  return (
    <AppModeContext.Provider value={{ mode, setMode, focusProjectId, setFocusProjectId, ambientSound, setAmbientSound }}>
      {children}
    </AppModeContext.Provider>
  );
};

export const useAppMode = () => useContext(AppModeContext);
