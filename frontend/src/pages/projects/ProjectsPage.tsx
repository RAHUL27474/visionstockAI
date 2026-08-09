import { useState } from 'react';
import { motion } from 'framer-motion';
import { FolderOpen, Plus, Search, Pin, Copy, Download, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { useProjects, usePinProject, useDeleteProject, useDuplicateProject, useDownloadExcel } from '@/hooks/useAuth';
import { CreateProjectModal } from '@/components/projects/CreateProjectModal';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useQueryClient } from '@tanstack/react-query';
import type { Project } from '@/types';
import { cn } from '@/lib/utils';

export function ProjectsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionProject, setActionProject] = useState<Project | null>(null);
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  const { data: projects = [], isLoading, refetch } = useProjects();
  const { mutate: pinProject } = usePinProject();
  const { mutate: deleteProject } = useDeleteProject();
  const { mutate: duplicateProject } = useDuplicateProject();

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleProjectClick = (projectId: number) => {
    navigate(`/projects/${projectId}`);
  };

  const handlePin = (project: Project) => {
    pinProject(project.id);
  };

  const handleDuplicate = (project: Project) => {
    duplicateProject(project.id);
  };

  const { mutate: downloadExcel } = useDownloadExcel();

  const handleDownloadExcel = (project: Project) => {
    downloadExcel(project.id, {
      onSuccess: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${project.name}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      },
      onError: () => {
        console.error('Failed to download Excel');
      },
    });
  };

  const confirmDelete = (project: Project) => {
    setProjectToDelete(project);
    setDeleteModalOpen(true);
  };

  const handleDelete = () => {
    if (!projectToDelete) return;
    deleteProject(projectToDelete.id);
    setDeleteModalOpen(false);
    setProjectToDelete(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500/10 text-green-500';
      case 'in_progress': return 'bg-blue-500/10 text-blue-500';
      case 'needs_review': return 'bg-yellow-500/10 text-yellow-500';
      case 'archived': return 'bg-gray-500/10 text-gray-500';
      default: return 'bg-yellow-500/10 text-yellow-500';
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 md:gap-4">
        <h1 className="text-2xl md:text-3xl font-bold">Projects</h1>
        <Button onClick={() => setIsCreateModalOpen(true)} className="w-full sm:w-auto">
          <Plus className="h-4 w-4 mr-2" />
          New Project
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search projects..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 bg-muted rounded animate-pulse" />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <Card className="p-12 text-center">
          <FolderOpen className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No projects found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm ? 'Try adjusting your search' : 'Create your first project to get started'}
          </p>
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create New Project
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card
                className="p-6 cursor-pointer hover:shadow-lg transition-shadow relative group"
                onClick={() => handleProjectClick(project.id)}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <FolderOpen className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2">
                    <span className={cn('text-xs px-2 py-1 rounded-full', getStatusColor(project.status))}>
                      {project.status.replace('_', ' ')}
                    </span>
                    <button
                      className={cn('p-1 hover:bg-accent rounded transition-opacity', 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100')}
                      onClick={(e) => { e.stopPropagation(); handlePin(project); }}
                      title={project.is_pinned ? 'Unpin' : 'Pin'}
                    >
                      <Pin className={`h-3 w-3 ${project.is_pinned ? 'text-yellow-500' : 'text-muted-foreground'}`} />
                    </button>
                    <button
                      className={cn('p-1 hover:bg-accent rounded transition-opacity', 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100')}
                      onClick={(e) => { e.stopPropagation(); handleDuplicate(project); }}
                      title="Duplicate"
                    >
                      <Copy className="h-3 w-3 text-muted-foreground" />
                    </button>
                    <button
                      className={cn('p-1 hover:bg-accent rounded transition-opacity', 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100')}
                      onClick={(e) => { e.stopPropagation(); handleDownloadExcel(project); }}
                      title="Download Excel"
                    >
                      <Download className="h-3 w-3 text-muted-foreground" />
                    </button>
                    <button
                      className={cn('p-1 hover:bg-accent rounded transition-opacity', 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100')}
                      onClick={(e) => { e.stopPropagation(); confirmDelete(project); }}
                      title="Delete"
                    >
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </button>
                  </div>
                </div>
                <h3 className="font-bold text-lg mb-1">{project.name}</h3>
                {project.description && (
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{project.description}</p>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {project.completed_locations}/{project.total_locations} locations
                  </span>
                  {project.asset_categories && project.asset_categories.length > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {project.asset_categories.length} categor{project.asset_categories.length === 1 ? 'y' : 'ies'}
                    </span>
                  )}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <CreateProjectModal open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen} />

      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Project</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{projectToDelete?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete Project</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
