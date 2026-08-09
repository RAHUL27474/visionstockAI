import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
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
function ProtectedRoute({ children }) {
    const { isAuthenticated, isInitialized, isLoading } = useAuth();
    if (!isInitialized || isLoading) {
        return _jsx(Spinner, { size: "lg", className: "min-h-screen" });
    }
    if (!isAuthenticated) {
        return _jsx(Navigate, { to: "/login", replace: true });
    }
    return _jsx(_Fragment, { children: children });
}
function AppLayout({ children }) {
    return (_jsxs("div", { className: "flex h-screen bg-background", children: [_jsx(Sidebar, {}), _jsx("main", { className: "flex-1 overflow-y-auto", children: children })] }));
}
export default function App() {
    const { isAuthenticated, isInitialized, initialize } = useAuth();
    useEffect(() => {
        void initialize();
    }, [initialize]);
    if (!isInitialized) {
        return _jsx(Spinner, { size: "lg", className: "min-h-screen" });
    }
    return (_jsx(AnimatePresence, { mode: "wait", children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(LandingPage, {}) }), _jsx(Route, { path: "/login", element: isAuthenticated ? _jsx(Navigate, { to: "/dashboard", replace: true }) : _jsx(LoginPage, {}) }), _jsx(Route, { path: "/register", element: isAuthenticated ? _jsx(Navigate, { to: "/dashboard", replace: true }) : _jsx(RegisterPage, {}) }), _jsx(Route, { path: "/dashboard", element: _jsx(ProtectedRoute, { children: _jsx(AppLayout, { children: _jsx(DashboardPage, {}) }) }) }), _jsx(Route, { path: "/projects", element: _jsx(ProtectedRoute, { children: _jsx(AppLayout, { children: _jsx(ProjectsPage, {}) }) }) }), _jsx(Route, { path: "/projects/new", element: _jsx(Navigate, { to: "/projects", replace: true }) }), _jsx(Route, { path: "/projects/:projectId/*", element: _jsx(ProtectedRoute, { children: _jsx(AppLayout, { children: _jsx(ProjectPage, {}) }) }) }), _jsx(Route, { path: "/settings", element: _jsx(ProtectedRoute, { children: _jsx(AppLayout, { children: _jsx(SettingsPage, {}) }) }) }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/", replace: true }) })] }) }));
}
