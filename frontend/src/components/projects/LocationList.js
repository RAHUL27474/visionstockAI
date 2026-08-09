import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Search, Plus, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useCreateLocation, useUpdateLocation, useDeleteLocation, useLocations } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
export function LocationList({ projectId, selectedLocation, onSelectLocation }) {
    const { data: locations = [], isLoading, refetch } = useLocations(projectId);
    const [searchTerm, setSearchTerm] = useState('');
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editingLocation, setEditingLocation] = useState(null);
    const [editName, setEditName] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [deletingLocation, setDeletingLocation] = useState(null);
    const filteredLocations = locations.filter((loc) => loc.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const { mutate: createLocationM } = useCreateLocation();
    const { mutate: updateLocationM } = useUpdateLocation();
    const { mutate: deleteLocationM } = useDeleteLocation();
    const handleAddLocation = () => {
        const name = prompt('Location Name:');
        if (name && name.trim()) {
            createLocationM({ projectId, name: name.trim(), description: undefined });
        }
    };
    const handleEdit = (location) => {
        setEditingLocation(location);
        setEditName(location.name);
        setEditDescription(location.description || '');
        setEditModalOpen(true);
    };
    const handleSaveEdit = async () => {
        if (!editingLocation || !editName.trim())
            return;
        updateLocationM({ projectId, locationId: editingLocation.id, updates: { name: editName.trim(), description: editDescription.trim() } });
        setEditModalOpen(false);
    };
    const handleDelete = (location) => {
        setDeletingLocation(location);
        setDeleteModalOpen(true);
    };
    const confirmDelete = async () => {
        if (!deletingLocation)
            return;
        deleteLocationM({ projectId, locationId: deletingLocation.id });
        setDeleteModalOpen(false);
    };
    return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "text-xl font-semibold", children: "Locations" }), _jsxs(Button, { size: "sm", onClick: handleAddLocation, children: [_jsx(Plus, { className: "h-4 w-4 mr-2" }), "Add Location"] })] }), _jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" }), _jsx(Input, { placeholder: "Search locations...", value: searchTerm, onChange: (e) => setSearchTerm(e.target.value), className: "pl-10" })] }), isLoading ? (_jsx("div", { className: "space-y-2", children: Array.from({ length: 5 }).map((_, i) => (_jsx("div", { className: "h-14 bg-muted rounded animate-pulse" }, i))) })) : filteredLocations.length === 0 ? (_jsxs(Card, { className: "p-6 text-center", children: [_jsx(MapPin, { className: "h-8 w-8 text-muted-foreground/50 mx-auto mb-2" }), _jsx("p", { className: "text-muted-foreground", children: "No locations found." })] })) : (filteredLocations.map((location) => (_jsxs(motion.div, { initial: { opacity: 0, x: -20 }, animate: { opacity: 1, x: 0 }, className: cn('border rounded-lg p-3 flex items-center justify-between cursor-pointer transition-all', selectedLocation?.id === location.id
                    ? 'border-primary bg-primary/5'
                    : 'hover:bg-accent/50'), onClick: () => onSelectLocation(location), children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx(MapPin, { className: "h-5 w-5 text-primary" }), _jsxs("div", { children: [_jsx("h3", { className: "font-medium", children: location.name }), location.description && (_jsx("p", { className: "text-sm text-muted-foreground", children: location.description }))] })] }), _jsxs("div", { className: "flex items-center gap-2", onClick: (e) => e.stopPropagation(), children: [_jsxs("span", { className: cn('text-xs px-2 py-1 rounded-full', location.is_scanned
                                    ? 'bg-green-500/10 text-green-500'
                                    : 'bg-yellow-500/10 text-yellow-500'), children: [location.scan_count, " scan", location.scan_count !== 1 ? 's' : ''] }), _jsx(Button, { variant: "ghost", size: "sm", onClick: () => handleEdit(location), title: "Edit location", children: _jsx(Edit, { className: "h-3 w-3" }) }), _jsx(Button, { variant: "ghost", size: "sm", onClick: () => handleDelete(location), title: "Delete location", children: _jsx(Trash2, { className: "h-3 w-3 text-destructive" }) })] })] }, location.id)))), _jsx(Dialog, { open: editModalOpen, onOpenChange: setEditModalOpen, children: _jsxs(DialogContent, { children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: "Edit Location" }), _jsx(DialogDescription, { children: "Update location details." })] }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-sm font-medium mb-1", children: "Name" }), _jsx(Input, { value: editName, onChange: (e) => setEditName(e.target.value) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-sm font-medium mb-1", children: "Description" }), _jsx(Input, { value: editDescription, onChange: (e) => setEditDescription(e.target.value) })] })] }), _jsxs(DialogFooter, { children: [_jsx(Button, { variant: "outline", onClick: () => setEditModalOpen(false), children: "Cancel" }), _jsx(Button, { onClick: handleSaveEdit, children: "Save" })] })] }) }), _jsx(Dialog, { open: deleteModalOpen, onOpenChange: setDeleteModalOpen, children: _jsxs(DialogContent, { children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: "Delete Location" }), _jsxs(DialogDescription, { children: ["Are you sure you want to delete \"", deletingLocation?.name, "\"? All scan data for this location will be lost."] })] }), _jsxs(DialogFooter, { children: [_jsx(Button, { variant: "outline", onClick: () => setDeleteModalOpen(false), children: "Cancel" }), _jsx(Button, { variant: "destructive", onClick: confirmDelete, children: "Delete" })] })] }) })] }));
}
