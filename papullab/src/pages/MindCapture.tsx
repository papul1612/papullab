import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Tag, ArrowRight, Lightbulb, Edit3, Trash2, Loader2, Search, X, PenLine, Zap } from 'lucide-react';
import { type MindEntry } from '@/lib/mockData';
import { db } from '@/lib/db';
import { evaluateCaptureWithJev } from '@/lib/jev';
import ConfirmDialog from '@/components/ConfirmDialog';
import EditDialog from '@/components/EditDialog';
import { PageWrapper, PageItem } from '@/components/PageWrapper';

const categoryConfig: Record<string, { color: string; bg: string; border: string }> = {
  idea: { color: 'text-neon-cyan', bg: 'bg-neon-cyan/10', border: 'border-neon-cyan/20' },
  thought: { color: 'text-muted-foreground', bg: 'bg-muted/30', border: 'border-muted/30' },
  observation: { color: 'text-neon-amber', bg: 'bg-neon-amber/10', border: 'border-neon-amber/20' },
  insight: { color: 'text-neon-purple', bg: 'bg-neon-purple/10', border: 'border-neon-purple/20' },
  problem: { color: 'text-neon-red', bg: 'bg-neon-red/10', border: 'border-neon-red/20' },
};

const MindCapture = () => {
  const [entries, setEntries] = useState<MindEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeciding, setIsDeciding] = useState(false);
  const [input, setInput] = useState('');
  const [filter, setFilter] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<MindEntry | null>(null);

  // Load captures from IndexedDB on mount
  useEffect(() => {
    const loadCaptures = async () => {
      try {
        const stored = await db.getAll('captures');
        if (stored.length > 0) {
          const sorted = [...stored].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          setEntries(sorted.map(c => ({
            id: c.id,
            content: c.content,
            category: (c.type as MindEntry['category']) || 'thought',
            createdAt: new Date(c.createdAt),
            tags: c.tags || [],
            isActionable: c.isActionable,
            actionableProbability: c.actionableProbability,
            confidence: c.confidence,
            decisionSource: c.decisionSource,
          })));
        }
      } catch (err) {
        console.error('Failed to load captures:', err);
        setEntries([]);
      } finally {
        setIsLoading(false);
      }
    };
    loadCaptures();
  }, []);

  const handleCapture = async () => {
    if (!input.trim() || isDeciding) return;
    const currentText = input.trim();
    setIsDeciding(true);

    try {
      // Minimal tokens: requests only category (choice) and actionability (noul)
      const decision = await evaluateCaptureWithJev(currentText);

      const newEntry: MindEntry = { 
        id: `m${Date.now()}`, 
        content: currentText, 
        category: decision.category, 
        createdAt: new Date(), 
        tags: [],
        isActionable: decision.is_actionable,
        actionableProbability: decision.actionable_probability,
        confidence: decision.confidence,
        decisionSource: decision.source,
      };

      await db.put('captures', {
        id: newEntry.id,
        content: newEntry.content,
        type: newEntry.category,
        tags: newEntry.tags,
        createdAt: newEntry.createdAt.getTime(),
        updatedAt: newEntry.createdAt.getTime(),
        isActionable: newEntry.isActionable,
        actionableProbability: newEntry.actionableProbability,
        confidence: newEntry.confidence,
        decisionSource: newEntry.decisionSource,
      });

      setEntries([newEntry, ...entries]);
      setInput('');
    } catch (err) {
      console.error('Failed to save capture:', err);
    } finally {
      setIsDeciding(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await db.delete('captures', id);
      setEntries(entries.filter((e) => e.id !== id));
    } catch (err) {
      console.error('Failed to delete capture:', err);
    }
    setDeleteTarget(null);
  };

  const handleEdit = async (values: Record<string, string>) => {
    if (!editTarget) return;
    const isAct = values.isActionable === 'true';
    const updatedEntry: MindEntry = {
      ...editTarget,
      content: values.content,
      category: (values.category as MindEntry['category']) || editTarget.category,
      isActionable: values.isActionable !== undefined ? isAct : editTarget.isActionable,
      actionableProbability: values.isActionable !== undefined
        ? (isAct ? Math.max(editTarget.actionableProbability ?? 0.85, 0.85) : 0.15)
        : editTarget.actionableProbability,
    };
    try {
      await db.put('captures', {
        id: updatedEntry.id,
        content: updatedEntry.content,
        type: updatedEntry.category,
        tags: updatedEntry.tags,
        createdAt: updatedEntry.createdAt.getTime(),
        updatedAt: Date.now(),
        isActionable: updatedEntry.isActionable,
        actionableProbability: updatedEntry.actionableProbability,
        confidence: updatedEntry.confidence,
        decisionSource: updatedEntry.decisionSource,
      });
      setEntries(entries.map((e) => e.id === editTarget.id ? updatedEntry : e));
    } catch (err) {
      console.error('Failed to update capture:', err);
    }
    setEditTarget(null);
  };

  const handleQuickCategoryChange = async (id: string, newCategory: MindEntry['category']) => {
    const target = entries.find(e => e.id === id);
    if (!target) return;
    const updatedEntry: MindEntry = {
      ...target,
      category: newCategory,
    };
    try {
      await db.put('captures', {
        id: updatedEntry.id,
        content: updatedEntry.content,
        type: updatedEntry.category,
        tags: updatedEntry.tags,
        createdAt: updatedEntry.createdAt.getTime(),
        updatedAt: Date.now(),
        isActionable: updatedEntry.isActionable,
        actionableProbability: updatedEntry.actionableProbability,
        confidence: updatedEntry.confidence,
        decisionSource: updatedEntry.decisionSource,
      });
      setEntries(prev => prev.map(e => e.id === id ? updatedEntry : e));
    } catch (err) {
      console.error('Failed to quick-update category:', err);
    }
  };

  const categories = ['idea', 'thought', 'observation', 'insight', 'problem'];

  // Apply category filter (or actionable filter) then search, sorted latest first
  const filtered = entries
    .filter(e => {
      if (!filter) return true;
      if (filter === 'actionable') return e.isActionable;
      return e.category === filter;
    })
    .filter(e => !search.trim() || e.content.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading captures...</span>
        </div>
      </div>
    );
  }

  return (
    <PageWrapper className="max-w-4xl mx-auto">
      <PageItem className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Mind <span className="neon-text">Capture</span></h1>
        <p className="text-muted-foreground mt-1">Capture your thoughts. JEV AI classifies category &amp; actionability with sub-300ms decisions.</p>
      </PageItem>

      <PageItem className="glass-panel-strong p-6 mb-8 neon-glow">
        <div className="flex items-center gap-2 mb-3">
          <Brain className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-foreground">What's on your mind?</span>
        </div>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ideas, problems, observations, random thoughts..."
          className="w-full bg-muted/20 border border-glass-border rounded-lg p-4 text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:border-primary/50 transition-colors text-sm"
          rows={3}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleCapture();
            }
          }}
        />
        <div className="flex items-center justify-end mt-3">
          <motion.button
            whileHover={{ scale: isDeciding ? 1 : 1.05 }}
            whileTap={{ scale: isDeciding ? 1 : 0.95 }}
            onClick={handleCapture}
            disabled={isDeciding || !input.trim()}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isDeciding ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span>JEV Deciding...</span>
              </>
            ) : (
              <>
                <PenLine className="w-4 h-4" />
                <span>Capture Thought</span>
              </>
            )}
          </motion.button>
        </div>
      </PageItem>

      {/* Search bar */}
      <PageItem className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={`Search ${entries.length} capture${entries.length !== 1 ? 's' : ''}…`}
          className="w-full bg-muted/20 border border-glass-border rounded-lg pl-10 pr-9 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </PageItem>

      <PageItem className="flex gap-2 mb-6 flex-wrap">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => setFilter(null)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${!filter ? 'bg-primary/15 text-primary border-primary/30' : 'bg-muted/20 text-muted-foreground border-glass-border hover:text-foreground'}`}
        >
          All ({entries.length})
        </motion.button>
        {categories.map((cat) => (
          <motion.button
            key={cat}
            whileTap={{ scale: 0.95 }}
            onClick={() => setFilter(filter === cat ? null : cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${filter === cat ? `${categoryConfig[cat].bg} ${categoryConfig[cat].color} ${categoryConfig[cat].border}` : 'bg-muted/20 text-muted-foreground border-glass-border hover:text-foreground'}`}
          >
            {cat} ({entries.filter((e) => e.category === cat).length})
          </motion.button>
        ))}
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => setFilter(filter === 'actionable' ? null : 'actionable')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border flex items-center gap-1.5 ${filter === 'actionable' ? 'bg-neon-cyan/20 text-neon-cyan border-neon-cyan/50 shadow-[0_0_12px_rgba(0,255,255,0.2)]' : 'bg-muted/20 text-muted-foreground border-glass-border hover:text-foreground'}`}
        >
          <Zap className="w-3 h-3 text-neon-cyan" />
          Actionable ({entries.filter(e => e.isActionable).length})
        </motion.button>
      </PageItem>

      {/* Search result count */}
      {search && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-muted-foreground mb-3">
          {filtered.length === 0 ? 'No results found' : `${filtered.length} result${filtered.length !== 1 ? 's' : ''} for "${search}"`}
        </motion.p>
      )}

      <PageItem className="space-y-3">
        <AnimatePresence>
          {filtered.map((entry, i) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ delay: i * 0.03 }}
              className="glass-panel p-4 hover-lift group"
            >
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${categoryConfig[entry.category].bg} border ${categoryConfig[entry.category].border}`}>
                  <Lightbulb className={`w-4 h-4 ${categoryConfig[entry.category].color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground">{entry.content}</p>
                  <div className="flex items-center flex-wrap gap-2.5 mt-2.5">


                    {/* Category Badge with quick-change dropdown */}
                    <div className="relative inline-flex items-center">
                      <select
                        value={entry.category}
                        onChange={(e) => handleQuickCategoryChange(entry.id, e.target.value as MindEntry['category'])}
                        className={`appearance-none cursor-pointer text-[10.5px] pl-2.5 pr-5 py-0.5 rounded-full border font-mono uppercase tracking-wider font-semibold transition-all focus:outline-none hover:opacity-90 shadow-sm ${categoryConfig[entry.category].bg} ${categoryConfig[entry.category].color} ${categoryConfig[entry.category].border}`}
                        title="Click to quickly reclassify category"
                      >
                        {categories.map((cat) => (
                          <option key={cat} value={cat} className="bg-card text-foreground font-mono">
                            {cat.toUpperCase()}
                          </option>
                        ))}
                      </select>
                      <span className="pointer-events-none absolute right-1.5 text-[8.5px] opacity-70">▼</span>
                    </div>

                    {/* JEV Noul (is_actionable) decision badge */}
                    {entry.isActionable !== undefined && (
                      <span className={`text-[11px] px-2 py-0.5 rounded-full border flex items-center gap-1 font-mono ${
                        entry.isActionable
                          ? 'bg-neon-cyan/15 text-neon-cyan border-neon-cyan/30 shadow-[0_0_8px_rgba(0,255,255,0.2)]'
                          : 'bg-muted/20 text-muted-foreground/75 border-glass-border'
                      }`}>
                        <Zap className="w-2.5 h-2.5" />
                        {entry.isActionable
                          ? `Actionable ${Math.round((entry.actionableProbability ?? 0.85) * 100)}%`
                          : 'Informational'}
                      </span>
                    )}

                    {/* Leo AI decision source chip */}
                    {entry.decisionSource === 'jev' && (
                      <span
                        className="text-[11px] px-2 py-0.5 rounded-full border flex items-center gap-1 font-mono bg-muted/30 text-muted-foreground border-glass-border"
                        title={`Leo AI decision (Confidence: ${Math.round((entry.confidence ?? 0.8) * 100)}%)`}
                      >
                        Leo
                      </span>
                    )}

                    <span className="text-xs text-muted-foreground ml-auto">{entry.createdAt.toLocaleDateString()}</span>
                    {entry.tags.map((tag) => (
                      <span key={tag} className="text-xs text-muted-foreground flex items-center gap-0.5">
                        <Tag className="w-2.5 h-2.5" /> {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setEditTarget(entry)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors" title="Edit Mind Entry">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setDeleteTarget(entry.id)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Delete Mind Entry">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <motion.button whileHover={{ scale: 1.1 }} className="text-muted-foreground hover:text-primary">
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {filtered.length === 0 && !isLoading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16 text-muted-foreground">
            <Search className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">{search ? `No captures match "${search}"` : 'No captures yet — start writing!'}</p>
          </motion.div>
        )}
      </PageItem>

      <ConfirmDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}
        title="Delete Mind Entry?" description="This thought will be permanently removed from your mind space."
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)} />

      <EditDialog open={!!editTarget} onOpenChange={() => setEditTarget(null)} title="Edit Mind Entry"
        fields={[
          { key: 'content', label: 'Content', type: 'textarea' },
          { key: 'category', label: 'Category', type: 'select', options: categories.map((c) => ({ value: c, label: c.toUpperCase() })) },
          { key: 'isActionable', label: 'Actionability', type: 'select', options: [
              { value: 'false', label: 'Informational / Reflective' },
              { value: 'true', label: 'Actionable (High Priority)' },
            ]
          },
        ]}
        initialValues={editTarget ? {
          content: editTarget.content,
          category: editTarget.category,
          isActionable: String(Boolean(editTarget.isActionable)),
        } : {}}
        onSave={handleEdit} />
    </PageWrapper>
  );
};

export default MindCapture;
