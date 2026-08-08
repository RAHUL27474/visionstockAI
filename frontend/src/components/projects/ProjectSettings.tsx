import { useState } from 'react';
import { Save, Trash2, Loader2, FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useUpdateProject, useDeleteProject } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';
import type { Project } from '@/types';

interface ProjectSettingsProps {
  project: Project;
}

const ICON_PRESETS = [
  'FolderOpen', 'Package', 'Box', 'Warehouse', 'MapPin', 'Clipboard', 'Layers',
  'BarChart3', 'Database', 'Truck', 'Building', 'Home', 'Grid3X3', 'Tag',
];

export function ProjectSettings({ project }: ProjectSettingsProps) {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description || '');
  const [icon, setIcon] = useState(project.icon || 'FolderOpen');
  const [categories, setCategories] = useState<string[]>(project.asset_categories || []);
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

  const handleRemoveCategory = (idx: number) => {
    setCategories(categories.filter((_, i) => i !== idx));
  };

  const handleSave = () => {
    if (!name.trim()) {
      setError('Project name is required');
      return;
    }
    setError('');
    setSaving(true);
    updateProject(
      { projectId: project.id, updates: { name: name.trim(), description: description.trim() || undefined, icon, asset_categories: categories } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['projects', project.id] });
          setSaving(false);
        },
        onError: () => {
          setSaving(false);
        },
      }
    );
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Project Settings</h2>
        <p className="text-sm text-muted-foreground">Manage project details, asset categories, and icon.</p>
      </div>

      {error && (
        <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-md text-sm">{error}</div>
      )}

      <Card className="p-6 space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium">Project Name *</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium">Description</label>
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Project description..."
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium">Project Icon</label>
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-primary/10">
              <FolderOpen className="h-6 w-6 text-primary" />
            </div>
            <div className="grid grid-cols-7 gap-2 max-w-md">
              {ICON_PRESETS.map((iconName) => (
                <button
                  key={iconName}
                  type="button"
                  onClick={() => setIcon(iconName)}
                  className={`p-2 rounded border-2 flex items-center justify-center ${
                    icon === iconName
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:border-accent'
                  }`}
                  title={iconName}
                >
                  <FolderOpen className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium">Asset Categories *</label>
          <div className="space-y-2">
            {categories.map((cat, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  value={cat}
                  onChange={(e) => {
                    const newCats = [...categories];
                    newCats[idx] = e.target.value;
                    setCategories(newCats);
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveCategory(idx)}
                >
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              </div>
            ))}
            <div className="flex gap-2">
              <Input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Add a category..."
              />
              <Button type="button" variant="outline" size="sm" onClick={handleAddCategory}>
                +
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {categories.length} categor{categories.length === 1 ? 'y' : 'ies'} defined.
          </p>
        </div>
      </Card>

      <div className="flex justify-between">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving...</> : <><Save className="h-4 w-4 mr-2" />Save Changes</>}
        </Button>
        <Button variant="destructive" onClick={() => setShowDeleteModal(true)}>
          <Trash2 className="h-4 w-4 mr-2" />
          Delete Project
        </Button>
      </div>

      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Project</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{project.name}"? This action cannot be undone.
              All locations, scans, and inventory data will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete Project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
