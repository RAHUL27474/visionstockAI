import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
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
import { cn } from '@/lib/utils';
export function ProjectsPage() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [actionProject, setActionProject] = useState(null);
    const [actionMenuOpen, setActionMenuOpen] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [projectToDelete, setProjectToDelete] = useState(null);
    const { data: projects = [], isLoading, refetch } = useProjects();
    const { mutate: pinProject } = usePinProject();
    const { mutate: deleteProject } = useDeleteProject();
    const { mutate: duplicateProject } = useDuplicateProject();
    const filteredProjects = projects.filter((p) => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const handleProjectClick = (projectId) => {
        navigate(`/projects/${projectId}`);
    };
    const handlePin = (project) => {
        pinProject(project.id);
    };
    const handleDuplicate = (project) => {
        duplicateProject(project.id);
    };
    const { mutate: downloadExcel } = useDownloadExcel();
    const handleDownloadExcel = (project) => {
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
    const confirmDelete = (project) => {
        setProjectToDelete(project);
        setDeleteModalOpen(true);
    };
    const handleDelete = () => {
        if (!projectToDelete)
            return;
        deleteProject(projectToDelete.id);
        setDeleteModalOpen(false);
        setProjectToDelete(null);
    };
    const getStatusColor = (status) => {
        switch (status) {
            case 'completed': return 'bg-green-500/10 text-green-500';
            case 'in_progress': return 'bg-blue-500/10 text-blue-500';
            case 'needs_review': return 'bg-yellow-500/10 text-yellow-500';
            case 'archived': return 'bg-gray-500/10 text-gray-500';
            default: return 'bg-yellow-500/10 text-yellow-500';
        }
    };
    return (_jsxs("div", { className: "p-8 space-y-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h1", { className: "text-3xl font-bold", children: "Projects" }), _jsxs(Button, { onClick: () => setIsCreateModalOpen(true), children: [_jsx(Plus, { className: "h-4 w-4 mr-2" }), "New Project"] })] }), _jsxs("div", { className: "relative max-w-md", children: [_jsx(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" }), _jsx(Input, { placeholder: "Search projects...", value: searchTerm, onChange: (e) => setSearchTerm(e.target.value), className: "pl-10" })] }), isLoading ? (_jsx("div", { className: "space-y-4", children: Array.from({ length: 6 }).map((_, i) => (_jsx("div", { className: "h-24 bg-muted rounded animate-pulse" }, i))) })) : filteredProjects.length === 0 ? (_jsxs(Card, { className: "p-12 text-center", children: [_jsx(FolderOpen, { className: "h-12 w-12 text-muted-foreground/50 mx-auto mb-4" }), _jsx("h3", { className: "text-lg font-medium mb-2", children: "No projects found" }), _jsx("p", { className: "text-muted-foreground mb-4", children: searchTerm ? 'Try adjusting your search' : 'Create your first project to get started' }), _jsxs(Button, { onClick: () => setIsCreateModalOpen(true), children: [_jsx(Plus, { className: "h-4 w-4 mr-2" }), "Create New Project"] })] })) : (_jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6", children: filteredProjects.map((project) => (_jsx(motion.div, { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, children: _jsxs(Card, { className: "p-6 cursor-pointer hover:shadow-lg transition-shadow relative group", onClick: () => handleProjectClick(project.id), children: [_jsxs("div", { className: "flex items-center justify-between mb-4", children: [_jsx("div", { className: "p-2 rounded-lg bg-primary/10", children: _jsx(FolderOpen, { className: "h-6 w-6 text-primary" }) }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: cn('text-xs px-2 py-1 rounded-full', getStatusColor(project.status)), children: project.status.replace('_', ' ') }), _jsx("button", { className: "p-1 hover:bg-accent rounded opacity-0 group-hover:opacity-100 transition-opacity", onClick: (e) => { e.stopPropagation(); handlePin(project); }, title: project.is_pinned ? 'Unpin' : 'Pin', children: _jsx(Pin, { className: `h-3 w-3 ${project.is_pinned ? 'text-yellow-500' : 'text-muted-foreground'}` }) }), _jsx("button", { className: "p-1 hover:bg-accent rounded opacity-0 group-hover:opacity-100 transition-opacity", onClick: (e) => { e.stopPropagation(); handleDuplicate(project); }, title: "Duplicate", children: _jsx(Copy, { className: "h-3 w-3 text-muted-foreground" }) }), _jsx("button", { className: "p-1 hover:bg-accent rounded opacity-0 group-hover:opacity-100 transition-opacity", onClick: (e) => { e.stopPropagation(); handleDownloadExcel(project); }, title: "Download Excel", children: _jsx(Download, { className: "h-3 w-3 text-muted-foreground" }) }), _jsx("button", { className: "p-1 hover:bg-accent rounded opacity-0 group-hover:opacity-100 transition-opacity", onClick: (e) => { e.stopPropagation(); confirmDelete(project); }, title: "Delete", children: _jsx(Trash2, { className: "h-3 w-3 text-destructive" }) })] })] }), _jsx("h3", { className: "font-bold text-lg mb-1", children: project.name }), project.description && (_jsx("p", { className: "text-sm text-muted-foreground mb-3 line-clamp-2", children: project.description })), _jsxs("div", { className: "flex items-center justify-between text-sm", children: [_jsxs("span", { className: "text-muted-foreground", children: [project.completed_locations, "/", project.total_locations, " locations"] }), project.asset_categories && project.asset_categories.length > 0 && (_jsxs("span", { className: "text-xs text-muted-foreground", children: [project.asset_categories.length, " categor", project.asset_categories.length === 1 ? 'y' : 'ies'] }))] })] }) }, project.id))) })), _jsx(CreateProjectModal, { open: isCreateModalOpen, onOpenChange: setIsCreateModalOpen }), _jsx(Dialog, { open: deleteModalOpen, onOpenChange: setDeleteModalOpen, children: _jsxs(DialogContent, { children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: "Delete Project" }), _jsxs(DialogDescription, { children: ["Are you sure you want to delete \"", projectToDelete?.name, "\"? This action cannot be undone."] })] }), _jsxs(DialogFooter, { children: [_jsx(Button, { variant: "outline", onClick: () => setDeleteModalOpen(false), children: "Cancel" }), _jsx(Button, { variant: "destructive", onClick: handleDelete, children: "Delete Project" })] })] }) })] }));
}
