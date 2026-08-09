import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { motion } from 'framer-motion';
import { FolderOpen, MapPin, Scan, TrendingUp, Plus, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardStats, useRecentProjects } from '@/hooks/useAuth';
import { DashboardSkeleton } from '@/components/ui/loading';
import { CreateProjectModal } from '@/components/projects/CreateProjectModal';
import { cn } from '@/lib/utils';
const statsConfig = [
    { label: 'Total Projects', key: 'total_projects', icon: FolderOpen, color: 'text-blue-500' },
    { label: 'Locations', key: 'total_locations', icon: MapPin, color: 'text-green-500' },
    { label: 'Scans', key: 'total_scans', icon: Scan, color: 'text-purple-500' },
    { label: 'Objects Detected', key: 'total_objects_detected', icon: TrendingUp, color: 'text-orange-500' },
];
export function DashboardPage() {
    const { user } = useAuth();
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const { data: stats, isLoading: statsLoading } = useDashboardStats();
    const { data: recentProjects = [], isLoading: projectsLoading } = useRecentProjects();
    if (statsLoading || projectsLoading) {
        return _jsx(DashboardSkeleton, {});
    }
    const handleCreateProject = () => {
        setIsCreateModalOpen(true);
    };
    return (_jsxs("div", { className: "p-8 space-y-8", children: [_jsxs("div", { children: [_jsxs("h1", { className: "text-3xl font-bold mb-2", children: ["Welcome back, ", user?.name?.split(' ')[0] || 'User', "!"] }), _jsx("p", { className: "text-muted-foreground", children: "Here's what's happening with your inventory projects." })] }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6", children: statsConfig.map((stat, index) => (_jsx(motion.div, { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { delay: index * 0.1 }, children: _jsxs(Card, { className: "p-6", children: [_jsx("div", { className: "flex items-center justify-between mb-4", children: _jsx("div", { className: cn('p-3 rounded-lg bg-primary/10', stat.color), children: _jsx(stat.icon, { className: "h-6 w-6" }) }) }), _jsx("p", { className: "text-3xl font-bold mb-1", children: stats ? stats[stat.key] : 0 }), _jsx("p", { className: "text-sm text-muted-foreground", children: stat.label })] }) }, stat.key))) }), _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-6", children: [_jsxs(Card, { className: "p-6", children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsx("h2", { className: "text-xl font-semibold", children: "Recent Projects" }), _jsx(Button, { variant: "ghost", size: "sm", asChild: true, children: _jsxs(Link, { to: "/projects", children: ["View All ", _jsx(ArrowRight, { className: "ml-2 h-4 w-4" })] }) })] }), _jsx("div", { className: "space-y-4", children: recentProjects.length === 0 ? (_jsx("p", { className: "text-muted-foreground text-center py-8", children: "No projects yet. Create your first project!" })) : (recentProjects.map((project) => (_jsx(Link, { to: `/projects/${project.id}`, className: "block p-4 rounded-lg border hover:bg-accent transition-colors", children: _jsxs("div", { className: "flex items-start justify-between", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "p-2 rounded-lg bg-primary/10", children: _jsx(FolderOpen, { className: "h-5 w-5 text-primary" }) }), _jsxs("div", { children: [_jsx("h3", { className: "font-medium", children: project.name }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [project.completed_locations, "/", project.total_locations, " locations"] })] })] }), _jsx("span", { className: cn('text-xs px-2 py-1 rounded-full', project.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                                                    project.status === 'in_progress' ? 'bg-blue-500/10 text-blue-500' :
                                                        'bg-yellow-500/10 text-yellow-500'), children: project.status.replace('_', ' ') })] }) }, project.id)))) })] }), _jsxs(Card, { className: "p-6", children: [_jsx("h2", { className: "text-xl font-semibold mb-6", children: "Quick Actions" }), _jsxs("div", { className: "space-y-3", children: [_jsxs(Button, { className: "w-full justify-start gap-2", variant: "outline", onClick: handleCreateProject, children: [_jsx(Plus, { className: "h-4 w-4" }), "Create New Project"] }), _jsxs(Button, { variant: "outline", className: "w-full justify-start gap-2", disabled: true, children: [_jsx(Scan, { className: "h-4 w-4" }), "Start New Scan"] }), _jsxs(Button, { variant: "outline", className: "w-full justify-start gap-2", disabled: true, children: [_jsx(TrendingUp, { className: "h-4 w-4" }), "View Analytics"] })] })] })] }), _jsx(CreateProjectModal, { open: isCreateModalOpen, onOpenChange: setIsCreateModalOpen })] }));
}
