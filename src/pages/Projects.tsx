import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextReveal } from '@/components/TextReveal';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderKanban, GripVertical, Plus, FlaskConical, Lightbulb, Edit3, Trash2, Loader2, Link2, X, ArrowRight, Search, Target, Check, PlusCircle, LayoutDashboard, ExternalLink, ChevronDown, Rocket } from 'lucide-react';
import { type Project, type MindEntry, type Experiment, type ProjectGoal } from '@/lib/mockData';
import { db, type ProjectDB, type CanvasBoardDB } from '@/lib/db';
import { useAppMode } from '@/hooks/useAppMode';
import ConfirmDialog from '@/components/ConfirmDialog';
import EditDialog from '@/components/EditDialog';
import { PageWrapper, PageItem } from '@/components/PageWrapper';

// Map between UI status and DB status
const uiToDbStatus: Record<string, ProjectDB['status']> = {
  idea: 'active',
  building: 'active',
  testing: 'active',
  blocked: 'active',
  live: 'completed',
};

const uiToDbPhase: Record<string, ProjectDB['phase']> = {
  idea: 'idea',
  building: 'building',
  testing: 'testing',
  blocked: 'blocked',
  live: 'testing', // Live projects are done with testing
};

const dbToUiStatus: Record<string, string> = {
  active_idea: 'idea',
  active_building: 'building',
  active_testing: 'testing',
  active_blocked: 'blocked',
  completed: 'live',
  archived: 'idea',
};

const statusColumns = [
  { key: 'idea', label: 'Idea', color: 'neon-cyan' },
  { key: 'building', label: 'Building', color: 'neon-amber' },
  { key: 'testing', label: 'Testing', color: 'neon-purple' },
  { key: 'blocked', label: 'Blocked', color: 'neon-red' },
  { key: 'live', label: 'Live', color: 'neon-green' },
] as const;

interface ProjectWithLinks extends Project {
  ideaDetails?: MindEntry[];
  experimentDetails?: Experiment[];
}

const ProjectCard = ({ project, onClick, onEdit, onDelete, isFocused, isBlurred, setDraggingId, onDragEnd, onHover, onUnhover, onToggleGoal, boardName, onNavigateBoard }: {
  project: Project; onClick: () => void; onEdit: () => void; onDelete: () => void; isFocused: boolean; isBlurred: boolean; setDraggingId: (id: string | null) => void; onDragEnd: (projectId: string, status: string) => void; onHover?: (project: Project, e: React.MouseEvent) => void; onUnhover?: () => void; onToggleGoal?: (projectId: string, goalId: string) => void; boardName?: string; onNavigateBoard?: () => void;
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleClick = () => {
    if (!isDragging) {
      onClick();
    }
  };

  return (
  <motion.div
    ref={cardRef}
    layout
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1, filter: isBlurred ? 'blur(4px)' : 'blur(0px)' }}
    exit={{ opacity: 0, scale: 0.9 }}
    whileHover={{ y: -4, boxShadow: '0 8px 30px hsla(185, 80%, 55%, 0.1)' }}
    whileDrag={{ scale: 1.08, boxShadow: '0 20px 50px hsla(185, 80%, 55%, 0.3)', zIndex: 1000 }}
    drag
    dragMomentum={false}
    dragElastic={0.2}
    dragSnapToOrigin
    onDragStart={() => { setIsDragging(true); setDraggingId(project.id); }}
    onDragEnd={(_e, info) => {
      setIsDragging(false);
      setDraggingId(null);
      if (cardRef.current) {
        const rect = cardRef.current.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        // Find which column the card was dropped on
        const columns = document.querySelectorAll('[data-status-column]');
        let foundStatus: string | null = null;
        columns.forEach((col) => {
          const colRect = col.getBoundingClientRect();
          if (centerX >= colRect.left && centerX <= colRect.right) {
            foundStatus = col.getAttribute('data-status-column');
          }
        });
        if (foundStatus && foundStatus !== project.status) {
          onDragEnd(project.id, foundStatus);
        }
      }
    }}
    className={`glass-panel p-4 cursor-pointer group relative touch-none ${isFocused ? 'neon-glow ring-1 ring-primary/40' : ''}`}
    onClick={handleClick}
    onMouseEnter={(e) => onHover?.(project, e)}
    onMouseLeave={onUnhover}
  >
    <div className="flex items-start justify-between mb-2">
      <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{project.title}</h4>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
          <Edit3 className="w-3 h-3" />
        </button>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
          <Trash2 className="w-3 h-3" />
        </button>
        <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab" />
      </div>
    </div>
    <p className="text-xs text-muted-foreground line-clamp-2">{project.description}</p>
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span className="flex items-center gap-1"><Lightbulb className="w-3 h-3" /> {project.linkedIdeas.length}</span>
      <span className="flex items-center gap-1"><FlaskConical className="w-3 h-3" /> {project.linkedExperiments.length}</span>
    </div>
    {/* Linked Board indicator */}
    {boardName && onNavigateBoard && (
      <div className="mt-2 pt-2 border-t border-glass-border">
        <button
          onClick={(e) => { e.stopPropagation(); onNavigateBoard(); }}
          className="flex items-center gap-1.5 text-[10px] text-neon-purple font-medium hover:text-neon-cyan transition-colors group/board w-full"
        >
          <LayoutDashboard className="w-3 h-3" />
          <span className="truncate flex-1 text-left">{boardName}</span>
          <ExternalLink className="w-2.5 h-2.5 opacity-0 group-hover/board:opacity-100 transition-opacity" />
        </button>
      </div>
    )}
    {/* Goals preview - show first incomplete goal */}
    {project.goals && project.goals.filter(g => !g.completed).length > 0 && (
      <div className="mt-2 pt-2 border-t border-glass-border">
        <p className="text-[10px] text-neon-cyan font-medium">Next: {project.goals.filter(g => !g.completed)[0]?.content.slice(0, 40)}...</p>
        <p className="text-[9px] text-muted-foreground mt-0.5">{project.goals.filter(g => !g.completed).length} goal{project.goals.filter(g => !g.completed).length !== 1 ? 's' : ''} remaining</p>
      </div>
    )}
    {project.goals && project.goals.length > 0 && project.goals.filter(g => !g.completed).length === 0 && (
      <div className="mt-2 pt-2 border-t border-glass-border">
        <p className="text-[10px] text-neon-green font-medium">✓ All goals completed!</p>
      </div>
    )}

  </motion.div>
);
};

const Projects = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectWithLinks[]>([]);
  const [captures, setCaptures] = useState<MindEntry[]>([]);
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [boards, setBoards] = useState<CanvasBoardDB[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<ProjectWithLinks | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<ProjectWithLinks | null>(null);
  const [linkTarget, setLinkTarget] = useState<ProjectWithLinks | null>(null);
  const [ideaSearch, setIdeaSearch] = useState('');
  const [experimentSearch, setExperimentSearch] = useState('');
  const [boardSearch, setBoardSearch] = useState('');
  const [showBoardDropdown, setShowBoardDropdown] = useState(false);
  const [draggingProjectId, setDraggingProjectId] = useState<string | null>(null);
  const [hoveredProject, setHoveredProject] = useState<{ project: Project; x: number; y: number } | null>(null);
  const [newGoalText, setNewGoalText] = useState<Record<string, string>>({});
  const { mode, focusProjectId, setFocusProjectId } = useAppMode();
  const boardDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (boardDropdownRef.current && !boardDropdownRef.current.contains(event.target as Node)) {
        setShowBoardDropdown(false);
        setBoardSearch('');
      }
    };

    if (showBoardDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showBoardDropdown]);

  // Get the current project from projects state (not the stale linkTarget)
  const currentProject = linkTarget ? projects.find(p => p.id === linkTarget.id) : null;
  const currentLinkedIdeas = currentProject?.linkedIdeas || linkTarget?.linkedIdeas || [];
  const currentLinkedExperiments = currentProject?.linkedExperiments || linkTarget?.linkedExperiments || [];

  // Get the latest selected project from projects state for the main popup
  const currentSelectedProject = selectedProject ? projects.find(p => p.id === selectedProject.id) : null;

  // Filter captures and experiments based on search
  const filteredCaptures = captures.filter(c => 
    (c.content?.toLowerCase() || '').includes(ideaSearch.toLowerCase()) ||
    (c.category?.toLowerCase() || '').includes(ideaSearch.toLowerCase())
  );
  const filteredExperiments = experiments.filter(e => 
    (e.title?.toLowerCase() || '').includes(experimentSearch.toLowerCase()) ||
    (e.hypothesis?.toLowerCase() || '').includes(experimentSearch.toLowerCase())
  );
  
  const filteredBoards = boards.filter(b => 
    (b.title?.toLowerCase() || '').includes(boardSearch.toLowerCase())
  );

  // Load projects, captures (ideas), experiments, and boards from IndexedDB on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [storedProjects, storedCaptures, storedExperiments, storedBoards] = await Promise.all([
          db.getAll('projects'),
          db.getAll('captures'),
          db.getAll('experiments'),
          db.getAll('boards'),
        ]);

        setBoards(storedBoards);

        // Convert captures to MindEntry format
        const mappedCaptures: MindEntry[] = storedCaptures.map(c => ({
          id: c.id,
          content: c.content,
          category: c.type as MindEntry['category'],
          createdAt: new Date(c.createdAt),
          tags: c.tags,
        }));
        setCaptures(mappedCaptures);

        // Convert experiments to Experiment format
        const mappedExperiments: Experiment[] = storedExperiments.map(e => ({
          ...e,
          createdAt: new Date(e.createdAt),
        }));
        setExperiments(mappedExperiments);

        // Map DB status and phase to UI status for projects
        const mappedProjects = storedProjects.map(p => {
          let uiStatus: string;
          
          // Handle completed status - it means the project is 'live' regardless of phase
          if (p.status === 'completed') {
            uiStatus = 'live';
          } else {
            const key = `${p.status}_${p.phase || 'idea'}`;
            uiStatus = dbToUiStatus[key] || 'idea';
          }
          
          // Get idea and experiment details from loaded data
          const ideaDetails = mappedCaptures.filter(idea => p.linkedIdeas?.includes(idea.id));
          const experimentDetails = mappedExperiments.filter(exp => p.linkedExperiments?.includes(exp.id));
          
          return {
            id: p.id,
            title: p.title,
            description: p.description,
            status: uiStatus as Project['status'],
            linkedIdeas: p.linkedIdeas || [],
            linkedExperiments: p.linkedExperiments || [],
            goals: p.goals || [],
            linkedBoardId: p.linkedBoardId,
            ideaDetails,
            experimentDetails,
            createdAt: new Date(p.createdAt),
            updatedAt: new Date(p.updatedAt),
          };
        });
        setProjects(mappedProjects);
      } catch (err) {
        console.error('Failed to load data:', err);
        setProjects([]);
        setCaptures([]);
        setExperiments([]);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await db.delete('projects', id);
      setProjects(projects.filter((p) => p.id !== id));
    } catch (err) {
      console.error('Failed to delete project:', err);
    }
    setDeleteTarget(null);
  };

  const handleEdit = async (values: Record<string, string>) => {
    if (!editTarget) return;
    const now = Date.now();
    const dbStatus = uiToDbStatus[values.status] || 'active';
    const dbPhase = uiToDbPhase[values.status] || 'idea';
    const updatedProject: ProjectWithLinks = {
      ...editTarget,
      title: values.title,
      description: values.description,
      status: values.status as Project['status'],
      updatedAt: new Date(),
    };
    try {
      // Save to IndexedDB when user clicks Save
      await db.put('projects', {
        id: updatedProject.id,
        title: updatedProject.title,
        description: updatedProject.description,
        status: dbStatus,
        phase: dbPhase,
        linkedIdeas: editTarget.linkedIdeas || [],
        linkedExperiments: editTarget.linkedExperiments || [],
        goals: editTarget.goals || [],
        linkedBoardId: editTarget.linkedBoardId,
        createdAt: editTarget.createdAt.getTime(),
        updatedAt: now,
      });
      setProjects(projects.map((p) => p.id === editTarget.id ? updatedProject : p));
    } catch (err) {
      console.error('Failed to update project:', err);
    }
    setEditTarget(null);
  };

  const handleAdd = () => {
    const now = Date.now();
    const newProject: ProjectWithLinks = {
      id: `p${now}`,
      title: 'New Project',
      description: 'Describe your project...',
      status: 'idea',
      linkedIdeas: [],
      linkedExperiments: [],
      goals: [],
      createdAt: new Date(now),
      updatedAt: new Date(now),
    };
    // Only add to state and open edit dialog - don't save to DB yet
    setProjects([...projects, newProject]);
    setEditTarget(newProject);
  };

  const handleMoveProject = useCallback(async (projectId: string, newStatus: Project['status']) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    const now = Date.now();
    const dbStatus = uiToDbStatus[newStatus] || 'active';
    const dbPhase = uiToDbPhase[newStatus] || 'idea';
    
    const updatedProject: ProjectWithLinks = {
      ...project,
      status: newStatus,
      updatedAt: new Date(),
    };
    
    try {
      await db.put('projects', {
        id: project.id,
        title: project.title,
        description: project.description,
        status: dbStatus,
        phase: dbPhase,
        linkedIdeas: project.linkedIdeas || [],
        linkedExperiments: project.linkedExperiments || [],
        goals: project.goals || [],
        linkedBoardId: project.linkedBoardId,
        createdAt: project.createdAt.getTime(),
        updatedAt: now,
      });
      setProjects(projects.map((p) => p.id === projectId ? updatedProject : p));
    } catch (err) {
      console.error('Failed to move project:', err);
    }
  }, [projects]);

  const handleLinkIdea = async (projectId: string, ideaId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    const newLinkedIdeas = project.linkedIdeas.includes(ideaId)
      ? project.linkedIdeas.filter(id => id !== ideaId)
      : [...project.linkedIdeas, ideaId];
    
    const updatedProject: ProjectWithLinks = {
      ...project,
      linkedIdeas: newLinkedIdeas,
      ideaDetails: captures.filter(idea => newLinkedIdeas.includes(idea.id)),
    };
    
    try {
      const now = Date.now();
      await db.put('projects', {
        id: project.id,
        title: project.title,
        description: project.description,
        status: uiToDbStatus[project.status] || 'active',
        phase: uiToDbPhase[project.status] || 'idea',
        linkedIdeas: newLinkedIdeas,
        linkedExperiments: project.linkedExperiments || [],
        goals: project.goals || [],
        linkedBoardId: project.linkedBoardId,
        createdAt: project.createdAt.getTime(),
        updatedAt: now,
      });
      setProjects(projects.map((p) => p.id === projectId ? updatedProject : p));
      setLinkTarget(updatedProject);
    } catch (err) {
      console.error('Failed to link idea:', err);
    }
  };

  const handleLinkExperiment = async (projectId: string, experimentId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    const newLinkedExperiments = project.linkedExperiments.includes(experimentId)
      ? project.linkedExperiments.filter(id => id !== experimentId)
      : [...project.linkedExperiments, experimentId];
    
    const updatedProject: ProjectWithLinks = {
      ...project,
      linkedExperiments: newLinkedExperiments,
      experimentDetails: experiments.filter(exp => newLinkedExperiments.includes(exp.id)),
    };
    
    try {
      const now = Date.now();
      await db.put('projects', {
        id: project.id,
        title: project.title,
        description: project.description,
        status: uiToDbStatus[project.status] || 'active',
        phase: uiToDbPhase[project.status] || 'idea',
        linkedIdeas: project.linkedIdeas || [],
        linkedExperiments: newLinkedExperiments,
        goals: project.goals || [],
        linkedBoardId: project.linkedBoardId,
        createdAt: project.createdAt.getTime(),
        updatedAt: now,
      });
      setProjects(projects.map((p) => p.id === projectId ? updatedProject : p));
      setLinkTarget(updatedProject);
    } catch (err) {
      console.error('Failed to link experiment:', err);
    }
  };

  // Handle adding a new goal to a project
  const handleAddGoal = async (projectId: string) => {
    const goalText = newGoalText[projectId]?.trim();
    if (!goalText) return;
    
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    const newGoal: ProjectGoal = {
      id: `g${Date.now()}`,
      content: goalText,
      completed: false,
      createdAt: Date.now(),
    };
    
    const updatedProject: ProjectWithLinks = {
      ...project,
      goals: [...(project.goals || []), newGoal],
    };
    
    try {
      const now = Date.now();
      await db.put('projects', {
        id: project.id,
        title: project.title,
        description: project.description,
        status: uiToDbStatus[project.status] || 'active',
        phase: uiToDbPhase[project.status] || 'idea',
        linkedIdeas: project.linkedIdeas || [],
        linkedExperiments: project.linkedExperiments || [],
        goals: updatedProject.goals,
        linkedBoardId: project.linkedBoardId,
        createdAt: project.createdAt.getTime(),
        updatedAt: now,
      });
      setProjects(projects.map((p) => p.id === projectId ? updatedProject : p));
      if (selectedProject?.id === projectId) setSelectedProject(updatedProject);
      if (linkTarget?.id === projectId) setLinkTarget(updatedProject);
      setNewGoalText(prev => ({ ...prev, [projectId]: '' }));
    } catch (err) {
      console.error('Failed to add goal:', err);
    }
  };

  // Handle toggling a goal's completion
  const handleToggleGoal = async (projectId: string, goalId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    const updatedGoals = (project.goals || []).map(g => 
      g.id === goalId ? { ...g, completed: !g.completed } : g
    );
    
    const updatedProject: ProjectWithLinks = {
      ...project,
      goals: updatedGoals,
    };
    
    try {
      const now = Date.now();
      await db.put('projects', {
        id: project.id,
        title: project.title,
        description: project.description,
        status: uiToDbStatus[project.status] || 'active',
        phase: uiToDbPhase[project.status] || 'idea',
        linkedIdeas: project.linkedIdeas || [],
        linkedExperiments: project.linkedExperiments || [],
        goals: updatedGoals,
        linkedBoardId: project.linkedBoardId,
        createdAt: project.createdAt.getTime(),
        updatedAt: now,
      });
      setProjects(projects.map((p) => p.id === projectId ? updatedProject : p));
      if (selectedProject?.id === projectId) setSelectedProject(updatedProject);
      if (linkTarget?.id === projectId) setLinkTarget(updatedProject);
    } catch (err) {
      console.error('Failed to toggle goal:', err);
    }
  };

  // Handle deleting a goal
  const handleDeleteGoal = async (projectId: string, goalId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    const updatedGoals = (project.goals || []).filter(g => g.id !== goalId);
    
    const updatedProject: ProjectWithLinks = {
      ...project,
      goals: updatedGoals,
    };
    
    try {
      const now = Date.now();
      await db.put('projects', {
        id: project.id,
        title: project.title,
        description: project.description,
        status: uiToDbStatus[project.status] || 'active',
        phase: uiToDbPhase[project.status] || 'idea',
        linkedIdeas: project.linkedIdeas || [],
        linkedExperiments: project.linkedExperiments || [],
        goals: updatedGoals,
        linkedBoardId: project.linkedBoardId,
        createdAt: project.createdAt.getTime(),
        updatedAt: now,
      });
      setProjects(projects.map((p) => p.id === projectId ? updatedProject : p));
      if (selectedProject?.id === projectId) setSelectedProject(updatedProject);
      if (linkTarget?.id === projectId) setLinkTarget(updatedProject);
    } catch (err) {
      console.error('Failed to delete goal:', err);
    }
  };

  // Handle linking/unlinking a board to a project
  const handleLinkBoard = async (projectId: string, boardId: string | undefined) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    const updatedProject: ProjectWithLinks = {
      ...project,
      linkedBoardId: boardId,
    };
    
    try {
      const now = Date.now();
      await db.put('projects', {
        id: project.id,
        title: project.title,
        description: project.description,
        status: uiToDbStatus[project.status] || 'active',
        phase: uiToDbPhase[project.status] || 'idea',
        linkedIdeas: project.linkedIdeas || [],
        linkedExperiments: project.linkedExperiments || [],
        goals: project.goals || [],
        linkedBoardId: boardId,
        createdAt: project.createdAt.getTime(),
        updatedAt: now,
      });
      setProjects(projects.map((p) => p.id === projectId ? updatedProject : p));
      if (selectedProject?.id === projectId) setSelectedProject(updatedProject);
      if (linkTarget?.id === projectId) setLinkTarget(updatedProject);
    } catch (err) {
      console.error('Failed to link board:', err);
    }
  };

  // Get board name by ID
  const getBoardName = (boardId?: string) => {
    if (!boardId) return undefined;
    return boards.find(b => b.id === boardId)?.title;
  };

  // Navigate to a linked board
  const handleNavigateToBoard = (boardId: string) => {
    navigate(`/canvas?board=${boardId}`);
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading projects...</span>
        </div>
      </div>
    );
  }

  return (
    <PageWrapper className="max-w-7xl mx-auto">
      <PageItem className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground"><span className="neon-text">Projects</span></h1>
          <p className="text-muted-foreground mt-1">Execution engine - from idea to live</p>
        </div>
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleAdd}
          className="flex items-center gap-2 px-4 py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 transition-colors">
          <Rocket className="w-4 h-4" /> New Project
        </motion.button>
      </PageItem>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {statusColumns.map((col, ci) => (
          <PageItem 
            key={col.key} 
            className="flex flex-col rounded-lg transition-colors"
            data-status-column={col.key}
          >
            <div className="flex items-center gap-2 mb-4">
              <div className={`w-2 h-2 rounded-full bg-${col.color}`} />
              <h3 className="text-sm font-semibold text-foreground">{col.label}</h3>
              <span className="text-xs text-muted-foreground ml-auto">{projects.filter((p) => p.status === col.key).length}</span>
            </div>
            <div className="space-y-3 min-h-[200px] flex-1">
              <AnimatePresence>
                {projects.filter((p) => p.status === col.key).map((project) => (
                  <ProjectCard 
                    key={project.id}
                    project={project} 
                    onClick={() => { 
                      if (mode === 'focus') {
                        if (focusProjectId === project.id) setSelectedProject(project);
                        else setFocusProjectId(project.id);
                      } else {
                        setSelectedProject(project);
                      }
                    }}
                    onEdit={() => setEditTarget(project)}
                    onDelete={() => setDeleteTarget(project.id)}
                    isFocused={mode === 'focus' && focusProjectId === project.id}
                    isBlurred={mode === 'focus' && focusProjectId !== null && focusProjectId !== project.id}
                    setDraggingId={setDraggingProjectId}
                    onDragEnd={(projectId, newStatus) => {
                      handleMoveProject(projectId, newStatus as Project['status']);
                      setDraggingProjectId(null);
                    }}
                    onHover={(proj, e) => setHoveredProject({ project: proj, x: e.clientX, y: e.clientY })}
                    onUnhover={() => setHoveredProject(null)}
                    boardName={getBoardName(project.linkedBoardId)}
                    onNavigateBoard={project.linkedBoardId ? () => handleNavigateToBoard(project.linkedBoardId!) : undefined}
                  />
                ))}
              </AnimatePresence>
            </div>
          </PageItem>
        ))}
      </div>

      {/* Jarvis-style hover tooltip - dark background, sci-fi animation, description only */}
      {hoveredProject && (
        <div 
          className="fixed z-[9999] pointer-events-none"
          style={{ 
            left: Math.min(hoveredProject.x + 16, typeof window !== 'undefined' ? window.innerWidth - 340 : hoveredProject.x + 16),
            top: Math.min(hoveredProject.y + 16, typeof window !== 'undefined' ? window.innerHeight - 300 : hoveredProject.y + 16)
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 5 }}
            animate={{ 
              opacity: 1, 
              scale: 1, 
              y: 0
            }}
            transition={{ duration: 0.25 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-[#0a0a0a] border border-neon-cyan/50 px-4 py-3 w-[280px] rounded-lg"
          >
            {/* Animated corner borders - sci-fi effect */}
            <div className="absolute top-0 left-0 w-3 h-3 border-l-2 border-t-2 border-neon-cyan" />
            <div className="absolute top-0 right-0 w-3 h-3 border-r-2 border-t-2 border-neon-cyan" />
            <div className="absolute bottom-0 left-0 w-3 h-3 border-l-2 border-b-2 border-neon-cyan" />
            <div className="absolute bottom-0 right-0 w-3 h-3 border-r-2 border-b-2 border-neon-cyan" />
            
            {/* Top scan line */}
            <motion.div 
              initial={{ left: '-100%' }}
              animate={{ left: '100%' }}
              transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 2 }}
              className="absolute top-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-neon-cyan to-transparent" 
            />
            
            {/* Description with sci-fi text animation */}
            <div className="text-sm text-foreground whitespace-pre-wrap font-light leading-relaxed overflow-hidden">
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="block"
              >
                <TextReveal 
                  key={hoveredProject.project.id} 
                  text={hoveredProject.project.description} 
                  maxLines={20} 
                />
              </motion.span>
            </div>
          </motion.div>
        </div>
      )}

      <AnimatePresence>
        {(currentSelectedProject || selectedProject) && (
          <motion.div 
            key="project-modal-overlay"
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
            onClick={() => setSelectedProject(null)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="glass-panel-strong w-[550px] max-h-[85vh] neon-glow flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-neon-cyan/30 scrollbar-track-transparent p-6 flex flex-col gap-5">
              
              {/* Header */}
              <div className="flex-shrink-0">
                <div className="flex items-center gap-2 mb-2 text-xs text-primary">
                  <FolderKanban className="w-3 h-3" />{(currentSelectedProject || selectedProject)!.status.toUpperCase()}
                </div>
                <h2 className="text-2xl font-bold text-foreground">{(currentSelectedProject || selectedProject)!.title}</h2>
              </div>
              
              {/* Description */}
              <div className="flex-shrink-0">
                <p className="text-muted-foreground text-sm whitespace-pre-wrap leading-relaxed">{(currentSelectedProject || selectedProject)!.description}</p>
              </div>
              
              {/* Move to other stages */}
              <div className="flex-shrink-0">
                <p className="text-xs text-muted-foreground mb-2">Move to Stage</p>
                <div className="flex flex-wrap gap-2">
                  {statusColumns.filter(c => c.key !== (currentSelectedProject || selectedProject)!.status).map(c => (
                    <button
                      key={c.key}
                      onClick={() => { handleMoveProject((currentSelectedProject || selectedProject)!.id, c.key as Project['status']); setSelectedProject(null); }}
                      className={`text-xs px-3 py-1.5 rounded-lg border border-${c.color}/30 bg-${c.color}/10 text-foreground hover:bg-${c.color}/20 transition-colors flex items-center gap-1`}
                    >
                      <ArrowRight className="w-3 h-3" /> {c.label}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Linked Ideas */}
              <div className="flex-shrink-0">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                    <Lightbulb className="w-3 h-3" /> Linked Ideas
                  </p>
                  <button 
                    onClick={() => setLinkTarget(currentSelectedProject || selectedProject)}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Link2 className="w-3 h-3" /> Link Ideas
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(currentSelectedProject || selectedProject)!.ideaDetails?.length ? (
                    (currentSelectedProject || selectedProject)!.ideaDetails!.map(idea => (
                      <span key={idea.id} className="text-xs px-2 py-1 bg-neon-cyan/10 border border-neon-cyan/20 rounded text-foreground">
                        {idea.content.slice(0, 30)}...
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground italic">No linked ideas</span>
                  )}
                </div>
              </div>
              
              {/* Linked Experiments */}
              <div className="flex-shrink-0">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                    <FlaskConical className="w-3 h-3" /> Linked Experiments
                  </p>
                  <button 
                    onClick={() => setLinkTarget(currentSelectedProject || selectedProject)}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Link2 className="w-3 h-3" /> Link Experiments
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(currentSelectedProject || selectedProject)!.experimentDetails?.length ? (
                    (currentSelectedProject || selectedProject)!.experimentDetails!.map(exp => (
                      <span key={exp.id} className="text-xs px-2 py-1 bg-neon-purple/10 border border-neon-purple/20 rounded text-foreground">
                        {exp.title}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground italic">No linked experiments</span>
                  )}
                </div>
              </div>
              
              {/* Linked Board */}
              <div className="flex-shrink-0">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                    <LayoutDashboard className="w-3 h-3" /> Linked Board
                  </p>
                </div>
                {(() => {
                  const proj = (currentSelectedProject || selectedProject)!;
                  const linkedBoard = boards.find(b => b.id === proj.linkedBoardId);
                  return (
                    <div className="space-y-2">
                      {linkedBoard ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => { handleNavigateToBoard(linkedBoard.id); setSelectedProject(null); }}
                            className="flex-1 flex items-center gap-2 px-3 py-2 bg-neon-purple/10 border border-neon-purple/30 rounded-lg text-foreground hover:bg-neon-purple/20 transition-colors group/board"
                          >
                            <LayoutDashboard className="w-4 h-4 text-neon-purple" />
                            <span className="text-sm font-medium truncate flex-1 text-left">{linkedBoard.title}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-neon-purple opacity-50 group-hover/board:opacity-100 transition-opacity" />
                          </button>
                          <button
                            onClick={() => handleLinkBoard(proj.id, undefined)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            title="Unlink board"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="relative" ref={boardDropdownRef}>
                          {boards.length > 0 ? (
                            <>
                              <button
                                onClick={() => setShowBoardDropdown(!showBoardDropdown)}
                                className="w-full flex items-center justify-between bg-muted/20 border border-glass-border rounded-lg p-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                              >
                                <span className="text-muted-foreground">Select a board to link...</span>
                                <ChevronDown className="w-4 h-4 text-muted-foreground" />
                              </button>
                              
                              <AnimatePresence>
                                {showBoardDropdown && (
                                  <motion.div 
                                    key="board-dropdown"
                                    initial={{ opacity: 0, y: -5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -5 }}
                                    className="absolute z-50 top-full left-0 right-0 mt-1 bg-background/95 backdrop-blur-xl border border-glass-border rounded-lg shadow-xl overflow-hidden"
                                  >
                                    <div className="p-2 border-b border-glass-border sticky top-0 bg-background/95 z-10">
                                      <div className="relative">
                                        <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                                        <input
                                          type="text"
                                          placeholder="Search boards..."
                                          value={boardSearch}
                                          onChange={(e) => setBoardSearch(e.target.value)}
                                          className="w-full pl-8 pr-2 py-1.5 bg-muted/30 border border-glass-border rounded text-xs text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                                          autoFocus
                                        />
                                      </div>
                                    </div>
                                    <div className="max-h-[160px] overflow-y-auto p-1 scrollbar-thin scrollbar-thumb-neon-cyan/30 scrollbar-track-transparent">
                                      {filteredBoards.length > 0 ? (
                                        filteredBoards.map(board => (
                                          <button
                                            key={board.id}
                                            onClick={() => {
                                              handleLinkBoard(proj.id, board.id);
                                              setShowBoardDropdown(false);
                                              setBoardSearch('');
                                            }}
                                            className="w-full text-left px-2 py-1.5 text-sm rounded hover:bg-primary/20 text-foreground transition-colors truncate"
                                          >
                                            {board.title}
                                          </button>
                                        ))
                                      ) : (
                                        <div className="px-2 py-3 text-xs text-muted-foreground text-center italic">
                                          No boards found
                                        </div>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">No boards yet. Create one in Mind Canvas.</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
              
              {/* Goals section */}
              <div className="flex-shrink-0">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                    <Target className="w-3 h-3" /> Goals 
                    <span className="text-[10px]">({((currentSelectedProject || selectedProject)!.goals || []).filter(g => !g.completed).length} pending)</span>
                  </p>
                </div>
                <div className="space-y-2">
                  {((currentSelectedProject || selectedProject)!.goals || []).map(goal => (
                    <div key={goal.id} className="flex items-start gap-2 group">
                      <button
                        onClick={() => handleToggleGoal((currentSelectedProject || selectedProject)!.id, goal.id)}
                        className={`mt-0.5 w-4 h-4 shrink-0 rounded border flex items-center justify-center transition-colors ${goal.completed ? 'bg-neon-green/30 border-neon-green' : 'border-muted-foreground/50 hover:border-neon-cyan'}`}
                      >
                        {goal.completed && <Check className="w-2.5 h-2.5 text-neon-green" />}
                      </button>
                      <span className={`text-sm flex-1 break-words leading-relaxed ${goal.completed ? 'line-through text-muted-foreground/60' : 'text-foreground'}`}>
                        {goal.content}
                      </span>
                      <button
                        onClick={() => handleDeleteGoal((currentSelectedProject || selectedProject)!.id, goal.id)}
                        className="opacity-0 group-hover:opacity-100 w-5 h-5 shrink-0 flex items-center justify-center text-muted-foreground hover:text-destructive transition-all"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {/* Add new goal input */}
                  <div className="flex items-start gap-2 mt-2">
                    <textarea
                      placeholder="Add a new goal..."
                      value={newGoalText[(currentSelectedProject || selectedProject)!.id] || ''}
                      onChange={(e) => {
                        e.target.style.height = 'auto';
                        e.target.style.height = e.target.scrollHeight + 'px';
                        setNewGoalText(prev => ({ ...prev, [(currentSelectedProject || selectedProject)!.id]: e.target.value }));
                      }}
                      onKeyDown={(e) => { 
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleAddGoal((currentSelectedProject || selectedProject)!.id);
                          e.currentTarget.style.height = 'auto';
                        }
                      }}
                      className="flex-1 min-h-[30px] text-sm bg-transparent border-b border-glass-border focus:border-neon-cyan outline-none px-1 py-1 text-foreground placeholder:text-muted-foreground/50 resize-none overflow-hidden"
                      rows={1}
                    />
                    <button
                      onClick={() => handleAddGoal((currentSelectedProject || selectedProject)!.id)}
                      disabled={!newGoalText[(currentSelectedProject || selectedProject)!.id]?.trim()}
                      className="mt-1 text-neon-cyan hover:text-neon-cyan/80 disabled:opacity-30"
                    >
                      <PlusCircle className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
              
              {/* Footer */}
              <div className="flex-shrink-0 flex items-center justify-between mt-auto pt-4 border-t border-glass-border">
                <p className="text-xs text-muted-foreground">Created {(currentSelectedProject || selectedProject)!.createdAt.toLocaleDateString()}</p>
                <div className="flex gap-2">
                  <motion.button whileTap={{ scale: 0.95 }} onClick={() => { setEditTarget(currentSelectedProject || selectedProject); setSelectedProject(null); }}
                    className="px-4 py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-xs font-medium hover:bg-primary/25 transition-colors flex items-center gap-1">
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </motion.button>
                  <motion.button whileTap={{ scale: 0.95 }} onClick={() => { setDeleteTarget((currentSelectedProject || selectedProject)!.id); setSelectedProject(null); }}
                    className="px-4 py-2 bg-destructive/15 border border-destructive/30 rounded-lg text-destructive text-xs font-medium hover:bg-destructive/25 transition-colors flex items-center gap-1">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </motion.button>
                </div>
              </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Link Ideas/Experiments Dialog */}
      {linkTarget && (
        <>
          {/* Overlay */}
          <div 
            className="fixed inset-0 z-[9998] bg-black/50" 
            onClick={() => { setLinkTarget(null); setIdeaSearch(''); setExperimentSearch(''); }}
          />
          {/* Dialog */}
          <div className="fixed z-[9999] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="glass-panel-strong p-6 max-w-lg w-full mx-4 max-h-[85vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">Link Ideas & Experiments</h3>
                <button 
                  type="button" 
                  onClick={(e) => { e.stopPropagation(); setLinkTarget(null); setIdeaSearch(''); setExperimentSearch(''); }} 
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              {/* Available Ideas (from captures) - with search */}
              <div className="mb-4 flex-1 min-h-0 flex flex-col">
                <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-1 shrink-0">
                  <Lightbulb className="w-4 h-4" /> Ideas 
                  <span className="text-xs text-muted-foreground">({currentLinkedIdeas.length}/{captures.length} linked)</span>
                </p>
                <div className="relative mb-2 shrink-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input 
                    type="text" 
                    placeholder="Search ideas..."
                    value={ideaSearch}
                    onChange={(e) => setIdeaSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-muted/30 border border-glass-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                  />
                </div>
                <div className="space-y-1 overflow-y-auto flex-1 min-h-0 max-h-40">
                  {filteredCaptures.length > 0 ? (
                    filteredCaptures.slice(0, 50).map(idea => (
                      <label key={idea.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                        <input 
                          type="checkbox" 
                          checked={currentLinkedIdeas.includes(idea.id)}
                          onChange={() => handleLinkIdea(linkTarget!.id, idea.id)}
                          className="mt-0 w-4 h-4 rounded border-glass-border accent-primary"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground truncate">{idea.content}</p>
                          <p className="text-xs text-muted-foreground">{idea.category}</p>
                        </div>
                      </label>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground italic p-2">
                      {captures.length === 0 ? 'No ideas yet. Create some in Mind Capture.' : 'No matching ideas found.'}
                    </p>
                  )}
                </div>
              </div>
              
              {/* Available Experiments - with search */}
              <div className="flex-1 min-h-0 flex flex-col">
                <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-1 shrink-0">
                  <FlaskConical className="w-4 h-4" /> Experiments
                  <span className="text-xs text-muted-foreground">({currentLinkedExperiments.length}/{experiments.length} linked)</span>
                </p>
                <div className="relative mb-2 shrink-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input 
                    type="text" 
                    placeholder="Search experiments..."
                    value={experimentSearch}
                    onChange={(e) => setExperimentSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-muted/30 border border-glass-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                  />
                </div>
                <div className="space-y-1 overflow-y-auto flex-1 min-h-0 max-h-40">
                  {filteredExperiments.length > 0 ? (
                    filteredExperiments.slice(0, 50).map(exp => (
                      <label key={exp.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                        <input 
                          type="checkbox" 
                          checked={currentLinkedExperiments.includes(exp.id)}
                          onChange={() => handleLinkExperiment(linkTarget!.id, exp.id)}
                          className="mt-0 w-4 h-4 rounded border-glass-border accent-primary"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground truncate">{exp.title}</p>
                          <p className="text-xs text-muted-foreground">{exp.status}</p>
                        </div>
                      </label>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground italic p-2">
                      {experiments.length === 0 ? 'No experiments yet. Create some in Experiments.' : 'No matching experiments found.'}
                    </p>
                  )}
                </div>
              </div>
              
              <motion.button 
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setLinkTarget(null);
                  setIdeaSearch('');
                  setExperimentSearch('');
                }}
                className="w-full mt-4 px-4 py-2.5 bg-primary/15 border border-primary/30 rounded-lg text-sm text-primary font-medium hover:bg-primary/25 transition-colors flex items-center justify-center"
              >
                Done
              </motion.button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}
        title="Delete Project?" description="This will permanently remove this project and all its linked data. This action cannot be undone."
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)} />

      <EditDialog open={!!editTarget} onOpenChange={(open) => {
          if (!open && editTarget) {
            // If closing and the project was never saved (new project with default title), remove it
            const isNewProject = editTarget.title === 'New Project' && editTarget.description === 'Describe your project...';
            if (isNewProject) {
              setProjects(prevProjects => prevProjects.filter(p => p.id !== editTarget.id));
            }
          }
          setEditTarget(null);
        }}
        title="Edit Project"
        fields={[
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'description', label: 'Description', type: 'textarea' },
          { key: 'status', label: 'Status', type: 'select', options: statusColumns.map((c) => ({ value: c.key, label: c.label })) },
        ]}
        initialValues={editTarget ? { title: editTarget.title, description: editTarget.description, status: editTarget.status } : {}}
        onSave={handleEdit} />
    </PageWrapper>
  );
};

export default Projects;
