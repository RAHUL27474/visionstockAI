import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from 'framer-motion';
import { User, Bell, Shield, Palette, Globe } from 'lucide-react';
const settingsSections = [
    { icon: User, title: 'Profile', description: 'Manage your account information' },
    { icon: Bell, title: 'Notifications', description: 'Configure notification preferences' },
    { icon: Shield, title: 'Security', description: 'Password and authentication settings' },
    { icon: Palette, title: 'Appearance', description: 'Customize the look and feel' },
    { icon: Globe, title: 'Language', description: 'Set your language and region' },
];
export function SettingsPage() {
    return (_jsxs("div", { className: "p-8", children: [_jsxs("div", { className: "mb-8", children: [_jsx("h1", { className: "text-3xl font-bold mb-2", children: "Settings" }), _jsx("p", { className: "text-muted-foreground", children: "Manage your account and preferences" })] }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6", children: settingsSections.map((section, index) => (_jsxs(motion.div, { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { delay: index * 0.1 }, className: "p-6 rounded-xl border bg-card hover:shadow-lg transition-shadow cursor-pointer", children: [_jsx("div", { className: "w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4", children: _jsx(section.icon, { className: "h-6 w-6 text-primary" }) }), _jsx("h3", { className: "text-lg font-semibold mb-2", children: section.title }), _jsx("p", { className: "text-sm text-muted-foreground", children: section.description })] }, section.title))) })] }));
}
