import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Brain,
  FolderKanban,
  FlaskConical,
  Lightbulb,
  Sparkles,
  Radio,
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Control Panel' },
  { to: '/capture', icon: Brain, label: 'Mind Capture' },
  { to: '/canvas', icon: Lightbulb, label: 'Mind Canvas' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/experiments', icon: FlaskConical, label: 'Experiments' },
];

const Sidebar = () => {
  const location = useLocation();

  return (
    <motion.aside
      initial={{ x: -80, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="fixed left-0 top-0 h-full w-20 glass-panel-strong border-r border-neon-cyan/10 z-40 flex flex-col items-center py-4 gap-2"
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
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * index, duration: 0.4 }}
                whileHover={{ scale: 1.08, x: 4 }}
                whileTap={{ scale: 0.92 }}
                className={`relative w-12 h-12 rounded-lg flex items-center justify-center transition-all duration-300 group ${
                  isActive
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
                  className={`w-5 h-5 transition-all duration-300 ${
                    isActive 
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
