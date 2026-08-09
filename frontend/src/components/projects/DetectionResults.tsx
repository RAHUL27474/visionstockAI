import { useState, useEffect, useCallback } from 'react';
import { CheckCircle, AlertTriangle, Save, RefreshCw, ImageIcon, Eye, EyeOff, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { ScanResultDetail, DetectionObject } from '@/types';
import { useSaveScan } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';

interface DetectionResultsProps {
  projectId: number;
  scanId: number;
  scanResult: ScanResultDetail | null;
  scanImages: Array<{ path: string; filename: string; url: string }>;
  onSaved: () => void;
}

const LOW_CONFIDENCE_THRESHOLD = 0.60;
const MEDIUM_CONFIDENCE_THRESHOLD = 0.80;

const BBOX_COLORS = [
  '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6',
  '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
];

function getBBoxColor(label: string) {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = label.charCodeAt(i) + ((hash << 5) - hash);
  }
  return BBOX_COLORS[Math.abs(hash) % BBOX_COLORS.length];
}

function ConfidenceBadge({ confidence }: { confidence: number }) {
  if (confidence >= MEDIUM_CONFIDENCE_THRESHOLD) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle className="h-3 w-3" />
        {Math.round(confidence * 100)}%
      </span>
    );
  }
  if (confidence >= LOW_CONFIDENCE_THRESHOLD) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
        <AlertTriangle className="h-3 w-3" />
        {Math.round(confidence * 100)}%
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
      <AlertTriangle className="h-3 w-3" />
      Review Required
    </span>
  );
}

export function DetectionResults({ projectId, scanId, scanResult, scanImages, onSaved }: DetectionResultsProps) {
  const [objects, setObjects] = useState<DetectionObject[]>([]);
  const [saving, setSaving] = useState(false);
  const [selectedImageIdx, setSelectedImageIdx] = useState<number>(0);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [showBBoxes, setShowBBoxes] = useState(true);
  const [viewingBBoxId, setViewingBBoxId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { mutate: saveScan } = useSaveScan();

  useEffect(() => {
    if (scanResult) {
      setObjects(scanResult.objects.map((o) => ({ ...o })));
    }
  }, [scanResult]);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
  };

  const handleIncrement = useCallback((id: number) => {
    setObjects((prev) => prev.map((o) =>
      o.id === id ? { ...o, count: o.count + 1, is_manually_corrected: true } : o
    ));
  }, []);

  const handleDecrement = useCallback((id: number) => {
    setObjects((prev) => prev.map((o) =>
      o.id === id ? { ...o, count: Math.max(0, o.count - 1), is_manually_corrected: true } : o
    ));
  }, []);

  const handleDirectEdit = useCallback((id: number, value: string) => {
    const num = parseInt(value, 10);
    if (!isNaN(num) && num >= 0) {
      setObjects((prev) => prev.map((o) =>
        o.id === id ? { ...o, count: num, is_manually_corrected: true } : o
      ));
    }
  }, []);

  const handleVerify = useCallback((id: number) => {
    setObjects((prev) => prev.map((o) =>
      o.id === id ? { ...o, verified: true } : o
    ));
  }, []);

  const handleVerifyAll = useCallback(() => {
    setObjects((prev) => prev.map((o) => ({ ...o, verified: true })));
  }, []);

  const handleSave = () => {
    if (!objects.length) return;
    setSaving(true);
    const payload = objects.map((o) => ({
      id: o.id,
      object_name: o.object_name,
      count: o.count,
      confidence: o.confidence,
      is_manually_corrected: o.is_manually_corrected,
      ai_count: o.ai_count ?? o.count,
      final_count: o.count,
      verified: o.verified ?? false,
      bounding_boxes: o.bounding_boxes ?? [],
    }));
    saveScan(
      { projectId, scanId, results: payload },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['scans', scanId, 'results'] });
          queryClient.invalidateQueries({ queryKey: ['projects', projectId] });
          queryClient.invalidateQueries({ queryKey: ['projects', projectId, 'locations'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] });
          queryClient.invalidateQueries({ queryKey: ['projects', projectId, 'recent-scan'] });
          queryClient.invalidateQueries({ queryKey: ['projects', projectId, 'inventory'] });
          queryClient.invalidateQueries({ queryKey: ['projects', projectId, 'history'] });
          setSaving(false);
          onSaved();
        },
        onError: () => {
          setSaving(false);
        },
      }
    );
  };

  if (!scanResult) {
    return null;
  }

  const currentImage = scanImages[selectedImageIdx];
  const allBBoxes = objects.flatMap((obj) =>
    (obj.bounding_boxes ?? []).map((bbox, idx) => ({
      ...bbox,
      label: obj.object_name,
      confidence: obj.confidence,
      color: getBBoxColor(obj.object_name),
      id: `${obj.id}-${idx}`,
    }))
  );

  const totalDetected = objects.reduce((sum, o) => sum + o.count, 0);
  const avgConfidence = objects.length > 0
    ? objects.reduce((sum, o) => sum + o.confidence, 0) / objects.length
    : 0;
  const needsReviewCount = objects.filter((o) => o.confidence < LOW_CONFIDENCE_THRESHOLD).length;
  const verifiedCount = objects.filter((o) => o.verified).length;

  const highlightBBox = (objId: number) => {
    const bbox = allBBoxes.find((b) => b.id.startsWith(`${objId}-`));
    setViewingBBoxId(bbox ? bbox.id : null);
  };

  return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Detection Results</h3>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
              {totalDetected} objects detected across {objects.length} categories
              {scanImages.length > 1 && ` from ${scanImages.length} images`}
            </p>
            {scanResult.detection_provider && (
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Provider: <span className="font-medium">{scanResult.detection_provider}</span>
                {scanResult.model && <span> / Model: <span className="font-medium">{scanResult.model}</span></span>}
              </p>
            )}
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <div className="text-left sm:text-right">
              <p className="text-xs text-gray-500 dark:text-gray-400">Trust Score</p>
              <p className="font-bold text-xl sm:text-2xl text-gray-900 dark:text-gray-100">{Math.round(scanResult.trust_score)} / 100</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleVerifyAll} disabled={objects.length === 0} className="w-full sm:w-auto">
              <CheckCircle className="h-4 w-4 mr-1" />
              Verify All
            </Button>
            <Button variant="default" size="sm" onClick={handleSave} disabled={saving || objects.length === 0} className="w-full sm:w-auto">
              {saving ? <><RefreshCw className="h-4 w-4 mr-1 animate-spin" />Saving...</> : <><Save className="h-4 w-4 mr-1" />Save Scan</>}
            </Button>
          </div>
        </div>

      {scanImages.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Uploaded Images ({scanImages.length})
            </h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowBBoxes(!showBBoxes)}
              className="h-8"
            >
              {showBBoxes ? <EyeOff className="h-4 w-4 mr-1" /> : <Eye className="h-4 w-4 mr-1" />}
              {showBBoxes ? 'Hide' : 'Show'} Boxes
            </Button>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-2">
            {scanImages.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => { setSelectedImageIdx(idx); setImageDimensions(null); setViewingBBoxId(null); }}
                className={cn(
                  'relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all hover:scale-105',
                  selectedImageIdx === idx ? 'border-blue-500 shadow-md' : 'border-gray-200 dark:border-gray-700 opacity-70 hover:opacity-100'
                )}
              >
                <img src={img.url} alt={img.filename} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <span className="text-white text-xs font-bold">{idx + 1}</span>
                </div>
              </button>
            ))}
          </div>

          {currentImage && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <ImageIcon className="h-4 w-4" />
                <span>{currentImage.filename}</span>
                {imageDimensions && <span className="text-xs text-gray-400">({imageDimensions.width} x {imageDimensions.height})</span>}
              </div>

              <div className="relative inline-block max-w-full border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden bg-gray-50 dark:bg-gray-900">
                <img
                  src={currentImage.url}
                  alt={currentImage.filename}
                  className="max-w-full max-h-[420px] block mx-auto"
                  style={{ display: 'block' }}
                  onLoad={handleImageLoad}
                />
                {showBBoxes && imageDimensions && allBBoxes.map((bbox) => {
                  const imgW = imageDimensions.width;
                  const imgH = imageDimensions.height;
                  const left = (bbox.xmin / imgW) * 100;
                  const top = (bbox.ymin / imgH) * 100;
                  const width = ((bbox.xmax - bbox.xmin) / imgW) * 100;
                  const height = ((bbox.ymax - bbox.ymin) / imgH) * 100;
                  const isHighlighted = viewingBBoxId === bbox.id;
                  return (
                    <div
                      key={bbox.id}
                      className={cn(
                        'absolute border-2 rounded pointer-events-none transition-all',
                        isHighlighted ? 'z-20 border-white shadow-lg' : 'z-10'
                      )}
                      style={{
                        left: `${left}%`,
                        top: `${top}%`,
                        width: `${width}%`,
                        height: `${height}%`,
                        borderColor: isHighlighted ? '#ffffff' : bbox.color,
                        backgroundColor: isHighlighted ? `${bbox.color}40` : `${bbox.color}15`,
                      }}
                    >
                      <span
                        className="absolute -top-5 left-0 px-1.5 py-0.5 rounded text-xs font-bold text-white whitespace-nowrap shadow-sm"
                        style={{ backgroundColor: bbox.color }}
                      >
                        {bbox.label} {Math.round(bbox.confidence * 100)}%
                      </span>
                    </div>
                  );
                })}
              </div>

              {allBBoxes.length > 0 && (
                <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 flex-wrap">
                  <span className="font-medium">Legend:</span>
                  {[...new Set(objects.map((o) => o.object_name))].map((name) => (
                    <span key={name} className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-sm border-2" style={{ borderColor: getBBoxColor(name), backgroundColor: `${getBBoxColor(name)}30` }} />
                      {name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wider">
            Detected Assets ({objects.length})
          </h4>
          <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
            <span>Avg confidence: <span className="font-medium text-gray-700 dark:text-gray-300">{Math.round(avgConfidence * 100)}%</span></span>
            <span>Review: <span className="font-medium text-red-600 dark:text-red-400">{needsReviewCount}</span></span>
            <span>Verified: <span className="font-medium text-emerald-600 dark:text-emerald-400">{verifiedCount}</span></span>
          </div>
        </div>

        {objects.length === 0 ? (
          <div className="text-center py-16 text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700">
            <Eye className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium text-gray-900 dark:text-gray-100">No objects detected</p>
            <p className="text-sm mt-1">Try uploading clearer images or adjusting the confidence threshold.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            {objects.map((obj) => {
              const isLowConfidence = obj.confidence < LOW_CONFIDENCE_THRESHOLD;
              const isMediumConfidence = obj.confidence >= LOW_CONFIDENCE_THRESHOLD && obj.confidence < MEDIUM_CONFIDENCE_THRESHOLD;
              const bboxCount = obj.bounding_boxes?.length ?? 0;
              return (
                <div
                  key={obj.id}
                  className={cn(
                    'rounded-xl border p-3 md:p-4 space-y-2 md:space-y-3 transition-all duration-200',
                    '!bg-[#1f2937] dark:!bg-[#111827]',
                    '!border-[#374151] dark:!border-[#374151]',
                    'shadow-sm hover:shadow-lg hover:-translate-y-0.5',
                    viewingBBoxId?.startsWith(`${obj.id}-`) && 'ring-2 ring-blue-500'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-sm border-2 flex-shrink-0"
                        style={{ borderColor: getBBoxColor(obj.object_name), backgroundColor: `${getBBoxColor(obj.object_name)}30` }}
                      />
                      <h4 className="font-semibold !text-white dark:!text-gray-100">{obj.object_name}</h4>
                    </div>
                    <ConfidenceBadge confidence={obj.confidence} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-3xl font-bold !text-white dark:!text-gray-100 tracking-tight">{obj.count}</p>
                      <p className="text-xs !text-gray-400 dark:!text-gray-500 mt-0.5">Detected count</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDecrement(obj.id)}
                        className="w-10 h-10 md:w-9 md:h-9 flex items-center justify-center !border-[#4b5563] dark:!border-[#4b5563] rounded-lg hover:!bg-[#374151] transition-colors font-bold !text-gray-200"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={0}
                        value={obj.count}
                        onChange={(e) => handleDirectEdit(obj.id, e.target.value)}
                        className="w-14 md:w-14 text-center !border-[#4b5563] dark:!border-[#4b5563] rounded-lg px-2 py-1.5 md:py-1.5 text-sm font-semibold !text-white !bg-[#111827] dark:!bg-[#1f2937]"
                      />
                      <button
                        type="button"
                        onClick={() => handleIncrement(obj.id)}
                        className="w-10 h-10 md:w-9 md:h-9 flex items-center justify-center !border-[#4b5563] dark:!border-[#4b5563] rounded-lg hover:!bg-[#374151] transition-colors font-bold !text-gray-200"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isLowConfidence ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded-md">
                        <AlertTriangle className="h-3 w-3" />
                        Needs Review
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-1 rounded-md">
                        <CheckCircle className="h-3 w-3" />
                        High Confidence
                      </span>
                    )}
                    {obj.is_manually_corrected && (
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        (AI: {obj.ai_count ?? obj.count})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t !border-[#374151] dark:!border-[#374151]">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs flex-1"
                      onClick={() => highlightBBox(obj.id)}
                    >
                      <Maximize2 className="h-3 w-3 mr-1" />
                      View Detection
                    </Button>
                    <Button
                      variant={obj.verified ? "default" : "outline"}
                      size="sm"
                      className="h-8 text-xs flex-1"
                      onClick={() => handleVerify(obj.id)}
                    >
                      <CheckCircle className="h-3 w-3 mr-1" />
                      {obj.verified ? 'Verified' : 'Verify'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Card className="p-4 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Summary</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{totalDetected}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Total Objects</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{needsReviewCount}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Requiring Review</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{verifiedCount}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Verified</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{Math.round(avgConfidence * 100)}%</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Avg Confidence</p>
          </div>
        </div>
      </Card>
    </div>
  );
}