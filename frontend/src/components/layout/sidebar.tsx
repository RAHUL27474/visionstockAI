import { useState } from 'react';
import { LogOut, FolderOpen, Pin, Copy, Download, Trash2, Search, MoreVertical, User, Settings as SettingsIcon, Plus, Home } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useProjects, usePinnedProjects, useDuplicateProject, useDeleteProject, useDownloadExcel } from '@/hooks/useAuth';
import { CreateProjectModal } from '@/components/projects/CreateProjectModal';
import { cn } from '@/lib/utils';
import type { Project } from '@/types';

export function Sidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionProject, setActionProject] = useState<Project | null>(null);
  const [actionMenuOpenId, setActionMenuOpenId] = useState<number | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);

  const { data: allProjects = [] } = useProjects();
  const { data: pinnedProjects = [] } = usePinnedProjects();
  const { mutate: duplicateProject } = useDuplicateProject();
  const { mutate: deleteProject } = useDeleteProject();
  const { mutate: downloadExcel } = useDownloadExcel();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handleProjectClick = (projectId: number) => {
    navigate(`/projects/${projectId}`);
  };

  const recentProjects = allProjects.filter((p) => !p.is_pinned).slice(0, 10);

  const filteredRecent = recentProjects.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredPinned = pinnedProjects.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDuplicate = (project: Project) => {
    duplicateProject(project.id);
  };

  const handleDownloadExcel = (project: Project) => {
    downloadExcel(project.id);
  };

  const handleDelete = (project: Project) => {
    if (window.confirm(`Delete "${project.name}"? This cannot be undone.`)) {
      deleteProject(project.id);
    }
  };

  const handleActionMenu = (e: React.MouseEvent, project: Project) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuPosition({ x: rect.right, y: rect.bottom });
    setActionProject(project);
    setActionMenuOpenId(project.id);
  };

  const closeActionMenu = () => {
    setActionMenuOpenId(null);
    setActionProject(null);
    setMenuPosition(null);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'flex flex-col justify-between border-r border-border bg-background p-4',
          'fixed inset-y-0 left-0 z-50 w-72 transform transition-transform duration-300 ease-in-out',
          'lg:relative lg:translate-x-0 lg:z-0 lg:block',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="text-lg font-semibold">Projects</div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="p-1 hover:bg-accent rounded"
                title="New Project"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                onClick={onClose}
                className="p-1 hover:bg-accent rounded lg:hidden"
                title="Close menu"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>

          <Link to="/dashboard" onClick={onClose} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-primary/10">
            <Home className="h-4 w-4" />
            Dashboard
          </Link>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-3 py-2 text-sm rounded-md border border-input bg-background"
            />
          </div>

          {filteredPinned.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2">PINNED</p>
              <nav className="space-y-1">
                {filteredPinned.map((project) => (
                  <ProjectNavItem
                    key={project.id}
                    project={project}
                    onClick={() => handleProjectClick(project.id)}
                    onActionMenu={(e) => handleActionMenu(e, project)}
                    onClose={onClose}
                  />
                ))}
              </nav>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2">RECENT</p>
            <nav className="space-y-1">
              {filteredRecent.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2">No projects.</p>
              ) : (
                filteredRecent.map((project) => (
                  <ProjectNavItem
                    key={project.id}
                    project={project}
                    onClick={() => handleProjectClick(project.id)}
                    onActionMenu={(e) => handleActionMenu(e, project)}
                    onClose={onClose}
                  />
                ))
              )}
            </nav>
          </div>
        </div>

        <div className="space-y-2 pt-4 border-t border-border">
          <Link to="/settings" onClick={onClose} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-primary/10">
            <User className="h-4 w-4" />
            Profile
          </Link>
          <Link to="/settings" onClick={onClose} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-primary/10">
            <SettingsIcon className="h-4 w-4" />
            Settings
          </Link>
          <button
            type="button"
            onClick={() => { handleLogout(); onClose(); }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-primary/10"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </aside>

      {actionMenuOpenId && actionProject && menuPosition && (
        <div
          className="fixed z-50 bg-popover border rounded-md shadow-lg py-1 w-48"
          style={{ left: menuPosition.x, top: menuPosition.y }}
        >
          <button
            className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent"
            onClick={() => {
              handleDuplicate(actionProject);
              closeActionMenu();
            }}
          >
            <Copy className="h-4 w-4" />
            Duplicate
          </button>
          <button
            className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent"
            onClick={() => {
              handleDownloadExcel(actionProject);
              closeActionMenu();
            }}
          >
            <Download className="h-4 w-4" />
            Download Excel
          </button>
          <button
            className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent text-destructive"
            onClick={() => {
              handleDelete(actionProject);
              closeActionMenu();
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      )}

      <CreateProjectModal open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen} />

      {actionMenuOpenId && (
        <div
          className="fixed inset-0 z-40"
          onClick={closeActionMenu}
        />
      )}
    </>
  );
}

function ProjectNavItem({
  project,
  onClick,
  onActionMenu,
  onClose,
}: {
  project: Project;
  onClick: () => void;
  onActionMenu: (e: React.MouseEvent) => void;
  onClose?: () => void;
}) {
  return (
    <div
      className="group flex items-center justify-between rounded-md px-3 py-2 cursor-pointer hover:bg-accent transition-colors"
      onClick={() => {
        onClick();
        onClose?.();
      }}
    >
      <div className="flex items-center gap-3 overflow-hidden">
        <FolderOpen className="h-4 w-4 text-primary flex-shrink-0" />
        <span className="text-sm truncate">{project.name}</span>
      </div>
      <div className="flex items-center gap-1">
        {project.is_pinned && <Pin className="h-3 w-3 text-yellow-500" />}
        <button
          className="p-0.5 opacity-0 group-hover:opacity-100 hover:bg-accent rounded transition-opacity"
          onClick={onActionMenu}
        >
          <MoreVertical className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
