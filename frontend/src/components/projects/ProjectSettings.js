import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Save, Trash2, Loader2, FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useUpdateProject, useDeleteProject } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';
const ICON_PRESETS = [
    'FolderOpen', 'Package', 'Box', 'Warehouse', 'MapPin', 'Clipboard', 'Layers',
    'BarChart3', 'Database', 'Truck', 'Building', 'Home', 'Grid3X3', 'Tag',
];
export function ProjectSettings({ project }) {
    const [name, setName] = useState(project.name);
    const [description, setDescription] = useState(project.description || '');
    const [icon, setIcon] = useState(project.icon || 'FolderOpen');
    const [categories, setCategories] = useState(project.asset_categories || []);
    const [newCategory, setNewCategory] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const queryClient = useQueryClient();
    const { mutate: updateProject } = useUpdateProject();
    const { mutate: deleteProject } = useDeleteProject();
    const handleAddCategory = () => {
        const trimmed = newCategory.trim();
        if (trimmed && !categories.includes(trimmed)) {
            setCategories([...categories, trimmed]);
        }
        setNewCategory('');
    };
    const handleRemoveCategory = (idx) => {
        setCategories(categories.filter((_, i) => i !== idx));
    };
    const handleSave = () => {
        if (!name.trim()) {
            setError('Project name is required');
            return;
        }
        setError('');
        setSaving(true);
        updateProject({ projectId: project.id, updates: { name: name.trim(), description: description.trim() || undefined, icon, asset_categories: categories } }, {
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['projects', project.id] });
                setSaving(false);
            },
            onError: () => {
                setSaving(false);
            },
        });
    };
    const handleDelete = async () => {
        deleteProject(project.id, {
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['projects'] });
                queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] });
                setShowDeleteModal(false);
            },
        });
    };
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { children: [_jsx("h2", { className: "text-xl font-semibold", children: "Project Settings" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Manage project details, asset categories, and icon." })] }), error && (_jsx("div", { className: "bg-destructive/10 text-destructive px-4 py-3 rounded-md text-sm", children: error })), _jsxs(Card, { className: "p-6 space-y-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "block text-sm font-medium", children: "Project Name *" }), _jsx(Input, { value: name, onChange: (e) => setName(e.target.value) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "block text-sm font-medium", children: "Description" }), _jsx(Input, { value: description, onChange: (e) => setDescription(e.target.value), placeholder: "Project description..." })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "block text-sm font-medium", children: "Project Icon" }), _jsxs("div", { className: "flex items-center gap-4", children: [_jsx("div", { className: "p-3 rounded-lg bg-primary/10", children: _jsx(FolderOpen, { className: "h-6 w-6 text-primary" }) }), _jsx("div", { className: "grid grid-cols-7 gap-2 max-w-md", children: ICON_PRESETS.map((iconName) => (_jsx("button", { type: "button", onClick: () => setIcon(iconName), className: `p-2 rounded border-2 flex items-center justify-center ${icon === iconName
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-border hover:border-accent'}`, title: iconName, children: _jsx(FolderOpen, { className: "h-4 w-4" }) }, iconName))) })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "block text-sm font-medium", children: "Asset Categories *" }), _jsxs("div", { className: "space-y-2", children: [categories.map((cat, idx) => (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Input, { value: cat, onChange: (e) => {
                                                    const newCats = [...categories];
                                                    newCats[idx] = e.target.value;
                                                    setCategories(newCats);
                                                } }), _jsx(Button, { type: "button", variant: "ghost", size: "sm", onClick: () => handleRemoveCategory(idx), children: _jsx(Trash2, { className: "h-3 w-3 text-destructive" }) })] }, idx))), _jsxs("div", { className: "flex gap-2", children: [_jsx(Input, { value: newCategory, onChange: (e) => setNewCategory(e.target.value), placeholder: "Add a category..." }), _jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: handleAddCategory, children: "+" })] })] }), _jsxs("p", { className: "text-xs text-muted-foreground", children: [categories.length, " categor", categories.length === 1 ? 'y' : 'ies', " defined."] })] })] }), _jsxs("div", { className: "flex justify-between", children: [_jsx(Button, { onClick: handleSave, disabled: saving, children: saving ? _jsxs(_Fragment, { children: [_jsx(Loader2, { className: "h-4 w-4 mr-2 animate-spin" }), "Saving..."] }) : _jsxs(_Fragment, { children: [_jsx(Save, { className: "h-4 w-4 mr-2" }), "Save Changes"] }) }), _jsxs(Button, { variant: "destructive", onClick: () => setShowDeleteModal(true), children: [_jsx(Trash2, { className: "h-4 w-4 mr-2" }), "Delete Project"] })] }), _jsx(Dialog, { open: showDeleteModal, onOpenChange: setShowDeleteModal, children: _jsxs(DialogContent, { children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: "Delete Project" }), _jsxs(DialogDescription, { children: ["Are you sure you want to delete \"", project.name, "\"? This action cannot be undone. All locations, scans, and inventory data will be permanently removed."] })] }), _jsxs(DialogFooter, { children: [_jsx(Button, { variant: "outline", onClick: () => setShowDeleteModal(false), children: "Cancel" }), _jsx(Button, { variant: "destructive", onClick: handleDelete, children: "Delete Project" })] })] }) })] }));
}
