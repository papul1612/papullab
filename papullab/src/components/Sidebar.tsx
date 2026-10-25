import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  LayoutDashboard,
  Brain,
  FolderKanban,
  FlaskConical,
  Lightbulb,
  Book,
  Sparkles,
  Radio,
  Settings,
  Download,
  Upload,
  RefreshCw,
  Target,
  Palette,
  Moon,
  Sun,
  CloudMoon,
  Hexagon,
  Waves,
  Zap,
  Crown,
  Castle,
  Gem,
} from 'lucide-react';
import { db } from '@/lib/db';
import { toast } from 'sonner';
import { useAppMode } from '@/hooks/useAppMode';

type ThemeMode = 'tokyo-night' | 'neon-holographic' | 'night-owl' | 'dracula' | 'one-dark' | 'midnight' | 'deep-ocean' | 'obsidian-pulse';

const themes = [
  { id: 'neon-holographic' as ThemeMode, name: 'Neon Holographic', icon: Sparkles, colors: 'from-cyan-500 to-purple-500' },
  { id: 'tokyo-night' as ThemeMode, name: 'Ancient Kingdom', icon: Crown, colors: 'from-amber-500 to-yellow-400' },
  { id: 'midnight' as ThemeMode, name: 'Midnight Code', icon: Moon, colors: 'from-teal-600 to-cyan-500' },
  { id: 'deep-ocean' as ThemeMode, name: 'Deep Ocean AI', icon: Waves, colors: 'from-blue-600 to-cyan-400' },
  { id: 'obsidian-pulse' as ThemeMode, name: 'Reading Mode', icon: Book, colors: 'from-red-600 to-amber-600' },
  { id: 'night-owl' as ThemeMode, name: 'Executive', icon: Target, colors: 'from-amber-500 to-red-600' },
  { id: 'dracula' as ThemeMode, name: 'Dracula', icon: Gem, colors: 'from-purple-600 to-pink-500' },
  { id: 'one-dark' as ThemeMode, name: 'Bharat Tritya', icon: Castle, colors: 'from-orange-500 via-white to-green-500' }
];

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Control Panel' },
  { to: '/capture', icon: Brain, label: 'Mind Capture' },
  { to: '/canvas', icon: Lightbulb, label: 'Mind Canvas' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/experiments', icon: FlaskConical, label: 'Experiments' },
  { to: '/okrs', icon: Target, label: 'OKRs' },
];

const Sidebar = () => {
  const location = useLocation();
  const [showSettings, setShowSettings] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const { playClickSound } = useAppMode();

  const [theme, setTheme] = useState<ThemeMode>(() => {
    return (localStorage.getItem('theme-mode') as ThemeMode) || 'neon-holographic';
  });

  const handleThemeChange = (newTheme: ThemeMode) => {
    setTheme(newTheme);
    localStorage.setItem('theme-mode', newTheme);
    setShowThemeMenu(false);
    window.location.reload();
  };

  const handleSidebarClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('a, button, label')) {
      playClickSound();
    }
  };

  const handleExport = async () => {
    try {
      const data = await db.exportAll();
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `papullab-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Backup exported!', {
        description: `${data.boards.length} boards, ${data.nodes.length} nodes, ${data.projects.length} projects, ${data.captures.length} captures, ${data.experiments.length} experiments, ${data.objectives.length} objectives`,
      });
    } catch (err) {
      console.error('Export failed:', err);
      toast.error('Failed to export backup');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!data.boards && !data.nodes && !data.projects && !data.captures && !data.experiments) {
        toast.error('Invalid backup file');
        return;
      }

      const result = await db.importAll(data);
      toast.success('Backup imported!', {
        description: `${result.imported} items imported. Click Refresh to update UI.`,
      });

      e.target.value = '';
    } catch (err) {
      console.error('Import failed:', err);
      toast.error('Failed to import backup');
    }
  };

  return (
    <motion.aside
      animate={{ x: 0, opacity: 1 }}
      className="fixed left-0 top-0 h-full w-20 glass-panel-strong border-r border-neon-cyan/10 z-40 flex flex-col items-center py-4 gap-2"
      onClick={handleSidebarClick}
    >
      {/* Logo section with holographic effect */}
      <div className="mb-6 flex flex-col items-center gap-1">
        <div className="relative">
          {/* Outer glow ring */}
          <div className="absolute inset-0 rounded-xl bg-neon-cyan/20 blur-xl animate-pulse" />
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/40 flex items-center justify-center neon-glow">
            <Sparkles className="w-5 h-5 text-neon-cyan" />
          </div>
        </div>
        <span className="text-[8px] font-bold text-neon-cyan tracking-[0.2em] font-display">BUILD</span>
      </div>

      {/* Navigation items */}
      <nav className="flex flex-col gap-2 flex-1">
        {navItems.map((item, index) => {
          const isActive = location.pathname === item.to;
          return (
            <NavLink key={item.to} to={item.to}>
              <motion.div
                animate={{ opacity: 1, x: 0 }}
                whileHover={{ scale: 1.08, x: 4 }}
                whileTap={{ scale: 0.92 }}
                className={`relative w-12 h-12 rounded-lg flex items-center justify-center transition-all duration-300 group ${isActive
                  ? 'bg-neon-cyan/15 border border-neon-cyan/40'
                  : 'border border-transparent hover:border-neon-cyan/20'
                  }`}
              >
                {/* Active indicator bar */}
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-neon-cyan rounded-r"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}

                {/* Icon */}
                <item.icon
                  className={`w-5 h-5 transition-all duration-300 ${isActive
                    ? 'text-neon-cyan drop-shadow-[0_0_6px_hsl(185,100%,50%)]'
                    : 'text-muted-foreground group-hover:text-foreground'
                    }`}
                />

                {/* Active glow */}
                {isActive && (
                  <div className="absolute inset-0 rounded-lg bg-neon-cyan/5 animate-pulse" />
                )}

                {/* Tooltip */}
                <div className="absolute left-full ml-3 px-3 py-2 bg-card/95 backdrop-blur-xl border border-neon-cyan/20 rounded-lg text-xs font-medium opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 whitespace-nowrap z-50 text-foreground shadow-[0_0_20px_hsl(185,100%,50%,0.15)]">
                  <span className="tech-readout text-neon-cyan mr-2">◆</span>
                  {item.label}
                </div>
              </motion.div>
            </NavLink>
          );
        })}
      </nav>

      {/* Settings - Backup/Restore */}
      <div className="relative">
        <button
          onClick={() => setShowSettings(!showSettings)}
          className={`w-12 h-12 rounded-lg flex items-center justify-center transition-all duration-300 group ${showSettings
            ? 'bg-neon-cyan/15 border border-neon-cyan/40'
            : 'border border-transparent hover:border-neon-cyan/20'
            }`}
        >
          <Settings className={`w-5 h-5 transition-all duration-300 ${showSettings
            ? 'text-neon-cyan drop-shadow-[0_0_6px_hsl(185,100%,50%)]'
            : 'text-muted-foreground group-hover:text-foreground'
            }`} />

          {/* Tooltip */}
          <div className="absolute left-full ml-3 px-3 py-2 bg-card/95 backdrop-blur-xl border border-neon-cyan/20 rounded-lg text-xs font-medium opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 whitespace-nowrap z-50 text-foreground shadow-[0_0_20px_hsl(185,100%,50%,0.15)]">
            <span className="tech-readout text-neon-cyan mr-2">◆</span>
            Settings
          </div>
        </button>

        {/* Settings Dropdown - portal to render outside sidebar */}
        {showSettings && createPortal(
          <>
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="fixed left-[84px] top-[75%] w-48"
              style={{ zIndex: 9999 }}
            >
              <div className="glass-panel-strong p-3 border border-neon-cyan/30 shadow-lg bg-card">
                <div className="text-[10px] text-muted-foreground tech-readout mb-2">DATA BACKUP</div>
                <div className="space-y-1.5">
                  <button
                    onClick={handleExport}
                    className="w-full flex items-center gap-2 px-2 py-1.5 bg-neon-cyan/10 border border-neon-cyan/20 rounded text-neon-cyan text-xs font-medium hover:bg-neon-cyan/20 transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    Export
                  </button>

                  <label className="w-full flex items-center gap-2 px-2 py-1.5 bg-neon-purple/10 border border-neon-purple/20 rounded text-neon-purple text-xs font-medium hover:bg-neon-purple/20 transition-colors cursor-pointer">
                    <Upload className="w-3 h-3" />
                    Import
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImport}
                      className="hidden"
                    />
                  </label>

                  <button
                    onClick={() => window.location.reload()}
                    className="w-full flex items-center gap-2 px-2 py-1.5 bg-muted/20 border border-muted/30 rounded text-muted-foreground text-xs font-medium hover:bg-muted/40 transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Refresh
                  </button>
                </div>
              </div>
            </motion.div>
            <div
              className="fixed inset-0 z-[9998] cursor-default"
              onClick={() => setShowSettings(false)}
            />
          </>,
          document.body
        )}
      </div>

      {/* Theme Selector */}
      <div className="relative mb-2">
        <button
          onClick={() => setShowThemeMenu(!showThemeMenu)}
          className="w-10 h-10 rounded-lg bg-muted/20 border border-muted/30 flex items-center justify-center hover:bg-muted/40 transition-colors group"
          title="Change Theme"
        >
          <Palette className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
        </button>

        {showThemeMenu && createPortal(
          <>
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="fixed left-[84px] bottom-16 bg-background/95 backdrop-blur-xl border border-glass-border rounded-lg shadow-xl min-w-[140px] flex flex-col z-[9999]"
            >
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleThemeChange(t.id)}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium transition-colors ${theme === t.id
                    ? 'bg-primary/20 text-primary border border-primary/30'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/20'
                    }`}
                >
                  <t.icon className="w-3.5 h-3.5" />
                  {t.name}
                </button>
              ))}
            </motion.div>
            <div
              className="fixed inset-0 z-[9998] cursor-default"
              onClick={() => setShowThemeMenu(false)}
            />
          </>,
          document.body
        )}
      </div>

      {/* System status indicator */}
      <div className="mb-2">
        <div className="relative">
          <div className="w-8 h-8 rounded-lg bg-neon-green/10 border border-neon-green/30 flex items-center justify-center breathing">
            <Radio className="w-3.5 h-3.5 text-neon-green" />
          </div>
          {/* Pulse ring */}
          <div className="absolute inset-0 w-8 h-8 rounded-lg border border-neon-green/20 animate-ping" style={{ animationDuration: '2s' }} />
        </div>
        <div className="text-[8px] text-center text-muted-foreground mt-1 tech-readout">ONLINE</div>
      </div>
    </motion.aside>
  );
};

export default Sidebar;
