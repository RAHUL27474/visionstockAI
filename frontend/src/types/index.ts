export interface User {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'manager' | 'auditor' | 'viewer';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: number;
  name: string;
  description?: string;
  icon?: string;
  asset_categories?: string[];
  status: 'in_progress' | 'completed' | 'needs_review' | 'archived';
  owner_id: number;
  is_pinned: boolean;
  total_locations: number;
  completed_locations: number;
  excel_file_path?: string;
  created_at: string;
  updated_at: string;
}

export interface Location {
  id: number;
  name: string;
  description?: string;
  project_id: number;
  is_scanned: boolean;
  scan_count: number;
  total_items: number;
  last_scanned_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Scan {
  id: number;
  project_id: number;
  location_id: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  image_count: number;
  total_objects_detected: number;
  avg_confidence: number;
  trust_score: number;
  error_message?: string;
  processed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface DetectionResult {
  id: number;
  scan_id: number;
  object_name: string;
  count: number;
  confidence: number;
  bounding_box?: string;
  is_manually_corrected: boolean;
  created_at: string;
  ai_count?: number;
  final_count?: number;
  verified?: boolean;
  bounding_boxes?: Array<{ xmin: number; ymin: number; xmax: number; ymax: number }>;
  bbox?: { xmin: number; ymin: number; xmax: number; ymax: number } | null;
}

export interface ScanResult {
  scan_id: number;
  location_name: string;
  status: string;
  total_objects_detected: number;
  avg_confidence: number;
  trust_score: number;
  detection_provider?: string;
  model?: string;
  objects: Array<{
    id: number;
    object_name: string;
    count: number;
    confidence: number;
    is_manually_corrected: boolean;
    ai_count?: number;
    final_count?: number;
    verified?: boolean;
    bounding_boxes?: Array<{ xmin: number; ymin: number; xmax: number; ymax: number }>;
    bbox?: { xmin: number; ymin: number; xmax: number; ymax: number } | null;
  }>;
  processed_at?: string;
}

export interface DashboardStats {
  total_projects: number;
  total_locations: number;
  total_scans: number;
  total_objects_detected: number;
  avg_trust_score: number;
  completed_locations: number;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface ApiError {
  detail: string;
}

export interface CreateScanRequest {
  project_id: number;
  location_id: number;
  image_count?: number;
  image_paths?: string;
  detection_provider?: string;
  model?: string;
}

export interface UploadedImage {
  path: string;
  filename: string;
  url: string;
}

export interface DetectionObject {
  id: number;
  object_name: string;
  count: number;
  confidence: number;
  is_manually_corrected: boolean;
  ai_count?: number;
  final_count?: number;
  verified?: boolean;
  bounding_boxes?: Array<{ xmin: number; ymin: number; xmax: number; ymax: number }>;
  bbox?: { xmin: number; ymin: number; xmax: number; ymax: number } | null;
}

export interface ScanResultDetail {
  scan_id: number;
  location_name: string;
  status: string;
  total_objects_detected: number;
  avg_confidence: number;
  trust_score: number;
  detection_provider?: string;
  model?: string;
  objects: DetectionObject[];
  processed_at?: string;
}

export interface InventoryRow {
  id: number;
  name: string;
  description?: string;
  is_scanned: boolean;
  scan_count: number;
  total_items: number;
  last_scanned_at?: string;
  [key: string]: any;
}

export interface InventoryResponse {
  project_id: number;
  object_names: string[];
  locations: InventoryRow[];
}

export interface HistoryEntry {
  scan_id: number;
  location_name: string;
  status: string;
  total_objects: number;
  avg_confidence: number;
  trust_score: number;
  created_at?: string;
  processed_at?: string;
}