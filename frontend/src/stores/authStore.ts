import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, AuthTokens } from '@/types';
import {
  clearStoredTokens,
  getStoredAccessToken,
  getStoredRefreshToken,
  saveStoredTokens,
} from '@/services/authStorage';

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, confirmPassword: string) => Promise<void>;
  initialize: () => Promise<void>;
  refresh: () => Promise<AuthTokens | null>;
  logout: () => void;
  clearAuthState: () => void;
  setUser: (user: User) => void;
  setTokens: (tokens: AuthTokens) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      tokens: null,
      isAuthenticated: false,
      isInitialized: false,
      isLoading: false,

      login: async (email: string, password: string) => {
        set({ isLoading: true });
        try {
          const { authApi } = await import('@/services/api');
          const tokens = await authApi.login(email, password);
          saveStoredTokens(tokens);
          set({ tokens, isAuthenticated: true });
          const user = await authApi.getMe();
          set({ user, tokens, isAuthenticated: true });
        } catch (error) {
          get().clearAuthState();
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      register: async (name: string, email: string, password: string, confirmPassword: string) => {
        set({ isLoading: true });
        try {
          const { authApi } = await import('@/services/api');
          await authApi.register(name, email, password, confirmPassword);
        } finally {
          set({ isLoading: false });
        }
      },

      initialize: async () => {
        if (get().isInitialized || get().isLoading) {
          return;
        }

        const persistedTokens = get().tokens;
        if (persistedTokens) {
          saveStoredTokens(persistedTokens);
        }

        const accessToken = getStoredAccessToken();
        const refreshToken = getStoredRefreshToken();
        if (!accessToken && !refreshToken) {
          get().clearAuthState();
          set({ isInitialized: true });
          return;
        }

        set({ isLoading: true });
        try {
          const { authApi } = await import('@/services/api');
          if (!accessToken) {
            const refreshedTokens = await get().refresh();
            if (!refreshedTokens) {
              set({ isInitialized: true });
              return;
            }
          } else if (!persistedTokens && refreshToken) {
            set({
              tokens: { access_token: accessToken, refresh_token: refreshToken, token_type: 'bearer' },
              isAuthenticated: true,
            });
          }

          const user = await authApi.getMe();
          set({ user, isAuthenticated: true });
        } catch {
          get().clearAuthState();
        } finally {
          set({ isLoading: false, isInitialized: true });
        }
      },

      refresh: async () => {
        const refreshToken = get().tokens?.refresh_token || getStoredRefreshToken();
        if (!refreshToken) {
          get().clearAuthState();
          return null;
        }

        try {
          const { authApi } = await import('@/services/api');
          const tokens = await authApi.refresh(refreshToken);
          saveStoredTokens(tokens);
          set({ tokens, isAuthenticated: true });
          return tokens;
        } catch {
          get().clearAuthState();
          return null;
        }
      },

      logout: () => {
        get().clearAuthState();
      },

      clearAuthState: () => {
        clearStoredTokens();
        set({ user: null, tokens: null, isAuthenticated: false, isLoading: false });
      },

      setUser: (user: User) => set({ user }),
      setTokens: (tokens: AuthTokens) => {
        saveStoredTokens(tokens);
        set({ tokens, isAuthenticated: true });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, tokens: state.tokens, isAuthenticated: state.isAuthenticated }),
    }
  )
);
