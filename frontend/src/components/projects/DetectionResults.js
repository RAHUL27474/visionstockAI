import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useCallback } from 'react';
import { CheckCircle, AlertTriangle, Save, RefreshCw, ImageIcon, Eye, EyeOff, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useSaveScan } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';
const LOW_CONFIDENCE_THRESHOLD = 0.60;
const MEDIUM_CONFIDENCE_THRESHOLD = 0.80;
const BBOX_COLORS = [
    '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6',
    '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
];
function getBBoxColor(label) {
    let hash = 0;
    for (let i = 0; i < label.length; i++) {
        hash = label.charCodeAt(i) + ((hash << 5) - hash);
    }
    return BBOX_COLORS[Math.abs(hash) % BBOX_COLORS.length];
}
function ConfidenceBadge({ confidence }) {
    if (confidence >= MEDIUM_CONFIDENCE_THRESHOLD) {
        return (_jsxs("span", { className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200", children: [_jsx(CheckCircle, { className: "h-3 w-3" }), Math.round(confidence * 100), "%"] }));
    }
    if (confidence >= LOW_CONFIDENCE_THRESHOLD) {
        return (_jsxs("span", { className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200", children: [_jsx(AlertTriangle, { className: "h-3 w-3" }), Math.round(confidence * 100), "%"] }));
    }
    return (_jsxs("span", { className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200", children: [_jsx(AlertTriangle, { className: "h-3 w-3" }), "Review Required"] }));
}
export function DetectionResults({ projectId, scanId, scanResult, scanImages, onSaved }) {
    const [objects, setObjects] = useState([]);
    const [saving, setSaving] = useState(false);
    const [selectedImageIdx, setSelectedImageIdx] = useState(0);
    const [imageDimensions, setImageDimensions] = useState(null);
    const [showBBoxes, setShowBBoxes] = useState(true);
    const [viewingBBoxId, setViewingBBoxId] = useState(null);
    const queryClient = useQueryClient();
    const { mutate: saveScan } = useSaveScan();
    useEffect(() => {
        if (scanResult) {
            setObjects(scanResult.objects.map((o) => ({ ...o })));
        }
    }, [scanResult]);
    const handleImageLoad = (e) => {
        const img = e.currentTarget;
        setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    };
    const handleIncrement = useCallback((id) => {
        setObjects((prev) => prev.map((o) => o.id === id ? { ...o, count: o.count + 1, is_manually_corrected: true } : o));
    }, []);
    const handleDecrement = useCallback((id) => {
        setObjects((prev) => prev.map((o) => o.id === id ? { ...o, count: Math.max(0, o.count - 1), is_manually_corrected: true } : o));
    }, []);
    const handleDirectEdit = useCallback((id, value) => {
        const num = parseInt(value, 10);
        if (!isNaN(num) && num >= 0) {
            setObjects((prev) => prev.map((o) => o.id === id ? { ...o, count: num, is_manually_corrected: true } : o));
        }
    }, []);
    const handleVerify = useCallback((id) => {
        setObjects((prev) => prev.map((o) => o.id === id ? { ...o, verified: true } : o));
    }, []);
    const handleVerifyAll = useCallback(() => {
        setObjects((prev) => prev.map((o) => ({ ...o, verified: true })));
    }, []);
    const handleSave = () => {
        if (!objects.length)
            return;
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
        saveScan({ projectId, scanId, results: payload }, {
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
        });
    };
    if (!scanResult) {
        return null;
    }
    const currentImage = scanImages[selectedImageIdx];
    const allBBoxes = objects.flatMap((obj) => (obj.bounding_boxes ?? []).map((bbox, idx) => ({
        ...bbox,
        label: obj.object_name,
        confidence: obj.confidence,
        color: getBBoxColor(obj.object_name),
        id: `${obj.id}-${idx}`,
    })));
    const totalDetected = objects.reduce((sum, o) => sum + o.count, 0);
    const avgConfidence = objects.length > 0
        ? objects.reduce((sum, o) => sum + o.confidence, 0) / objects.length
        : 0;
    const needsReviewCount = objects.filter((o) => o.confidence < LOW_CONFIDENCE_THRESHOLD).length;
    const verifiedCount = objects.filter((o) => o.verified).length;
    const highlightBBox = (objId) => {
        const bbox = allBBoxes.find((b) => b.id.startsWith(`${objId}-`));
        setViewingBBoxId(bbox ? bbox.id : null);
    };
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h3", { className: "text-lg font-semibold text-gray-900 dark:text-gray-100", children: "Detection Results" }), _jsxs("p", { className: "text-sm text-gray-500 dark:text-gray-400", children: [totalDetected, " objects detected across ", objects.length, " categories", scanImages.length > 1 && ` from ${scanImages.length} images`] }), scanResult.detection_provider && (_jsxs("p", { className: "text-xs text-gray-400 dark:text-gray-500 mt-1", children: ["Provider: ", _jsx("span", { className: "font-medium", children: scanResult.detection_provider }), scanResult.model && _jsxs("span", { children: [" / Model: ", _jsx("span", { className: "font-medium", children: scanResult.model })] })] }))] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-xs text-gray-500 dark:text-gray-400", children: "Trust Score" }), _jsxs("p", { className: "font-bold text-2xl text-gray-900 dark:text-gray-100", children: [Math.round(scanResult.trust_score), " / 100"] })] }), _jsxs(Button, { variant: "outline", size: "sm", onClick: handleVerifyAll, disabled: objects.length === 0, children: [_jsx(CheckCircle, { className: "h-4 w-4 mr-1" }), "Verify All"] }), _jsx(Button, { variant: "default", size: "sm", onClick: handleSave, disabled: saving || objects.length === 0, children: saving ? _jsxs(_Fragment, { children: [_jsx(RefreshCw, { className: "h-4 w-4 mr-1 animate-spin" }), "Saving..."] }) : _jsxs(_Fragment, { children: [_jsx(Save, { className: "h-4 w-4 mr-1" }), "Save Scan"] }) })] })] }), scanImages.length > 0 && (_jsxs(Card, { className: "p-4", children: [_jsxs("div", { className: "flex items-center justify-between mb-3", children: [_jsxs("h4", { className: "text-sm font-medium text-gray-700 dark:text-gray-300", children: ["Uploaded Images (", scanImages.length, ")"] }), _jsxs(Button, { variant: "ghost", size: "sm", onClick: () => setShowBBoxes(!showBBoxes), className: "h-8", children: [showBBoxes ? _jsx(EyeOff, { className: "h-4 w-4 mr-1" }) : _jsx(Eye, { className: "h-4 w-4 mr-1" }), showBBoxes ? 'Hide' : 'Show', " Boxes"] })] }), _jsx("div", { className: "flex items-center gap-3 overflow-x-auto pb-2", children: scanImages.map((img, idx) => (_jsxs("button", { type: "button", onClick: () => { setSelectedImageIdx(idx); setImageDimensions(null); setViewingBBoxId(null); }, className: cn('relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all hover:scale-105', selectedImageIdx === idx ? 'border-blue-500 shadow-md' : 'border-gray-200 dark:border-gray-700 opacity-70 hover:opacity-100'), children: [_jsx("img", { src: img.url, alt: img.filename, className: "w-full h-full object-cover" }), _jsx("div", { className: "absolute inset-0 bg-black/40 flex items-center justify-center", children: _jsx("span", { className: "text-white text-xs font-bold", children: idx + 1 }) })] }, idx))) }), currentImage && (_jsxs("div", { className: "mt-4 space-y-3", children: [_jsxs("div", { className: "flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400", children: [_jsx(ImageIcon, { className: "h-4 w-4" }), _jsx("span", { children: currentImage.filename }), imageDimensions && _jsxs("span", { className: "text-xs text-gray-400", children: ["(", imageDimensions.width, " x ", imageDimensions.height, ")"] })] }), _jsxs("div", { className: "relative inline-block max-w-full border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden bg-gray-50 dark:bg-gray-900", children: [_jsx("img", { src: currentImage.url, alt: currentImage.filename, className: "max-w-full max-h-[420px] block mx-auto", style: { display: 'block' }, onLoad: handleImageLoad }), showBBoxes && imageDimensions && allBBoxes.map((bbox) => {
                                        const imgW = imageDimensions.width;
                                        const imgH = imageDimensions.height;
                                        const left = (bbox.xmin / imgW) * 100;
                                        const top = (bbox.ymin / imgH) * 100;
                                        const width = ((bbox.xmax - bbox.xmin) / imgW) * 100;
                                        const height = ((bbox.ymax - bbox.ymin) / imgH) * 100;
                                        const isHighlighted = viewingBBoxId === bbox.id;
                                        return (_jsx("div", { className: cn('absolute border-2 rounded pointer-events-none transition-all', isHighlighted ? 'z-20 border-white shadow-lg' : 'z-10'), style: {
                                                left: `${left}%`,
                                                top: `${top}%`,
                                                width: `${width}%`,
                                                height: `${height}%`,
                                                borderColor: isHighlighted ? '#ffffff' : bbox.color,
                                                backgroundColor: isHighlighted ? `${bbox.color}40` : `${bbox.color}15`,
                                            }, children: _jsxs("span", { className: "absolute -top-5 left-0 px-1.5 py-0.5 rounded text-xs font-bold text-white whitespace-nowrap shadow-sm", style: { backgroundColor: bbox.color }, children: [bbox.label, " ", Math.round(bbox.confidence * 100), "%"] }) }, bbox.id));
                                    })] }), allBBoxes.length > 0 && (_jsxs("div", { className: "flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 flex-wrap", children: [_jsx("span", { className: "font-medium", children: "Legend:" }), [...new Set(objects.map((o) => o.object_name))].map((name) => (_jsxs("span", { className: "inline-flex items-center gap-1.5", children: [_jsx("span", { className: "w-3 h-3 rounded-sm border-2", style: { borderColor: getBBoxColor(name), backgroundColor: `${getBBoxColor(name)}30` } }), name] }, name)))] }))] }))] })), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("h4", { className: "text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wider", children: ["Detected Assets (", objects.length, ")"] }), _jsxs("div", { className: "flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400", children: [_jsxs("span", { children: ["Avg confidence: ", _jsxs("span", { className: "font-medium text-gray-700 dark:text-gray-300", children: [Math.round(avgConfidence * 100), "%"] })] }), _jsxs("span", { children: ["Review: ", _jsx("span", { className: "font-medium text-red-600 dark:text-red-400", children: needsReviewCount })] }), _jsxs("span", { children: ["Verified: ", _jsx("span", { className: "font-medium text-emerald-600 dark:text-emerald-400", children: verifiedCount })] })] })] }), objects.length === 0 ? (_jsxs("div", { className: "text-center py-16 text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700", children: [_jsx(Eye, { className: "h-12 w-12 mx-auto mb-3 opacity-30" }), _jsx("p", { className: "font-medium text-gray-900 dark:text-gray-100", children: "No objects detected" }), _jsx("p", { className: "text-sm mt-1", children: "Try uploading clearer images or adjusting the confidence threshold." })] })) : (_jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", children: objects.map((obj) => {
                            const isLowConfidence = obj.confidence < LOW_CONFIDENCE_THRESHOLD;
                            const isMediumConfidence = obj.confidence >= LOW_CONFIDENCE_THRESHOLD && obj.confidence < MEDIUM_CONFIDENCE_THRESHOLD;
                            const bboxCount = obj.bounding_boxes?.length ?? 0;
                            return (_jsxs("div", { className: cn('rounded-xl border p-4 space-y-3 transition-all duration-200', '!bg-[#1f2937] dark:!bg-[#111827]', '!border-[#374151] dark:!border-[#374151]', 'shadow-sm hover:shadow-lg hover:-translate-y-0.5', viewingBBoxId?.startsWith(`${obj.id}-`) && 'ring-2 ring-blue-500'), children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "w-3 h-3 rounded-sm border-2 flex-shrink-0", style: { borderColor: getBBoxColor(obj.object_name), backgroundColor: `${getBBoxColor(obj.object_name)}30` } }), _jsx("h4", { className: "font-semibold !text-white dark:!text-gray-100", children: obj.object_name })] }), _jsx(ConfidenceBadge, { confidence: obj.confidence })] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "text-3xl font-bold !text-white dark:!text-gray-100 tracking-tight", children: obj.count }), _jsx("p", { className: "text-xs !text-gray-400 dark:!text-gray-500 mt-0.5", children: "Detected count" })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("button", { type: "button", onClick: () => handleDecrement(obj.id), className: "w-9 h-9 flex items-center justify-center !border-[#4b5563] dark:!border-[#4b5563] rounded-lg hover:!bg-[#374151] transition-colors font-bold !text-gray-200", children: "-" }), _jsx("input", { type: "number", min: 0, value: obj.count, onChange: (e) => handleDirectEdit(obj.id, e.target.value), className: "w-14 text-center !border-[#4b5563] dark:!border-[#4b5563] rounded-lg px-2 py-1.5 text-sm font-semibold !text-white !bg-[#111827] dark:!bg-[#1f2937]" }), _jsx("button", { type: "button", onClick: () => handleIncrement(obj.id), className: "w-9 h-9 flex items-center justify-center !border-[#4b5563] dark:!border-[#4b5563] rounded-lg hover:!bg-[#374151] transition-colors font-bold !text-gray-200", children: "+" })] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [isLowConfidence ? (_jsxs("span", { className: "inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded-md", children: [_jsx(AlertTriangle, { className: "h-3 w-3" }), "Needs Review"] })) : (_jsxs("span", { className: "inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-1 rounded-md", children: [_jsx(CheckCircle, { className: "h-3 w-3" }), "High Confidence"] })), obj.is_manually_corrected && (_jsxs("span", { className: "text-xs text-gray-500 dark:text-gray-400", children: ["(AI: ", obj.ai_count ?? obj.count, ")"] }))] }), _jsxs("div", { className: "flex items-center gap-2 pt-3 border-t !border-[#374151] dark:!border-[#374151]", children: [_jsxs(Button, { variant: "ghost", size: "sm", className: "h-8 text-xs flex-1", onClick: () => highlightBBox(obj.id), children: [_jsx(Maximize2, { className: "h-3 w-3 mr-1" }), "View Detection"] }), _jsxs(Button, { variant: obj.verified ? "default" : "outline", size: "sm", className: "h-8 text-xs flex-1", onClick: () => handleVerify(obj.id), children: [_jsx(CheckCircle, { className: "h-3 w-3 mr-1" }), obj.verified ? 'Verified' : 'Verify'] })] })] }, obj.id));
                        }) }))] }), _jsxs(Card, { className: "p-4 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700", children: [_jsx("h4", { className: "text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3", children: "Summary" }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-4 text-center", children: [_jsxs("div", { children: [_jsx("p", { className: "text-2xl font-bold text-gray-900 dark:text-gray-100", children: totalDetected }), _jsx("p", { className: "text-xs text-gray-500 dark:text-gray-400", children: "Total Objects" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-2xl font-bold text-red-600 dark:text-red-400", children: needsReviewCount }), _jsx("p", { className: "text-xs text-gray-500 dark:text-gray-400", children: "Requiring Review" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-2xl font-bold text-emerald-600 dark:text-emerald-400", children: verifiedCount }), _jsx("p", { className: "text-xs text-gray-500 dark:text-gray-400", children: "Verified" })] }), _jsxs("div", { children: [_jsxs("p", { className: "text-2xl font-bold text-gray-900 dark:text-gray-100", children: [Math.round(avgConfidence * 100), "%"] }), _jsx("p", { className: "text-xs text-gray-500 dark:text-gray-400", children: "Avg Confidence" })] })] })] })] }));
}
