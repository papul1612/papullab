import { motion } from 'framer-motion';
import {
  Activity,
  FlaskConical,
  FolderKanban,
  TrendingUp,
  Zap,
  ArrowUpRight,
} from 'lucide-react';
import { mockProjects, mockExperiments, mockMindEntries } from '@/lib/mockData';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

const chartData = [
  { name: 'Jan', ideas: 12, projects: 2, experiments: 4 },
  { name: 'Feb', ideas: 19, projects: 4, experiments: 7 },
  { name: 'Mar', ideas: 28, projects: 5, experiments: 9 },
  { name: 'Apr', ideas: 35, projects: 7, experiments: 12 },
  { name: 'May', ideas: 42, projects: 8, experiments: 15 },
  { name: 'Jun', ideas: 48, projects: 10, experiments: 18 },
];

const StatCard = ({
  icon: Icon,
  label,
  value,
  trend,
  color,
  delay,
}: {
  icon: typeof Activity;
  label: string;
  value: string | number;
  trend: string;
  color: string;
  delay: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.5 }}
    className="glass-panel p-5 hover-lift"
  >
    <div className="flex items-start justify-between">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-${color}/10 border border-${color}/20`}>
        <Icon className={`w-5 h-5 text-${color}`} />
      </div>
      <span className="flex items-center gap-1 text-xs text-neon-green">
        <ArrowUpRight className="w-3 h-3" />
        {trend}
      </span>
    </div>
    <div className="mt-4">
      <p className="text-3xl font-bold text-foreground">{value}</p>
      <p className="text-sm text-muted-foreground mt-1">{label}</p>
    </div>
  </motion.div>
);

const ControlPanel = () => {
  const activeProjects = mockProjects.filter((p) => p.status === 'building').length;
  const activeExperiments = mockExperiments.filter((e) => e.status === 'active').length;
  const successRate = Math.round(
    (mockExperiments.filter((e) => e.status === 'success').length / mockExperiments.length) * 100
  );

  return (
    <div className="max-w-6xl mx-auto">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-foreground">
          Control <span className="neon-text">Panel</span>
        </h1>
        <p className="text-muted-foreground mt-1">Your innovation operating system</p>
      </motion.div>

      {/* System Status */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="glass-panel p-4 mb-6 flex items-center gap-3 neon-border"
      >
        <div className="w-2 h-2 rounded-full bg-neon-green pulse-glow" />
        <span className="text-sm text-foreground font-medium">System Online</span>
        <span className="text-xs text-muted-foreground">• All modules operational</span>
        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          <Zap className="w-3 h-3 text-neon-amber" />
          <span>{mockMindEntries.length} thoughts captured today</span>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={FolderKanban} label="Active Projects" value={activeProjects} trend="+2 this week" color="neon-cyan" delay={0.15} />
        <StatCard icon={FlaskConical} label="Experiments" value={activeExperiments} trend="+3 running" color="neon-purple" delay={0.2} />
        <StatCard icon={TrendingUp} label="Success Rate" value={`${successRate}%`} trend="+5%" color="neon-green" delay={0.25} />
        <StatCard icon={Activity} label="Mind Entries" value={mockMindEntries.length} trend="+6 today" color="neon-amber" delay={0.3} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="glass-panel p-6"
        >
          <h3 className="text-sm font-semibold text-foreground mb-4">Innovation Trajectory</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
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
          transition={{ delay: 0.4 }}
          className="glass-panel p-6"
        >
          <h3 className="text-sm font-semibold text-foreground mb-4">Recent Activity</h3>
          <div className="space-y-3">
            {mockMindEntries.slice(0, 5).map((entry, i) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.05 }}
                className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/30 transition-colors"
              >
                <div className={`w-2 h-2 rounded-full mt-1.5 ${
                  entry.category === 'idea' ? 'bg-neon-cyan' :
                  entry.category === 'insight' ? 'bg-neon-purple' :
                  entry.category === 'problem' ? 'bg-neon-red' :
                  entry.category === 'observation' ? 'bg-neon-amber' : 'bg-muted-foreground'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground truncate">{entry.content}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{entry.category} • {entry.createdAt.toLocaleDateString()}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ControlPanel;
