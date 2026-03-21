import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Brain,
  FolderKanban,
  FlaskConical,
  Lightbulb,
  Sparkles,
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
      initial={{ x: -80 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="fixed left-0 top-0 h-full w-20 glass-panel-strong border-r border-glass-border z-40 flex flex-col items-center py-6 gap-2"
    >
      <div className="mb-8 flex flex-col items-center gap-1">
        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center neon-glow">
          <Sparkles className="w-5 h-5 text-primary" />
        </div>
        <span className="text-[9px] font-semibold text-primary tracking-wider">BUILD</span>
      </div>

      <nav className="flex flex-col gap-1 flex-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.to;
          return (
            <NavLink key={item.to} to={item.to}>
              <motion.div
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className={`relative w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 group ${
                  isActive
                    ? 'bg-primary/15 neon-glow'
                    : 'hover:bg-muted/50'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-primary rounded-r"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                <item.icon
                  className={`w-5 h-5 transition-colors duration-300 ${
                    isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                  }`}
                />
                <div className="absolute left-full ml-3 px-3 py-1.5 bg-card border border-glass-border rounded-lg text-xs font-medium opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 text-foreground">
                  {item.label}
                </div>
              </motion.div>
            </NavLink>
          );
        })}
      </nav>

      <div className="w-8 h-8 rounded-full bg-neon-green/10 border border-neon-green/30 flex items-center justify-center breathing">
        <div className="w-2 h-2 rounded-full bg-neon-green" />
      </div>
    </motion.aside>
  );
};

export default Sidebar;
