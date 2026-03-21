import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderKanban, GripVertical, Plus, FlaskConical, Lightbulb, Edit3, Trash2 } from 'lucide-react';
import { mockProjects, type Project } from '@/lib/mockData';
import { useAppMode } from '@/hooks/useAppMode';
import ConfirmDialog from '@/components/ConfirmDialog';
import EditDialog from '@/components/EditDialog';

const statusColumns = [
  { key: 'idea', label: 'Idea', color: 'neon-cyan' },
  { key: 'building', label: 'Building', color: 'neon-amber' },
  { key: 'testing', label: 'Testing', color: 'neon-purple' },
  { key: 'live', label: 'Live', color: 'neon-green' },
] as const;

const ProjectCard = ({ project, onClick, onEdit, onDelete, isFocused, isBlurred }: {
  project: Project; onClick: () => void; onEdit: () => void; onDelete: () => void; isFocused: boolean; isBlurred: boolean;
}) => (
  <motion.div
    layout
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1, filter: isBlurred ? 'blur(4px)' : 'blur(0px)' }}
    exit={{ opacity: 0, scale: 0.9 }}
    whileHover={{ y: -4, boxShadow: '0 8px 30px hsla(185, 80%, 55%, 0.1)' }}
    className={`glass-panel p-4 cursor-pointer group relative ${isFocused ? 'neon-glow ring-1 ring-primary/40' : ''}`}
    onClick={onClick}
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
        <GripVertical className="w-4 h-4 text-muted-foreground" />
      </div>
    </div>
    <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{project.description}</p>
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span className="flex items-center gap-1"><Lightbulb className="w-3 h-3" /> {project.linkedIdeas.length}</span>
      <span className="flex items-center gap-1"><FlaskConical className="w-3 h-3" /> {project.linkedExperiments.length}</span>
    </div>
  </motion.div>
);

const Projects = () => {
  const [projects, setProjects] = useState<Project[]>(mockProjects);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<Project | null>(null);
  const { mode, focusProjectId, setFocusProjectId } = useAppMode();

  const handleDelete = (id: string) => {
    setProjects(projects.filter((p) => p.id !== id));
    setDeleteTarget(null);
  };

  const handleEdit = (values: Record<string, string>) => {
    if (!editTarget) return;
    setProjects(projects.map((p) => p.id === editTarget.id ? {
      ...p, title: values.title, description: values.description, status: values.status as Project['status'], updatedAt: new Date()
    } : p));
    setEditTarget(null);
  };

  const handleAdd = () => {
    const newProject: Project = {
      id: `p${Date.now()}`, title: 'New Project', description: 'Describe your project...', status: 'idea',
      linkedIdeas: [], linkedExperiments: [], createdAt: new Date(), updatedAt: new Date(),
    };
    setProjects([...projects, newProject]);
    setEditTarget(newProject);
  };

  return (
    <div className="max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground"><span className="neon-text">Projects</span></h1>
          <p className="text-muted-foreground mt-1">Execution engine — from idea to live</p>
        </div>
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleAdd}
          className="flex items-center gap-2 px-4 py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 transition-colors">
          <Plus className="w-4 h-4" /> New Project
        </motion.button>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statusColumns.map((col, ci) => (
          <motion.div key={col.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: ci * 0.1 }}>
            <div className="flex items-center gap-2 mb-4">
              <div className={`w-2 h-2 rounded-full bg-${col.color}`} />
              <h3 className="text-sm font-semibold text-foreground">{col.label}</h3>
              <span className="text-xs text-muted-foreground ml-auto">{projects.filter((p) => p.status === col.key).length}</span>
            </div>
            <div className="space-y-3 min-h-[200px]">
              <AnimatePresence>
                {projects.filter((p) => p.status === col.key).map((project) => (
                  <ProjectCard key={project.id} project={project}
                    onClick={() => { setSelectedProject(project); if (mode === 'focus') setFocusProjectId(project.id); }}
                    onEdit={() => setEditTarget(project)}
                    onDelete={() => setDeleteTarget(project.id)}
                    isFocused={mode === 'focus' && focusProjectId === project.id}
                    isBlurred={mode === 'focus' && focusProjectId !== null && focusProjectId !== project.id}
                  />
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {selectedProject && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
            onClick={() => setSelectedProject(null)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="glass-panel-strong p-8 max-w-lg w-full mx-4 neon-glow" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-2 mb-1 text-xs text-primary">
                <FolderKanban className="w-3 h-3" />{selectedProject.status.toUpperCase()}
              </div>
              <h2 className="text-2xl font-bold text-foreground mb-2">{selectedProject.title}</h2>
              <p className="text-muted-foreground text-sm mb-6">{selectedProject.description}</p>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-muted/20 rounded-lg p-3">
                  <p className="text-xs text-muted-foreground mb-1">Linked Ideas</p>
                  <p className="text-lg font-bold text-foreground">{selectedProject.linkedIdeas.length}</p>
                </div>
                <div className="bg-muted/20 rounded-lg p-3">
                  <p className="text-xs text-muted-foreground mb-1">Experiments</p>
                  <p className="text-lg font-bold text-foreground">{selectedProject.linkedExperiments.length}</p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Created {selectedProject.createdAt.toLocaleDateString()}</p>
                <div className="flex gap-2">
                  <motion.button whileTap={{ scale: 0.95 }} onClick={() => { setEditTarget(selectedProject); setSelectedProject(null); }}
                    className="px-3 py-1.5 bg-primary/15 border border-primary/30 rounded-lg text-primary text-xs hover:bg-primary/25 transition-colors flex items-center gap-1">
                    <Edit3 className="w-3 h-3" /> Edit
                  </motion.button>
                  <motion.button whileTap={{ scale: 0.95 }} onClick={() => { setDeleteTarget(selectedProject.id); setSelectedProject(null); }}
                    className="px-3 py-1.5 bg-destructive/15 border border-destructive/30 rounded-lg text-destructive text-xs hover:bg-destructive/25 transition-colors flex items-center gap-1">
                    <Trash2 className="w-3 h-3" /> Delete
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}
        title="Delete Project?" description="This will permanently remove this project and all its linked data. This action cannot be undone."
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)} />

      <EditDialog open={!!editTarget} onOpenChange={() => setEditTarget(null)}
        title="Edit Project"
        fields={[
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'description', label: 'Description', type: 'textarea' },
          { key: 'status', label: 'Status', type: 'select', options: statusColumns.map((c) => ({ value: c.key, label: c.label })) },
        ]}
        initialValues={editTarget ? { title: editTarget.title, description: editTarget.description, status: editTarget.status } : {}}
        onSave={handleEdit} />
    </div>
  );
};

export default Projects;
