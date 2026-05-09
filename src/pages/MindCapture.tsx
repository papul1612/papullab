import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Send, Sparkles, Tag, ArrowRight, Lightbulb, Edit3, Trash2, Loader2, Search, X } from 'lucide-react';
import { categorizeThought, type MindEntry } from '@/lib/mockData';
import { db } from '@/lib/db';
import ConfirmDialog from '@/components/ConfirmDialog';
import EditDialog from '@/components/EditDialog';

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
          setEntries(stored.map(c => ({
            id: c.id,
            content: c.content,
            category: c.type as MindEntry['category'],
            createdAt: new Date(c.createdAt),
            tags: c.tags,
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
    if (!input.trim()) return;
    const newEntry: MindEntry = { 
      id: `m${Date.now()}`, 
      content: input, 
      category: categorizeThought(input), 
      createdAt: new Date(), 
      tags: [] 
    };
    try {
      await db.put('captures', {
        id: newEntry.id,
        content: newEntry.content,
        type: newEntry.category as 'note' | 'link' | 'image' | 'thought',
        tags: newEntry.tags,
        createdAt: newEntry.createdAt.getTime(),
        updatedAt: newEntry.createdAt.getTime(),
      });
      setEntries([newEntry, ...entries]);
      setInput('');
    } catch (err) {
      console.error('Failed to save capture:', err);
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
    const updatedEntry: MindEntry = {
      ...editTarget,
      content: values.content,
      category: values.category as MindEntry['category'],
    };
    try {
      await db.put('captures', {
        id: updatedEntry.id,
        content: updatedEntry.content,
        type: updatedEntry.category as 'note' | 'link' | 'image' | 'thought',
        tags: updatedEntry.tags,
        createdAt: updatedEntry.createdAt.getTime(),
        updatedAt: Date.now(),
      });
      setEntries(entries.map((e) => e.id === editTarget.id ? updatedEntry : e));
    } catch (err) {
      console.error('Failed to update capture:', err);
    }
    setEditTarget(null);
  };

  const categories = ['idea', 'thought', 'observation', 'insight', 'problem'];

  // Apply category filter then search
  const filtered = entries
    .filter(e => !filter || e.category === filter)
    .filter(e => !search.trim() || e.content.toLowerCase().includes(search.toLowerCase()));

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
    <div className="max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Mind <span className="neon-text">Capture</span></h1>
        <p className="text-muted-foreground mt-1">Capture your thoughts. The system will organize them.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-panel-strong p-6 mb-8 neon-glow">
        <div className="flex items-center gap-2 mb-3">
          <Brain className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-foreground">What's on your mind?</span>
        </div>
        <textarea value={input} onChange={(e) => setInput(e.target.value)}
          placeholder="Ideas, problems, observations, random thoughts..."
          className="w-full bg-muted/20 border border-glass-border rounded-lg p-4 text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:border-primary/50 transition-colors text-sm"
          rows={3} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleCapture(); } }} />
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            {input && (
              <motion.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                className={`text-xs px-2 py-1 rounded-full ${categoryConfig[categorizeThought(input)].bg} ${categoryConfig[categorizeThought(input)].color} border ${categoryConfig[categorizeThought(input)].border}`}>
                <Sparkles className="w-3 h-3 inline mr-1" />{categorizeThought(input)}
              </motion.span>
            )}
          </div>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleCapture}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 transition-colors">
            <Send className="w-4 h-4" /> Capture Thought
          </motion.button>
        </div>
      </motion.div>

      {/* Search bar */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="relative mb-4">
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
      </motion.div>

      <div className="flex gap-2 mb-6 flex-wrap">
        <motion.button whileTap={{ scale: 0.95 }} onClick={() => setFilter(null)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${!filter ? 'bg-primary/15 text-primary border-primary/30' : 'bg-muted/20 text-muted-foreground border-glass-border hover:text-foreground'}`}>
          All ({entries.length})
        </motion.button>
        {categories.map((cat) => (
          <motion.button key={cat} whileTap={{ scale: 0.95 }} onClick={() => setFilter(filter === cat ? null : cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${filter === cat ? `${categoryConfig[cat].bg} ${categoryConfig[cat].color} ${categoryConfig[cat].border}` : 'bg-muted/20 text-muted-foreground border-glass-border hover:text-foreground'}`}>
            {cat} ({entries.filter((e) => e.category === cat).length})
          </motion.button>
        ))}
      </div>

      {/* Search result count */}
      {search && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-muted-foreground mb-3">
          {filtered.length === 0 ? 'No results found' : `${filtered.length} result${filtered.length !== 1 ? 's' : ''} for "${search}"`}
        </motion.p>
      )}

      <div className="space-y-3">
        <AnimatePresence>
          {filtered.map((entry, i) => (
            <motion.div key={entry.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }} transition={{ delay: i * 0.03 }} className="glass-panel p-4 hover-lift group">
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${categoryConfig[entry.category].bg} border ${categoryConfig[entry.category].border}`}>
                  <Lightbulb className={`w-4 h-4 ${categoryConfig[entry.category].color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground">{entry.content}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className={`text-xs ${categoryConfig[entry.category].color}`}>{entry.category}</span>
                    <span className="text-xs text-muted-foreground">{entry.createdAt.toLocaleDateString()}</span>
                    {entry.tags.map((tag) => (
                      <span key={tag} className="text-xs text-muted-foreground flex items-center gap-0.5"><Tag className="w-2.5 h-2.5" /> {tag}</span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setEditTarget(entry)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setDeleteTarget(entry.id)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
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
      </div>

      <ConfirmDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}
        title="Delete Mind Entry?" description="This thought will be permanently removed from your mind space."
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)} />

      <EditDialog open={!!editTarget} onOpenChange={() => setEditTarget(null)} title="Edit Mind Entry"
        fields={[
          { key: 'content', label: 'Content', type: 'textarea' },
          { key: 'category', label: 'Category', type: 'select', options: categories.map((c) => ({ value: c, label: c })) },
        ]}
        initialValues={editTarget ? { content: editTarget.content, category: editTarget.category } : {}}
        onSave={handleEdit} />
    </div>
  );
};

export default MindCapture;
