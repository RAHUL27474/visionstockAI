import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Menu } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { LandingPage } from '@/pages/landing/LandingPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { ProjectsPage } from '@/pages/projects/ProjectsPage';
import { ProjectPage } from '@/pages/projects/ProjectPage';
import { SettingsPage } from '@/pages/settings/SettingsPage';
import { Sidebar } from '@/components/layout/sidebar';
import { Spinner } from '@/components/ui/loading';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isInitialized, isLoading } = useAuth();
  if (!isInitialized || isLoading) {
    return <Spinner size="lg" className="min-h-screen" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function AppLayout({ children, sidebarOpen, onToggleSidebar }: { children: React.ReactNode; sidebarOpen: boolean; onToggleSidebar: () => void }) {
  return (
    <div className="flex h-screen bg-background">
      <Sidebar isOpen={sidebarOpen} onClose={onToggleSidebar} />
      <main className="flex-1 overflow-y-auto w-full lg:ml-0">
        <div className="lg:hidden flex items-center gap-2 px-4 py-3 border-b border-border bg-background/95 backdrop-blur-xl sticky top-0 z-30">
          <button
            onClick={onToggleSidebar}
            className="p-1 -ml-1 hover:bg-accent rounded"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-semibold text-sm">VisionStock AI</span>
        </div>
        {children}
      </main>
    </div>
  );
}

export default function App() {
  const { isAuthenticated, isInitialized, initialize } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => setSidebarOpen((v) => !v);
  const closeSidebar = () => setSidebarOpen(false);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  if (!isInitialized) {
    return <Spinner size="lg" className="min-h-screen" />;
  }

  return (
    <AnimatePresence mode="wait">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
        <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppLayout sidebarOpen={sidebarOpen} onToggleSidebar={toggleSidebar}>
                <DashboardPage />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route path="/projects" element={
          <ProtectedRoute>
            <AppLayout sidebarOpen={sidebarOpen} onToggleSidebar={toggleSidebar}>
              <ProjectsPage />
            </AppLayout>
          </ProtectedRoute>
        }
        />
        <Route path="/projects/new" element={<Navigate to="/projects" replace />} />
        <Route path="/projects/:projectId/*" element={
          <ProtectedRoute>
            <AppLayout sidebarOpen={sidebarOpen} onToggleSidebar={toggleSidebar}>
              <ProjectPage />
            </AppLayout>
          </ProtectedRoute>
        }
        />
        <Route path="/settings" element={
          <ProtectedRoute>
            <AppLayout sidebarOpen={sidebarOpen} onToggleSidebar={toggleSidebar}>
              <SettingsPage />
            </AppLayout>
          </ProtectedRoute>
        }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}
