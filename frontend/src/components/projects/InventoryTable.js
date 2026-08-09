import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
export function InventoryTable({ inventory, isLoading }) {
    const [searchTerm, setSearchTerm] = useState('');
    if (isLoading) {
        return (_jsx("div", { className: "space-y-4", children: Array.from({ length: 5 }).map((_, i) => (_jsx("div", { className: "h-12 bg-muted rounded animate-pulse" }, i))) }));
    }
    if (!inventory) {
        return (_jsx(Card, { className: "p-8 text-center", children: _jsx("p", { className: "text-muted-foreground", children: "No inventory data available yet." }) }));
    }
    const { object_names, locations } = inventory;
    const columns = ['Location', 'Scanned', 'Scans', 'Total Items', 'Last Updated', ...object_names];
    const filtered = locations.filter((loc) => loc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        object_names.some((obj) => String(loc[obj] || 0).includes(searchTerm)));
    return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "relative max-w-md", children: [_jsx(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" }), _jsx(Input, { placeholder: "Search inventory...", value: searchTerm, onChange: (e) => setSearchTerm(e.target.value), className: "pl-10" })] }), _jsx("div", { className: "overflow-x-auto border rounded-lg", children: _jsxs("table", { className: "w-full border-collapse text-sm", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-muted/50", children: columns.map((col) => (_jsx("th", { className: "border p-3 text-left font-medium", children: col }, col))) }) }), _jsx("tbody", { children: filtered.length === 0 ? (_jsx("tr", { children: _jsx("td", { colSpan: columns.length, className: "border p-4 text-center text-muted-foreground", children: "No locations found." }) })) : (filtered.map((loc) => (_jsxs("tr", { className: "hover:bg-muted/30", children: [_jsx("td", { className: "border p-3 font-medium", children: loc.name }), _jsx("td", { className: "border p-3", children: _jsx("span", { className: cn('text-xs px-2 py-1 rounded-full', loc.is_scanned
                                                ? 'bg-green-500/10 text-green-500'
                                                : 'bg-yellow-500/10 text-yellow-500'), children: loc.is_scanned ? 'Yes' : 'No' }) }), _jsx("td", { className: "border p-3", children: loc.scan_count }), _jsx("td", { className: "border p-3", children: loc.total_items }), _jsx("td", { className: "border p-3", children: loc.last_scanned_at ? new Date(loc.last_scanned_at).toLocaleDateString() : '—' }), object_names.map((obj) => (_jsx("td", { className: "border p-3", children: loc[obj] ?? 0 }, obj)))] }, loc.id)))) })] }) })] }));
}
