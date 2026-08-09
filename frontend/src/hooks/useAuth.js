import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { projectsApi, locationsApi, scansApi, dashboardApi, reportsApi } from '@/services/api';
export function useAuth() {
    const { user, isAuthenticated, isInitialized, isLoading, initialize, login, register, logout, } = useAuthStore();
    return { user, isAuthenticated, isInitialized, isLoading, initialize, login, register, logout };
}
export function useProjects() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['projects'],
        queryFn: () => projectsApi.getProjects(),
        enabled: isAuthenticated,
    });
}
export function usePinnedProjects() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['projects', 'pinned'],
        queryFn: () => projectsApi.getPinnedProjects(),
        enabled: isAuthenticated,
    });
}
export function useProject(projectId) {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['projects', projectId],
        queryFn: () => projectsApi.getProject(projectId),
        enabled: isAuthenticated && !!projectId,
    });
}
export function useCreateProject() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload) => projectsApi.createProject(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard', 'recent-projects'] });
        },
    });
}
export function useUpdateProject() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ projectId, updates }) => projectsApi.updateProject(projectId, updates),
        onSuccess: (data, variables) => {
            queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId] });
            queryClient.invalidateQueries({ queryKey: ['projects'] });
        },
    });
}
export function useDeleteProject() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (projectId) => projectsApi.deleteProject(projectId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard', 'recent-projects'] });
        },
    });
}
export function usePinProject() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (projectId) => projectsApi.pinProject(projectId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard', 'recent-projects'] });
        },
    });
}
export function useDuplicateProject() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (projectId) => projectsApi.duplicateProject(projectId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] });
        },
    });
}
export function useLocations(projectId) {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['projects', projectId, 'locations'],
        queryFn: () => locationsApi.getLocations(projectId),
        enabled: isAuthenticated && !!projectId,
    });
}
export function useCreateLocation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ projectId, name, description }) => locationsApi.createLocation(projectId, name, description),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId, 'locations'] });
            queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId] });
            queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] });
        },
    });
}
export function useUpdateLocation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ projectId, locationId, updates }) => locationsApi.updateLocation(projectId, locationId, updates),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId, 'locations'] });
        },
    });
}
export function useDeleteLocation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ projectId, locationId }) => locationsApi.deleteLocation(projectId, locationId),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId, 'locations'] });
            queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId] });
            queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] });
        },
    });
}
export function useScans(projectId) {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['projects', projectId, 'scans'],
        queryFn: () => scansApi.getScans(projectId),
        enabled: isAuthenticated && !!projectId,
    });
}
export function useScanResults(projectId, scanId) {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['scans', scanId, 'results'],
        queryFn: () => scansApi.getScanResults(projectId, scanId),
        enabled: isAuthenticated && !!projectId && !!scanId,
    });
}
export function useDetectScan() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ projectId, scanId }) => scansApi.detectScan(projectId, scanId),
        onSuccess: (data, variables) => {
            queryClient.invalidateQueries({ queryKey: ['scans', variables.scanId, 'results'] });
            queryClient.invalidateQueries({ queryKey: ['scans', variables.scanId, 'images'] });
        },
    });
}
export function useSaveScan() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ projectId, scanId, results }) => scansApi.saveScan(projectId, scanId, results),
        onSuccess: (data, variables) => {
            queryClient.invalidateQueries({ queryKey: ['scans', variables.scanId, 'results'] });
            queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId] });
            queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] });
            queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId, 'locations'] });
        },
    });
}
export function useDashboardStats() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['dashboard', 'stats'],
        queryFn: () => dashboardApi.getStats(),
        enabled: isAuthenticated,
    });
}
export function useRecentProjects() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['dashboard', 'recent-projects'],
        queryFn: () => dashboardApi.getRecentProjects(),
        enabled: isAuthenticated,
    });
}
export function useInventory(projectId) {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['projects', projectId, 'inventory'],
        queryFn: () => projectsApi.getInventory(projectId),
        enabled: isAuthenticated && !!projectId,
    });
}
export function useProjectHistory(projectId) {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['projects', projectId, 'history'],
        queryFn: () => reportsApi.getHistory(projectId),
        enabled: isAuthenticated && !!projectId,
    });
}
export function useRecentScan(projectId) {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['projects', projectId, 'recent-scan'],
        queryFn: () => projectsApi.getRecentScan(projectId),
        enabled: isAuthenticated && !!projectId,
    });
}
export function useDownloadExcel() {
    return useMutation({
        mutationFn: (projectId) => reportsApi.downloadExcel(projectId),
        onSuccess: () => {
            // Excel generated from DB; no cache invalidation needed
        },
    });
}
export function useUploadImages() {
    return useMutation({
        mutationFn: ({ projectId, locationId, files }) => scansApi.uploadImages(projectId, locationId, files),
    });
}
export function useDetectionProviderStatus() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: ['scans', 'provider', 'status'],
        queryFn: () => scansApi.getProviderStatus(),
        enabled: isAuthenticated,
    });
}
