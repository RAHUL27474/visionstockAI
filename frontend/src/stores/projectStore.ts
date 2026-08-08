import { create } from 'zustand';
import type { Project, Location, Scan, ScanResult, DashboardStats } from '@/types';

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  locations: Location[];
  currentLocation: Location | null;
  scans: Scan[];
  currentScanResult: ScanResult | null;
  stats: DashboardStats | null;
  recentProjects: Project[];
  isLoading: boolean;
  error: string | null;

  setProjects: (projects: Project[]) => void;
  setCurrentProject: (project: Project | null) => void;
  setLocations: (locations: Location[]) => void;
  setCurrentLocation: (location: Location | null) => void;
  setScans: (scans: Scan[]) => void;
  setCurrentScanResult: (result: ScanResult | null) => void;
  setStats: (stats: DashboardStats) => void;
  setRecentProjects: (projects: Project[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  addProject: (project: Project) => void;
  updateProject: (projectId: number, updates: Partial<Project>) => void;
  deleteProject: (projectId: number) => void;
  addLocation: (location: Location) => void;
  updateLocation: (locationId: number, updates: Partial<Location>) => void;
  deleteLocation: (locationId: number) => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  projects: [],
  currentProject: null,
  locations: [],
  currentLocation: null,
  scans: [],
  currentScanResult: null,
  stats: null,
  recentProjects: [],
  isLoading: false,
  error: null,

  setProjects: (projects) => set({ projects }),
  setCurrentProject: (currentProject) => set({ currentProject }),
  setLocations: (locations) => set({ locations }),
  setCurrentLocation: (currentLocation) => set({ currentLocation }),
  setScans: (scans) => set({ scans }),
  setCurrentScanResult: (currentScanResult) => set({ currentScanResult }),
  setStats: (stats) => set({ stats }),
  setRecentProjects: (recentProjects) => set({ recentProjects }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  addProject: (project) => set((state) => ({ projects: [project, ...state.projects] })),
  updateProject: (projectId, updates) =>
    set((state) => ({
      projects: state.projects.map((p) => (p.id === projectId ? { ...p, ...updates } : p)),
      currentProject:
        state.currentProject?.id === projectId ? { ...state.currentProject, ...updates } : state.currentProject,
    })),
  deleteProject: (projectId) =>
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== projectId),
      currentProject: state.currentProject?.id === projectId ? null : state.currentProject,
    })),

  addLocation: (location) => set((state) => ({ locations: [...state.locations, location] })),
  updateLocation: (locationId, updates) =>
    set((state) => ({
      locations: state.locations.map((l) => (l.id === locationId ? { ...l, ...updates } : l)),
      currentLocation:
        state.currentLocation?.id === locationId ? { ...state.currentLocation, ...updates } : state.currentLocation,
    })),
  deleteLocation: (locationId) =>
    set((state) => ({
      locations: state.locations.filter((l) => l.id !== locationId),
      currentLocation: state.currentLocation?.id === locationId ? null : state.currentLocation,
    })),
}));