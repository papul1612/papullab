import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  FlaskConical,
  FolderKanban,
  TrendingUp,
  ArrowUpRight,
  Cpu,
  Database,
  Wifi,
} from 'lucide-react';
import { db } from '@/lib/db';
import { toast } from 'sonner';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

// Generate chart data from real data (last 6 months)
const generateChartData = (captures: any[], projects: any[], experiments: any[]) => {
  const months = [];
  const now = new Date();
  
  for (let i = 5; i >= 0; i--) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
    const monthName = monthStart.toLocaleDateString('en-US', { month: 'short' });
    
    // Count captures (ideas/thoughts) in this month
    const ideasCount = captures.filter((c: any) => {
      const created = new Date(c.createdAt);
      return created >= monthStart && created <= monthEnd;
    }).length;
    
    // Count projects created in this month
    const projectsCount = projects.filter((p: any) => {
      const created = new Date(p.createdAt);
      return created >= monthStart && created <= monthEnd;
    }).length;
    
    // Count experiments in this month
    const experimentsCount = experiments.filter((e: any) => {
      const created = new Date(e.createdAt);
      return created >= monthStart && created <= monthEnd;
    }).length;
    
    months.push({ 
      name: monthName, 
      ideas: ideasCount || 1,  // Minimum 1 for visual
      projects: projectsCount || 1,
      experiments: experimentsCount || 0
    });
  }
  
  return months;
};

const StatCard = ({
  icon: Icon,
  label,
  value,
  trend,
  color,
  delay,
  unit,
}: {
  icon: typeof Activity;
  label: string;
  value: string | number;
  trend: string;
  color: string;
  delay: number;
  unit?: string;
}) => {
  // Using static coords for each card - no hooks inside child components
  const coords = { x: '000.0', y: '000.0' };
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.6, ease: 'easeOut' }}
      className="glass-panel p-4 relative overflow-hidden group hover-lift"
      style={{ animationDelay: `${delay}s` }}
    >
      {/* HUD corner markers */}
      <div className="absolute top-0 left-0 w-8 h-8 pointer-events-none">
        <div className="absolute top-0 left-0 w-3 h-3 border-t border-l border-neon-cyan/40" />
        <div className="absolute top-1.5 left-1.5 w-1 h-1 bg-neon-cyan/30 rounded-full" />
      </div>
      <div className="absolute bottom-0 right-0 w-8 h-8 pointer-events-none">
        <div className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-neon-cyan/40" />
      </div>
      
      {/* Technical readout */}
      <div className="absolute top-2 right-2 coord-display">
        {coords.x} × {coords.y}
      </div>
      
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${color === 'neon-cyan' ? 'bg-neon-cyan/10 border-neon-cyan/30' : color === 'neon-purple' ? 'bg-neon-purple/10 border-neon-purple/30' : color === 'neon-green' ? 'bg-neon-green/10 border-neon-green/30' : 'bg-neon-amber/10 border-neon-amber/30'}`}>
          <Icon className={`w-5 h-5 ${color === 'neon-cyan' ? 'text-neon-cyan' : color === 'neon-purple' ? 'text-neon-purple' : color === 'neon-green' ? 'text-neon-green' : 'text-neon-amber'}`} />
        </div>
        <span className={`flex items-center gap-1 text-xs ${color === 'neon-green' ? 'text-neon-green' : 'text-muted-foreground'}`}>
          <ArrowUpRight className={`w-3 h-3 ${color === 'neon-green' ? 'text-neon-green' : ''}`} />
          {trend}
        </span>
      </div>
      <div className="mt-4">
        <p className="text-3xl font-bold text-foreground font-display tracking-tight">
          {value}
          {unit && <span className="text-lg text-muted-foreground ml-1">{unit}</span>}
        </p>
        <p className="text-sm text-muted-foreground mt-1 tech-readout">{label}</p>
      </div>
      
      {/* Scanline effect on hover */}
      <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neon-cyan/3 to-transparent" style={{ animation: 'scanline 3s linear infinite' }} />
      </div>
    </motion.div>
  );
};

const ControlPanel = () => {
  // System state hooks - always call these first, unconditionally
  const [systemTime, setSystemTime] = useState('');
  const [systemUptime, setSystemUptime] = useState(0);

  // Data loading hooks
  const [projects, setProjects] = useState<any[]>([]);
  const [experiments, setExperiments] = useState<any[]>([]);
  const [captures, setCaptures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [storageUsed, setStorageUsed] = useState<string>('...');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsData, experimentsData, capturesData] = await Promise.all([
          db.getAll('projects'),
          db.getAll('experiments'),
          db.getAll('captures'),
        ]);
        setProjects(projectsData || []);
        setExperiments(experimentsData || []);
        setCaptures(capturesData || []);
      } catch (err) {
        console.error('Failed to load data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Real storage usage via Storage API
  useEffect(() => {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      navigator.storage.estimate().then(({ usage, quota }) => {
        if (usage !== undefined && quota !== undefined) {
          const usedMB = (usage / 1024 / 1024).toFixed(1);
          const totalGB = (quota / 1024 / 1024 / 1024).toFixed(0);
          setStorageUsed(`${usedMB} MB / ${totalGB} GB`);
        }
      }).catch(() => setStorageUsed('N/A'));
    } else {
      setStorageUsed('N/A');
    }
  }, []);

  // System timer effect - always runs
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setSystemTime(now.toLocaleTimeString('en-US', { hour12: false }));
      setSystemUptime(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Computed values - after all hooks
  const activeProjects = projects.filter((p: any) => ['idea', 'building', 'testing', 'blocked', 'live'].includes(p.phase)).length;
  const activeExperiments = experiments.filter((e: any) => e.status === 'active').length;
  const successCount = experiments.filter((e: any) => e.status === 'success').length;
  const successRate = experiments.length > 0 ? Math.round((successCount / experiments.length) * 100) : 0;
  const STALE_DAYS = 7;
  const staleThreshold = Date.now() - STALE_DAYS * 24 * 60 * 60 * 1000;
  const staleProjects = projects.filter((p: any) => (p.updatedAt || p.createdAt || 0) < staleThreshold);
  const staleCount = staleProjects.length;



  if (loading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="glass-panel p-8 text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const formatUptime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header with glitch effect */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="mb-8 relative"
      >
        {/* Decorative lines */}
        <div className="absolute -left-4 top-2 w-12 h-px bg-gradient-to-r from-neon-cyan/0 to-neon-cyan/50" />
        <div className="absolute -left-4 top-4 w-8 h-px bg-gradient-to-r from-neon-purple/0 to-neon-purple/30" />
        
        <h1 className="text-3xl font-bold text-foreground font-display tracking-wider">
          Control <span className="neon-text">Panel</span>
          <span className="text-xs ml-2 font-mono text-muted-foreground">v2.0</span>
        </h1>
        <p className="text-muted-foreground mt-1 tech-readout">Innovation Operating System • Jarvis Protocol</p>
      </motion.div>

      {/* System Status - Jarvis HUD style */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="glass-panel-strong p-3 mb-6 relative overflow-hidden"
      >
        {/* Animated border glow */}
        <div className="absolute inset-0 pointer-events-none" style={{ 
          background: 'linear-gradient(90deg, hsl(var(--neon-cyan) / 0), hsl(var(--neon-cyan) / 0.1), hsl(var(--neon-cyan) / 0))',
          animation: 'data-pulse-gradient 3s linear infinite',
          backgroundSize: '200% 100%'
        }} />
        
        <div className="flex items-center gap-4 relative z-10">
          {/* Status indicator */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <div className="w-2.5 h-2.5 rounded-full bg-neon-green pulse-glow" />
              <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-neon-green/30 animate-ping" />
            </div>
            <span className="text-sm text-foreground font-medium system-status">System Online</span>
          </div>
          
          <div className="h-4 w-px bg-neon-cyan/20" />
          
          {/* Module status */}
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1 text-muted-foreground">
              <Cpu className="w-3 h-3 text-neon-cyan" />
              <span className="tech-readout">CPU</span>
              <span className="text-neon-green">98%</span>
            </span>
            <span className="flex items-center gap-1 text-muted-foreground">
              <Database className="w-3 h-3 text-neon-purple" />
              <span className="tech-readout">STORAGE</span>
              <span className="text-neon-amber">{storageUsed}</span>
            </span>
            <span className="flex items-center gap-1 text-muted-foreground">
              <Wifi className="w-3 h-3 text-neon-green" />
              <span className="tech-readout">NET</span>
              <span className="text-neon-green">ONLINE</span>
            </span>
          </div>
          
          <div className="ml-auto flex items-center gap-4 text-xs">
            {staleCount > 0 && (
              <span className="flex items-center gap-1 text-neon-amber bg-neon-amber/10 border border-neon-amber/30 px-2 py-0.5 rounded-full" title={`${staleCount} project${staleCount !== 1 ? 's' : ''} not updated in ${STALE_DAYS}+ days`}>
                <span className="w-1.5 h-1.5 rounded-full bg-neon-amber animate-pulse inline-block" />
                <span className="tech-readout">STALE</span>
                <span className="font-mono">{staleCount}</span>
              </span>
            )}
            <span className="text-muted-foreground">
              <span className="tech-readout">CAPTURES</span>
              <span className="text-neon-cyan ml-1">{captures.length}</span>
            </span>
            <span className="text-muted-foreground">
              <span className="tech-readout">UPTIME</span>
              <span className="text-neon-amber ml-1 font-mono">{formatUptime(systemUptime)}</span>
            </span>
            <span className="text-muted-foreground">
              <span className="tech-readout">TIME</span>
              <span className="text-neon-cyan ml-1 font-mono">{systemTime}</span>
            </span>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid with staggered animations */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={FolderKanban} label="Active Projects" value={activeProjects} trend="" color="neon-cyan" delay={0.15} unit="PROJ" />
        <StatCard icon={FlaskConical} label="Active Experiments" value={activeExperiments} trend="" color="neon-purple" delay={0.2} unit="EXP" />
        <StatCard icon={TrendingUp} label="Success Rate" value={successRate} trend="" color="neon-green" delay={0.25} unit="%" />
        <StatCard icon={Activity} label="Mind Captures" value={captures.length} trend="" color="neon-amber" delay={0.3} unit="ENT" />
      </div>



      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="glass-panel p-6 relative"
        >
          {/* HUD corner */}
          <div className="absolute top-2 right-2 tech-readout text-neon-cyan/40">CHART_01</div>
          
          <h3 className="text-sm font-semibold text-foreground mb-4 font-display tracking-wide">
            <span className="text-neon-cyan">◆</span> Innovation Trajectory
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={generateChartData(captures, projects, experiments)}>
              <defs>
                <linearGradient id="colorIdeas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(185, 80%, 55%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(185, 80%, 55%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorProjects" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(270, 60%, 60%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(270, 60%, 60%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: 'hsl(230, 20%, 11%)',
                  border: '1px solid hsl(230, 15%, 22%)',
                  borderRadius: '8px',
                  color: 'hsl(210, 40%, 92%)',
                }}
              />
              <Area type="monotone" dataKey="ideas" stroke="hsl(185, 80%, 55%)" fillOpacity={1} fill="url(#colorIdeas)" strokeWidth={2} />
              <Area type="monotone" dataKey="projects" stroke="hsl(270, 60%, 60%)" fillOpacity={1} fill="url(#colorProjects)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="glass-panel p-6 relative"
        >
          {/* HUD corner */}
          <div className="absolute top-2 right-2 tech-readout text-neon-purple/40">LOG_01</div>
          
          <h3 className="text-sm font-semibold text-foreground mb-4 font-display tracking-wide">
            <span className="text-neon-purple">◆</span> Recent Activity
          </h3>
          <div className="space-y-3">
            {/* Combine all activities and sort by date */}
            {([...captures.map(c => ({ ...c, activityType: 'capture', activityLabel: c.type || 'note' })),
              ...projects.map(p => ({ ...p, activityType: 'project', activityLabel: p.phase || 'project' })),
              ...experiments.map(e => ({ ...e, activityType: 'experiment', activityLabel: e.status }))
            ]
              .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0))
              .slice(0, 8)
              .map((entry: any, i: number) => (
              <motion.div
                key={`${entry.activityType}-${entry.id}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.05 }}
                className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/30 transition-colors"
              >
                <div className={`w-2 h-2 rounded-full mt-1.5 ${
                  entry.activityType === 'capture' ? 'bg-neon-cyan' :
                  entry.activityType === 'project' ? 'bg-neon-purple' :
                  entry.activityType === 'experiment' ? 'bg-neon-amber' : 'bg-muted-foreground'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground truncate">
                    {entry.activityType === 'capture' ? entry.content :
                     entry.activityType === 'project' ? `Project: ${entry.title}` :
                     `Experiment: ${entry.title}`}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {entry.activityLabel} • {entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : ''}
                  </p>
                </div>
              </motion.div>
            )))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ControlPanel;
