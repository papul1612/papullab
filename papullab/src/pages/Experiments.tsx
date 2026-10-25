import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Loader2, PauseCircle, Edit3, Trash2, Plus, FlaskConical } from 'lucide-react';
import { type Experiment } from '@/lib/mockData';
import { db } from '@/lib/db';
import ConfirmDialog from '@/components/ConfirmDialog';
import EditDialog from '@/components/EditDialog';
import { PageWrapper, PageItem } from '@/components/PageWrapper';

const statusConfig = {
  active:  { icon: Loader2,       color: 'text-neon-cyan',   bg: 'bg-neon-cyan/10',   border: 'border-neon-cyan/20',   label: 'Active',  animate: true  },
  success: { icon: CheckCircle2,  color: 'text-neon-green',  bg: 'bg-neon-green/10',  border: 'border-neon-green/20',  label: 'Success', animate: false },
  failed:  { icon: XCircle,       color: 'text-neon-red',    bg: 'bg-neon-red/10',    border: 'border-neon-red/20',    label: 'Failed',  animate: false },
  paused:  { icon: PauseCircle,   color: 'text-neon-amber',  bg: 'bg-neon-amber/10',  border: 'border-neon-amber/20',  label: 'Paused',  animate: false },
};

type StatusKey = keyof typeof statusConfig;
const ALL_STATUSES: StatusKey[] = ['active', 'success', 'failed', 'paused'];

const Experiments = () => {
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusKey | 'all'>('all');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<Experiment | null>(null);

  // Load experiments from IndexedDB on mount
  useEffect(() => {
    const loadExperiments = async () => {
      try {
        const stored = await db.getAll('experiments');
        setExperiments(stored.map(e => ({
          ...e,
          createdAt: new Date(e.createdAt),
        })));
      } catch (err) {
        console.error('Failed to load experiments:', err);
        setExperiments([]);
      } finally {
        setIsLoading(false);
      }
    };
    loadExperiments();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await db.delete('experiments', id);
      setExperiments(experiments.filter((e) => e.id !== id));
    } catch (err) {
      console.error('Failed to delete experiment:', err);
    }
    setDeleteTarget(null);
  };

  const handleEdit = async (values: Record<string, string>) => {
    if (!editTarget) return;
    const updatedExperiment: Experiment = {
      ...editTarget,
      title: values.title,
      hypothesis: values.hypothesis,
      buildSummary: values.buildSummary,
      result: values.result,
      decision: values.decision,
      status: values.status as Experiment['status'],
    };
    try {
      await db.put('experiments', {
        ...updatedExperiment,
        createdAt: updatedExperiment.createdAt.getTime(),
      });
      setExperiments(experiments.map((e) => e.id === editTarget.id ? updatedExperiment : e));
    } catch (err) {
      console.error('Failed to update experiment:', err);
    }
    setEditTarget(null);
  };

  const handleAdd = () => {
    const newExp: Experiment = {
      id: `e${Date.now()}`, title: 'New Experiment', hypothesis: 'Your hypothesis...', buildSummary: '',
      result: '', decision: '', status: 'active', projectId: '', createdAt: new Date(),
    };
    setExperiments([newExp, ...experiments]);
    setEditTarget(newExp);
  };

  const filtered = statusFilter === 'all' ? experiments : experiments.filter(e => e.status === statusFilter);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading experiments...</span>
        </div>
      </div>
    );
  }

  return (
    <PageWrapper className="max-w-4xl mx-auto">
      <PageItem className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground"><span className="neon-text">Experiments</span></h1>
          <p className="text-muted-foreground mt-1">Lab core — test hypotheses, learn, iterate</p>
        </div>
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleAdd}
          className="flex items-center gap-2 px-4 py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 transition-colors">
          <FlaskConical className="w-4 h-4" /> New Experiment
        </motion.button>
      </PageItem>

      {/* Status filter tabs */}
      <PageItem className="flex gap-2 mb-8 flex-wrap">
        <button
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${statusFilter === 'all' ? 'bg-primary/15 text-primary border-primary/30' : 'bg-muted/20 text-muted-foreground border-glass-border hover:text-foreground'}`}
        >
          All ({experiments.length})
        </button>
        {ALL_STATUSES.map(s => {
          const cfg = statusConfig[s];
          const count = experiments.filter(e => e.status === s).length;
          const isActive = statusFilter === s;
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(statusFilter === s ? 'all' : s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${isActive ? `${cfg.bg} ${cfg.color} ${cfg.border}` : 'bg-muted/20 text-muted-foreground border-glass-border hover:text-foreground'}`}
            >
              {cfg.label} ({count})
            </button>
          );
        })}
      </PageItem>

      <motion.div 
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="relative"
      >
        <div className="absolute left-6 top-0 bottom-0 w-px bg-glass-border">
          <motion.div 
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="absolute inset-0 bg-gradient-to-b from-neon-cyan/0 via-neon-cyan/50 to-neon-cyan/0" 
            style={{ transformOrigin: 'top' }}
          />
        </div>
        <AnimatePresence mode="popLayout">
          {filtered.map((exp, i) => {
            const config = statusConfig[exp.status];
            const Icon = config.icon;
            return (
              <motion.div key={exp.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }} transition={{ delay: i * 0.06 }} className="relative pl-16 pb-8 group">
                <div className={`absolute left-3 w-7 h-7 rounded-full ${config.bg} border ${config.border} flex items-center justify-center z-10 ${config.animate ? 'pulse-glow' : ''}`}>
                  <Icon className={`w-3.5 h-3.5 ${config.color} ${config.animate ? 'animate-spin' : ''}`} style={config.animate ? { animationDuration: '3s' } : {}} />
                </div>
                <div className="glass-panel p-5 hover-lift relative">
                  <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setEditTarget(exp)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteTarget(exp.id)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${config.bg} ${config.color} border ${config.border} font-medium`}>{config.label}</span>
                    <span className="text-xs text-muted-foreground">{exp.createdAt.toLocaleDateString()}</span>
                  </div>
                  <h3 className="text-base font-semibold text-foreground mb-1">{exp.title}</h3>
                  <div className="space-y-2 mt-3">
                    {[{ l: 'Hypothesis', v: exp.hypothesis }, { l: 'Build', v: exp.buildSummary }, { l: 'Result', v: exp.result }, { l: 'Decision', v: exp.decision }].map((item) => (
                      item.v && <div key={item.l}>
                        <p className="text-xs text-muted-foreground font-medium mb-0.5">{item.l}</p>
                        <p className={`text-sm ${item.l === 'Decision' ? `font-medium ${config.color}` : 'text-foreground'}`}>{item.v}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filtered.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pl-16 pb-8 text-muted-foreground text-sm">
            No {statusFilter !== 'all' ? statusConfig[statusFilter].label.toLowerCase() : ''} experiments yet.
          </motion.div>
        )}
      </motion.div>

      <ConfirmDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}
        title="Delete Experiment?" description="This experiment and all its data will be permanently removed."
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)} />

      <EditDialog open={!!editTarget} onOpenChange={(open) => {
        if (!open && editTarget) {
          const isNewExp = editTarget.title === 'New Experiment' && editTarget.hypothesis === 'Your hypothesis...';
          if (isNewExp) {
            setExperiments(prev => prev.filter(e => e.id !== editTarget.id));
          }
        }
        setEditTarget(null);
      }} title="Edit Experiment"
        fields={[
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'hypothesis', label: 'Hypothesis', type: 'textarea' },
          { key: 'buildSummary', label: 'Build Summary', type: 'textarea' },
          { key: 'result', label: 'Result', type: 'text' },
          { key: 'decision', label: 'Decision', type: 'text' },
          { key: 'status', label: 'Status', type: 'select', options: [
            { value: 'active', label: 'Active' }, { value: 'success', label: 'Success' },
            { value: 'failed', label: 'Failed' }, { value: 'paused', label: 'Paused' },
          ]},
        ]}
        initialValues={editTarget ? { title: editTarget.title, hypothesis: editTarget.hypothesis, buildSummary: editTarget.buildSummary, result: editTarget.result, decision: editTarget.decision, status: editTarget.status } : {}}
        onSave={handleEdit} />
    </PageWrapper>
  );
};

export default Experiments;
