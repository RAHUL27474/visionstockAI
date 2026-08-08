import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Search, Plus, Edit, Trash2, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useCreateLocation, useUpdateLocation, useDeleteLocation, useLocations } from '@/hooks/useAuth';
import type { Location } from '@/types';
import { cn } from '@/lib/utils';

interface LocationListProps {
  projectId: number;
  selectedLocation: Location | null;
  onSelectLocation: (location: Location | null) => void;
}

export function LocationList({ projectId, selectedLocation, onSelectLocation }: LocationListProps) {
  const { data: locations = [], isLoading, refetch } = useLocations(projectId);
  const [searchTerm, setSearchTerm] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingLocation, setDeletingLocation] = useState<Location | null>(null);

  const filteredLocations = locations.filter((loc) =>
    loc.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const { mutate: createLocationM } = useCreateLocation();
  const { mutate: updateLocationM } = useUpdateLocation();
  const { mutate: deleteLocationM } = useDeleteLocation();

  const handleAddLocation = () => {
    const name = prompt('Location Name:');
    if (name && name.trim()) {
      createLocationM({ projectId, name: name.trim(), description: undefined });
    }
  };

  const handleEdit = (location: Location) => {
    setEditingLocation(location);
    setEditName(location.name);
    setEditDescription(location.description || '');
    setEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingLocation || !editName.trim()) return;
    updateLocationM({ projectId, locationId: editingLocation.id, updates: { name: editName.trim(), description: editDescription.trim() } });
    setEditModalOpen(false);
  };

  const handleDelete = (location: Location) => {
    setDeletingLocation(location);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingLocation) return;
    deleteLocationM({ projectId, locationId: deletingLocation.id });
    setDeleteModalOpen(false);
  };


  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Locations</h2>
        <Button size="sm" onClick={handleAddLocation}>
          <Plus className="h-4 w-4 mr-2" />
          Add Location
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search locations..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 bg-muted rounded animate-pulse" />
          ))}
        </div>
      ) : filteredLocations.length === 0 ? (
        <Card className="p-6 text-center">
          <MapPin className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
          <p className="text-muted-foreground">No locations found.</p>
        </Card>
      ) : (
        filteredLocations.map((location) => (
          <motion.div
            key={location.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className={cn(
              'border rounded-lg p-3 flex items-center justify-between cursor-pointer transition-all',
              selectedLocation?.id === location.id
                ? 'border-primary bg-primary/5'
                : 'hover:bg-accent/50'
            )}
            onClick={() => onSelectLocation(location)}
          >
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-primary" />
              <div>
                <h3 className="font-medium">{location.name}</h3>
                {location.description && (
                  <p className="text-sm text-muted-foreground">{location.description}</p>
                )}
              </div>
            </div>
            <div
              className="flex items-center gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <span
                className={cn(
                  'text-xs px-2 py-1 rounded-full',
                  location.is_scanned
                    ? 'bg-green-500/10 text-green-500'
                    : 'bg-yellow-500/10 text-yellow-500'
                )}
              >
                {location.scan_count} scan{location.scan_count !== 1 ? 's' : ''}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleEdit(location)}
                title="Edit location"
              >
                <Edit className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(location)}
                title="Delete location"
              >
                <Trash2 className="h-3 w-3 text-destructive" />
              </Button>
            </div>
          </motion.div>
        ))
      )}

      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Location</DialogTitle>
            <DialogDescription>Update location details.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <Input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Location</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deletingLocation?.name}"? All scan data for this location will be lost.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
