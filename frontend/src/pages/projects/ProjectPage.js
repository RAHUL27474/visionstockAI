import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FolderOpen, Download, MapPin, BarChart3, Upload, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Spinner } from '@/components/ui/loading';
import { Select } from '@/components/ui/select';
import { useProject, useRecentScan, useInventory, useProjectHistory, useDownloadExcel } from '@/hooks/useAuth';
import { scansApi } from '@/services/api';
import { LocationList } from '@/components/projects/LocationList';
import { ImageUploader } from '@/components/projects/ImageUploader';
import { DetectionResults } from '@/components/projects/DetectionResults';
import { InventoryTable } from '@/components/projects/InventoryTable';
import { HistoryView } from '@/components/projects/HistoryView';
import { ProjectSettings } from '@/components/projects/ProjectSettings';
const PROVIDER_MODELS = {
    huggingface: [
        { label: 'DETR ResNet-50', value: 'facebook/detr-resnet-50' },
        { label: 'DETR ResNet-101', value: 'facebook/detr-resnet-101' },
        { label: 'Faster R-CNN', value: 'facebook/detr-resnet-101-faster-rcnn' },
    ],
    rfdetr: [
        { label: 'RF-DETR Base', value: 'rf-detr-base' },
        { label: 'RF-DETR Small', value: 'rf-detr-small' },
        { label: 'RF-DETR Medium', value: 'rf-detr-medium' },
    ],
    openai: [
        { label: 'GPT-4o', value: 'gpt-4o' },
        { label: 'GPT-4o Mini', value: 'gpt-4o-mini' },
    ],
    anthropic: [
        { label: 'Claude 3.5 Haiku', value: 'claude-3-5-haiku-20241022' },
        { label: 'Claude 3.5 Sonnet', value: 'claude-3-5-sonnet-20240620' },
    ],
    grok: [
        { label: 'Grok 4.5', value: 'grok-4.5' },
    ],
    mock: [
        { label: 'Mock Detector', value: 'mock' },
    ],
};
export function ProjectPage() {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const pid = parseInt(projectId || '0', 10);
    if (!pid) {
        navigate('/dashboard');
        return null;
    }
    const [currentLocation, setCurrentLocation] = useState(null);
    const [uploadedImagePaths, setUploadedImagePaths] = useState([]);
    const [scanStep, setScanStep] = useState('select-location');
    const [currentScanId, setCurrentScanId] = useState(null);
    const [scanResult, setScanResult] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [scanImages, setScanImages] = useState([]);
    const [detectionProvider, setDetectionProvider] = useState('huggingface');
    const [selectedModel, setSelectedModel] = useState(PROVIDER_MODELS['huggingface'][0]?.value || '');
    const [providerError, setProviderError] = useState(null);
    const { data: project, isLoading: projectLoading } = useProject(pid);
    const { data: recentScan, refetch: refetchRecentScan } = useRecentScan(pid);
    const { data: inventory, refetch: refetchInventory } = useInventory(pid);
    const { data: history, refetch: refetchHistory } = useProjectHistory(pid);
    const { mutate: downloadExcel, isPending: isDownloading } = useDownloadExcel();
    const handleUploadImages = (paths) => {
        setUploadedImagePaths(paths);
        setScanStep(paths.length > 0 ? 'upload-images' : 'select-location');
    };
    const handleAnalyze = async () => {
        if (!currentLocation || uploadedImagePaths.length === 0)
            return;
        setScanStep('analyzing');
        setIsAnalyzing(true);
        setProviderError(null);
        try {
            const newScan = await scansApi.createScan({
                project_id: pid,
                location_id: currentLocation.id,
                image_count: uploadedImagePaths.length,
                image_paths: JSON.stringify(uploadedImagePaths),
                detection_provider: detectionProvider,
                model: selectedModel,
            });
            setCurrentScanId(newScan.id);
            const results = await scansApi.detectScan(pid, newScan.id, detectionProvider, selectedModel);
            setScanResult(results);
            try {
                const imgs = await scansApi.getScanImages(pid, newScan.id);
                setScanImages(imgs);
            }
            catch {
                setScanImages([]);
            }
            setScanStep('results');
        }
        catch (err) {
            const detail = err?.response?.data?.detail || '';
            const lower = detail.toLowerCase();
            if (lower.includes('does not support image input') || lower.includes('cannot read')) {
                setProviderError(detail);
                setScanStep('upload-images');
            }
            else {
                setScanStep('upload-images');
                alert(detail || 'Detection failed. Please try again.');
            }
        }
        finally {
            setIsAnalyzing(false);
        }
    };
    const handleDownloadExcel = () => {
        downloadExcel(pid, {
            onSuccess: (blob) => {
                const url = URL.createObjectURL(new Blob([blob], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
                const a = document.createElement('a');
                a.href = url;
                a.download = `${project?.name || 'project'}.xlsx`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            },
        });
    };
    const handleResetScan = () => {
        setUploadedImagePaths([]);
        setScanResult(null);
        setCurrentScanId(null);
        setScanImages([]);
        setScanStep('select-location');
        setDetectionProvider('huggingface');
        setSelectedModel(PROVIDER_MODELS['huggingface'][0]?.value || '');
        setProviderError(null);
    };
    if (projectLoading || !project) {
        return (_jsx("div", { className: "flex min-h-screen items-center justify-center", children: _jsx(Spinner, { size: "lg" }) }));
    }
    const progress = project.total_locations > 0
        ? Math.round((project.completed_locations / project.total_locations) * 100)
        : 0;
    return (_jsxs("div", { className: "p-8 space-y-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("div", { className: "p-3 rounded-lg bg-primary/10", children: _jsx(FolderOpen, { className: "h-8 w-6 text-primary" }) }), _jsxs("div", { children: [_jsx("h1", { className: "text-3xl font-bold", children: project.name }), _jsxs("p", { className: "text-muted-foreground", children: [project.completed_locations, " / ", project.total_locations, " Locations Completed"] })] })] }), _jsxs(Button, { onClick: handleDownloadExcel, disabled: isDownloading, size: "sm", children: [isDownloading ? _jsx(Spinner, { size: "sm" }) : _jsx(Download, { className: "h-4 w-4 mr-2" }), "Download Excel"] })] }), _jsxs(Card, { className: "p-6", children: [_jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-4 text-center", children: [_jsxs("div", { children: [_jsx("p", { className: "text-3xl font-bold", children: project.total_locations }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Locations" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-3xl font-bold", children: project.completed_locations }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Completed" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-3xl font-bold", children: recentScan?.total_objects_detected || 0 }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Recent Objects" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-3xl font-bold", children: Math.round(recentScan?.trust_score || 0) }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Trust Score" })] })] }), _jsxs("div", { className: "mt-4", children: [_jsx("div", { className: "w-full bg-muted rounded-full h-2", children: _jsx("div", { className: "bg-primary h-2 rounded-full transition-all", style: { width: `${progress}%` } }) }), _jsxs("p", { className: "text-xs text-muted-foreground mt-1", children: [progress, "% of locations scanned"] })] })] }), _jsxs(Tabs, { defaultValue: "overview", className: "space-y-4", children: [_jsxs(TabsList, { children: [_jsx(TabsTrigger, { value: "overview", children: "Overview" }), _jsx(TabsTrigger, { value: "inventory", children: "Inventory" }), _jsx(TabsTrigger, { value: "history", children: "History" }), _jsx(TabsTrigger, { value: "settings", children: "Settings" })] }), _jsx(TabsContent, { value: "overview", className: "space-y-6", children: _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-6", children: [_jsx("div", { className: "lg:col-span-1", children: _jsx(LocationList, { projectId: pid, selectedLocation: currentLocation, onSelectLocation: setCurrentLocation }) }), _jsxs("div", { className: "lg:col-span-2 space-y-6", children: [_jsxs(Card, { className: "p-6", children: [_jsx("h2", { className: "text-xl font-semibold mb-4", children: "Current Location" }), currentLocation ? (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(MapPin, { className: "h-4 w-4 text-muted-foreground" }), _jsx("span", { className: "font-medium", children: currentLocation.name })] }), scanStep === 'select-location' && (_jsxs("div", { className: "space-y-4", children: [_jsx("p", { className: "text-sm text-muted-foreground", children: "Upload images to start scanning this location." }), _jsx(ImageUploader, { uploadedImagePaths: uploadedImagePaths, onImagesChange: handleUploadImages, projectId: pid, locationId: currentLocation.id }), _jsx("div", { className: "flex gap-2", children: _jsxs(Button, { variant: "outline", size: "sm", onClick: () => setScanStep('select-location'), children: [_jsx(Upload, { className: "h-4 w-4 mr-2" }), "Upload Images"] }) })] })), scanStep === 'upload-images' && uploadedImagePaths.length > 0 && (_jsxs("div", { className: "space-y-4", children: [_jsxs("p", { className: "text-sm text-muted-foreground", children: [uploadedImagePaths.length, " image(s) ready. Click Analyze to run detection."] }), providerError && (_jsx("div", { className: "bg-destructive/10 text-destructive px-4 py-3 rounded-md text-sm", children: providerError })), _jsx(ImageUploader, { uploadedImagePaths: uploadedImagePaths, onImagesChange: handleUploadImages, projectId: pid, locationId: currentLocation.id }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("div", { children: [_jsx("label", { className: "text-xs font-medium text-muted-foreground mb-1 block", children: "Detection Provider" }), _jsx(Select, { value: detectionProvider, onChange: (e) => {
                                                                                        const prov = e.target.value;
                                                                                        setDetectionProvider(prov);
                                                                                        const opts = PROVIDER_MODELS[prov] || [];
                                                                                        setSelectedModel(opts[0]?.value || '');
                                                                                        setProviderError(null);
                                                                                    }, options: Object.keys(PROVIDER_MODELS).map((key) => ({ value: key, label: key })) })] }), _jsxs("div", { children: [_jsx("label", { className: "text-xs font-medium text-muted-foreground mb-1 block", children: "Model" }), _jsx(Select, { value: selectedModel, onChange: (e) => setSelectedModel(e.target.value), options: (PROVIDER_MODELS[detectionProvider] || []).map((opt) => ({ value: opt.value, label: opt.label })) })] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Button, { variant: "gradient", size: "sm", onClick: handleAnalyze, disabled: isAnalyzing, children: isAnalyzing ? _jsxs(_Fragment, { children: [_jsx(Spinner, { size: "sm", className: "mr-2" }), "Analyzing..."] }) : _jsxs(_Fragment, { children: [_jsx(Play, { className: "h-4 w-4 mr-2" }), "Analyze Images"] }) }), _jsx(Button, { variant: "outline", size: "sm", onClick: handleResetScan, children: "Reset" })] })] })), scanStep === 'analyzing' && (_jsxs("div", { className: "py-8 text-center", children: [_jsx(Spinner, { size: "lg" }), _jsxs("p", { className: "mt-4 text-muted-foreground", children: ["Analyzing ", uploadedImagePaths.length, " image", uploadedImagePaths.length !== 1 ? 's' : '', "..."] }), _jsx("p", { className: "text-xs text-muted-foreground mt-1", children: "This may take a moment depending on image size and count." })] })), scanStep === 'results' && scanResult && (_jsx(DetectionResults, { projectId: pid, scanId: scanResult.scan_id, scanResult: scanResult, scanImages: scanImages, onSaved: () => {
                                                                setScanStep('saved');
                                                                refetchRecentScan();
                                                                refetchInventory();
                                                                refetchHistory();
                                                                setUploadedImagePaths([]);
                                                                setScanResult(null);
                                                                setCurrentScanId(null);
                                                                setScanImages([]);
                                                            } })), scanStep === 'saved' && (_jsxs("div", { className: "py-4 text-center", children: [_jsxs("div", { className: "flex items-center justify-center gap-2 text-green-500", children: [_jsx(FolderOpen, { className: "h-5 w-5" }), _jsx("span", { children: "Scan saved successfully!" })] }), _jsx(Button, { size: "sm", className: "mt-2", onClick: handleResetScan, children: "Scan Another Location" })] }))] })) : (_jsx("p", { className: "text-muted-foreground", children: "Select a location to begin scanning." }))] }), recentScan && recentScan.scan_id && scanStep !== 'saved' && (_jsxs(Card, { className: "p-6", children: [_jsxs("div", { className: "flex items-center justify-between mb-4", children: [_jsx("h2", { className: "text-xl font-semibold", children: "Recent Scan" }), _jsx("span", { className: "text-sm text-muted-foreground", children: new Date(recentScan.processed_at || recentScan.scan_id.toString()).toLocaleDateString() })] }), _jsx("div", { className: "space-y-2", children: recentScan.objects.map((obj) => (_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { children: obj.object_name }), _jsxs("div", { className: "flex items-center gap-4", children: [_jsx("span", { className: "font-bold", children: obj.count }), _jsxs("span", { className: "text-sm text-muted-foreground", children: [Math.round(obj.confidence * 100), "%"] }), obj.is_manually_corrected && (_jsx("span", { className: "text-xs text-primary", children: "(adjusted)" }))] })] }, obj.id))) }), _jsxs("div", { className: "mt-4 p-3 bg-muted/50 rounded-lg flex items-center gap-2", children: [_jsx(BarChart3, { className: "h-4 w-4 text-primary" }), _jsxs("span", { className: "font-medium", children: ["Audit Trust Score: ", Math.round(recentScan.trust_score), " / 100"] })] })] }))] })] }) }), _jsx(TabsContent, { value: "inventory", children: _jsx(InventoryTable, { inventory: inventory, isLoading: false }) }), _jsx(TabsContent, { value: "history", children: _jsx(HistoryView, { history: history, isLoading: false }) }), _jsx(TabsContent, { value: "settings", children: _jsx(ProjectSettings, { project: project }) })] })] }));
}
