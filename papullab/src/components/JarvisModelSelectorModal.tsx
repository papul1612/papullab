import React, { useState, useEffect } from 'react';
import {
  X,
  Cpu,
  Plus,
  Trash2,
  Check,
  Search,
  Sparkles,
  Zap,
  Layers,
  ArrowRight,
  Edit2,
  Building2,
  Coins,
} from 'lucide-react';

export interface JarvisModel {
  id: string;
  name: string;
  strength: string;
  role: string;
  org?: string;
  inputCost?: string;
  outputCost?: string;
  isCustom?: boolean;
}

export const DEFAULT_JARVIS_MODELS: JarvisModel[] = [
  {
    id: 'openrouter/auto',
    name: 'OpenRouter Auto',
    org: 'OpenRouter',
    inputCost: 'Dynamic',
    outputCost: 'Dynamic',
    strength: 'Dynamic model selection',
    role: 'Autonomous brain',
  },
  {
    id: 'anthropic/claude-opus-5.5',
    name: 'Claude Opus 5.5',
    org: 'Anthropic',
    inputCost: '$4.00',
    outputCost: '$20.00',
    strength: 'Deep reasoning, architecture, complex coding and agents',
    role: 'Premium brain',
  },
  {
    id: 'openai/gpt-6.1-terra',
    name: 'GPT-6.1 Terra',
    org: 'OpenAI',
    inputCost: '$2.50',
    outputCost: '$10.00',
    strength: 'General intelligence, problem-solving and agentic workflows',
    role: 'Primary brain',
  },
  {
    id: 'anthropic/claude-sonnet-5.5',
    name: 'Claude Sonnet 5.5',
    org: 'Anthropic',
    inputCost: '$3.00',
    outputCost: '$15.00',
    strength: 'Software development, debugging and code generation',
    role: 'Engineering brain',
  },
  {
    id: 'google/gemini-4-argon',
    name: 'Gemini 4 Argon',
    org: 'Google',
    inputCost: '$1.25',
    outputCost: '$10.00',
    strength: 'Multimodal reasoning, coding and autonomous agents',
    role: 'Multimodal brain',
  },
  {
    id: 'google/gemini-3.8-flash',
    name: 'Gemini 3.8 Flash',
    org: 'Google',
    inputCost: '$0.30',
    outputCost: '$2.50',
    strength: 'Fast reasoning, coding and agentic workflows',
    role: 'Fast brain',
  },
  {
    id: 'google/gemini-3.1-pro-preview',
    name: 'Gemini 3.1 Pro Preview',
    org: 'Google',
    inputCost: '$1.25',
    outputCost: '$10.00',
    strength: 'Long-context research and multimodal analysis',
    role: 'Research brain',
  },
  {
    id: 'qwen/qwen3.8-max-0902',
    name: 'Qwen3.8 Max (0902)',
    org: 'Alibaba Qwen',
    inputCost: '$2.00',
    outputCost: '$6.00',
    strength: 'Complex reasoning, coding and multimodal agents',
    role: 'Alternative brain',
  },
  {
    id: 'deepseek/deepseek-v4.1-flash',
    name: 'DeepSeek V4.1 Flash',
    org: 'DeepSeek',
    inputCost: '$0.27',
    outputCost: '$1.10',
    strength: 'Cost-efficient reasoning, coding and tool use',
    role: 'Budget brain',
  },
  {
    id: 'deepseek/deepseek-v4-pro',
    name: 'DeepSeek V4 Pro',
    org: 'DeepSeek',
    inputCost: '$0.55',
    outputCost: '$2.15',
    strength: 'Advanced reasoning and complex problem-solving',
    role: 'Research brain',
  },
  {
    id: 'z-ai/glm-5.3',
    name: 'GLM 5.3',
    org: 'Zhipu GLM',
    inputCost: '$0.70',
    outputCost: '$2.80',
    strength: 'Software engineering and long-running agents',
    role: 'Alternative brain',
  },
  {
    id: 'z-ai/glm-5.3-flash',
    name: 'GLM 5.3 Flash',
    org: 'Zhipu GLM',
    inputCost: '$0.03',
    outputCost: '$0.08',
    strength: 'Fast, economical coding and agentic tasks',
    role: 'Lightweight brain',
  },
];

const STORAGE_MODELS_KEY = 'jarvis_neural_models_list_v5';
const STORAGE_ACTIVE_MODEL_KEY = 'jarvis_neural_active_model_id_v5';

export function getModelOrg(model: JarvisModel): string {
  if (model.org && model.org.trim()) return model.org.trim();
  const prefix = model.id.split('/')[0]?.toLowerCase();
  switch (prefix) {
    case 'anthropic':
      return 'Anthropic';
    case 'openai':
      return 'OpenAI';
    case 'google':
      return 'Google';
    case 'qwen':
      return 'Alibaba Qwen';
    case 'deepseek':
      return 'DeepSeek';
    case 'z-ai':
    case 'thudm':
      return 'Zhipu GLM';
    case 'meta':
    case 'meta-llama':
      return 'Meta';
    case 'mistral':
    case 'mistralai':
      return 'Mistral';
    case 'openrouter':
      return 'OpenRouter';
    default:
      return prefix ? prefix.toUpperCase() : 'Custom';
  }
}

export function getOrgBadgeStyle(orgName: string): string {
  const lower = orgName.toLowerCase();
  if (lower.includes('anthropic')) return 'bg-amber-500/10 text-amber-300 border-amber-500/30';
  if (lower.includes('openai')) return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30';
  if (lower.includes('google')) return 'bg-sky-500/10 text-sky-300 border-sky-500/30';
  if (lower.includes('deepseek')) return 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30';
  if (lower.includes('qwen') || lower.includes('alibaba')) return 'bg-purple-500/10 text-purple-300 border-purple-500/30';
  if (lower.includes('glm') || lower.includes('z-ai') || lower.includes('zhipu')) return 'bg-rose-500/10 text-rose-300 border-rose-500/30';
  if (lower.includes('openrouter')) return 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30';
  return 'bg-muted/30 text-muted-foreground border-muted/40';
}

export function getStoredJarvisModels(): JarvisModel[] {
  try {
    let raw = localStorage.getItem(STORAGE_MODELS_KEY);
    // If v5 is not yet initialized, check if v4 has any custom models to preserve
    if (!raw) {
      const v4Raw = localStorage.getItem('jarvis_neural_models_list_v4');
      if (v4Raw) {
        try {
          const v4Parsed = JSON.parse(v4Raw);
          if (Array.isArray(v4Parsed)) {
            const customModels = v4Parsed.filter(m => m.isCustom);
            const initialList = [...customModels, ...DEFAULT_JARVIS_MODELS];
            localStorage.setItem(STORAGE_MODELS_KEY, JSON.stringify(initialList));
            return initialList;
          }
        } catch {}
      }
      return DEFAULT_JARVIS_MODELS;
    }

    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Backfill missing cost or org from defaults
      const updated = parsed.map(m => {
        const def = DEFAULT_JARVIS_MODELS.find(d => d.id === m.id);
        if (def && (!m.inputCost || !m.outputCost)) {
          return {
            ...m,
            inputCost: m.inputCost || def.inputCost,
            outputCost: m.outputCost || def.outputCost,
            org: m.org || def.org,
          };
        }
        return m;
      });
      return updated;
    }
  } catch (err) {
    console.error('Failed to parse stored models:', err);
  }
  return DEFAULT_JARVIS_MODELS;
}

export function getStoredActiveModelId(): string {
  try {
    const val = localStorage.getItem(STORAGE_ACTIVE_MODEL_KEY);
    if (val) return val;
  } catch {}
  return 'openrouter/auto';
}

export function setStoredActiveModelId(id: string): void {
  try {
    localStorage.setItem(STORAGE_ACTIVE_MODEL_KEY, id);
  } catch {}
}

export function setStoredJarvisModels(models: JarvisModel[]): void {
  try {
    localStorage.setItem(STORAGE_MODELS_KEY, JSON.stringify(models));
  } catch {}
}

interface JarvisModelSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeModelId: string;
  onSelectModel: (model: JarvisModel) => void;
  provider?: string;
}

export const JarvisModelSelectorModal: React.FC<JarvisModelSelectorModalProps> = ({
  isOpen,
  onClose,
  activeModelId,
  onSelectModel,
  provider,
}) => {
  const [models, setModels] = useState<JarvisModel[]>(() => getStoredJarvisModels());
  const [searchQuery, setSearchQuery] = useState('');

  // Re-sync models whenever modal opens
  useEffect(() => {
    if (isOpen) {
      const fresh = getStoredJarvisModels();
      setModels(fresh);
    }
  }, [isOpen]);

  // Quick Add Custom Model inputs
  const [customModelId, setCustomModelId] = useState('');
  const [customModelName, setCustomModelName] = useState('');
  const [customOrg, setCustomOrg] = useState('');
  const [customStrength, setCustomStrength] = useState('');
  const [customRole, setCustomRole] = useState('Custom brain');
  const [customInputCost, setCustomInputCost] = useState('');
  const [customOutputCost, setCustomOutputCost] = useState('');
  const [showAdvancedAdd, setShowAdvancedAdd] = useState(false);

  // Edit Model State
  const [editingModel, setEditingModel] = useState<JarvisModel | null>(null);
  const [editName, setEditName] = useState('');
  const [editId, setEditId] = useState('');
  const [editOrg, setEditOrg] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editStrength, setEditStrength] = useState('');
  const [editInputCost, setEditInputCost] = useState('');
  const [editOutputCost, setEditOutputCost] = useState('');

  useEffect(() => {
    setStoredJarvisModels(models);
  }, [models]);

  if (!isOpen) return null;

  const handleAddModel = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanId = customModelId.trim();
    if (!cleanId) return;

    const existingIndex = models.findIndex(m => m.id.toLowerCase() === cleanId.toLowerCase());
    const newName = customModelName.trim() || cleanId.split('/').pop() || cleanId;
    const newOrg = customOrg.trim() || getModelOrg({ id: cleanId, name: newName, strength: '', role: '' });
    const newStrength = customStrength.trim() || 'Custom reasoning & specialized capabilities';
    const newRole = customRole.trim() || 'Custom brain';

    const newModel: JarvisModel = {
      id: cleanId,
      name: newName,
      org: newOrg,
      strength: newStrength,
      role: newRole,
      inputCost: customInputCost.trim() || undefined,
      outputCost: customOutputCost.trim() || undefined,
      isCustom: true,
    };

    if (existingIndex >= 0) {
      const updated = [...models];
      updated[existingIndex] = newModel;
      setModels(updated);
    } else {
      setModels(prev => [newModel, ...prev]);
    }

    onSelectModel(newModel);
    setStoredActiveModelId(newModel.id);

    setCustomModelId('');
    setCustomModelName('');
    setCustomOrg('');
    setCustomStrength('');
    setCustomRole('Custom brain');
    setCustomInputCost('');
    setCustomOutputCost('');
    setShowAdvancedAdd(false);
  };

  const handleStartEdit = (model: JarvisModel, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingModel(model);
    setEditName(model.name);
    setEditId(model.id);
    setEditOrg(model.org || getModelOrg(model));
    setEditRole(model.role);
    setEditStrength(model.strength);
    setEditInputCost(model.inputCost || '');
    setEditOutputCost(model.outputCost || '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModel || !editId.trim() || !editName.trim()) return;

    const originalId = editingModel.id;
    const updatedModel: JarvisModel = {
      ...editingModel,
      id: editId.trim(),
      name: editName.trim(),
      org: editOrg.trim() || getModelOrg({ ...editingModel, id: editId.trim() }),
      role: editRole.trim() || 'Custom brain',
      strength: editStrength.trim() || 'Custom reasoning capabilities',
      inputCost: editInputCost.trim() || undefined,
      outputCost: editOutputCost.trim() || undefined,
    };

    const nextModels = models.map(m => (m.id === originalId ? updatedModel : m));
    setModels(nextModels);
    setStoredJarvisModels(nextModels);

    // If edited model was active, update active model in parent
    if (activeModelId === originalId) {
      onSelectModel(updatedModel);
      setStoredActiveModelId(updatedModel.id);
    }

    setEditingModel(null);
  };

  const handleDeleteModel = (modelId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextModels = models.filter(m => m.id !== modelId);
    setModels(nextModels);

    if (activeModelId === modelId) {
      const fallback = nextModels.find(m => m.id === 'openrouter/auto') || nextModels[0] || DEFAULT_JARVIS_MODELS[0];
      if (fallback) {
        onSelectModel(fallback);
        setStoredActiveModelId(fallback.id);
      }
    }
  };

  const handleResetDefaults = () => {
    if (window.confirm('Reset model list to default JARVIS models?')) {
      setModels(DEFAULT_JARVIS_MODELS);
      const autoModel = DEFAULT_JARVIS_MODELS[0];
      onSelectModel(autoModel);
      setStoredActiveModelId(autoModel.id);
    }
  };

  const q = searchQuery.toLowerCase().trim();
  const filteredModels = models.filter(
    m =>
      m.name.toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q) ||
      m.strength.toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q) ||
      (m.org && m.org.toLowerCase().includes(q))
  );

  const activeModelObj = models.find(m => m.id === activeModelId) || models[0];

  const getRoleBadgeStyle = (role: string) => {
    const lower = role.toLowerCase();
    if (lower.includes('premium') || lower.includes('autonomous')) {
      return 'bg-purple-950/50 text-neon-purple border-neon-purple/40 shadow-[0_0_8px_rgba(188,19,254,0.15)]';
    }
    if (lower.includes('primary') || lower.includes('multimodal')) {
      return 'bg-cyan-950/50 text-neon-cyan border-neon-cyan/40 shadow-[0_0_8px_rgba(0,243,255,0.15)]';
    }
    if (lower.includes('engineering') || lower.includes('fast')) {
      return 'bg-emerald-950/50 text-neon-green border-neon-green/40 shadow-[0_0_8px_rgba(10,255,10,0.15)]';
    }
    if (lower.includes('research')) {
      return 'bg-blue-950/50 text-sky-400 border-sky-400/40';
    }
    if (lower.includes('budget') || lower.includes('everyday')) {
      return 'bg-amber-950/50 text-amber-400 border-amber-400/40';
    }
    if (lower.includes('lightweight')) {
      return 'bg-teal-950/50 text-teal-400 border-teal-400/40';
    }
    return 'bg-muted/40 text-foreground/80 border-muted/50';
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-background/98 border border-neon-cyan/40 rounded-2xl shadow-[0_0_40px_rgba(0,243,255,0.22),0_20px_50px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-neon-cyan/20 bg-muted/15 flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-neon-cyan/15 border border-neon-cyan/40 flex items-center justify-center shadow-[0_0_12px_rgba(0,243,255,0.25)]">
              <Cpu className="w-5 h-5 text-neon-cyan animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold tracking-wide uppercase text-foreground">
                  Neural Model Selector
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan uppercase">
                  PROVIDER: {provider || 'DEFAULT'}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Select, customize, or add model engines with organization tags and custom brains
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleResetDefaults}
              className="hidden sm:inline-flex text-[10px] font-mono text-muted-foreground/70 hover:text-foreground px-2 py-1 rounded border border-muted/30 hover:border-muted transition-colors cursor-pointer"
              title="Reset model list to default set"
            >
              Reset Defaults
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Current Active Brain Banner & Quick Add Bar */}
        <div className="p-3 sm:px-5 py-3 bg-muted/20 border-b border-neon-cyan/15 space-y-3 flex-shrink-0">
          {/* Active Model Indicator */}
          <div className="flex items-center justify-between text-xs flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-muted-foreground text-[11px]">Active Engine:</span>
              <span className="font-semibold text-neon-cyan font-mono flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-neon-cyan fill-neon-cyan" />
                {activeModelObj?.name || activeModelId}
              </span>
              <span className={`text-[9px] font-mono px-2 py-0.5 rounded border uppercase tracking-wider ${getOrgBadgeStyle(activeModelObj?.org || getModelOrg(activeModelObj))}`}>
                {activeModelObj?.org || getModelOrg(activeModelObj)}
              </span>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${getRoleBadgeStyle(activeModelObj?.role || '')}`}>
                {activeModelObj?.role || 'Active Brain'}
              </span>
              {(activeModelObj?.inputCost || activeModelObj?.outputCost) && (
                <span className="text-[9px] font-mono px-2 py-0.5 rounded border bg-amber-500/10 text-amber-300 border-amber-500/30 flex items-center gap-1">
                  <Coins className="w-2.5 h-2.5 text-amber-400" />
                  <span>In: {activeModelObj.inputCost} · Out: {activeModelObj.outputCost} /M</span>
                </span>
              )}
            </div>
            <div className="text-[10px] font-mono text-muted-foreground/80">
              Model ID: <code className="text-foreground">{activeModelId}</code>
            </div>
          </div>

          {/* Quick Add Form */}
          <form onSubmit={handleAddModel} className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={customModelId}
                  onChange={e => setCustomModelId(e.target.value)}
                  placeholder="Type model ID (e.g. meta-llama/llama-3.3-70b-instruct or custom)..."
                  className="w-full px-3 py-1.5 rounded-lg bg-background/80 border border-neon-cyan/30 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/30 font-mono transition-all"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowAdvancedAdd(v => !v)}
                className="text-[10px] text-muted-foreground hover:text-foreground px-2 py-1.5 rounded bg-muted/30 border border-muted/40 cursor-pointer transition-colors"
                title="Customize name, organization, pricing, strength, and brain role"
              >
                {showAdvancedAdd ? 'Simple' : 'Details'}
              </button>

              <button
                type="submit"
                disabled={!customModelId.trim()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neon-cyan/20 hover:bg-neon-cyan/30 border border-neon-cyan/50 text-neon-cyan font-medium text-xs shadow-[0_0_12px_rgba(0,243,255,0.2)] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer flex-shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Model</span>
              </button>
            </div>

            {/* Optional Details Expand */}
            {showAdvancedAdd && (
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1 animate-in fade-in slide-in-from-top-1 duration-150">
                <input
                  type="text"
                  value={customModelName}
                  onChange={e => setCustomModelName(e.target.value)}
                  placeholder="Display Name (optional)"
                  className="px-2.5 py-1 rounded bg-background/80 border border-muted/40 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-neon-cyan"
                />
                <input
                  type="text"
                  value={customOrg}
                  onChange={e => setCustomOrg(e.target.value)}
                  placeholder="Organization (e.g. OpenAI)"
                  className="px-2.5 py-1 rounded bg-background/80 border border-muted/40 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-neon-cyan"
                />
                <input
                  type="text"
                  value={customRole}
                  onChange={e => setCustomRole(e.target.value)}
                  placeholder="Brain Role (e.g. Custom brain)"
                  className="px-2.5 py-1 rounded bg-background/80 border border-muted/40 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-neon-cyan"
                />
                <input
                  type="text"
                  value={customInputCost}
                  onChange={e => setCustomInputCost(e.target.value)}
                  placeholder="In /M (e.g. $0.50)"
                  className="px-2.5 py-1 rounded bg-background/80 border border-muted/40 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-neon-cyan font-mono"
                />
                <input
                  type="text"
                  value={customOutputCost}
                  onChange={e => setCustomOutputCost(e.target.value)}
                  placeholder="Out /M (e.g. $2.00)"
                  className="px-2.5 py-1 rounded bg-background/80 border border-muted/40 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-neon-cyan font-mono"
                />
                <input
                  type="text"
                  value={customStrength}
                  onChange={e => setCustomStrength(e.target.value)}
                  placeholder="Strength description (optional)"
                  className="px-2.5 py-1 rounded bg-background/80 border border-muted/40 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-neon-cyan"
                />
              </div>
            )}
          </form>

          {/* Quick Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/60" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search available models by name, organization, strength, or brain role..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-background/60 border border-muted/40 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-neon-cyan/40 transition-all"
            />
          </div>
        </div>

        {/* Scrollable Model Table List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 min-h-[260px] max-h-[55vh] space-y-2">
          {filteredModels.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground/60 text-xs italic">
              No models match your search. Use the input above to add "{searchQuery}" as a custom model.
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredModels.map(model => {
                const isActive = model.id === activeModelId;
                const orgLabel = model.org || getModelOrg(model);

                return (
                  <div
                    key={model.id}
                    onClick={() => {
                      onSelectModel(model);
                      setStoredActiveModelId(model.id);
                    }}
                    className={`group relative flex items-center justify-between p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                      isActive
                        ? 'bg-neon-cyan/15 border-neon-cyan shadow-[0_0_15px_rgba(0,243,255,0.18)] scale-[1.005]'
                        : 'bg-muted/10 hover:bg-muted/25 border-neon-cyan/15 hover:border-neon-cyan/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                      {/* Active Indicator / Radio Checkbox */}
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                          isActive
                            ? 'bg-neon-cyan text-black shadow-[0_0_10px_rgba(0,243,255,0.6)] font-bold'
                            : 'border border-muted-foreground/40 group-hover:border-neon-cyan/60 text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>

                      {/* Model Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`font-semibold text-xs ${isActive ? 'text-neon-cyan' : 'text-foreground'}`}>
                            {model.name}
                          </span>

                          {/* Organization badge */}
                          <span
                            className={`text-[9px] font-mono px-2 py-0.5 rounded border uppercase tracking-wider ${getOrgBadgeStyle(orgLabel)}`}
                            title={`Organization: ${orgLabel}`}
                          >
                            {orgLabel}
                          </span>

                          {/* Cost /M badge */}
                          {(model.inputCost || model.outputCost) && (
                            <span
                              className="text-[9px] font-mono px-1.5 py-0.5 rounded border bg-amber-500/10 text-amber-300 border-amber-500/30 flex items-center gap-1 flex-shrink-0"
                              title={`Token Pricing: In ${model.inputCost || 'N/A'} / Out ${model.outputCost || 'N/A'} per 1M tokens`}
                            >
                              <Coins className="w-2.5 h-2.5 text-amber-400" />
                              <span>In: {model.inputCost}</span>
                              <span className="opacity-40">|</span>
                              <span>Out: {model.outputCost}</span>
                              <span className="text-[8px] opacity-75">/M</span>
                            </span>
                          )}

                          <span className="text-[10px] font-mono text-muted-foreground/80 bg-muted/40 px-1.5 py-0.5 rounded truncate max-w-[200px]">
                            {model.id}
                          </span>

                          {model.isCustom && (
                            <span className="text-[9px] font-mono text-neon-purple px-1.5 py-0.2 rounded border border-neon-purple/30 bg-neon-purple/10">
                              CUSTOM
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-muted-foreground/90 mt-0.5 line-clamp-1">
                          {model.strength}
                        </div>
                      </div>

                      {/* Role in JARVIS Badge */}
                      <div className="hidden sm:block flex-shrink-0">
                        <span className={`text-[10px] font-mono px-2.5 py-1 rounded-full border font-medium ${getRoleBadgeStyle(model.role)}`}>
                          {model.role}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span className="sm:hidden block">
                        <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full border ${getRoleBadgeStyle(model.role)}`}>
                          {model.role}
                        </span>
                      </span>

                      {/* Edit button */}
                      <button
                        type="button"
                        onClick={e => handleStartEdit(model, e)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-neon-cyan hover:bg-neon-cyan/15 transition-colors cursor-pointer opacity-70 group-hover:opacity-100"
                        title={`Edit ${model.name} fields, role, organization, and pricing`}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete button */}
                      {models.length > 1 && (
                        <button
                          type="button"
                          onClick={e => handleDeleteModel(model.id, e)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-950/30 transition-colors cursor-pointer opacity-70 group-hover:opacity-100"
                          title={`Delete ${model.name} from list`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 sm:px-5 py-3 border-t border-neon-cyan/20 bg-muted/20 flex items-center justify-between text-xs flex-shrink-0">
          <div className="flex items-center gap-2 text-muted-foreground text-[11px]">
            <Layers className="w-3.5 h-3.5 text-neon-cyan" />
            <span>
              {models.length} registered models • Active Provider: {(provider || 'default').toUpperCase()}
            </span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-neon-cyan/20 hover:bg-neon-cyan/30 border border-neon-cyan/50 text-neon-cyan font-medium text-xs shadow-[0_0_12px_rgba(0,243,255,0.15)] transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>Done</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Edit Model Dialog Modal */}
      {editingModel && (
        <div
          className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in duration-150"
          onClick={() => setEditingModel(null)}
        >
          <div
            className="w-full max-w-lg bg-background/98 border border-neon-cyan/50 rounded-2xl shadow-[0_0_35px_rgba(0,243,255,0.3)] p-4 sm:p-5 text-xs flex flex-col gap-3 animate-in zoom-in-95 duration-150"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-neon-cyan/20">
              <div className="flex items-center gap-2 font-semibold text-foreground text-sm">
                <Edit2 className="w-4 h-4 text-neon-cyan" />
                <span>Edit Model Configuration</span>
              </div>
              <button
                type="button"
                onClick={() => setEditingModel(null)}
                className="text-muted-foreground hover:text-foreground p-1 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-muted-foreground uppercase mb-1">
                    Model Display Name
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    placeholder="e.g. Claude Opus 5.5"
                    className="w-full px-3 py-1.5 rounded-lg bg-muted/20 border border-muted/40 focus:border-neon-cyan focus:outline-none text-foreground text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-muted-foreground uppercase mb-1">
                    Organization
                  </label>
                  <input
                    type="text"
                    value={editOrg}
                    onChange={e => setEditOrg(e.target.value)}
                    placeholder="e.g. Anthropic, OpenAI, Google"
                    className="w-full px-3 py-1.5 rounded-lg bg-muted/20 border border-muted/40 focus:border-neon-cyan focus:outline-none text-foreground text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-muted-foreground uppercase mb-1">
                    OpenRouter Slug / Model ID
                  </label>
                  <input
                    type="text"
                    value={editId}
                    onChange={e => setEditId(e.target.value)}
                    placeholder="e.g. anthropic/claude-opus-5.5"
                    className="w-full px-3 py-1.5 rounded-lg bg-muted/20 border border-muted/40 focus:border-neon-cyan focus:outline-none text-foreground text-xs font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-muted-foreground uppercase mb-1">
                    Role in JARVIS ("Brain Thing")
                  </label>
                  <input
                    type="text"
                    value={editRole}
                    onChange={e => setEditRole(e.target.value)}
                    placeholder="e.g. Premium brain, Engineering brain"
                    className="w-full px-3 py-1.5 rounded-lg bg-muted/20 border border-muted/40 focus:border-neon-cyan focus:outline-none text-foreground text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-muted-foreground uppercase mb-1 flex items-center gap-1">
                    <Coins className="w-3 h-3 text-amber-400" />
                    <span>Input Cost / 1M Tokens</span>
                  </label>
                  <input
                    type="text"
                    value={editInputCost}
                    onChange={e => setEditInputCost(e.target.value)}
                    placeholder="e.g. $3.00 or Dynamic"
                    className="w-full px-3 py-1.5 rounded-lg bg-muted/20 border border-muted/40 focus:border-neon-cyan focus:outline-none text-foreground text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-muted-foreground uppercase mb-1 flex items-center gap-1">
                    <Coins className="w-3 h-3 text-amber-400" />
                    <span>Output Cost / 1M Tokens</span>
                  </label>
                  <input
                    type="text"
                    value={editOutputCost}
                    onChange={e => setEditOutputCost(e.target.value)}
                    placeholder="e.g. $15.00 or Dynamic"
                    className="w-full px-3 py-1.5 rounded-lg bg-muted/20 border border-muted/40 focus:border-neon-cyan focus:outline-none text-foreground text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-muted-foreground uppercase mb-1">
                  Strength / Capabilities Description
                </label>
                <textarea
                  rows={2}
                  value={editStrength}
                  onChange={e => setEditStrength(e.target.value)}
                  placeholder="Describe model strengths and specialties..."
                  className="w-full px-3 py-1.5 rounded-lg bg-muted/20 border border-muted/40 focus:border-neon-cyan focus:outline-none text-foreground text-xs resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-neon-cyan/20">
                <button
                  type="button"
                  onClick={() => setEditingModel(null)}
                  className="px-3 py-1.5 rounded-lg text-muted-foreground hover:text-foreground text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-neon-cyan/25 hover:bg-neon-cyan/35 border border-neon-cyan/50 text-neon-cyan font-medium text-xs shadow-[0_0_12px_rgba(0,243,255,0.2)] cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default JarvisModelSelectorModal;
