import { useState, useCallback, useRef } from 'react';
import { Upload, X, Camera, ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { scansApi } from '@/services/api';

interface ImageUploaderProps {
  uploadedImagePaths: string[];
  uploadedImageUrls?: string[];
  onImagesChange: (paths: string[], urls: string[]) => void;
  projectId: number;
  locationId: number | null;
}

function pathToUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return path;
}

export function ImageUploader({ uploadedImagePaths, uploadedImageUrls = [], onImagesChange, projectId, locationId }: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const doUpload = useCallback(async (files: File[]) => {
    setUploadError('');
    if (files.length === 0) return;
    try {
      const data = await scansApi.uploadImages(projectId, locationId!, files);
      const newPaths = data.files || [];
      const newUrls = data.urls || [];
      if (newPaths.length > 0) {
        onImagesChange([...uploadedImagePaths, ...newPaths], [...uploadedImageUrls, ...newUrls]);
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Upload failed');
    }
  }, [projectId, locationId, uploadedImagePaths, uploadedImageUrls, onImagesChange]);

  const isImageFile = (file: File) => {
    if (file.type.startsWith('image/')) return true;
    const ext = file.name.split('.').pop()?.toLowerCase();
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(ext || '');
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).filter(isImageFile);
    if (files.length > 0) {
      setIsUploading(true);
      await doUpload(files);
      setIsUploading(false);
    }
  }, [doUpload]);

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(isImageFile);
    if (files.length > 0) {
      setIsUploading(true);
      await doUpload(files);
      setIsUploading(false);
    }
    e.target.value = '';
  }, [doUpload]);

  const handleCameraCapture = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment';
    input.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      const files = Array.from(target.files || []).filter((f) => f.type.startsWith('image/'));
      if (files.length > 0) {
        setIsUploading(true);
        doUpload(files).finally(() => setIsUploading(false));
      }
    };
    input.click();
  }, [doUpload]);

  const handleRemoveImage = (imagePath: string) => {
    const remaining = uploadedImagePaths.filter((img) => img !== imagePath);
    const remainingUrls = uploadedImageUrls?.filter((_, idx) => uploadedImagePaths[idx] !== imagePath) || [];
    onImagesChange(remaining, remainingUrls);
  };

  const handleClearAll = () => {
    onImagesChange([], []);
  };

  return (
    <div className="space-y-4">
      <div
        className={cn(
          'border-2 border-dashed rounded-lg p-6 text-center transition-colors',
          isDragging ? 'border-primary bg-primary/5' : 'border-input'
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center gap-3">
          <Upload className="h-8 w-8 text-muted-foreground" />
          <div>
            <p className="font-medium">Drag & drop images here</p>
            <p className="text-sm text-muted-foreground">or use the buttons below</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
              disabled={!locationId || isUploading}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={!locationId || isUploading}
            >
              <ImageIcon className="h-4 w-4 mr-2" />
              Upload Images
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCameraCapture}
              disabled={!locationId || isUploading}
            >
              <Camera className="h-4 w-4 mr-2" />
              Take Photo
            </Button>
          </div>
        </div>
      </div>

      {isUploading && <p className="text-sm text-muted-foreground">Uploading images...</p>}
      {uploadError && <p className="text-sm text-destructive">{uploadError}</p>}

      {uploadedImagePaths.length > 0 && (
        <div className="flex justify-between items-center">
          <span className="text-sm text-muted-foreground">
            {uploadedImagePaths.length} image{uploadedImagePaths.length === 1 ? '' : 's'} uploaded
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={!locationId || isUploading}
            >
              <ImageIcon className="h-4 w-4 mr-2" />
              Add More Images
            </Button>
            <Button variant="outline" size="sm" onClick={handleClearAll}>Clear All</Button>
          </div>
        </div>
      )}

      {uploadedImagePaths.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {uploadedImagePaths.map((path, idx) => {
            const url = uploadedImageUrls?.[idx] || pathToUrl(path);
            return (
              <div key={idx} className="relative group border rounded-lg overflow-hidden bg-muted">
                <div className="aspect-square bg-muted flex items-center justify-center">
                  <img
                    src={url}
                    alt={`Upload ${idx + 1}`}
                    className="max-w-full max-h-full object-contain"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      target.parentElement!.innerHTML = '<div class="flex items-center justify-center h-full"><svg class="h-12 w-12 text-muted-foreground/50" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="2"/><path d="M21 15l-3.086-3.086a2 2 0 0 0-2.828-.001"/></svg></div>';
                    }}
                  />
                </div>
                <div className="p-2 text-xs">
                  <p className="truncate font-medium">{path.split(/[\\/]/).pop()}</p>
                  <p className="text-muted-foreground">Uploaded</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveImage(path)}
                  className="absolute top-1 right-1 p-1 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Remove"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
