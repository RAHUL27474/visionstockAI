import axios from 'axios';
import { useAuthStore } from '@/stores/authStore';
import { clearStoredTokens, getStoredAccessToken, getStoredRefreshToken, saveStoredTokens, } from '@/services/authStorage';
const API_BASE_URL = import.meta.env.VITE_API_URL?.trim() || '/api';
export const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});
let refreshPromise = null;
function isAuthRoute(url) {
    if (!url) {
        return false;
    }
    const authRoutes = ['/auth/login', '/auth/register', '/auth/refresh'];
    try {
        const pathname = new URL(url, API_BASE_URL).pathname;
        return authRoutes.some((route) => pathname.endsWith(route));
    }
    catch {
        return authRoutes.some((route) => url.includes(route));
    }
}
function redirectToLogin() {
    if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.replace('/login');
    }
}
function clearAuthAndRedirect() {
    clearStoredTokens();
    useAuthStore.getState().clearAuthState();
    redirectToLogin();
}
async function refreshTokens(refreshToken) {
    if (!refreshPromise) {
        refreshPromise = axios
            .post(`${API_BASE_URL}/auth/refresh`, { refresh_token: refreshToken }, { headers: { 'Content-Type': 'application/json' } })
            .then((response) => response.data)
            .finally(() => {
            refreshPromise = null;
        });
    }
    return refreshPromise;
}
export function isUnauthorizedError(error) {
    return axios.isAxiosError(error) && error.response?.status === 401;
}
api.interceptors.request.use((config) => {
    const token = getStoredAccessToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});
api.interceptors.response.use((response) => response, async (error) => {
    const originalRequest = error.config;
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
    }
    catch (refreshError) {
        clearAuthAndRedirect();
        return Promise.reject(refreshError);
    }
});
export const authApi = {
    register: async (name, email, password, confirmPassword) => {
        const { data } = await api.post('/auth/register', {
            name,
            email,
            password,
            confirm_password: confirmPassword,
        });
        return data;
    },
    login: async (email, password) => {
        const { data } = await api.post('/auth/login', { email, password });
        return data;
    },
    refresh: async (refreshToken) => {
        const { data } = await api.post('/auth/refresh', { refresh_token: refreshToken });
        return data;
    },
    getMe: async () => {
        const { data } = await api.get('/auth/me');
        return data;
    },
};
export const projectsApi = {
    getProjects: async () => {
        const { data } = await api.get('/projects/');
        return data;
    },
    getPinnedProjects: async () => {
        const { data } = await api.get('/projects/pinned');
        return data;
    },
    getProject: async (projectId) => {
        const { data } = await api.get(`/projects/${projectId}`);
        return data;
    },
    createProject: async (payload) => {
        const { data } = await api.post('/projects/', payload);
        return data;
    },
    updateProject: async (projectId, updates) => {
        const { data } = await api.put(`/projects/${projectId}`, updates);
        return data;
    },
    deleteProject: async (projectId) => {
        await api.delete(`/projects/${projectId}`);
    },
    pinProject: async (projectId) => {
        const { data } = await api.post(`/projects/${projectId}/pin`);
        return data;
    },
    duplicateProject: async (projectId) => {
        const { data } = await api.post(`/projects/${projectId}/duplicate`);
        return data;
    },
    getInventory: async (projectId) => {
        const { data } = await api.get(`/projects/${projectId}/inventory`);
        return data;
    },
    getRecentScan: async (projectId) => {
        const { data } = await api.get(`/projects/${projectId}/recent-scan`);
        return data.scan;
    },
};
export const locationsApi = {
    getLocations: async (projectId, search) => {
        const { data } = await api.get(`/projects/${projectId}/locations/`, { params: { search } });
        return data;
    },
    getLocation: async (projectId, locationId) => {
        const { data } = await api.get(`/projects/${projectId}/locations/${locationId}`);
        return data;
    },
    createLocation: async (projectId, name, description) => {
        const { data } = await api.post(`/projects/${projectId}/locations/`, { project_id: projectId, name, description });
        return data;
    },
    updateLocation: async (projectId, locationId, updates) => {
        const { data } = await api.put(`/projects/${projectId}/locations/${locationId}`, updates);
        return data;
    },
    deleteLocation: async (projectId, locationId) => {
        await api.delete(`/projects/${projectId}/locations/${locationId}`);
    },
};
export const scansApi = {
    createScan: async (scanData) => {
        const { data } = await api.post('/scans/', scanData);
        return data;
    },
    getScans: async (projectId, locationId) => {
        const { data } = await api.get(`/scans/project/${projectId}`, { params: { location_id: locationId } });
        return data.scans || [];
    },
    getScanResults: async (projectId, scanId) => {
        const { data } = await api.get(`/scans/${scanId}/results`, { params: { project_id: projectId } });
        return data;
    },
    uploadImages: async (projectId, locationId, files) => {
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
    getScanImages: async (projectId, scanId) => {
        const { data } = await api.get(`/scans/${scanId}/images`, { params: { project_id: projectId } });
        return data;
    },
    detectScan: async (projectId, scanId, detection_provider, model) => {
        const { data } = await api.post(`/scans/${scanId}/detect`, {}, { params: { project_id: projectId, detection_provider, model } });
        return data;
    },
    saveScan: async (projectId, scanId, results) => {
        const { data } = await api.post(`/scans/${scanId}/save`, results, { params: { project_id: projectId } });
        return data;
    },
    getProviderStatus: async () => {
        const { data } = await api.get('/scans/provider/status');
        return data;
    },
};
export const dashboardApi = {
    getStats: async () => {
        const { data } = await api.get('/dashboard/stats');
        return data;
    },
    getRecentProjects: async () => {
        const { data } = await api.get('/dashboard/recent-projects');
        return data.projects || [];
    },
};
export const reportsApi = {
    downloadExcel: async (projectId) => {
        const { data } = await api.get(`/reports/project/${projectId}/download`, { responseType: 'blob' });
        return data;
    },
    getHistory: async (projectId) => {
        const { data } = await api.get(`/reports/project/${projectId}/history`);
        return data.history || [];
    },
};
