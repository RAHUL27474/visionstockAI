import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Plus, Trash2, FolderOpen, ListPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useCreateProject } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';
const ICON_OPTIONS = [
    'FolderOpen', 'Package', 'Box', 'Warehouse', 'MapPin', 'Clipboard', 'Layers',
    'BarChart3', 'Database', 'Truck', 'Building', 'Home', 'Grid3X3', 'Tag',
];
export function CreateProjectModal({ open, onOpenChange }) {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [icon, setIcon] = useState('FolderOpen');
    const [categories, setCategories] = useState(['Chair', 'Table', 'Monitor', 'CPU', 'Printer', 'Fan']);
    const [newCategory, setNewCategory] = useState('');
    const [bulkCategories, setBulkCategories] = useState('');
    const [error, setError] = useState('');
    const queryClient = useQueryClient();
    const { mutate: createProject, isPending } = useCreateProject();
    const handleAddCategory = () => {
        const trimmed = newCategory.trim();
        if (trimmed && !categories.includes(trimmed)) {
            setCategories([...categories, trimmed]);
        }
        setNewCategory('');
    };
    const handleAddBulkCategories = () => {
        const items = bulkCategories
            .split(/[,\n;]+/)
            .map((s) => s.trim())
            .filter((s) => s.length > 0 && !categories.includes(s));
        if (items.length > 0) {
            setCategories([...categories, ...items]);
        }
        setBulkCategories('');
    };
    const handleRemoveCategory = (idx) => {
        setCategories(categories.filter((_, i) => i !== idx));
    };
    const handleIconSelect = (iconName) => {
        setIcon(iconName);
    };
    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');
        const trimmedName = name.trim();
        if (!trimmedName) {
            setError('Project name is required');
            return;
        }
        const trimmedCategories = categories.map((c) => c.trim()).filter((c) => c.length > 0);
        if (trimmedCategories.length === 0) {
            setError('At least one asset category is required');
            return;
        }
        createProject({ name: trimmedName, description: description.trim() || undefined, icon, asset_categories: trimmedCategories }, {
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['projects'] });
                queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] });
                queryClient.invalidateQueries({ queryKey: ['dashboard', 'recent-projects'] });
                setName('');
                setDescription('');
                setIcon('FolderOpen');
                setCategories(['Chair', 'Table', 'Monitor', 'CPU', 'Printer', 'Fan']);
                setNewCategory('');
                onOpenChange(false);
            },
            onError: (err) => {
                setError(err?.response?.data?.detail || 'Failed to create project');
            },
        });
    };
    return (_jsx(Dialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(DialogContent, { className: "max-w-2xl max-h-[90vh] overflow-y-auto", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: "Create New Project" }), _jsx(DialogDescription, { children: "Define your asset audit project with categories." })] }), _jsxs("form", { onSubmit: handleSubmit, className: "space-y-6", children: [error && (_jsx("div", { className: "bg-destructive/10 text-destructive px-4 py-3 rounded-md text-sm", children: error })), _jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "block text-sm font-medium", children: "Project Name *" }), _jsx(Input, { value: name, onChange: (e) => setName(e.target.value), placeholder: "e.g. Office Asset Audit", required: true })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "block text-sm font-medium", children: "Description" }), _jsx(Input, { value: description, onChange: (e) => setDescription(e.target.value), placeholder: "Brief description of this project..." })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "block text-sm font-medium", children: "Project Icon" }), _jsx("div", { className: "grid grid-cols-7 gap-2", children: ICON_OPTIONS.map((iconName) => (_jsxs("button", { type: "button", onClick: () => handleIconSelect(iconName), className: `p-3 rounded-lg border-2 flex flex-col items-center gap-1 ${icon === iconName
                                            ? 'border-primary bg-primary/10 text-primary'
                                            : 'border-border hover:border-accent'}`, children: [_jsx(FolderOpen, { className: "h-5 w-5" }), _jsx("span", { className: "text-xs truncate", children: iconName })] }, iconName))) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "block text-sm font-medium", children: "Asset Categories *" }), _jsxs("div", { className: "space-y-2", children: [categories.map((cat, idx) => (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Input, { value: cat, onChange: (e) => {
                                                        const newCats = [...categories];
                                                        newCats[idx] = e.target.value;
                                                        setCategories(newCats);
                                                    } }), _jsx("button", { type: "button", onClick: () => handleRemoveCategory(idx), className: "p-1 text-destructive hover:bg-destructive/10 rounded", title: "Remove category", children: _jsx(Trash2, { className: "h-4 w-4" }) })] }, idx))), _jsxs("div", { className: "flex gap-2", children: [_jsx(Input, { value: newCategory, onChange: (e) => setNewCategory(e.target.value), placeholder: "Add a category..." }), _jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: handleAddCategory, children: _jsx(Plus, { className: "h-4 w-4" }) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "block text-xs font-medium text-muted-foreground", children: "Add Multiple Categories" }), _jsx("textarea", { value: bulkCategories, onChange: (e) => setBulkCategories(e.target.value), placeholder: "Paste categories here, separated by commas or new lines...", className: "w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px]" }), _jsxs(Button, { type: "button", variant: "outline", size: "sm", onClick: handleAddBulkCategories, disabled: !bulkCategories.trim(), className: "w-full", children: [_jsx(ListPlus, { className: "h-4 w-4 mr-2" }), "Add Multiple Categories"] })] })] }), _jsxs("p", { className: "text-xs text-muted-foreground", children: [categories.length, " categor", categories.length === 1 ? 'y' : 'ies', " defined. These become columns in Inventory & Excel."] })] }), _jsxs(DialogFooter, { children: [_jsx(Button, { type: "button", variant: "outline", onClick: () => onOpenChange(false), disabled: isPending, children: "Cancel" }), _jsx(Button, { type: "submit", disabled: isPending, children: isPending ? 'Creating...' : 'Create Project' })] })] })] }) }));
}
