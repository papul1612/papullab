import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderKanban, GripVertical, Plus, ChevronRight, FlaskConical, Lightbulb } from 'lucide-react';
import { mockProjects, type Project } from '@/lib/mockData';

const statusColumns = [
  { key: 'idea', label: 'Idea', color: 'neon-cyan' },
  { key: 'building', label: 'Building', color: 'neon-amber' },
  { key: 'testing', label: 'Testing', color: 'neon-purple' },
  { key: 'live', label: 'Live', color: 'neon-green' },
] as const;

const ProjectCard = ({ project, onClick }: { project: Project; onClick: () => void }) => (
  <motion.div
    layout
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.9 }}
    whileHover={{ y: -4, boxShadow: '0 8px 30px hsla(185, 80%, 55%, 0.1)' }}
    className="glass-panel p-4 cursor-pointer group"
    onClick={onClick}
  >
    <div className="flex items-start justify-between mb-2">
      <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{project.title}</h4>
      <GripVertical className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
    <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{project.description}</p>
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span className="flex items-center gap-1"><Lightbulb className="w-3 h-3" /> {project.linkedIdeas.length}</span>
      <span className="flex items-center gap-1"><FlaskConical className="w-3 h-3" /> {project.linkedExperiments.length}</span>
    </div>
  </motion.div>
);

const ProjectDetail = ({ project, onClose }: { project: Project; onClose: () => void }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
    onClick={onClose}
  >
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.9, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="glass-panel-strong p-8 max-w-lg w-full mx-4 neon-glow"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2 mb-1 text-xs text-primary">
        <FolderKanban className="w-3 h-3" />
        {project.status.toUpperCase()}
      </div>
      <h2 className="text-2xl font-bold text-foreground mb-2">{project.title}</h2>
      <p className="text-muted-foreground text-sm mb-6">{project.description}</p>
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-muted/20 rounded-lg p-3">
          <p className="text-xs text-muted-foreground mb-1">Linked Ideas</p>
          <p className="text-lg font-bold text-foreground">{project.linkedIdeas.length}</p>
        </div>
        <div className="bg-muted/20 rounded-lg p-3">
          <p className="text-xs text-muted-foreground mb-1">Experiments</p>
          <p className="text-lg font-bold text-foreground">{project.linkedExperiments.length}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Created {project.createdAt.toLocaleDateString()} • Updated {project.updatedAt.toLocaleDateString()}</p>
    </motion.div>
  </motion.div>
);

const Projects = () => {
  const [projects] = useState<Project[]>(mockProjects);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  return (
    <div className="max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            <span className="neon-text">Projects</span>
          </h1>
          <p className="text-muted-foreground mt-1">Execution engine — from idea to live</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex items-center gap-2 px-4 py-2 bg-primary/15 border border-primary/30 rounded-lg text-primary text-sm font-medium hover:bg-primary/25 transition-colors"
        >
          <Plus className="w-4 h-4" /> New Project
        </motion.button>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statusColumns.map((col, ci) => (
          <motion.div
            key={col.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: ci * 0.1 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <div className={`w-2 h-2 rounded-full bg-${col.color}`} />
              <h3 className="text-sm font-semibold text-foreground">{col.label}</h3>
              <span className="text-xs text-muted-foreground ml-auto">
                {projects.filter((p) => p.status === col.key).length}
              </span>
            </div>
            <div className="space-y-3 min-h-[200px]">
              <AnimatePresence>
                {projects
                  .filter((p) => p.status === col.key)
                  .map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      onClick={() => setSelectedProject(project)}
                    />
                  ))}
              </AnimatePresence>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {selectedProject && (
          <ProjectDetail project={selectedProject} onClose={() => setSelectedProject(null)} />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Projects;
