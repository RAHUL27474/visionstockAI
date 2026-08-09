import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { LogOut, FolderOpen, Pin, Copy, Download, Trash2, Search, MoreVertical, User, Settings as SettingsIcon, Plus, Home } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useProjects, usePinnedProjects, useDuplicateProject, useDeleteProject, useDownloadExcel } from '@/hooks/useAuth';
import { CreateProjectModal } from '@/components/projects/CreateProjectModal';
export function Sidebar() {
    const { logout, user } = useAuth();
    const navigate = useNavigate();
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [actionProject, setActionProject] = useState(null);
    const [actionMenuOpenId, setActionMenuOpenId] = useState(null);
    const [menuPosition, setMenuPosition] = useState(null);
    const { data: allProjects = [] } = useProjects();
    const { data: pinnedProjects = [] } = usePinnedProjects();
    const { mutate: duplicateProject } = useDuplicateProject();
    const { mutate: deleteProject } = useDeleteProject();
    const { mutate: downloadExcel } = useDownloadExcel();
    const handleLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };
    const handleProjectClick = (projectId) => {
        navigate(`/projects/${projectId}`);
    };
    const recentProjects = allProjects.filter((p) => !p.is_pinned).slice(0, 10);
    const filteredRecent = recentProjects.filter((p) => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const filteredPinned = pinnedProjects.filter((p) => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const handleDuplicate = (project) => {
        duplicateProject(project.id);
    };
    const handleDownloadExcel = (project) => {
        downloadExcel(project.id);
    };
    const handleDelete = (project) => {
        if (window.confirm(`Delete "${project.name}"? This cannot be undone.`)) {
            deleteProject(project.id);
        }
    };
    const handleActionMenu = (e, project) => {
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
    return (_jsxs(_Fragment, { children: [_jsxs("aside", { className: "flex w-72 flex-col justify-between border-r border-border bg-muted p-4", children: [_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("div", { className: "text-lg font-semibold", children: "Projects" }), _jsx("button", { onClick: () => setIsCreateModalOpen(true), className: "p-1 hover:bg-accent rounded", title: "New Project", children: _jsx(Plus, { className: "h-4 w-4" }) })] }), _jsxs(Link, { to: "/dashboard", className: "flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-primary/10", children: [_jsx(Home, { className: "h-4 w-4" }), "Dashboard"] }), _jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" }), _jsx("input", { type: "text", placeholder: "Search projects...", value: searchTerm, onChange: (e) => setSearchTerm(e.target.value), className: "w-full pl-10 pr-3 py-2 text-sm rounded-md border border-input bg-background" })] }), filteredPinned.length > 0 && (_jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold text-muted-foreground mb-2", children: "PINNED" }), _jsx("nav", { className: "space-y-1", children: filteredPinned.map((project) => (_jsx(ProjectNavItem, { project: project, onClick: () => handleProjectClick(project.id), onActionMenu: (e) => handleActionMenu(e, project) }, project.id))) })] })), _jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold text-muted-foreground mb-2", children: "RECENT" }), _jsx("nav", { className: "space-y-1", children: filteredRecent.length === 0 ? (_jsx("p", { className: "text-sm text-muted-foreground py-2", children: "No projects." })) : (filteredRecent.map((project) => (_jsx(ProjectNavItem, { project: project, onClick: () => handleProjectClick(project.id), onActionMenu: (e) => handleActionMenu(e, project) }, project.id)))) })] })] }), _jsxs("div", { className: "space-y-2 pt-4 border-t border-border", children: [_jsxs(Link, { to: "/settings", className: "flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-primary/10", children: [_jsx(User, { className: "h-4 w-4" }), "Profile"] }), _jsxs(Link, { to: "/settings", className: "flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-primary/10", children: [_jsx(SettingsIcon, { className: "h-4 w-4" }), "Settings"] }), _jsxs("button", { type: "button", onClick: handleLogout, className: "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-primary/10", children: [_jsx(LogOut, { className: "h-4 w-4" }), "Log out"] })] })] }), actionMenuOpenId && actionProject && menuPosition && (_jsxs("div", { className: "fixed z-50 bg-popover border rounded-md shadow-lg py-1 w-48", style: { left: menuPosition.x, top: menuPosition.y }, children: [_jsxs("button", { className: "w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent", onClick: () => {
                            handleDuplicate(actionProject);
                            closeActionMenu();
                        }, children: [_jsx(Copy, { className: "h-4 w-4" }), "Duplicate"] }), _jsxs("button", { className: "w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent", onClick: () => {
                            handleDownloadExcel(actionProject);
                            closeActionMenu();
                        }, children: [_jsx(Download, { className: "h-4 w-4" }), "Download Excel"] }), _jsxs("button", { className: "w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent text-destructive", onClick: () => {
                            handleDelete(actionProject);
                            closeActionMenu();
                        }, children: [_jsx(Trash2, { className: "h-4 w-4" }), "Delete"] })] })), _jsx(CreateProjectModal, { open: isCreateModalOpen, onOpenChange: setIsCreateModalOpen }), actionMenuOpenId && (_jsx("div", { className: "fixed inset-0 z-40", onClick: closeActionMenu }))] }));
}
function ProjectNavItem({ project, onClick, onActionMenu, }) {
    return (_jsxs("div", { className: "group flex items-center justify-between rounded-md px-3 py-2 cursor-pointer hover:bg-accent transition-colors", onClick: onClick, children: [_jsxs("div", { className: "flex items-center gap-3 overflow-hidden", children: [_jsx(FolderOpen, { className: "h-4 w-4 text-primary flex-shrink-0" }), _jsx("span", { className: "text-sm truncate", children: project.name })] }), _jsxs("div", { className: "flex items-center gap-1", children: [project.is_pinned && _jsx(Pin, { className: "h-3 w-3 text-yellow-500" }), _jsx("button", { className: "p-0.5 opacity-0 group-hover:opacity-100 hover:bg-accent rounded transition-opacity", onClick: onActionMenu, children: _jsx(MoreVertical, { className: "h-3 w-3" }) })] })] }));
}
