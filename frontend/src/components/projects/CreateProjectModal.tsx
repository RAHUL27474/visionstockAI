import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Plus, Trash2, FolderOpen, ListPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useCreateProject } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';

const ICON_OPTIONS = [
  'FolderOpen', 'Package', 'Box', 'Warehouse', 'MapPin', 'Clipboard', 'Layers',
  'BarChart3', 'Database', 'Truck', 'Building', 'Home', 'Grid3X3', 'Tag',
];

interface CreateProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateProjectModal({ open, onOpenChange }: CreateProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('FolderOpen');
  const [categories, setCategories] = useState<string[]>(['Chair', 'Table', 'Monitor', 'CPU', 'Printer', 'Fan']);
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

  const handleRemoveCategory = (idx: number) => {
    setCategories(categories.filter((_, i) => i !== idx));
  };

  const handleIconSelect = (iconName: string) => {
    setIcon(iconName);
  };

  const handleSubmit = (e: React.FormEvent) => {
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

    createProject(
      { name: trimmedName, description: description.trim() || undefined, icon, asset_categories: trimmedCategories },
      {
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
        onError: (err: any) => {
          setError(err?.response?.data?.detail || 'Failed to create project');
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Project</DialogTitle>
          <DialogDescription>Define your asset audit project with categories.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-md text-sm">{error}</div>
          )}

          <div className="space-y-2">
            <label className="block text-sm font-medium">Project Name *</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Office Asset Audit"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">Description</label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of this project..."
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">Project Icon</label>
            <div className="grid grid-cols-7 gap-2">
              {ICON_OPTIONS.map((iconName) => (
                <button
                  key={iconName}
                  type="button"
                  onClick={() => handleIconSelect(iconName)}
                  className={`p-3 rounded-lg border-2 flex flex-col items-center gap-1 ${
                    icon === iconName
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:border-accent'
                  }`}
                >
                  <FolderOpen className="h-5 w-5" />
                  <span className="text-xs truncate">{iconName}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">Asset Categories *</label>
            <div className="space-y-2">
              {categories.map((cat, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input value={cat} onChange={(e) => {
                    const newCats = [...categories];
                    newCats[idx] = e.target.value;
                    setCategories(newCats);
                  }} />
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory(idx)}
                    className="p-1 text-destructive hover:bg-destructive/10 rounded"
                    title="Remove category"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <Input
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="Add a category..."
                />
                <Button type="button" variant="outline" size="sm" onClick={handleAddCategory}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-muted-foreground">Add Multiple Categories</label>
                <textarea
                  value={bulkCategories}
                  onChange={(e) => setBulkCategories(e.target.value)}
                  placeholder="Paste categories here, separated by commas or new lines..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px]"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddBulkCategories}
                  disabled={!bulkCategories.trim()}
                  className="w-full"
                >
                  <ListPlus className="h-4 w-4 mr-2" />
                  Add Multiple Categories
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {categories.length} categor{categories.length === 1 ? 'y' : 'ies'} defined. These become columns in Inventory & Excel.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Creating...' : 'Create Project'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
