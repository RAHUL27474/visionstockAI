import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Search, History as HistoryIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { useState } from 'react';
import type { HistoryEntry, DetectionObject } from '@/types';
import { cn } from '@/lib/utils';

interface HistoryViewProps {
  history: HistoryEntry[] | undefined;
  isLoading: boolean;
}

interface ScanHistoryDetail {
  scan_id: number;
  location_name: string;
  created_at?: string;
  processed_at?: string;
  objects: DetectionObject[];
  total_objects: number;
  trust_score: number;
}

export function HistoryView({ history, isLoading }: HistoryViewProps) {
  return (
    <div className="space-y-6">
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded animate-pulse" />
          ))}
        </div>
      ) : !history || history.length === 0 ? (
        <Card className="p-8 text-center">
          <HistoryIcon className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
          <p className="text-muted-foreground">No scan history yet.</p>
        </Card>
      ) : (
        <div className="space-y-6">
          {history.map((entry) => (
            <Card key={entry.scan_id} className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-medium">{entry.location_name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {entry.created_at
                      ? new Date(entry.created_at).toLocaleString()
                      : '—'}
                  </p>
                </div>
                <span
                  className={cn(
                    'text-xs px-2 py-1 rounded-full',
                    entry.status === 'completed'
                      ? 'bg-green-500/10 text-green-500'
                      : 'bg-yellow-500/10 text-yellow-500'
                  )}
                >
                  {entry.status}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold">{entry.total_objects}</p>
                  <p className="text-xs text-muted-foreground">Objects</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">{Math.round(entry.avg_confidence * 100)}%</p>
                  <p className="text-xs text-muted-foreground">Avg Confidence</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">{Math.round(entry.trust_score)}</p>
                  <p className="text-xs text-muted-foreground">Trust Score</p>
                </div>
                <div>
                  {entry.processed_at ? (
                    <p className="text-sm">Processed</p>
                  ) : (
                    <p className="text-sm text-muted-foreground">Pending</p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
