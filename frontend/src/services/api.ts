import axios, { type InternalAxiosRequestConfig } from 'axios';
import type { User, Project, Location, Scan, ScanResult, ScanResultDetail, InventoryResponse, HistoryEntry, UploadedImage, DetectionObject, DashboardStats, AuthTokens, CreateScanRequest } from '@/types';
import { useAuthStore } from '@/stores/authStore';
import {
  clearStoredTokens,
  getStoredAccessToken,
  getStoredRefreshToken,
  saveStoredTokens,
} from '@/services/authStorage';

const API_BASE_URL = import.meta.env.VITE_API_URL?.trim() || '/api';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<AuthTokens> | null = null;

function isAuthRoute(url?: string): boolean {
  if (!url) {
    return false;
  }

  const authRoutes = ['/auth/login', '/auth/register', '/auth/refresh'];
  try {
    const pathname = new URL(url, API_BASE_URL).pathname;
    return authRoutes.some((route) => pathname.endsWith(route));
  } catch {
    return authRoutes.some((route) => url.includes(route));
  }
}

function redirectToLogin(): void {
  if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
    window.location.replace('/login');
  }
}

function clearAuthAndRedirect(): void {
  clearStoredTokens();
  useAuthStore.getState().clearAuthState();
  redirectToLogin();
}

async function refreshTokens(refreshToken: string): Promise<AuthTokens> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<AuthTokens>(
        `${API_BASE_URL}/auth/refresh`,
        { refresh_token: refreshToken },
        { headers: { 'Content-Type': 'application/json' } }
      )
      .then((response) => response.data)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export function isUnauthorizedError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

api.interceptors.request.use((config) => {
  const token = getStoredAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (error.response?.status !== 401 || !originalRequest) {
      return Promise.reject(error);
    }

    if (isAuthRoute(originalRequest.url) || originalRequest._retry) {
      if (!isAuthRoute(originalRequest.url)) {
        clearAuthAndRedirect();
      }
      return Promise.reject(error);
    }

    const refreshToken = getStoredRefreshToken();
    if (!refreshToken) {
      clearAuthAndRedirect();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const tokens = await refreshTokens(refreshToken);
      saveStoredTokens(tokens);
      useAuthStore.getState().setTokens(tokens);
      originalRequest.headers.Authorization = `Bearer ${tokens.access_token}`;
      return api(originalRequest);
    } catch (refreshError) {
      clearAuthAndRedirect();
      return Promise.reject(refreshError);
    }
  }
);

export const authApi = {
  register: async (name: string, email: string, password: string, confirmPassword: string): Promise<User> => {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password,
      confirm_password: confirmPassword,
    });
    return data;
  },
  login: async (email: string, password: string): Promise<AuthTokens> => {
    const { data } = await api.post('/auth/login', { email, password });
    return data;
  },
  refresh: async (refreshToken: string): Promise<AuthTokens> => {
    const { data } = await api.post('/auth/refresh', { refresh_token: refreshToken });
    return data;
  },
  getMe: async (): Promise<User> => {
    const { data } = await api.get('/auth/me');
    return data;
  },
};

export const projectsApi = {
  getProjects: async (): Promise<Project[]> => {
    const { data } = await api.get('/projects/');
    return data;
  },
  getPinnedProjects: async (): Promise<Project[]> => {
    const { data } = await api.get('/projects/pinned');
    return data;
  },
  getProject: async (projectId: number): Promise<Project> => {
    const { data } = await api.get(`/projects/${projectId}`);
    return data;
  },
  createProject: async (payload: {
    name: string;
    description?: string;
    icon?: string;
    asset_categories?: string[];
  }): Promise<Project> => {
    const { data } = await api.post('/projects/', payload);
    return data;
  },
  updateProject: async (projectId: number, updates: Partial<Project>): Promise<Project> => {
    const { data } = await api.put(`/projects/${projectId}`, updates);
    return data;
  },
  deleteProject: async (projectId: number): Promise<void> => {
    await api.delete(`/projects/${projectId}`);
  },
  pinProject: async (projectId: number): Promise<Project> => {
    const { data } = await api.post(`/projects/${projectId}/pin`);
    return data;
  },
  duplicateProject: async (projectId: number): Promise<Project> => {
    const { data } = await api.post(`/projects/${projectId}/duplicate`);
    return data;
  },
  getInventory: async (projectId: number): Promise<InventoryResponse> => {
    const { data } = await api.get(`/projects/${projectId}/inventory`);
    return data;
  },
  getRecentScan: async (projectId: number): Promise<ScanResultDetail | null> => {
    const { data } = await api.get(`/projects/${projectId}/recent-scan`);
    return data.scan;
  },
};

export const locationsApi = {
  getLocations: async (projectId: number, search?: string): Promise<Location[]> => {
    const { data } = await api.get(`/projects/${projectId}/locations/`, { params: { search } });
    return data;
  },
  getLocation: async (projectId: number, locationId: number): Promise<Location> => {
    const { data } = await api.get(`/projects/${projectId}/locations/${locationId}`);
    return data;
  },
  createLocation: async (projectId: number, name: string, description?: string): Promise<Location> => {
    const { data } = await api.post(`/projects/${projectId}/locations/`, { project_id: projectId, name, description });
    return data;
  },
  updateLocation: async (projectId: number, locationId: number, updates: Partial<Location>): Promise<Location> => {
    const { data } = await api.put(`/projects/${projectId}/locations/${locationId}`, updates);
    return data;
  },
  deleteLocation: async (projectId: number, locationId: number): Promise<void> => {
    await api.delete(`/projects/${projectId}/locations/${locationId}`);
  },
};

export const scansApi = {
  createScan: async (scanData: CreateScanRequest): Promise<Scan> => {
    const { data } = await api.post('/scans/', scanData);
    return data;
  },
  getScans: async (projectId: number, locationId?: number): Promise<Scan[]> => {
    const { data } = await api.get(`/scans/project/${projectId}`, { params: { location_id: locationId } });
    return data.scans || [];
  },
  getScanResults: async (projectId: number, scanId: number): Promise<ScanResultDetail> => {
    const { data } = await api.get(`/scans/${scanId}/results`, { params: { project_id: projectId } });
    return data;
  },
  uploadImages: async (projectId: number, locationId: number, files: File[]): Promise<{ files: string[]; urls: string[]; count: number }> => {
    const formData = new FormData();
    formData.append('project_id', projectId.toString());
    formData.append('location_id', locationId.toString());
    files.forEach((file) => {
      formData.append('files', file);
    });
    const { data } = await api.post('/scans/upload-images', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  getScanImages: async (projectId: number, scanId: number): Promise<UploadedImage[]> => {
    const { data } = await api.get(`/scans/${scanId}/images`, { params: { project_id: projectId } });
    return data;
  },
  detectScan: async (projectId: number, scanId: number, detection_provider?: string, model?: string): Promise<ScanResultDetail> => {
    const { data } = await api.post(`/scans/${scanId}/detect`, {}, { params: { project_id: projectId, detection_provider, model } });
    return data;
  },
  saveScan: async (projectId: number, scanId: number, results: DetectionObject[]): Promise<ScanResultDetail> => {
    const { data } = await api.post(`/scans/${scanId}/save`, results, { params: { project_id: projectId } });
    return data;
  },
  getProviderStatus: async (): Promise<{ provider: string; model?: string; confidence_threshold?: number }> => {
    const { data } = await api.get('/scans/provider/status');
    return data;
  },
};

export const dashboardApi = {
  getStats: async (): Promise<DashboardStats> => {
    const { data } = await api.get('/dashboard/stats');
    return data;
  },
  getRecentProjects: async (): Promise<Project[]> => {
    const { data } = await api.get('/dashboard/recent-projects');
    return data.projects || [];
  },
};

export const reportsApi = {
  downloadExcel: async (projectId: number): Promise<Blob> => {
    const { data } = await api.get(`/reports/project/${projectId}/download`, { responseType: 'blob' });
    return data;
  },
  getHistory: async (projectId: number): Promise<HistoryEntry[]> => {
    const { data } = await api.get(`/reports/project/${projectId}/history`);
    return data.history || [];
  },
};
