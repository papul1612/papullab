export interface MindEntry {
  id: string;
  content: string;
  category: 'idea' | 'thought' | 'observation' | 'insight' | 'problem';
  createdAt: Date;
  linkedProjectId?: string;
  tags: string[];
  isActionable?: boolean;
  actionableProbability?: number;
  confidence?: number;
  decisionSource?: 'jev' | 'heuristic_fallback';
}

export interface ProjectGoal {
  id: string;
  content: string;
  completed: boolean;
  createdAt: number;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  status: 'idea' | 'building' | 'testing' | 'blocked' | 'live';
  linkedIdeas: string[];
  linkedExperiments: string[];
  goals?: ProjectGoal[];
  linkedBoardId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Experiment {
  id: string;
  title: string;
  hypothesis: string;
  buildSummary: string;
  result: string;
  decision: string;
  status: 'active' | 'success' | 'failed' | 'paused';
  projectId: string;
  createdAt: Date;
}

export interface CanvasNode {
  id: string;
  x: number;
  y: number;
  content: string;
  type: 'idea' | 'problem' | 'insight' | 'thought' | 'sticky' | 'image' | 'text';
  connections: string[];
  color?: string;
  width?: number;
  height?: number;
  imageData?: Blob;       // Compressed image as Blob
  imageName?: string;     // Original file name
  imageType?: string;     // MIME type (e.g., 'image/jpeg')
}

export const mockMindEntries: MindEntry[] = [
  { id: 'm1', content: 'What if we could use AR to visualize code architecture in 3D space?', category: 'idea', createdAt: new Date('2026-03-20'), tags: ['AR', 'code', 'visualization'] },
  { id: 'm2', content: 'Users abandon complex forms at step 3 — need progressive disclosure', category: 'observation', createdAt: new Date('2026-03-19'), tags: ['UX', 'forms'] },
  { id: 'm3', content: 'Neural networks could predict user intent from scroll patterns', category: 'insight', createdAt: new Date('2026-03-18'), tags: ['AI', 'UX', 'prediction'] },
  { id: 'm4', content: 'Build a voice-first interface for coding — talk to your IDE', category: 'idea', createdAt: new Date('2026-03-17'), tags: ['voice', 'IDE', 'accessibility'] },
  { id: 'm5', content: 'The onboarding flow feels disconnected from the core experience', category: 'problem', createdAt: new Date('2026-03-16'), tags: ['onboarding', 'UX'] },
  { id: 'm6', content: 'Ambient computing could reduce context-switching by 40%', category: 'insight', createdAt: new Date('2026-03-15'), tags: ['ambient', 'productivity'] },
];

export const mockProjects: Project[] = [
  { id: 'p1', title: 'NeuroFlow', description: 'AI-powered workflow automation that learns from user behavior', status: 'building', linkedIdeas: ['m1', 'm3'], linkedExperiments: ['e1'], createdAt: new Date('2026-03-10'), updatedAt: new Date('2026-03-20') },
  { id: 'p2', title: 'VoxCode', description: 'Voice-first coding interface with natural language processing', status: 'idea', linkedIdeas: ['m4'], linkedExperiments: [], createdAt: new Date('2026-03-15'), updatedAt: new Date('2026-03-15') },
  { id: 'p3', title: 'FormFlow', description: 'Progressive form builder with smart field prediction', status: 'testing', linkedIdeas: ['m2'], linkedExperiments: ['e2'], createdAt: new Date('2026-03-05'), updatedAt: new Date('2026-03-19') },
  { id: 'p4', title: 'AmbientOS', description: 'Context-aware desktop environment that reduces cognitive load', status: 'live', linkedIdeas: ['m6'], linkedExperiments: ['e3'], createdAt: new Date('2026-02-20'), updatedAt: new Date('2026-03-18') },
];

export const mockExperiments: Experiment[] = [
  { id: 'e1', title: 'GPT-4 for workflow prediction', hypothesis: 'LLMs can predict next user action with 80% accuracy', buildSummary: 'Trained on 10k user sessions', result: '73% accuracy achieved', decision: 'Continue with more data', status: 'active', projectId: 'p1', createdAt: new Date('2026-03-12') },
  { id: 'e2', title: 'Progressive disclosure A/B test', hypothesis: 'Showing 3 fields at a time will increase completion by 25%', buildSummary: 'Split test on 5k users', result: '31% increase in completion', decision: 'Ship it', status: 'success', projectId: 'p3', createdAt: new Date('2026-03-08') },
  { id: 'e3', title: 'Context detection via sensors', hypothesis: 'Combining location + time + app usage predicts context', buildSummary: 'Built sensor fusion pipeline', result: '89% context accuracy', decision: 'Integrate into v2', status: 'success', projectId: 'p4', createdAt: new Date('2026-03-01') },
  { id: 'e4', title: 'Voice command latency test', hypothesis: 'Sub-200ms response makes voice coding viable', buildSummary: 'Benchmarked 3 STT engines', result: '350ms average — too slow', decision: 'Try edge processing', status: 'failed', projectId: 'p2', createdAt: new Date('2026-03-14') },
];

export const mockCanvasNodes: CanvasNode[] = [
  { id: 'n1', x: 200, y: 150, content: 'AR Code Visualization', type: 'idea', connections: ['n3'] },
  { id: 'n2', x: 500, y: 100, content: 'Form Abandonment Problem', type: 'problem', connections: ['n4'] },
  { id: 'n3', x: 350, y: 300, content: 'Neural Intent Prediction', type: 'insight', connections: ['n1', 'n5'] },
  { id: 'n4', x: 650, y: 280, content: 'Progressive Disclosure', type: 'idea', connections: ['n2'] },
  { id: 'n5', x: 150, y: 400, content: 'Voice-First Coding', type: 'idea', connections: ['n3'] },
  { id: 'n6', x: 480, y: 420, content: 'Ambient Computing', type: 'insight', connections: [] },
];

export function categorizeThought(text: string): MindEntry['category'] {
  const lower = text.toLowerCase();
  if (lower.includes('what if') || lower.includes('could we') || lower.includes('idea')) return 'idea';
  if (lower.includes('problem') || lower.includes('issue') || lower.includes('broken')) return 'problem';
  if (lower.includes('noticed') || lower.includes('observed') || lower.includes('users')) return 'observation';
  if (lower.includes('realized') || lower.includes('pattern') || lower.includes('means')) return 'insight';
  return 'thought';
}
