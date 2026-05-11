import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, Plus, Trash2, Edit3, ChevronDown, ChevronUp, Check, TrendingUp, AlertTriangle, XCircle, Loader2 } from 'lucide-react';
import { db } from '@/lib/db';
import type { ObjectiveDB, KeyResultDB } from '@/lib/db';
import ConfirmDialog from '@/components/ConfirmDialog';

// ── helpers ──────────────────────────────────────────────────────────────────

function genId() { return `okr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }

function currentQuarter() {
  const now = new Date();
  return `Q${Math.ceil((now.getMonth() + 1) / 3)} ${now.getFullYear()}`;
}

function buildQuarters() {
  const now = new Date();
  const q: string[] = [];
  for (let i = -2; i <= 4; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i * 3, 1);
    q.push(`Q${Math.ceil((d.getMonth() + 1) / 3)} ${d.getFullYear()}`);
  }
  return [...new Set(q)];
}

const statusCfg = {
  'on-track':  { label: 'On Track',  color: 'text-neon-green',  bg: 'bg-neon-green/10',  border: 'border-neon-green/30',  Icon: TrendingUp   },
  'at-risk':   { label: 'At Risk',   color: 'text-neon-amber',  bg: 'bg-neon-amber/10',  border: 'border-neon-amber/30',  Icon: AlertTriangle },
  'off-track': { label: 'Off Track', color: 'text-neon-red',    bg: 'bg-neon-red/10',    border: 'border-neon-red/30',    Icon: XCircle       },
  'complete':  { label: 'Complete',  color: 'text-neon-cyan',   bg: 'bg-neon-cyan/10',   border: 'border-neon-cyan/30',   Icon: Check         },
} as const;

type ObjStatus = keyof typeof statusCfg;

// ── sub-components ───────────────────────────────────────────────────────────

function KRRow({ kr, onUpdate, onDelete }: {
  kr: KeyResultDB;
  onUpdate: (id: string, current: number) => void;
  onDelete: (id: string) => void;
}) {
  const pct = kr.target > 0 ? Math.min(100, Math.round((kr.current / kr.target) * 100)) : 0;
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(String(kr.current));

  const commit = () => {
    const n = parseFloat(val);
    if (!isNaN(n)) onUpdate(kr.id, n);
    setEditing(false);
  };

  const barColor = pct >= 100 ? 'bg-neon-cyan' : pct >= 60 ? 'bg-neon-green' : pct >= 30 ? 'bg-neon-amber' : 'bg-neon-red';

  return (
    <div className="group flex items-center gap-3 py-2">
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm text-foreground truncate">{kr.title}</span>
          <div className="flex items-center gap-1.5 ml-2 shrink-0">
            {editing ? (
              <div className="flex items-center gap-1">
                <input
                  autoFocus type="number" value={val}
                  onChange={e => setVal(e.target.value)}
                  onBlur={commit}
                  onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setEditing(false); }}
                  className="w-20 bg-muted/30 border border-primary/40 rounded px-2 py-0.5 text-xs text-foreground outline-none"
                />
                <span className="text-xs text-muted-foreground">/ {kr.target} {kr.unit}</span>
              </div>
            ) : (
              <button onClick={() => setEditing(true)}
                className="text-xs text-muted-foreground hover:text-primary transition-colors font-mono">
                {kr.current} / {kr.target} {kr.unit}
              </button>
            )}
            <span className={`text-xs font-bold font-mono ${pct >= 100 ? 'text-neon-cyan' : pct >= 60 ? 'text-neon-green' : pct >= 30 ? 'text-neon-amber' : 'text-neon-red'}`}>
              {pct}%
            </span>
            <button onClick={() => onDelete(kr.id)}
              className="w-5 h-5 flex items-center justify-center text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all">
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
        <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden">
          <motion.div
            className={`h-full rounded-full ${barColor}`}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>
      </div>
    </div>
  );
}

// ── main component ────────────────────────────────────────────────────────────

export default function OKRs() {
  const [objectives, setObjectives] = useState<ObjectiveDB[]>([]);
  const [keyResults, setKeyResults] = useState<KeyResultDB[]>([]);
  const [loading, setLoading] = useState(true);
  const [quarter, setQuarter] = useState(currentQuarter());
  const [quarters] = useState(buildQuarters);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'obj' | 'kr'; id: string } | null>(null);

  // Objective form
  const [showObjForm, setShowObjForm] = useState(false);
  const [editObj, setEditObj] = useState<ObjectiveDB | null>(null);
  const [objTitle, setObjTitle] = useState('');
  const [objDesc, setObjDesc] = useState('');
  const [objStatus, setObjStatus] = useState<ObjStatus>('on-track');

  // KR add form per objective
  const [addKrFor, setAddKrFor] = useState<string | null>(null);
  const [krTitle, setKrTitle] = useState('');
  const [krTarget, setKrTarget] = useState('');
  const [krUnit, setKrUnit] = useState('%');

  // Load
  useEffect(() => {
    Promise.all([db.getAll('objectives'), db.getAll('keyResults')])
      .then(([objs, krs]) => { setObjectives(objs); setKeyResults(krs); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filteredObjs = objectives.filter(o => o.quarter === quarter);

  // ── Objective CRUD ──
  const openNewObj = () => { setEditObj(null); setObjTitle(''); setObjDesc(''); setObjStatus('on-track'); setShowObjForm(true); };
  const openEditObj = (o: ObjectiveDB) => { setEditObj(o); setObjTitle(o.title); setObjDesc(o.description); setObjStatus(o.status); setShowObjForm(true); };

  const saveObj = async () => {
    if (!objTitle.trim()) return;
    if (editObj) {
      const updated: ObjectiveDB = { ...editObj, title: objTitle.trim(), description: objDesc.trim(), status: objStatus, updatedAt: Date.now() };
      await db.put('objectives', updated);
      setObjectives(prev => prev.map(o => o.id === editObj.id ? updated : o));
    } else {
      const nw: ObjectiveDB = { id: genId(), title: objTitle.trim(), description: objDesc.trim(), quarter, status: objStatus, createdAt: Date.now(), updatedAt: Date.now() };
      await db.put('objectives', nw);
      setObjectives(prev => [nw, ...prev]);
      setExpanded(prev => ({ ...prev, [nw.id]: true }));
    }
    setShowObjForm(false);
  };

  const deleteObj = async (id: string) => {
    await db.delete('objectives', id);
    const krIds = keyResults.filter(k => k.objectiveId === id).map(k => k.id);
    await Promise.all(krIds.map(kid => db.delete('keyResults', kid)));
    setObjectives(prev => prev.filter(o => o.id !== id));
    setKeyResults(prev => prev.filter(k => k.objectiveId !== id));
    setDeleteTarget(null);
  };

  // ── Key Result CRUD ──
  const saveKR = async (objectiveId: string) => {
    if (!krTitle.trim() || !krTarget) return;
    const nw: KeyResultDB = { id: genId(), objectiveId, title: krTitle.trim(), current: 0, target: parseFloat(krTarget), unit: krUnit.trim() || '%', createdAt: Date.now(), updatedAt: Date.now() };
    await db.put('keyResults', nw);
    setKeyResults(prev => [...prev, nw]);
    setKrTitle(''); setKrTarget(''); setKrUnit('%'); setAddKrFor(null);
  };

  const updateKRCurrent = async (id: string, current: number) => {
    const kr = keyResults.find(k => k.id === id);
    if (!kr) return;
    const updated = { ...kr, current, updatedAt: Date.now() };
    await db.put('keyResults', updated);
    setKeyResults(prev => prev.map(k => k.id === id ? updated : k));
  };

  const deleteKR = async (id: string) => {
    await db.delete('keyResults', id);
    setKeyResults(prev => prev.filter(k => k.id !== id));
    setDeleteTarget(null);
  };

  // ── Progress calc ──
  const objProgress = (objId: string) => {
    const krs = keyResults.filter(k => k.objectiveId === objId);
    if (krs.length === 0) return 0;
    return Math.round(krs.reduce((sum, k) => sum + (k.target > 0 ? Math.min(1, k.current / k.target) : 0), 0) / krs.length * 100);
  };

  if (loading) return (
    <div className="max-w-4xl mx-auto flex items-center justify-center min-h-[400px]">
      <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin" /><span>Loading OKRs...</span></div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <motion.div animate={{ opacity: 1 }} className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground font-display tracking-wide">
            <span className="neon-text">OKRs</span>
          </h1>
          <p className="text-muted-foreground mt-1 tech-readout">Objectives & Key Results — track what matters</p>
        </div>
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={openNewObj}
          className="flex items-center gap-2 px-4 py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 transition-colors">
          <Plus className="w-4 h-4" /> New Objective
        </motion.button>
      </motion.div>

      {/* Quarter filter */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="flex gap-2 mb-8 overflow-x-auto pb-1">
        {quarters.map(q => (
          <button key={q} onClick={() => setQuarter(q)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border ${quarter === q ? 'bg-primary/15 text-primary border-primary/30' : 'bg-muted/20 text-muted-foreground border-glass-border hover:text-foreground'}`}>
            {q}
          </button>
        ))}
      </motion.div>

      {/* Objective add/edit form */}
      <AnimatePresence>
        {showObjForm && (
          <motion.div
            key="objective-form"
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -10 }}
            className="glass-panel-strong p-5 mb-6 border border-primary/30 neon-glow">
            <h3 className="text-sm font-semibold text-foreground mb-4">{editObj ? 'Edit Objective' : 'New Objective'} — <span className="text-neon-cyan">{quarter}</span></h3>
            <div className="space-y-3">
              <input value={objTitle} onChange={e => setObjTitle(e.target.value)} placeholder="Objective title (ambitious & inspiring)…"
                className="w-full bg-muted/20 border border-glass-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors" />
              <textarea value={objDesc} onChange={e => setObjDesc(e.target.value)} placeholder="Why does this matter? (optional)" rows={2}
                className="w-full bg-muted/20 border border-glass-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:border-primary/50 transition-colors" />
              <div className="flex items-center gap-2 flex-wrap">
                {(Object.keys(statusCfg) as ObjStatus[]).map(s => {
                  const c = statusCfg[s];
                  return (
                    <button key={s} onClick={() => setObjStatus(s)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${objStatus === s ? `${c.bg} ${c.color} ${c.border}` : 'bg-muted/20 text-muted-foreground border-glass-border'}`}>
                      {c.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-1">
                <motion.button whileTap={{ scale: 0.95 }} onClick={saveObj}
                  className="px-4 py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 transition-colors">
                  {editObj ? 'Save Changes' : 'Add Objective'}
                </motion.button>
                <button onClick={() => setShowObjForm(false)} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Objectives list */}
      <div className="space-y-4">
        <AnimatePresence>
          {filteredObjs.length === 0 ? (
            <motion.div 
              key="empty-objectives"
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              className="text-center py-20 text-muted-foreground"
            >
              <Target className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="text-sm">No objectives for {quarter} yet.</p>
              <button onClick={openNewObj} className="mt-3 text-sm text-primary hover:underline">+ Add your first objective</button>
            </motion.div>
          ) : filteredObjs.map((obj, i) => {
            const cfg = statusCfg[obj.status];
            const StatusIcon = cfg.Icon;
            const pct = objProgress(obj.id);
            const krs = keyResults.filter(k => k.objectiveId === obj.id);
            const isOpen = expanded[obj.id] ?? true;

            return (
              <motion.div key={obj.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ delay: i * 0.06 }}
                className="glass-panel overflow-hidden">
                {/* Objective header */}
                <div className="p-5">
                  <div className="flex items-start gap-3">
                    {/* Progress ring placeholder — simple arc via conic-gradient */}
                    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                      <svg className="absolute inset-0 w-12 h-12 -rotate-90" viewBox="0 0 44 44">
                        <circle cx="22" cy="22" r="18" fill="none" stroke="hsl(var(--muted)/0.3)" strokeWidth="3.5" />
                        <circle cx="22" cy="22" r="18" fill="none"
                          stroke={pct >= 100 ? 'hsl(185,100%,50%)' : pct >= 60 ? 'hsl(120,80%,55%)' : pct >= 30 ? 'hsl(40,100%,55%)' : 'hsl(0,80%,60%)'}
                          strokeWidth="3.5" strokeLinecap="round"
                          strokeDasharray={`${(pct / 100) * 113} 113`}
                          style={{ transition: 'stroke-dasharray 0.8s ease' }}
                        />
                      </svg>
                      <span className="text-[10px] font-bold font-mono text-foreground">{pct}%</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium ${cfg.bg} ${cfg.color} ${cfg.border}`}>
                          <StatusIcon className="w-3 h-3" />{cfg.label}
                        </span>
                        <span className="text-xs text-muted-foreground">{krs.length} key result{krs.length !== 1 ? 's' : ''}</span>
                      </div>
                      <h3 className="text-base font-semibold text-foreground mt-1">{obj.title}</h3>
                      {obj.description && <p className="text-xs text-muted-foreground mt-0.5">{obj.description}</p>}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => openEditObj(obj)} className="w-7 h-7 flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setDeleteTarget({ type: 'obj', id: obj.id })} className="w-7 h-7 flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setExpanded(prev => ({ ...prev, [obj.id]: !isOpen }))}
                        className="w-7 h-7 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-lg transition-colors">
                        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Key Results */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div 
                      key={`krs-${obj.id}`}
                      initial={{ height: 0, opacity: 0 }} 
                      animate={{ height: 'auto', opacity: 1 }} 
                      exit={{ height: 0, opacity: 0 }} 
                      transition={{ duration: 0.2 }}
                    >
                      <div className="border-t border-glass-border px-5 pb-3 pt-2 space-y-0.5">
                        {krs.length === 0 && addKrFor !== obj.id && (
                          <p className="text-xs text-muted-foreground py-2">No key results yet — add one below.</p>
                        )}
                        {krs.map(kr => (
                          <KRRow key={kr.id} kr={kr} onUpdate={updateKRCurrent} onDelete={id => setDeleteTarget({ type: 'kr', id })} />
                        ))}

                        {/* Add KR form */}
                        <AnimatePresence>
                          {addKrFor === obj.id ? (
                            <motion.div 
                              key="add-kr-form"
                              initial={{ opacity: 0, y: -6 }} 
                              animate={{ opacity: 1, y: 0 }} 
                              exit={{ opacity: 0 }} 
                              className="pt-3 space-y-2"
                            >
                              <input value={krTitle} onChange={e => setKrTitle(e.target.value)} placeholder="Key result title…"
                                className="w-full bg-muted/20 border border-glass-border rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/40 transition-colors" />
                              <div className="flex gap-2">
                                <input value={krTarget} onChange={e => setKrTarget(e.target.value)} placeholder="Target" type="number" min="0"
                                  className="w-24 bg-muted/20 border border-glass-border rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/40 transition-colors" />
                                <input value={krUnit} onChange={e => setKrUnit(e.target.value)} placeholder="Unit (%)"
                                  className="w-20 bg-muted/20 border border-glass-border rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/40 transition-colors" />
                                <motion.button whileTap={{ scale: 0.95 }} onClick={() => saveKR(obj.id)}
                                  className="px-3 py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-xs font-medium hover:bg-primary/25 transition-colors">
                                  Add KR
                                </motion.button>
                                <button onClick={() => setAddKrFor(null)} className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2">Cancel</button>
                              </div>
                            </motion.div>
                          ) : (
                            <button onClick={() => { setAddKrFor(obj.id); setKrTitle(''); setKrTarget(''); setKrUnit('%'); }}
                              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors pt-2 pb-1">
                              <Plus className="w-3 h-3" /> Add key result
                            </button>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Summary footer */}
      {filteredObjs.length > 0 && (
        <motion.div animate={{ opacity: 1 }}
          className="mt-8 glass-panel p-4 flex items-center gap-6 text-xs text-muted-foreground">
          <span className="tech-readout">QUARTER SUMMARY</span>
          {(Object.keys(statusCfg) as ObjStatus[]).map(s => {
            const count = filteredObjs.filter(o => o.status === s).length;
            if (count === 0) return null;
            return (
              <span key={s} className={`${statusCfg[s].color} flex items-center gap-1`}>
                <span className="font-mono font-bold">{count}</span> {statusCfg[s].label}
              </span>
            );
          })}
          <span className="ml-auto">
            Avg progress: <span className="text-neon-cyan font-mono font-bold">
              {filteredObjs.length > 0 ? Math.round(filteredObjs.reduce((s, o) => s + objProgress(o.id), 0) / filteredObjs.length) : 0}%
            </span>
          </span>
        </motion.div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
        title={deleteTarget?.type === 'obj' ? 'Delete Objective?' : 'Delete Key Result?'}
        description={deleteTarget?.type === 'obj' ? 'This will permanently remove the objective and all its key results.' : 'This key result will be permanently removed.'}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'obj') deleteObj(deleteTarget.id);
          else deleteKR(deleteTarget.id);
        }}
      />
    </div>
  );
}
