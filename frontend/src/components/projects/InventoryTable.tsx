import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useState } from 'react';
import type { InventoryResponse } from '@/types';
import { cn } from '@/lib/utils';

interface InventoryTableProps {
  inventory: InventoryResponse | undefined;
  isLoading: boolean;
}

export function InventoryTable({ inventory, isLoading }: InventoryTableProps) {
  const [searchTerm, setSearchTerm] = useState('');

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-12 bg-muted rounded animate-pulse" />
        ))}
      </div>
    );
  }

  if (!inventory) {
    return (
      <Card className="p-8 text-center">
        <p className="text-muted-foreground">No inventory data available yet.</p>
      </Card>
    );
  }

  const { object_names, locations } = inventory;
  const columns = ['Location', 'Scanned', 'Scans', 'Total Items', 'Last Updated', ...object_names];

  const filtered = locations.filter(
    (loc) =>
      loc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      object_names.some((obj) => String(loc[obj] || 0).includes(searchTerm))
  );

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search inventory..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted/50">
              {columns.map((col) => (
                <th key={col} className="border p-3 text-left font-medium">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="border p-4 text-center text-muted-foreground">
                  No locations found.
                </td>
              </tr>
            ) : (
              filtered.map((loc) => (
                <tr key={loc.id} className="hover:bg-muted/30">
                  <td className="border p-3 font-medium">{loc.name}</td>
                  <td className="border p-3">
                    <span
                      className={cn(
                        'text-xs px-2 py-1 rounded-full',
                        loc.is_scanned
                          ? 'bg-green-500/10 text-green-500'
                          : 'bg-yellow-500/10 text-yellow-500'
                      )}
                    >
                      {loc.is_scanned ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="border p-3">{loc.scan_count}</td>
                  <td className="border p-3">{loc.total_items}</td>
                  <td className="border p-3">{loc.last_scanned_at ? new Date(loc.last_scanned_at).toLocaleDateString() : '—'}</td>
                  {object_names.map((obj) => (
                    <td key={obj} className="border p-3">
                      {loc[obj] ?? 0}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
