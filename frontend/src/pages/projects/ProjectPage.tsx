import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FolderOpen, Download, MapPin, BarChart3, Upload, Play, Cpu } from 'lucide-react';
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
import type { Location, ScanResultDetail } from '@/types';

type ScanStep = 'select-location' | 'upload-images' | 'analyzing' | 'results' | 'saved';

const PROVIDER_MODELS: Record<string, { label: string; value: string }[]> = {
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
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const pid = parseInt(projectId || '0', 10);
  if (!pid) {
    navigate('/dashboard');
    return null;
  }

  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [uploadedImagePaths, setUploadedImagePaths] = useState<string[]>([]);
  const [uploadedImageUrls, setUploadedImageUrls] = useState<string[]>([]);
  const [scanStep, setScanStep] = useState<ScanStep>('select-location');
  const [currentScanId, setCurrentScanId] = useState<number | null>(null);
  const [scanResult, setScanResult] = useState<ScanResultDetail | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanImages, setScanImages] = useState<Array<{ path: string; filename: string; url: string }>>([]);
  const [detectionProvider, setDetectionProvider] = useState('huggingface');
  const [selectedModel, setSelectedModel] = useState(PROVIDER_MODELS['huggingface'][0]?.value || '');
  const [providerError, setProviderError] = useState<string | null>(null);

  const { data: project, isLoading: projectLoading } = useProject(pid);
  const { data: recentScan, refetch: refetchRecentScan } = useRecentScan(pid);
  const { data: inventory, refetch: refetchInventory } = useInventory(pid);
  const { data: history, refetch: refetchHistory } = useProjectHistory(pid);
  const { mutate: downloadExcel, isPending: isDownloading } = useDownloadExcel();

  const handleUploadImagesWithUrls = (paths: string[], urls: string[]) => {
    setUploadedImagePaths(paths);
    setUploadedImageUrls(urls);
    setScanStep(paths.length > 0 ? 'upload-images' : 'select-location');
  };

  const handleAnalyze = async () => {
    if (!currentLocation || uploadedImagePaths.length === 0) return;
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
      } catch {
        setScanImages([]);
      }

      setScanStep('results');
    } catch (err: any) {
      const detail = err?.response?.data?.detail || '';
      const lower = detail.toLowerCase();
      if (lower.includes('does not support image input') || lower.includes('cannot read')) {
        setProviderError(detail);
        setScanStep('upload-images');
      } else {
        setScanStep('upload-images');
        alert(detail || 'Detection failed. Please try again.');
      }
    } finally {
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
    setUploadedImageUrls([]);
    setScanResult(null);
    setCurrentScanId(null);
    setScanImages([]);
    setScanStep('select-location');
    setDetectionProvider('huggingface');
    setSelectedModel(PROVIDER_MODELS['huggingface'][0]?.value || '');
    setProviderError(null);
  };

  if (projectLoading || !project) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const progress = project.total_locations > 0
    ? Math.round((project.completed_locations / project.total_locations) * 100)
    : 0;

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 md:gap-4">
          <div className="p-2 md:p-3 rounded-lg bg-primary/10">
            <FolderOpen className="h-6 w-6 md:h-8 md:w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-xl md:text-3xl font-bold">{project.name}</h1>
            <p className="text-xs md:text-sm text-muted-foreground">
              {project.completed_locations} / {project.total_locations} Locations Completed
            </p>
          </div>
        </div>
        <Button onClick={handleDownloadExcel} disabled={isDownloading} size="sm" className="w-full sm:w-auto">
          {isDownloading ? <Spinner size="sm" /> : <Download className="h-4 w-4 mr-2" />}
          Download Excel
        </Button>
      </div>

      <Card className="p-4 md:p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 text-center">
          <div>
            <p className="text-3xl font-bold">{project.total_locations}</p>
            <p className="text-sm text-muted-foreground">Locations</p>
          </div>
          <div>
            <p className="text-3xl font-bold">{project.completed_locations}</p>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
          <div>
            <p className="text-3xl font-bold">{recentScan?.total_objects_detected || 0}</p>
            <p className="text-sm text-muted-foreground">Recent Objects</p>
          </div>
          <div>
            <p className="text-3xl font-bold">{Math.round(recentScan?.trust_score || 0)}</p>
            <p className="text-sm text-muted-foreground">Trust Score</p>
          </div>
        </div>
        <div className="mt-4">
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="bg-primary h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1">{progress}% of locations scanned</p>
        </div>
      </Card>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <LocationList
                projectId={pid}
                selectedLocation={currentLocation}
                onSelectLocation={setCurrentLocation}
              />
            </div>

            <div className="lg:col-span-2 space-y-6">
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4">Current Location</h2>
                {currentLocation ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{currentLocation.name}</span>
                    </div>

                    {scanStep === 'select-location' && (
                      <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                          Upload images to start scanning this location.
                        </p>
                        <ImageUploader
                          uploadedImagePaths={uploadedImagePaths}
                          uploadedImageUrls={uploadedImageUrls}
                          onImagesChange={handleUploadImagesWithUrls}
                          projectId={pid}
                          locationId={currentLocation.id}
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setScanStep('select-location')}
                            className="w-full sm:w-auto"
                          >
                            <Upload className="h-4 w-4 mr-2" />
                            Upload Images
                          </Button>
                        </div>
                      </div>
                    )}

                    {scanStep === 'upload-images' && uploadedImagePaths.length > 0 && (
                      <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                          {uploadedImagePaths.length} image(s) ready. Click Analyze to run detection.
                        </p>

                        {providerError && (
                          <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-md text-sm">
                            {providerError}
                          </div>
                        )}

                        <ImageUploader
                          uploadedImagePaths={uploadedImagePaths}
                          uploadedImageUrls={uploadedImageUrls}
                          onImagesChange={handleUploadImagesWithUrls}
                          projectId={pid}
                          locationId={currentLocation.id}
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Detection Provider</label>
                            <Select
                              value={detectionProvider}
                              onChange={(e) => {
                                const prov = e.target.value;
                                setDetectionProvider(prov);
                                const opts = PROVIDER_MODELS[prov] || [];
                                setSelectedModel(opts[0]?.value || '');
                                setProviderError(null);
                              }}
                              options={Object.keys(PROVIDER_MODELS).map((key) => ({ value: key, label: key }))}
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Model</label>
                            <Select
                              value={selectedModel}
                              onChange={(e) => setSelectedModel(e.target.value)}
                              options={(PROVIDER_MODELS[detectionProvider] || []).map((opt) => ({ value: opt.value, label: opt.label }))}
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button
                              variant="gradient"
                              size="sm"
                              onClick={handleAnalyze}
                              disabled={isAnalyzing}
                              className="flex-1 sm:flex-none"
                            >
                              {isAnalyzing ? <><Spinner size="sm" className="mr-2" />Analyzing...</> : <><Play className="h-4 w-4 mr-2" />Analyze Images</>}
                            </Button>
                          <Button variant="outline" size="sm" onClick={handleResetScan} className="flex-1 sm:flex-none">
                            Reset
                          </Button>
                        </div>
                      </div>
                    )}

                    {scanStep === 'analyzing' && (
                      <div className="py-8 text-center">
                        <Spinner size="lg" />
                        <p className="mt-4 text-muted-foreground">
                          Analyzing {uploadedImagePaths.length} image{uploadedImagePaths.length !== 1 ? 's' : ''}...
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          This may take a moment depending on image size and count.
                        </p>
                      </div>
                    )}

                    {scanStep === 'results' && scanResult && (
                      <DetectionResults
                        projectId={pid}
                        scanId={scanResult.scan_id}
                        scanResult={scanResult}
                        scanImages={scanImages}
                        onSaved={() => {
                          setScanStep('saved');
                          refetchRecentScan();
                          refetchInventory();
                          refetchHistory();
                          setUploadedImagePaths([]);
                          setScanResult(null);
                          setCurrentScanId(null);
                          setScanImages([]);
                        }}
                      />
                    )}

                    {scanStep === 'saved' && (
                      <div className="py-4 text-center">
                        <div className="flex items-center justify-center gap-2 text-green-500">
                          <FolderOpen className="h-5 w-5" />
                          <span>Scan saved successfully!</span>
                        </div>
                        <Button size="sm" className="mt-2" onClick={handleResetScan}>
                          Scan Another Location
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground">Select a location to begin scanning.</p>
                )}
              </Card>

              {recentScan && recentScan.scan_id && scanStep !== 'saved' && (
                <Card className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold">Recent Scan</h2>
                    <span className="text-sm text-muted-foreground">
                      {new Date(recentScan.processed_at || recentScan.scan_id.toString()).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {recentScan.objects.map((obj) => (
                      <div key={obj.id} className="flex items-center justify-between">
                        <span>{obj.object_name}</span>
                        <div className="flex items-center gap-4">
                          <span className="font-bold">{obj.count}</span>
                          <span className="text-sm text-muted-foreground">
                            {Math.round(obj.confidence * 100)}%
                          </span>
                          {obj.is_manually_corrected && (
                            <span className="text-xs text-primary">(adjusted)</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 p-3 bg-muted/50 rounded-lg flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    <span className="font-medium">Audit Trust Score: {Math.round(recentScan.trust_score)} / 100</span>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="inventory">
          <InventoryTable inventory={inventory} isLoading={false} />
        </TabsContent>

        <TabsContent value="history">
          <HistoryView history={history} isLoading={false} />
        </TabsContent>

        <TabsContent value="settings">
          <ProjectSettings project={project} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
