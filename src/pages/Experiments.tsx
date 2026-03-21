import { motion } from 'framer-motion';
import { FlaskConical, CheckCircle2, XCircle, Loader2, PauseCircle } from 'lucide-react';
import { mockExperiments } from '@/lib/mockData';

const statusConfig = {
  active: { icon: Loader2, color: 'text-neon-cyan', bg: 'bg-neon-cyan/10', border: 'border-neon-cyan/20', label: 'Active', animate: true },
  success: { icon: CheckCircle2, color: 'text-neon-green', bg: 'bg-neon-green/10', border: 'border-neon-green/20', label: 'Success', animate: false },
  failed: { icon: XCircle, color: 'text-neon-red', bg: 'bg-neon-red/10', border: 'border-neon-red/20', label: 'Failed', animate: false },
  paused: { icon: PauseCircle, color: 'text-neon-amber', bg: 'bg-neon-amber/10', border: 'border-neon-amber/20', label: 'Paused', animate: false },
};

const Experiments = () => {
  return (
    <div className="max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">
          <span className="neon-text">Experiments</span>
        </h1>
        <p className="text-muted-foreground mt-1">Lab core — test hypotheses, learn, iterate</p>
      </motion.div>

      {/* Timeline */}
      <div className="relative">
        <div className="absolute left-6 top-0 bottom-0 w-px bg-glass-border" />

        {mockExperiments.map((exp, i) => {
          const config = statusConfig[exp.status];
          const Icon = config.icon;
          return (
            <motion.div
              key={exp.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="relative pl-16 pb-8 group"
            >
              <div className={`absolute left-3 w-7 h-7 rounded-full ${config.bg} border ${config.border} flex items-center justify-center z-10 ${config.animate ? 'pulse-glow' : ''}`}>
                <Icon className={`w-3.5 h-3.5 ${config.color} ${config.animate ? 'animate-spin' : ''}`} style={config.animate ? { animationDuration: '3s' } : {}} />
              </div>

              <div className="glass-panel p-5 hover-lift">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${config.bg} ${config.color} border ${config.border} font-medium`}>
                    {config.label}
                  </span>
                  <span className="text-xs text-muted-foreground">{exp.createdAt.toLocaleDateString()}</span>
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1">{exp.title}</h3>

                <div className="space-y-2 mt-3">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium mb-0.5">Hypothesis</p>
                    <p className="text-sm text-foreground">{exp.hypothesis}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium mb-0.5">Build</p>
                    <p className="text-sm text-foreground">{exp.buildSummary}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium mb-0.5">Result</p>
                    <p className="text-sm text-foreground">{exp.result}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium mb-0.5">Decision</p>
                    <p className={`text-sm font-medium ${config.color}`}>{exp.decision}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default Experiments;
